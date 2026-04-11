import { api } from './api';

type LessonResourceUploadMetadata = {
  title: string;
  type: 'VIDEO' | 'DOCUMENT' | 'LINK' | 'AUDIO' | 'IMAGE' | 'OTHER';
};

export const courseService = {
  // === Catálogo Público / Dashboard ===
  getCatalog: async (page = 0, size = 10, sortBy = 'id', direction = 'DESC') => {
    return api.get('/api/v1/courses/catalog', { params: { page, size, sortBy, direction } });
  },

  getCourseById: async (id: string | number) => {
    return api.get(`/api/v1/courses/${id}`);
  },

  getModulesOverview: async (id: string | number) => {
    return api.get(`/api/v1/courses/${id}/modules/learning-overview`);
  },

  getLearningContent: async (id: string | number) => {
    return api.get(`/api/v1/courses/${id}/learning-content`);
  },

  getLearningContentWithChecks: async (id: string | number) => {
    return api.get(`/api/v1/courses/${id}/learning-content-with-checks`);
  },

  // === Gestión de Cursos (Admin) ===
  getAllCourses: async (page = 0, size = 10, sortBy = 'id', direction = 'DESC') => {
    return api.get('/api/v1/courses', { params: { page, size, sortBy, direction } });
  },

  createCourseMetadata: async (data: { title: string; description: string }) => {
    return api.post('/api/v1/course-metadata', data);
  },

  createCourse: async (data: any) => {
    return api.post('/api/v1/courses', data);
  },

  updateCourseInfo: async (courseId: number, data: any) => {
    return api.put(`/api/v1/courses/${courseId}/general-info`, data);
  },

  deleteCourse: async (id: string | number) => {
    return api.delete(`/api/v1/courses/${id}`);
  },

  updateCourseStatus: async (courseId: number, status: 'PRIVATE' | 'PUBLIC') => {
    return api.patch(`/api/v1/courses/${courseId}/status`, { status });
  },

  // === Metadatos del Curso ===
  getCourseMetadata: async (metadataId: number) => {
    return api.get(`/api/v1/course-metadata/${metadataId}`);
  },

  updateCourseMetadata: async (metadataId: number, data: { title: string; description: string }) => {
    return api.put(`/api/v1/course-metadata/${metadataId}`, data);
  },

  uploadCourseImage: async (metadataId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.patch(`/api/v1/course-metadata/${metadataId}/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  // === Módulos y Lecciones (Constructor) ===
  createModule: async (courseId: number, data: { title: string; orderIndex: number }) => {
    return api.post(`/api/v1/courses/${courseId}/modules`, data);
  },

  updateModuleMetadata: async (courseId: number, moduleId: string, data: { title: string; orderIndex: number }) => {
    return api.put(`/api/v1/courses/${courseId}/modules/${moduleId}`, data);
  },

  deleteModule: async (courseId: number, moduleId: string) => {
    return api.delete(`/api/v1/courses/${courseId}/modules/${moduleId}`);
  },

  addModuleLessons: async (courseId: number, moduleId: string, lessons: any[]) => {
    return api.post(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons`, { lessons });
  },

  updateModuleLessonsContent: async (courseId: number, moduleId: string, lessons: any[]) => {
    return api.put(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons`, { lessons });
  },

  deleteModuleLesson: async (courseId: number, moduleId: string, lessonId: string) => {
    return api.delete(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`);
  },

  getLessonResources: async (courseId: number, moduleId: string, lessonId: string) => {
    return api.get(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/resources`);
  },

  uploadLessonResourceFile: async (
    courseId: number,
    moduleId: string,
    lessonId: string,
    metadata: any,
    file?: File
  ) => {
    const formData = new FormData();
    if (file) {
      formData.append('files', file);
    }
    formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));

    return api.post(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/resources`, formData, {
      headers: {
        'Content-Type': undefined
      }
    });
  },

  updateLessonResourceFile: async (
    courseId: number,
    moduleId: string,
    lessonId: string,
    resourceId: string,
    metadata: any,
    file?: File
  ) => {
    const formData = new FormData();
    if (file) {
      formData.append('files', file);
    }
    formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));

    return api.patch(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/resources/${resourceId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },

  getLessonContent: async (courseId: number, moduleId: string, lessonId: string) => {
    return api.get(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/content`);
  },

  deleteLessonResource: async (courseId: number, moduleId: string, lessonId: string, resourceId: string) => {
    return api.delete(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/resources/${resourceId}`);
  },

  // === Utilidades y Metadata Adicional ===
  getPeriods: async () => {
    // Por simplicidad para el formulario
    return api.get('/api/v1/distribution/periods');
  },

  getPeriodsByCourse: async (courseId: number) => {
    return api.get('/api/v1/distribution/periods', { params: { courseId } });
  },

  linkCourseToPeriod: async (periodId: number, courseId: number) => {
    return api.post(`/api/v1/distribution/periods/${periodId}/courses/${courseId}`);
  },

  // === Estudiantes / Progress ===
  completeLesson: async (enrollmentId: number | string, lessonId: string | number) => {
    return api.post(`/api/v1/enrollments/${enrollmentId}/lessons/${lessonId}/complete`);
  },

  getEnrollmentProgress: async (enrollmentId: number | string) => {
    return api.get(`/api/v1/enrollments/${enrollmentId}/progress`);
  }
};
