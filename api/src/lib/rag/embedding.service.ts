import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import { ConfigService } from '@nestjs/config';
import { SettingService } from '../../modules/settings/services/setting.service';

@Injectable()
export class EmbeddingService {
  private readonly logger = new Logger(EmbeddingService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly settingService: SettingService
  ) {}

  /**
   * Lấy OpenAI client với API key từ DB (ưu tiên) hoặc .env (fallback).
   * Gọi mỗi request để luôn dùng key mới nhất từ DB Settings.
   */
  private async getClient(): Promise<{ client: OpenAI; model: string; dims: number }> {
    const config = await this.settingService.getAiConfig();

    const apiKey = config.openaiApiKey || this.configService.get<string>('OPENAI_API_KEY') || '';
    const model  = config.embeddingModel || 'text-embedding-3-small';

    if (!apiKey || apiKey.startsWith('sk-your-')) {
      throw new Error(
        'OpenAI API key chưa được cấu hình. Vui lòng vào Admin → Cài đặt → AI để nhập API key.'
      );
    }

    return {
      client: new OpenAI({ apiKey }),
      model,
      dims: model.includes('3-large') ? 3072 : 1536
    };
  }

  /**
   * Tạo embedding vector cho một đoạn text
   */
  async createEmbedding(text: string): Promise<number[]> {
    const { client, model } = await this.getClient();
    try {
      const response = await client.embeddings.create({
        model,
        input: text.slice(0, 8000)
      });
      return response.data[0].embedding;
    } catch (error) {
      this.logger.error('Failed to create embedding:', error.message);
      throw error;
    }
  }

  /**
   * Tạo embedding cho nhiều texts cùng lúc (batch)
   */
  async createBatchEmbeddings(texts: string[]): Promise<number[][]> {
    const { client, model } = await this.getClient();
    try {
      const response = await client.embeddings.create({
        model,
        input: texts.map((t) => t.slice(0, 8000))
      });
      return response.data.map((d) => d.embedding);
    } catch (error) {
      this.logger.error('Failed to create batch embeddings:', error.message);
      throw error;
    }
  }

  /**
   * Tính cosine similarity giữa 2 vectors
   */
  cosineSimilarity(vecA: number[], vecB: number[]): number {
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return dotProduct / (magnitudeA * magnitudeB);
  }

  /**
   * Chuyển thông tin sinh viên thành text để embedding
   */
  buildStudentText(student: any): string {
    const parts = [
      `Mã sinh viên: ${student.studentCode}`,
      `Họ tên: ${student.fullName}`,
      `Giới tính: ${student.gender === 'male' ? 'Nam' : student.gender === 'female' ? 'Nữ' : 'Khác'}`,
      `Lớp: ${student.classId?.name || student.classId}`,
      `Ngành: ${student.majorId?.name || student.majorId}`,
      `Khoa: ${student.facultyId?.name || student.facultyId}`,
      `Năm nhập học: ${student.enrollmentYear}`,
      `Học kỳ hiện tại: ${student.currentSemester}`,
      `GPA tích lũy: ${student.gpa}/4.0`,
      `Điểm TB học kỳ 1: ${student.gpaSemester1}/10`,
      `Điểm TB học kỳ 2: ${student.gpaSemester2}/10`,
      `Tín chỉ tích lũy: ${student.totalCreditsEarned}/${student.totalCreditsRequired}`,
      `Số môn trượt: ${student.failedSubjects}`,
      `Số buổi vắng: ${student.absentSessions}`,
      `Số cảnh báo học vụ: ${student.warningCount}/3`,
      `Học bổng: ${student.hasScholarship ? 'Có' : 'Không'}`,
      `Nợ học phí: ${student.tuitionDebt ? `Có (${student.tuitionDebtAmount?.toLocaleString()} VNĐ)` : 'Không'}`,
      `Diện chính sách: ${student.isPolicyStudent ? 'Có' : 'Không'}`,
      `Hộ nghèo: ${student.isInPovertyHousehold ? 'Có' : 'Không'}`,
      `Khu vực: ${student.residenceType === 'urban' ? 'Thành thị' : student.residenceType === 'rural' ? 'Nông thôn' : 'Vùng sâu xa'}`,
      `Trạng thái học tập: ${student.status}`
    ];

    if (student.dropoutReason) {
      parts.push(`Lý do bỏ học: ${student.dropoutReason}`);
    }

    return parts.join('\n');
  }
}
