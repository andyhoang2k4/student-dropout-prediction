import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { Student } from '../../student/schemas/student.schema';
import { PredictionResult } from '../schemas/prediction-result.schema';
import { AiConsultantService } from '../../ai-consultant/services/ai-consultant.service';

@Injectable()
export class PredictionService {
  private readonly logger = new Logger(PredictionService.name);
  private readonly mlServiceUrl: string;

  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(PredictionResult.name) private readonly predictionModel: Model<PredictionResult>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly aiService: AiConsultantService
  ) {
    this.mlServiceUrl = this.configService.get<string>('ML_SERVICE_URL') || 'http://localhost:8000';
  }

  /**
   * Predict dropout risk cho một sinh viên
   * Kết hợp: ML model score + AI analysis
   */
  async predictForStudent(studentId: string, predictedBy?: string): Promise<PredictionResult> {
    const student = await this.studentModel
      .findById(studentId)
      .populate('classId', 'name code')
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code');

    if (!student) throw new NotFoundException('Student not found');

    // 1. Build feature vector cho ML model
    const features = this.buildFeatures(student);

    // 2. Gọi Python ML service (fallback to rule-based nếu không có)
    let mlResult: { probability: number; prediction: boolean; feature_importances: any[] };
    let predictionSource: string;

    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.mlServiceUrl}/predict`, { features }, { timeout: 10000 })
      );
      mlResult = response.data;
      predictionSource = 'ml_service';
    } catch (err) {
      this.logger.warn('ML service unavailable, using rule-based prediction');
      mlResult = this.ruleBasedPrediction(student);
      predictionSource = 'rule_based';
    }

    const riskScore = Math.round(mlResult.probability * 100);
    const riskLevel = this.getRiskLevel(riskScore);

    // 3. AI analysis (GPT-4o) - async, không block
    let aiAnalysis: string | undefined;
    try {
      const aiResult = await this.aiService.analyzeDropoutRisk(studentId);
      aiAnalysis = aiResult.analysis;
    } catch (err) {
      this.logger.warn('AI analysis failed:', err.message);
    }

    // 4. Lưu kết quả
    const predictionResult = await this.predictionModel.create({
      studentId: new Types.ObjectId(studentId),
      predictedBy: predictedBy ? new Types.ObjectId(predictedBy) : undefined,
      dropoutProbability: mlResult.probability,
      riskScore,
      riskLevel,
      prediction: mlResult.prediction,
      featureImportances: mlResult.feature_importances || [],
      mainRiskFactors: this.extractRiskFactors(student, riskScore),
      recommendations: this.buildRecommendations(student, riskScore),
      inputSnapshot: features,
      modelVersion: 'xgboost_v1',
      predictionSource,
      aiAnalysis
    });

    return predictionResult;
  }

  /**
   * Batch predict cho nhiều sinh viên
   */
  async batchPredict(studentIds: string[], predictedBy?: string): Promise<{ results: any[]; summary: any }> {
    const results = await Promise.allSettled(
      studentIds.map((id) => this.predictForStudent(id, predictedBy))
    );

    const successful = results
      .filter((r): r is PromiseFulfilledResult<PredictionResult> => r.status === 'fulfilled')
      .map((r) => r.value);

    const failed = results
      .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
      .length;

    const summary = {
      total: studentIds.length,
      successful: successful.length,
      failed,
      byRiskLevel: {
        low: successful.filter((r) => r.riskLevel === 'low').length,
        medium: successful.filter((r) => r.riskLevel === 'medium').length,
        high: successful.filter((r) => r.riskLevel === 'high').length,
        critical: successful.filter((r) => r.riskLevel === 'critical').length
      },
      avgRiskScore: successful.reduce((s, r) => s + r.riskScore, 0) / (successful.length || 1)
    };

    return { results: successful, summary };
  }

  async getHistory(studentId: string, limit = 10): Promise<PredictionResult[]> {
    return this.predictionModel
      .find({ studentId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('predictedBy', 'name email');
  }

  async getLatest(studentId: string): Promise<PredictionResult | null> {
    return this.predictionModel.findOne({ studentId }).sort({ createdAt: -1 });
  }

  async getDashboardStats() {
    const [riskDistribution, recentHighRisk, trendData] = await Promise.all([
      this.predictionModel.aggregate([
        { $sort: { studentId: 1, createdAt: -1 } },
        { $group: { _id: '$studentId', latestRisk: { $first: '$riskLevel' } } },
        { $group: { _id: '$latestRisk', count: { $sum: 1 } } }
      ]),
      this.predictionModel
        .find({ riskLevel: { $in: ['high', 'critical'] } })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('studentId', 'fullName studentCode classId facultyId'),
      this.predictionModel.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            avgRisk: { $avg: '$riskScore' },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } },
        { $limit: 12 }
      ])
    ]);

    return { riskDistribution, recentHighRisk, trendData };
  }

  // ── Private helpers ──────────────────────────────────────────────────

  private buildFeatures(student: any): Record<string, number> {
    return {
      gpa: student.gpa || 0,
      gpa_semester1: student.gpaSemester1 || 0,
      gpa_semester2: student.gpaSemester2 || 0,
      total_credits_earned: student.totalCreditsEarned || 0,
      total_credits_required: student.totalCreditsRequired || 120,
      credit_completion_rate:
        student.totalCreditsRequired > 0 ? student.totalCreditsEarned / student.totalCreditsRequired : 0,
      failed_subjects: student.failedSubjects || 0,
      retake_subjects: student.retakeSubjects || 0,
      absent_sessions: student.absentSessions || 0,
      warning_count: student.warningCount || 0,
      has_scholarship: student.hasScholarship ? 1 : 0,
      tuition_debt: student.tuitionDebt ? 1 : 0,
      tuition_debt_amount: student.tuitionDebtAmount || 0,
      is_policy_student: student.isPolicyStudent ? 1 : 0,
      is_poverty_household: student.isInPovertyHousehold ? 1 : 0,
      gender: student.gender === 'male' ? 0 : 1,
      residence_type: student.residenceType === 'urban' ? 0 : student.residenceType === 'rural' ? 1 : 2,
      enrollment_year: student.enrollmentYear || 2020,
      current_semester: student.currentSemester || 1
    };
  }

  private ruleBasedPrediction(student: any): { probability: number; prediction: boolean; feature_importances: any[] } {
    let score = 0;

    // GPA thấp
    if (student.gpa < 1.0) score += 35;
    else if (student.gpa < 1.5) score += 25;
    else if (student.gpa < 2.0) score += 15;

    // Cảnh báo học vụ
    score += student.warningCount * 20;

    // Môn trượt
    if (student.failedSubjects >= 5) score += 20;
    else if (student.failedSubjects >= 3) score += 10;

    // Nợ học phí
    if (student.tuitionDebt) score += 15;

    // Vắng nhiều
    if (student.absentSessions >= 20) score += 15;
    else if (student.absentSessions >= 10) score += 7;

    // Hộ nghèo không học bổng
    if (student.isInPovertyHousehold && !student.hasScholarship) score += 10;

    const probability = Math.min(1, score / 100);
    return {
      probability,
      prediction: probability >= 0.5,
      feature_importances: []
    };
  }

  private getRiskLevel(riskScore: number): string {
    if (riskScore >= 75) return 'critical';
    if (riskScore >= 50) return 'high';
    if (riskScore >= 25) return 'medium';
    return 'low';
  }

  private extractRiskFactors(student: any, riskScore: number): string[] {
    const factors: string[] = [];
    if (student.gpa < 2.0) factors.push(`GPA thấp (${student.gpa}/4.0)`);
    if (student.warningCount >= 1) factors.push(`${student.warningCount} lần cảnh báo học vụ`);
    if (student.failedSubjects >= 3) factors.push(`${student.failedSubjects} môn không qua`);
    if (student.tuitionDebt) factors.push('Nợ học phí');
    if (student.absentSessions >= 10) factors.push(`Vắng nhiều (${student.absentSessions} buổi)`);
    if (student.isInPovertyHousehold && !student.hasScholarship) factors.push('Hộ nghèo, không học bổng');
    return factors.slice(0, 5);
  }

  private buildRecommendations(student: any, riskScore: number): string[] {
    const recs: string[] = [];
    if (student.gpa < 2.0) recs.push('Tăng cường học tập, đăng ký tutoring hoặc học thêm');
    if (student.warningCount >= 2) recs.push('Gặp cố vấn học tập khẩn cấp để lập kế hoạch cải thiện');
    if (student.tuitionDebt) recs.push('Liên hệ phòng tài vụ để được hỗ trợ học phí / học bổng');
    if (student.absentSessions >= 10) recs.push('Tìm hiểu nguyên nhân vắng học và hỗ trợ kịp thời');
    if (riskScore >= 75) recs.push('Can thiệp khẩn cấp: liên hệ gia đình và tư vấn tâm lý');
    recs.push('Kết nối với chương trình hỗ trợ sinh viên của trường');
    return recs.slice(0, 5);
  }
}
