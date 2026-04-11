import { api } from './api';

export const evaluationService = {
  // === Estudiante: Evaluaciones y Resoluciones ===

  getSummary: async (courseId: number, evaluationRefId: string) => {
    return api.get(`/api/v1/courses/${courseId}/evaluations/${evaluationRefId}/summary`);
  },

  getAttempts: async (courseId: number, evaluationRefId: string) => {
    return api.get(`/api/v1/courses/${courseId}/evaluations/${evaluationRefId}/attempts`);
  },

  startAttempt: async (data: { courseId: number; evaluationRefId: string }) => {
    return api.post('/api/v1/attempts/start', data);
  },

  getQuestions: async (attemptId: string) => {
    return api.get(`/api/v1/attempts/${attemptId}/questions`);
  },

  submitAttempt: async (attemptId: string, answers: { questionId: string; selectedOptionId: string }[]) => {
    return api.post(`/api/v1/attempts/${attemptId}/submit`, { answers });
  },

  getReview: async (attemptId: string) => {
    return api.get(`/api/v1/attempts/${attemptId}/review`);
  },

  // === Admin: Constructor de Evaluaciones ===

  createMetadata: async (courseId: number, moduleId: string, data: any) => {
    return api.post(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations`, data);
  },

  updateMetadata: async (courseId: number, moduleId: string, evaluationRefId: string, data: any) => {
    return api.put(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations/${evaluationRefId}/metadata`, data);
  },

  getForEdit: async (courseId: number, moduleId: string, evaluationRefId: string) => {
    return api.get(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations/${evaluationRefId}`);
  },

  deleteEvaluation: async (courseId: number, moduleId: string, evaluationRefId: string) => {
    return api.delete(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations/${evaluationRefId}`);
  },

  replaceQuestions: async (courseId: number, moduleId: string, evaluationRefId: string, data: any[]) => {
    return api.put(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations/${evaluationRefId}/questions`, { questions: data });
  },

  // === Novedad: Guardado dinamico individual de preguntas ===
  appendTrueFalseQuestion: async (courseId: number, moduleId: string, evaluationRefId: string, data: any) => {
    return api.post(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations/${evaluationRefId}/questions/true-false`, { question: data });
  },

  appendSingleChoiceQuestion: async (courseId: number, moduleId: string, evaluationRefId: string, data: any) => {
    return api.post(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations/${evaluationRefId}/questions/single-choice`, { question: data });
  },

  updateTrueFalseQuestion: async (courseId: number, moduleId: string, evaluationRefId: string, questionId: string, data: any) => {
    return api.patch(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations/${evaluationRefId}/questions/${questionId}/true-false`, { question: data });
  },

  updateSingleChoiceQuestion: async (courseId: number, moduleId: string, evaluationRefId: string, questionId: string, data: any) => {
    return api.patch(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations/${evaluationRefId}/questions/${questionId}/single-choice`, { question: data });
  },

  deleteQuestion: async (courseId: number, moduleId: string, evaluationRefId: string, questionId: string) => {
    return api.delete(`/api/v1/admin/courses/${courseId}/modules/${moduleId}/evaluations/${evaluationRefId}/questions/${questionId}`);
  }
};
