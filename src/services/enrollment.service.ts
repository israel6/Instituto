import { api } from './api';

export const enrollmentService = {
  create: async (appUserId: number, courseId: number) => {
    return api.post('/api/v1/enrollments', { appUserId, courseId });
  },

  getAll: async (params?: { appUserId?: number; courseId?: number; status?: string; page?: number; size?: number }) => {
    return api.get('/api/v1/enrollments', { params });
  },

  updateStatus: async (enrollmentId: number, status: 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'DROPPED') => {
    return api.patch(`/api/v1/enrollments/${enrollmentId}/status`, { status });
  },

  delete: async (enrollmentId: number | string) => {
    return api.delete(`/api/v1/enrollments/${enrollmentId}`);
  },

  completeLesson: async (enrollmentId: number, lessonId: string) => {
    return api.post(`/api/v1/enrollments/${enrollmentId}/lessons/${lessonId}/complete`);
  },

  getProgress: async (enrollmentId: number) => {
    return api.get(`/api/v1/enrollments/${enrollmentId}/progress`);
  }
};

