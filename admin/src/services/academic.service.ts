import { apiRequest } from './api-request';

export interface Faculty {
  _id: string;
  code: string;
  name: string;
  description?: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface Major {
  _id: string;
  code: string;
  name: string;
  facultyId: Faculty | string;
  durationYears: number;
  status: 'active' | 'inactive';
}

export interface ClassRoom {
  _id: string;
  code: string;
  name: string;
  majorId: Major | string;
  facultyId: Faculty | string;
  advisorId?: any;
  academicYear: string;
  startYear: number;
  totalStudents: number;
  status: 'active' | 'graduated' | 'inactive';
}

/**
 * Lọc bỏ các giá trị undefined, null, '', 'undefined', 'null'
 * trước khi truyền vào URLSearchParams để tránh gửi status=undefined lên API.
 */
function cleanQuery(query: Record<string, any>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 'undefined' && v !== 'null')
      .map(([k, v]) => [k, String(v)])
  );
}

export const facultyService = {
  list: (query: any = {}): Promise<any> => {
    const params = new URLSearchParams(cleanQuery(query)).toString();
    return apiRequest.get(`/admin/faculties?${params}`);
  },
  getById: (id: string): Promise<Faculty> => apiRequest.get(`/admin/faculties/${id}`),
  create: (data: Partial<Faculty>): Promise<Faculty> => apiRequest.post('/admin/faculties', data),
  update: (id: string, data: Partial<Faculty>): Promise<Faculty> =>
    apiRequest.put(`/admin/faculties/${id}`, data),
  remove: (id: string): Promise<void> => apiRequest.delete(`/admin/faculties/${id}`),
  getStats: (id: string): Promise<any> => apiRequest.get(`/admin/faculties/${id}/stats`)
};

export const majorService = {
  list: (query: any = {}): Promise<any> => {
    const params = new URLSearchParams(cleanQuery(query)).toString();
    return apiRequest.get(`/admin/majors?${params}`);
  },
  getById: (id: string): Promise<Major> => apiRequest.get(`/admin/majors/${id}`),
  create: (data: Partial<Major>): Promise<Major> => apiRequest.post('/admin/majors', data),
  update: (id: string, data: Partial<Major>): Promise<Major> =>
    apiRequest.put(`/admin/majors/${id}`, data),
  remove: (id: string): Promise<void> => apiRequest.delete(`/admin/majors/${id}`),
  byFaculty: (facultyId: string): Promise<Major[]> =>
    apiRequest.get(`/majors/by-faculty/${facultyId}`)
};

export const classService = {
  list: (query: any = {}): Promise<any> => {
    const params = new URLSearchParams(cleanQuery(query)).toString();
    return apiRequest.get(`/admin/classes?${params}`);
  },
  getById: (id: string): Promise<ClassRoom> => apiRequest.get(`/admin/classes/${id}`),
  create: (data: Partial<ClassRoom>): Promise<ClassRoom> => apiRequest.post('/admin/classes', data),
  update: (id: string, data: Partial<ClassRoom>): Promise<ClassRoom> =>
    apiRequest.put(`/admin/classes/${id}`, data),
  remove: (id: string): Promise<void> => apiRequest.delete(`/admin/classes/${id}`)
};
