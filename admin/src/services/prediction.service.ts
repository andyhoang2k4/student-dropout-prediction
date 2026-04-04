import { apiRequest } from './api-request';

export interface PredictionResult {
  _id: string;
  studentId: string;
  dropoutProbability: number;
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  prediction: boolean;
  featureImportances: Array<{ feature: string; value: number; importance: number }>;
  mainRiskFactors: string[];
  recommendations: string[];
  aiAnalysis?: string;
  modelVersion: string;
  predictionSource: string;
  createdAt: string;
}

export const predictionService = {
  predict: (studentId: string): Promise<PredictionResult> =>
    apiRequest.post(`/prediction/predict/${studentId}`),

  batchPredict: (studentIds: string[]): Promise<{ results: PredictionResult[]; summary: any }> =>
    apiRequest.post('/prediction/batch', { studentIds }),

  getHistory: (studentId: string, limit = 10): Promise<PredictionResult[]> =>
    apiRequest.get(`/prediction/history/${studentId}?limit=${limit}`),

  getLatest: (studentId: string): Promise<PredictionResult> =>
    apiRequest.get(`/prediction/latest/${studentId}`),

  getDashboard: (): Promise<any> => apiRequest.get('/prediction/dashboard')
};

export const aiService = {
  chat: (params: {
    studentId?: string;
    message: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  }): Promise<{ response: string; studentId?: string }> => apiRequest.post('/ai/chat', params),

  analyze: (studentId: string): Promise<any> => apiRequest.post(`/ai/analyze/${studentId}`),

  indexStudents: (studentIds?: string[]): Promise<{ indexed: number; failed: number }> =>
    apiRequest.post('/ai/index', { studentIds }),

  findSimilar: (studentId: string): Promise<any[]> => apiRequest.get(`/ai/similar/${studentId}`)
};
