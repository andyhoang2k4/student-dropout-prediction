import { apiRequest } from './api-request';

export interface Student {
  _id: string;
  studentCode: string;
  fullName: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth?: string;
  phone?: string;
  email?: string;
  classId: { _id: string; name: string; code: string } | string;
  majorId: { _id: string; name: string; code: string } | string;
  facultyId: { _id: string; name: string; code: string } | string;
  enrollmentYear: number;
  gpa: number;
  gpaSemester1: number;
  gpaSemester2: number;
  totalCreditsEarned: number;
  totalCreditsRequired: number;
  failedSubjects: number;
  retakeSubjects: number;
  absentSessions: number;
  warningCount: number;
  hasScholarship: boolean;
  tuitionDebt: boolean;
  tuitionDebtAmount: number;
  isPolicyStudent: boolean;
  isInPovertyHousehold: boolean;
  residenceType: 'urban' | 'rural' | 'remote';
  status: 'studying' | 'graduated' | 'dropped_out' | 'suspended' | 'transferred' | 'deferred';
  dropoutDate?: string;
  dropoutReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentListResponse {
  data: Student[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface StudentQuery {
  keyword?: string;
  classId?: string;
  majorId?: string;
  facultyId?: string;
  status?: string;
  gender?: string;
  enrollmentYear?: number;
  hasScholarship?: boolean;
  tuitionDebt?: boolean;
  minGpa?: number;
  maxGpa?: number;
  minWarningCount?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const studentService = {
  list: (query: StudentQuery = {}): Promise<StudentListResponse> => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) params.append(k, String(v));
    });
    return apiRequest.get(`/admin/students?${params.toString()}`);
  },

  getById: (id: string): Promise<Student> => apiRequest.get(`/admin/students/${id}`),

  getByCode: (code: string): Promise<Student> => apiRequest.get(`/admin/students/code/${code}`),

  create: (data: Partial<Student>): Promise<Student> => apiRequest.post('/admin/students', data),

  update: (id: string, data: Partial<Student>): Promise<Student> =>
    apiRequest.put(`/admin/students/${id}`, data),

  remove: (id: string): Promise<void> => apiRequest.delete(`/admin/students/${id}`),

  getStats: (): Promise<any> => apiRequest.get('/admin/students/stats/overview'),

  getRiskDistribution: (): Promise<any> => apiRequest.get('/admin/students/stats/risk-distribution'),

  getHighRisk: (limit = 20): Promise<Student[]> =>
    apiRequest.get(`/admin/students/high-risk?limit=${limit}`),

  bulkGenerate: (data: {
    count: number;
    classId: string;
    majorId: string;
    facultyId: string;
    enrollmentYear: number;
    highRiskRatio?: number;
  }): Promise<{ created: number; students: Student[] }> =>
    apiRequest.post('/admin/students/bulk-generate', data),

  importCSV: (rows: any[]): Promise<{ success: number; failed: number; errors: string[] }> =>
    apiRequest.post('/admin/students/import-csv', { rows }),
};
