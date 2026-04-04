import { apiRequest } from './api-request';

export interface StudentProfile {
  _id: string;
  studentCode: string;
  fullName: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth?: string;
  phone?: string;
  email?: string;
  gpa: number;
  gpaSemester1?: number;
  gpaSemester2?: number;
  totalCreditsEarned: number;
  totalCreditsRequired: number;
  failedSubjects: number;
  warningCount: number;
  hasScholarship: boolean;
  tuitionDebt: boolean;
  isInPovertyHousehold: boolean;
  residenceType: 'urban' | 'rural' | 'remote';
  status: string;
  enrollmentYear: number;
  classId: { _id: string; name: string; code: string } | string;
  majorId: { _id: string; name: string; code: string } | string;
  facultyId: { _id: string; name: string; code: string } | string;
}

export interface PredictionResult {
  _id: string;
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  featureImportances: Array<{ feature: string; importance: number }>;
  mainRiskFactors: string[];
  recommendations: string[];
  aiAnalysis?: string;
  createdAt: string;
}

export interface AcademicRecord {
  _id: string;
  semester: number;
  academicYear: string;
  semesterGpa: number;
  earnedCredits: number;
  hasAcademicWarning: boolean;
}

export const studentProfileService = {
  // Lấy profile sinh viên của chính mình (truyền userId để backend tìm kiếm)
  getMyProfile: (userId: string): Promise<StudentProfile | null> =>
    apiRequest.get(`/students/me?userId=${userId}`),

  getById: (id: string): Promise<StudentProfile> => apiRequest.get(`/students/${id}`),

  // Lấy kết quả học kỳ
  getAcademicRecords: (studentId: string): Promise<AcademicRecord[]> =>
    apiRequest.get(`/academic-records/student/${studentId}`),

  // Lấy kết quả dự đoán mới nhất
  getLatestPrediction: (studentId: string): Promise<PredictionResult> =>
    apiRequest.get(`/prediction/latest/${studentId}`),

  // Lấy lịch sử dự đoán
  getPredictionHistory: (studentId: string, limit = 5): Promise<PredictionResult[]> =>
    apiRequest.get(`/prediction/history/${studentId}?limit=${limit}`)
};

export const userAiService = {
  chat: (params: {
    studentId?: string;
    message: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  }): Promise<{ response: string }> => apiRequest.post('/ai/chat', params)
};
