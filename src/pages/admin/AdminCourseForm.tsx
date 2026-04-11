import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Trash2, Save, ArrowLeft, ExternalLink, Upload, ImageIcon, X } from 'lucide-react';
import { courseService } from '../../services/course.service';
import { enrollmentService } from '../../services/enrollment.service';
import { evaluationService } from '../../services/evaluation.service';
import { certificateService } from '../../services/certificate.service';
import { api as axios } from '../../services/api'; // temporal fallback for endpoints not yet in service
import './Admin.css';

interface Lesson {
  id: string;
  title: string;
  contentUrl: string;
  type: 'VIDEO' | 'DOCUMENT' | 'LINK' | 'AUDIO' | 'IMAGE' | 'OTHER';
  requiresCheck: boolean;
  resourceId?: string;
  orderIndex?: number;
}

interface LessonResource {
  id?: string;
  title: string;
  url: string;
  type?: string;
  contentType?: string;
}

type LessonResourceUploadType = 'VIDEO' | 'DOCUMENT' | 'LINK' | 'AUDIO' | 'IMAGE' | 'OTHER';

interface QuestionOption {
  id?: string;
  text: string;
  isCorrect: boolean;
}

interface Question {
  id: string;
  type: 'multiple' | 'boolean';
  text: string;
  options: QuestionOption[];
}

interface Evaluation {
  id: string;
  title: string;
  infoText: string;
  attempts: number;
  timeLimitMinutes: number;
  deadline: string;
  allowComeback: boolean;
  questions: Question[];
}

interface Module {
  id: string;
  title: string;
  isRequiredModule: boolean;
  lessons: Lesson[];
  evaluation?: Evaluation; // Evaluación opcional por módulo
  orderIndex?: number;
}

interface StudentRef {
  id: string;
  names: string;
  progress: string;
  enrolledDate: string;
  status: 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'DROPPED';
}

interface CourseDetails {
  whatYouWillLearn: string[];
  includedMaterials: string[];
  requirements: string[];
  targetAudience: string[];
}

interface CourseAttributes {
  contentHours: number;
  hasCertificate: boolean;
  lifetimeAccess: boolean;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  guaranteeDays: number;
  lastUpdated?: string;
}

interface Course {
  id: string;
  title: string;
  description: string;
  estimatedDuration: string;
  price: number;
  studentsLimit: number;
  supportedLanguages: string[];
  courseDetails: CourseDetails;
  attributes: CourseAttributes;
  missingInfo: string;
  modules: Module[];
  metadataId?: number;
  imageUrl?: string;
}

export default function AdminCourseForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'general' | 'modules' | 'evaluations' | 'students' | 'periods'>('general');
  // Nuevo estado para controlar si tenemos abierto un modal/vista dedicada para edición de preguntas de una evaluación en específico
  const [editingQuestionsFor, setEditingQuestionsFor] = useState<{ moduleId: string, title: string } | null>(null);
  const [questionPage, setQuestionPage] = useState(1);
  const QUESTIONS_PER_PAGE = 5;

  // Nuevo estado para controlar si tenemos abierto un modal para edicin de lecciones de un mdulo especfico
  const [editingLessonsFor, setEditingLessonsFor] = useState<{ moduleId: string, title: string } | null>(null);

  // Mock initial state for demo
  const [course, setCourse] = useState<Course>({
    id: id === 'new' ? '' : (id || ''),
    title: '',
    description: '',
    estimatedDuration: '4 semanas',
    price: 0,
    studentsLimit: 100,
    supportedLanguages: ['ES'],
    courseDetails: {
      whatYouWillLearn: [],
      includedMaterials: [],
      requirements: [],
      targetAudience: []
    },
    attributes: {
      contentHours: 10,
      hasCertificate: true,
      lifetimeAccess: true,
      level: 'BEGINNER',
      guaranteeDays: 30
    },
    missingInfo: '',
    modules: [],
    metadataId: undefined
  });

  const [isLoading, setIsLoading] = useState(false);
  const [metadataId, setMetadataId] = useState<number | null>(null);
  const [periodId, setPeriodId] = useState<number | null>(null);
  const [availablePeriods, setAvailablePeriods] = useState<any[]>([]);
  const [savingEvaluationByModule, setSavingEvaluationByModule] = useState<Record<string, boolean>>({});
  const [evaluationMessageByModule, setEvaluationMessageByModule] = useState<Record<string, { type: 'success' | 'error'; text: string }>>({});
  const [savingModuleById, setSavingModuleById] = useState<Record<string, boolean>>({});
  const [moduleMessageById, setModuleMessageById] = useState<Record<string, { type: 'success' | 'error'; text: string }>>({});
  const [loadedEvaluationQuestionsByModule, setLoadedEvaluationQuestionsByModule] = useState<Set<string>>(new Set());
  const questionAutosaveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [isSavingGeneralInfo, setIsSavingGeneralInfo] = useState(false);
  const [generalInfoMessage, setGeneralInfoMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lessonResourcesByLessonId, setLessonResourcesByLessonId] = useState<Record<string, LessonResource[]>>({});
  const [lessonContentByLessonId, setLessonContentByLessonId] = useState<Record<string, string>>({});
  const [loadingLessonDetailsByLessonId, setLoadingLessonDetailsByLessonId] = useState<Record<string, boolean>>({});
  const [lessonMessageByLessonId, setLessonMessageByLessonId] = useState<Record<string, { type: 'success' | 'error'; text: string }>>({});
  const [uploadingLessonResourceByLessonId, setUploadingLessonResourceByLessonId] = useState<Record<string, boolean>>({});
  const [selectedLessonFileByLessonId, setSelectedLessonFileByLessonId] = useState<Record<string, File | null>>({});
  const [resourceTitleByLessonId, setResourceTitleByLessonId] = useState<Record<string, string>>({});
  const [resourceTypeByLessonId, setResourceTypeByLessonId] = useState<Record<string, LessonResourceUploadType>>({});

  // === Estado para imagen del curso ===
  const [courseImageFile, setCourseImageFile] = useState<File | null>(null);
  const [courseImagePreview, setCourseImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageMessage, setImageMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const courseImageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Cargar periodos reales disponibles
    courseService.getPeriods()
      .then(res => {
        const data = res.data?.data || res.data || [];
        // Extract array from wrapped response if needed
        const periodsList = Array.isArray(data) ? data : (data.content || []);
        setAvailablePeriods(periodsList);
      })
      .catch(err => console.error('Error fetching periods', err));
  }, []);

  // Estado para pestaña de estudiantes/periodos
  const [students, setStudents] = useState<StudentRef[]>([]);
  const [coursePeriods, setCoursePeriods] = useState<any[]>([]);

  const normalizeLevel = (rawLevel: any): 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' => {
    if (rawLevel === 'INTERMEDIATE' || rawLevel === 'ADVANCED' || rawLevel === 'BEGINNER') return rawLevel;
    if (rawLevel === 'Intermedio') return 'INTERMEDIATE';
    if (rawLevel === 'Avanzado') return 'ADVANCED';
    return 'BEGINNER';
  };

  const parseQuestions = (questions: any[]) => {
    return (questions || []).map((q: any) => {
      const isTF = q.type === 'TRUE_FALSE' || q.type === 'boolean';
      let parsedOptions: QuestionOption[] = [];

      if (isTF) {
        const isTrueCorrect = q.correctAnswer === true || q.correctAnswer === 'Verdadero' || q.correctAnswer === 'true';
        parsedOptions = [
          { text: 'Verdadero', isCorrect: isTrueCorrect },
          { text: 'Falso', isCorrect: !isTrueCorrect }
        ];
      } else if (Array.isArray(q.options) && q.options.length > 0) {
        parsedOptions = q.options.map((o: any) => ({
          id: typeof o === 'object' ? o.id : undefined,
          text: typeof o === 'string' ? o : (o.text || ''),
          isCorrect:
            o.isCorrect === true ||
            o.isCorrect === 'true' ||
            (typeof q.correctAnswer === 'string' && q.correctAnswer === (typeof o === 'string' ? o : o.text))
        }));
      }

      let hasCorrect = false;
      parsedOptions.forEach(o => {
        if (o.isCorrect) {
          if (hasCorrect) o.isCorrect = false;
          hasCorrect = true;
        }
      });

      return {
        id: q.id || Date.now().toString(),
        type: isTF ? 'boolean' : 'multiple',
        text: q.text || '',
        options: parsedOptions
      } as Question;
    });
  };

  useEffect(() => {
    return () => {
      Object.values(questionAutosaveTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  const hydrateEvaluationForModule = async (moduleId: string) => {
    if (!id || id === 'new') return;
    const mod = course.modules.find(m => m.id === moduleId);
    const evalRefId = mod?.evaluation?.id;
    if (!mod || !evalRefId || evalRefId.startsWith('new_')) return;

    try {
      const res = await evaluationService.getForEdit(Number(id), moduleId, evalRefId);
      const data = res.data?.data || res.data || {};
      const ev = data.evaluation || data;
      if (!ev) return;

      setCourse(prev => ({
        ...prev,
        modules: prev.modules.map(m => {
          if (m.id !== moduleId || !m.evaluation) return m;
          return {
            ...m,
            evaluation: {
              ...m.evaluation,
              id: ev.id || m.evaluation.id,
              title: ev.title || m.evaluation.title,
              attempts: ev.maxAttempts || m.evaluation.attempts,
              timeLimitMinutes: ev.timeLimitMinutes || m.evaluation.timeLimitMinutes,
              allowComeback: !!ev.questionsComeback,
              questions: parseQuestions(ev.questions)
            }
          };
        })
      }));
      setLoadedEvaluationQuestionsByModule(prev => {
        const next = new Set(prev);
        next.add(moduleId);
        return next;
      });
    } catch (error) {
      console.error('Error cargando evaluación para edición', error);
    }
  };

  const fetchCourseData = () => {
    if (id && id !== 'new') {
      setLoadedEvaluationQuestionsByModule(new Set());
      setIsLoading(true);
      courseService.getCourseById(id)
        .then(async (res) => { // Agregar async
          const data = res.data?.data || res.data;
          let metaId = data.courseMetadata?.id || data.metadataId || data.courseMetadataId || data.metadata_id || null;

          // Si el backend lo devuelve envuelto o con otra estructura:
          if (!metaId && typeof data.metadata === 'object') {
            metaId = data.metadata.id;
          } else if (!metaId && data.metadataId === undefined && typeof data.metadata === 'number') {
            metaId = data.metadata;
          }

          console.log("Course API Response details:", {
            dataKeys: Object.keys(data),
            metaIdExtraido: metaId
          });

          setMetadataId(metaId);
          setPeriodId(data.period?.id || data.periodId || null);

          let title = '';
          let description = '';

          // 1. OBTENER LA METADATA DEL CURSO SI EXISTE EL ID
          if (metaId) {
            try {
              const metaRes = await courseService.getCourseMetadata(metaId);
              const metaData = metaRes.data?.data || metaRes.data;
              title = metaData.title || '';
              description = metaData.description || '';
              // Cargar la imagen del curso si existe
              if (metaData.imageUrl || metaData.image_url || metaData.image) {
                const imgUrl = metaData.imageUrl || metaData.image_url || metaData.image;
                setCourseImagePreview(imgUrl);
              }
              console.log("Fetched actual metadata:", { title, description });
            } catch (error) {
              console.error('Error fetching course metadata', error);
              // Fallback por si la request falla
              title = data.title || data.courseMetadata?.title || '';
              description = data.description || data.courseMetadata?.description || '';
            }
          } else {
            title = data.title || data.courseMetadata?.title || '';
            description = data.description || data.courseMetadata?.description || '';
            console.log("No metaId found, fallback to course direct fields:", { title, description });
          }

          setCourse(prev => ({
            ...prev,
            id: data.id?.toString() || id,
            title: title,
            description: description,
            estimatedDuration: data.estimatedDuration || '',
            price: data.price || 0,
            studentsLimit: data.studentsLimit || 100,
            supportedLanguages: data.supportedLanguages || ['ES'],
            courseDetails: data.courseDetails || prev.courseDetails,
            attributes: data.attributes
              ? {
                ...prev.attributes,
                ...data.attributes,
                level: normalizeLevel(data.attributes.level)
              }
              : prev.attributes,
            metadataId: metaId || prev.metadataId
          }));
          return courseService.getLearningContent(id);
        })
        .then(res => {
          const rawData = res.data?.data || res.data || {};
          let modDataArray: any[] = [];
          if (Array.isArray(rawData)) {
            modDataArray = rawData;
          } else if (Array.isArray(rawData.modules)) {
            modDataArray = rawData.modules;
          } else if (Array.isArray(rawData.content)) {
            modDataArray = rawData.content;
          }

          const loadedModules = modDataArray.map((m: any, mIdx: number) => ({
            id: m.id || m.moduleId || Date.now().toString(),
            title: m.title || '',
            orderIndex: m.orderIndex || mIdx + 1,
            isRequiredModule: m.isRequiredModule || false,
            lessons: (m.lessons || []).map((l: any, lIdx: number) => ({
              id: l.id || l.lessonId || Date.now().toString(),
              title: l.title || '',
              orderIndex: l.orderIndex || lIdx + 1,
              contentUrl: l.contentUrl || (l.resources && l.resources[0]?.url) || '',
              type: l.type || (l.resources && l.resources[0]?.type) || 'VIDEO',
              requiresCheck: l.requiresCheck || false,
              resourceId: (l.resources && l.resources[0]) ? l.resources[0].id : undefined
            })),
            evaluation: (m.evaluations && m.evaluations.length > 0) ? {
              id: m.evaluations[0].refId || m.evaluations[0].id || Date.now().toString(),
              title: m.evaluations[0].title || '',
              infoText: m.evaluations[0].description || m.evaluations[0].infoText || '',
              attempts: m.evaluations[0].maxAttempts || m.evaluations[0].attempts || 1,
              timeLimitMinutes: m.evaluations[0].timeLimitMinutes || 60,
              deadline: m.evaluations[0].deadline || '',
              allowComeback: !!m.evaluations[0].questionsComeback || !!m.evaluations[0].allowComeback,
              questions: []
            } : (m.evaluation ? {
              id: m.evaluation.refId || m.evaluation.id || Date.now().toString(),
              title: m.evaluation.title || '',
              infoText: m.evaluation.description || m.evaluation.infoText || '',
              attempts: m.evaluation.maxAttempts || m.evaluation.attempts || 1,
              timeLimitMinutes: m.evaluation.timeLimitMinutes || 60,
              deadline: m.evaluation.deadline || '',
              allowComeback: !!m.evaluation.questionsComeback || !!m.evaluation.allowComeback,
              questions: []
            } : undefined)
          }));
          setCourse(prev => ({ ...prev, modules: loadedModules }));
        })
        .catch(err => console.error('Error fetching course', err))
        .finally(() => setIsLoading(false));

      // Cargar Estudiantes (Enrollments)
      enrollmentService.getAll({ courseId: Number(id), size: 50 })
        .then(res => {
          const content = res.data?.data?.content || res.data?.data || [];
          setStudents(content.map((e: any) => ({
            id: e.id.toString(),
            names: e.userFullName || `Usuario #${e.appUserId}`,
            progress: `${e.progress || 0}%`,
            enrolledDate: e.enrolledAt ? e.enrolledAt.split('T')[0] : 'N/A',
            status: e.status || 'ACTIVE'
          })));
        })
        .catch(err => console.warn('Error fetching enrollments', err));
    }
  };

  useEffect(() => {
    fetchCourseData();
  }, [id]);

  // Para actualizar los periodos reales del curso
  useEffect(() => {
    if (id && id !== 'new' && availablePeriods.length > 0) {
      courseService.getPeriodsByCourse(Number(id))
        .then(res => {
          const data = res.data?.data || res.data || [];
          const linkedPeriods = Array.isArray(data) ? data : (data.content || []);
          const linkedIds = linkedPeriods.map((p: any) => p.id);

          if (linkedIds.length > 0) {
            const firstLinkedId = linkedIds[0] ?? null;
            if (firstLinkedId !== null) {
              setPeriodId(prev => prev ?? firstLinkedId);
            }
          }

          setCoursePeriods(availablePeriods.map(ap => ({
            ...ap,
            isLinked: linkedIds.includes(ap.id) || ap.id === periodId
          })));
        })
        .catch(err => console.error("Error fetching linked periods", err));
    } else if (id === 'new') {
      setCoursePeriods(availablePeriods.map(ap => ({ ...ap, isLinked: ap.id === periodId })));
    }
  }, [id, availablePeriods, periodId]);

  const updateStudentStatus = async (studentId: string, newStatus: StudentRef['status']) => {
    try {
      await enrollmentService.updateStatus(studentId, newStatus as any);
      setStudents(students.map(s => s.id === studentId ? { ...s, status: newStatus } : s));
    } catch (error) {
      alert('Error al actualizar el estado de la matrícula en el servidor.');
      console.error(error);
    }
  };

  const removeStudent = async (studentId: string) => {
    if (window.confirm('¿Está seguro de eliminar la matrícula de este estudiante?')) {
      try {
        await enrollmentService.delete(studentId);
        setStudents(students.filter(s => s.id !== studentId));
      } catch (error) {
        alert('Error al eliminar la matrícula en el servidor.');
        console.error(error);
      }
    }
  };

  const handleManualEnroll = async () => {
    const studentUserId = window.prompt('Ingrese el ID del USUARIO para matricularlo manualmente en este curso:', '');
    if (studentUserId && id && id !== 'new') {
      try {
        await enrollmentService.create(parseInt(studentUserId), parseInt(id));
        alert('Estudiante matriculado exitosamente. Recargue la página para ver los cambios.');
      } catch (error) {
        alert('Error al matricular estudiante. Verifique el ID.');
        console.error(error);
      }
    }
  };

  const downloadCertificate = (studentId: string) => {
    window.open(`http://localhost:8080/api/v1/certificates/enrollments/${studentId}/download`, '_blank');
  };

  const addModule = () => {
    setCourse({
      ...course,
      modules: [...course.modules, { id: `new_${Date.now()}`, title: '', isRequiredModule: false, lessons: [] }]
    });
  };

  const updateModule = (moduleId: string, field: keyof Module, value: any) => {
    setCourse({
      ...course,
      modules: course.modules.map(m => m.id === moduleId ? { ...m, [field]: value } : m)
    });
  };

  const removeModule = async (moduleId: string) => {
    if (window.confirm('¿Está seguro de eliminar este módulo?')) {
      if (id && id !== 'new' && !moduleId.startsWith('new_')) {
        try {
          setIsLoading(true);
          await courseService.deleteModule(Number(id), moduleId);
        } catch (e) {
          console.error('Error deleting module', e);
          alert('Error al eliminar el módulo en el servidor.');
          setIsLoading(false);
          return;
        } finally {
          setIsLoading(false);
        }
      }
      setCourse({
        ...course,
        modules: course.modules.filter(m => m.id !== moduleId)
      });
    }
  };

  const addLesson = (moduleId: string) => {
    setCourse({
      ...course,
      modules: course.modules.map(m => {
        if (m.id === moduleId) {
          return {
            ...m,
            lessons: [...m.lessons, { id: `new_${Date.now()}`, title: '', contentUrl: '', type: 'LINK', requiresCheck: true }]
          };
        }
        return m;
      })
    });
  };

  const updateLesson = (moduleId: string, lessonId: string, field: keyof Lesson, value: any) => {
    setCourse({
      ...course,
      modules: course.modules.map(m => {
        if (m.id === moduleId) {
          return {
            ...m,
            lessons: m.lessons.map(l => l.id === lessonId ? { ...l, [field]: value } : l)
          };
        }
        return m;
      })
    });
  };

  const removeLesson = async (moduleId: string, lessonId: string) => {
    if (window.confirm('¿Está seguro de eliminar esta lección?')) {
      if (id && id !== 'new' && !moduleId.startsWith('new_') && !lessonId.startsWith('new_')) {
        try {
          setIsLoading(true);
          await courseService.deleteModuleLesson(Number(id), moduleId, lessonId);
        } catch (e) {
          console.error('Error deleting lesson', e);
          alert('Error al eliminar la lección en el servidor.');
          setIsLoading(false);
          return;
        } finally {
          setIsLoading(false);
        }
      }
      setCourse({
        ...course,
        modules: course.modules.map(m => {
          if (m.id === moduleId) {
            return {
              ...m,
              lessons: m.lessons.filter(l => l.id !== lessonId)
            };
          }
          return m;
        })
      });
    }
  };

  const hydrateLessonDetails = async (moduleId: string, lessonId: string) => {
    if (!id || id === 'new' || moduleId.startsWith('new_') || lessonId.startsWith('new_')) {
      setLessonMessageByLessonId(prev => ({
        ...prev,
        [lessonId]: { type: 'error', text: 'Guarde primero el curso/módulo/lección para consultar recursos del backend.' }
      }));
      return;
    }

    setLoadingLessonDetailsByLessonId(prev => ({ ...prev, [lessonId]: true }));
    setLessonMessageByLessonId(prev => {
      const next = { ...prev };
      delete next[lessonId];
      return next;
    });

    try {
      const [resourcesRes, contentRes] = await Promise.all([
        courseService.getLessonResources(Number(id), moduleId, lessonId),
        courseService.getLessonContent(Number(id), moduleId, lessonId)
      ]);

      const resourcesRaw = resourcesRes.data?.data || resourcesRes.data || [];
      const resourcesArray = Array.isArray(resourcesRaw)
        ? resourcesRaw
        : (Array.isArray(resourcesRaw.resources) ? resourcesRaw.resources : []);

      const parsedResources: LessonResource[] = resourcesArray.map((r: any) => ({
        id: r.id,
        title: r.title || '',
        url: r.url || '',
        type: r.type,
        contentType: r.contentType
      }));

      const contentRaw = contentRes.data?.data || contentRes.data || {};
      const contentString = typeof contentRaw === 'string'
        ? contentRaw
        : (contentRaw.content || contentRaw.url || '');

      setLessonResourcesByLessonId(prev => ({ ...prev, [lessonId]: parsedResources }));
      setLessonContentByLessonId(prev => ({ ...prev, [lessonId]: contentString }));
      setLessonMessageByLessonId(prev => ({
        ...prev,
        [lessonId]: { type: 'success', text: 'Recursos y contenido cargados correctamente.' }
      }));
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'No se pudo cargar el detalle de la lección.';
      setLessonMessageByLessonId(prev => ({ ...prev, [lessonId]: { type: 'error', text: msg } }));
    } finally {
      setLoadingLessonDetailsByLessonId(prev => ({ ...prev, [lessonId]: false }));
    }
  };

  const removeLessonResource = async (moduleId: string, lessonId: string, resourceId: string) => {
    if (!id || id === 'new' || moduleId.startsWith('new_') || lessonId.startsWith('new_')) {
      return;
    }

    try {
      await courseService.deleteLessonResource(Number(id), moduleId, lessonId, resourceId);
      setLessonResourcesByLessonId(prev => ({
        ...prev,
        [lessonId]: (prev[lessonId] || []).filter(r => r.id !== resourceId)
      }));
      setLessonMessageByLessonId(prev => ({
        ...prev,
        [lessonId]: { type: 'success', text: 'Recurso eliminado correctamente.' }
      }));
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'No se pudo eliminar el recurso.';
      setLessonMessageByLessonId(prev => ({ ...prev, [lessonId]: { type: 'error', text: msg } }));
    }
  };

  const inferResourceTypeFromFile = (file: File): LessonResourceUploadType => {
    const mime = (file.type || '').toLowerCase();
    if (mime.startsWith('image/')) return 'IMAGE';
    if (mime.startsWith('audio/')) return 'AUDIO';
    if (mime.startsWith('video/')) return 'VIDEO';
    if (mime.includes('pdf') || mime.includes('word') || mime.includes('excel') || mime.includes('powerpoint') || mime.includes('text')) return 'DOCUMENT';
    return 'OTHER';
  };

  const saveLessonResourceUrl = async (moduleId: string, lessonId: string) => {
    if (!id || id === 'new' || moduleId.startsWith('new_') || lessonId.startsWith('new_')) {
      setLessonMessageByLessonId(prev => ({
        ...prev,
        [lessonId]: { type: 'error', text: 'Para guardar el recurso por separado, guarde el módulo entero primero.' }
      }));
      return;
    }

    const mod = course.modules.find(m => m.id === moduleId);
    const lesson = mod?.lessons.find(l => l.id === lessonId);
    if (!lesson) return;

    if (!lesson.contentUrl || lesson.contentUrl.trim() === '') {
      setLessonMessageByLessonId(prev => ({
        ...prev,
        [lessonId]: { type: 'error', text: 'Ingrese una URL de contenido para guardar.' }
      }));
      return;
    }

    setUploadingLessonResourceByLessonId(prev => ({ ...prev, [lessonId]: true }));
    try {
      const metadata = {
        title: lesson.title || 'Recurso',
        type: lesson.type || 'VIDEO',
        url: lesson.contentUrl
      };

      let resourceIdToUse = lesson.resourceId;
      if (!resourceIdToUse) {
        // Attempt to find it just in case
        const existingResources = lessonResourcesByLessonId[lessonId];
        if (existingResources && existingResources.length > 0) {
          resourceIdToUse = existingResources[0].id;
        }
      }

      if (resourceIdToUse) {
        await courseService.updateLessonResourceFile(Number(id), moduleId, lessonId, resourceIdToUse, metadata);
      } else {
        await courseService.uploadLessonResourceFile(Number(id), moduleId, lessonId, metadata);
      }

      setLessonMessageByLessonId(prev => ({
        ...prev,
        [lessonId]: { type: 'success', text: 'URL adherida al recurso correctamente.' }
      }));
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'No se pudo guardar la URL del recurso.';
      setLessonMessageByLessonId(prev => ({ ...prev, [lessonId]: { type: 'error', text: msg } }));
    } finally {
      setUploadingLessonResourceByLessonId(prev => ({ ...prev, [lessonId]: false }));
    }
  };

  const handleSaveSingleModule = async (moduleId: string) => {
    if (!id || id === 'new') {
      setModuleMessageById(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'Guarde el curso primero para guardar módulos.' } }));
      return;
    }

    const mod = course.modules.find(m => m.id === moduleId);
    if (!mod) {
      setModuleMessageById(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'No se encontró el módulo seleccionado.' } }));
      return;
    }

    setSavingModuleById(prev => ({ ...prev, [moduleId]: true }));
    setModuleMessageById(prev => {
      const next = { ...prev };
      delete next[moduleId];
      return next;
    });

    try {
      const courseId = Number(id);
      const orderIndex = mod.orderIndex || Math.max(1, course.modules.findIndex(m => m.id === moduleId) + 1);
      const isNewModule = moduleId.startsWith('new_');
      let persistedModuleId = moduleId;

      if (isNewModule) {
        const modRes = await courseService.createModule(courseId, {
          title: mod.title,
          orderIndex
        });

        persistedModuleId = typeof modRes.data?.data === 'number' || typeof modRes.data?.data === 'string'
          ? modRes.data.data
          : (modRes.data?.data?.id || modRes.data?.id || moduleId);

        setCourse(prev => ({
          ...prev,
          modules: prev.modules.map(m => m.id === moduleId ? { ...m, id: persistedModuleId } : m)
        }));
      } else {
        await courseService.updateModuleMetadata(courseId, moduleId, {
          title: mod.title,
          orderIndex
        });
      }

      if (mod.lessons && mod.lessons.length > 0) {
        if (isNewModule) {
          const lessonsPayload = mod.lessons.map((l, lIdx) => ({
            title: l.title,
            orderIndex: lIdx + 1,
            requiresCheck: l.requiresCheck,
            resources: [{
              title: l.title,
              url: l.contentUrl,
              type: l.type,
              contentType: 'url'
            }]
          }));
          await courseService.addModuleLessons(courseId, persistedModuleId, lessonsPayload);
        } else {
          const existingLessonsPayload = mod.lessons
            .filter(l => !l.id.startsWith('new_'))
            .map((l, lIdx) => ({
              id: l.id,
              title: l.title,
              orderIndex: l.orderIndex || Math.max(1, lIdx + 1),
              requiresCheck: l.requiresCheck
            }));

          const newLessonsPayload = mod.lessons
            .filter(l => l.id.startsWith('new_'))
            .map((l, lIdx) => ({
              title: l.title,
              orderIndex: l.orderIndex || Math.max(1, lIdx + 1 + existingLessonsPayload.length),
              requiresCheck: l.requiresCheck,
              resources: [{
                title: l.title,
                url: l.contentUrl,
                type: l.type,
                contentType: 'url'
              }]
            }));

          if (existingLessonsPayload.length > 0) {
            await courseService.updateModuleLessonsContent(courseId, persistedModuleId, existingLessonsPayload);

            for (const existingLesson of existingLessonsPayload) {
              const original = mod.lessons.find(l => l.id === existingLesson.id);
              if (original && (original.contentUrl || original.type)) {

                let resourceIdToUse = original.resourceId; // Usamos el resourceId capturado desde el GET original
                const existingResources = lessonResourcesByLessonId[existingLesson.id];

                if (!resourceIdToUse && existingResources && existingResources.length > 0) {
                  resourceIdToUse = existingResources[0].id;
                }

                if (!resourceIdToUse) {
                  try {
                    const res = await courseService.getLessonResources(courseId, persistedModuleId, existingLesson.id);
                    const raw = res.data?.data || res.data || [];
                    const rArr = Array.isArray(raw) ? raw : (Array.isArray(raw.resources) ? raw.resources : []);
                    if (rArr.length > 0) resourceIdToUse = rArr[0].id;
                    setLessonResourcesByLessonId(prev => ({ ...prev, [existingLesson.id]: rArr }));
                  } catch (e) {
                    console.error("Error fetching resource before update", e);
                  }
                }

                const metadata = {
                  title: original.title,
                  type: original.type || 'VIDEO',
                  url: original.contentUrl || ''
                };

                try {
                  if (resourceIdToUse) {
                    await courseService.updateLessonResourceFile(courseId, persistedModuleId, existingLesson.id, resourceIdToUse, metadata);
                  } else {
                    await courseService.uploadLessonResourceFile(courseId, persistedModuleId, existingLesson.id, metadata);
                  }
                } catch (err) {
                  console.error('Error saving resource for lesson:', existingLesson.title, err);
                }
              }
            }
          }
          if (newLessonsPayload.length > 0) {
            await courseService.addModuleLessons(courseId, persistedModuleId, newLessonsPayload);
          }
        }
      }

      setModuleMessageById(prev => ({ ...prev, [persistedModuleId]: { type: 'success', text: 'Módulo y lecciones guardados correctamente.' } }));
      if (persistedModuleId !== moduleId) {
        setModuleMessageById(prev => {
          const next = { ...prev };
          if (next[moduleId]) delete next[moduleId];
          return next;
        });
      }

      // Update local state to grab the new IDs generated by backend
      setTimeout(() => {
        fetchCourseData();
      }, 500);

    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'No se pudo guardar el módulo.';
      setModuleMessageById(prev => ({ ...prev, [moduleId]: { type: 'error', text: msg } }));
    } finally {
      setSavingModuleById(prev => ({ ...prev, [moduleId]: false }));
    }
  };

  const addEvaluationToModule = (moduleId: string) => {
    setCourse({
      ...course,
      modules: course.modules.map(m => m.id === moduleId ? { ...m, evaluation: { id: `new_${Date.now()}`, title: '', infoText: '', attempts: 1, timeLimitMinutes: 60, deadline: '', allowComeback: false, questions: [] } } : m)
    });
  };

  const removeEvaluationFromModule = async (moduleId: string) => {
    if (window.confirm('¿Está seguro de eliminar esta evaluación del módulo?')) {
      const mod = course.modules.find(m => m.id === moduleId);
      if (mod?.evaluation && id && id !== 'new') {
        const isNew = !mod.evaluation.id || /^\d+$/.test(mod.evaluation.id) || mod.evaluation.id.startsWith('new_');
        if (!isNew) {
          try {
            setIsLoading(true);
            await evaluationService.deleteEvaluation(Number(id), moduleId, mod.evaluation.id);
          } catch (e) {
            console.error('Error eliminando evaluacion remota', e);
          } finally {
            setIsLoading(false);
          }
        }
      }
      setCourse({
        ...course,
        modules: course.modules.map(m => m.id === moduleId ? { ...m, evaluation: undefined } : m)
      });
    }
  };

  const updateEvaluation = (moduleId: string, field: keyof Evaluation, value: any) => {
    setCourse({
      ...course,
      modules: course.modules.map(m => m.id === moduleId && m.evaluation ? { ...m, evaluation: { ...m.evaluation, [field]: value } } : m)
    });
  };

  const addQuestion = (moduleId: string, type: 'multiple' | 'boolean') => {
    setCourse({
      ...course,
      modules: course.modules.map(m => m.id === moduleId && m.evaluation ? {
        ...m,
        evaluation: {
          ...m.evaluation,
          questions: [...m.evaluation.questions, {
            id: `new_${Date.now()}`,
            type,
            text: '',
            options: type === 'multiple'
              ? [{ text: '', isCorrect: false }, { text: '', isCorrect: false }, { text: '', isCorrect: false }, { text: '', isCorrect: false }]
              : [{ text: 'Verdadero', isCorrect: false }, { text: 'Falso', isCorrect: false }]
          }]
        }
      } : m)
    });
  };

  const removeQuestion = (moduleId: string, questionId: string) => {
    if (window.confirm('¿Está seguro de eliminar esta pregunta?')) {
      const mod = course.modules.find(m => m.id === moduleId);
      const evalRefId = mod?.evaluation?.id;

      if (id && id !== 'new' && evalRefId && !evalRefId.startsWith('new_') && !questionId.startsWith('new_')) {
        evaluationService.deleteQuestion(Number(id), moduleId, evalRefId, questionId)
          .catch(err => console.error("Error al eliminar la pregunta en el servidor", err));
      }

      setCourse({
        ...course,
        modules: course.modules.map(m => m.id === moduleId && m.evaluation ? {
          ...m,
          evaluation: {
            ...m.evaluation,
            questions: m.evaluation.questions.filter(q => q.id !== questionId)
          }
        } : m)
      });
    }
  };

  const updateQuestionOption = (moduleId: string, questionId: string, optionIndex: number, newValue: string) => {
    setCourse((prevCourse) => ({
      ...prevCourse,
      modules: prevCourse.modules.map(m => {
        if (m.id === moduleId && m.evaluation) {
          return {
            ...m,
            evaluation: {
              ...m.evaluation,
              questions: m.evaluation.questions.map(q => {
                if (q.id === questionId) {
                  const newOptions = [...q.options];
                  newOptions[optionIndex] = { ...newOptions[optionIndex], text: newValue };
                  return { ...q, options: newOptions };
                }
                return q;
              })
            }
          };
        }
        return m;
      })
    }));
  };

  const updateQuestionOptionCorrect = (moduleId: string, questionId: string, optionIndex: number) => {
    setCourse((prevCourse) => ({
      ...prevCourse,
      modules: prevCourse.modules.map(m => {
        if (m.id === moduleId && m.evaluation) {
          return {
            ...m,
            evaluation: {
              ...m.evaluation,
              questions: m.evaluation.questions.map(q => {
                if (q.id === questionId) {
                  const newOptions = q.options.map((o, i) => ({
                    ...o,
                    isCorrect: i === optionIndex
                  }));
                  return { ...q, options: newOptions };
                }
                return q;
              })
            }
          };
        }
        return m;
      })
    }));
  };

  const addQuestionOption = (moduleId: string, questionId: string) => {
    setCourse((prevCourse) => ({
      ...prevCourse,
      modules: prevCourse.modules.map(m => {
        if (m.id === moduleId && m.evaluation) {
          return {
            ...m,
            evaluation: {
              ...m.evaluation,
              questions: m.evaluation.questions.map(q => {
                if (q.id === questionId && q.options.length < 10) {
                  return { ...q, options: [...q.options, { text: '', isCorrect: false }] };
                }
                return q;
              })
            }
          };
        }
        return m;
      })
    }));
  };

  const removeQuestionOption = (moduleId: string, questionId: string, optionIndex: number) => {
    setCourse((prevCourse) => ({
      ...prevCourse,
      modules: prevCourse.modules.map(m => {
        if (m.id === moduleId && m.evaluation) {
          return {
            ...m,
            evaluation: {
              ...m.evaluation,
              questions: m.evaluation.questions.map(q => {
                if (q.id === questionId && q.options.length > 2) {
                  const newOptions = q.options.filter((_, i) => i !== optionIndex);
                  return { ...q, options: newOptions };
                }
                return q;
              })
            }
          };
        }
        return m;
      })
    }));
  };

  const persistQuestionUpdate = async (moduleId: string, question: Question) => {
    if (id === 'new') return;
    const mod = course.modules.find(m => m.id === moduleId);
    if (!mod || !mod.evaluation || mod.id.startsWith('new_') || mod.evaluation.id.startsWith('new_')) return;

    try {
      const isNewQ = question.id.startsWith('new_');
      const baseQ: any = {
        type: question.type === 'multiple' ? 'SINGLE_CHOICE' : 'TRUE_FALSE',
        text: question.text,
        points: 1
      };

      if (question.type === 'multiple') {
        baseQ.options = question.options.filter(o => o.text.trim() !== '').map(o => ({
          id: o.id,
          text: o.text,
          isCorrect: o.isCorrect
        }));
        baseQ.correctAnswer = null;
      } else {
        baseQ.options = [];
        const cOpt = question.options.find(o => o.isCorrect);
        baseQ.correctAnswer = cOpt ? cOpt.text === 'Verdadero' : false;
      }

      if (isNewQ) {
        let resp;
        if (question.type === 'multiple') {
          resp = await evaluationService.appendSingleChoiceQuestion(Number(id), mod.id, mod.evaluation.id, baseQ);
        } else {
          resp = await evaluationService.appendTrueFalseQuestion(Number(id), mod.id, mod.evaluation.id, baseQ);
        }

        const respData = resp?.data?.data || resp?.data || {};
        const returnedQuestion = respData.question || respData;
        const persistedQuestionId = returnedQuestion?.id || returnedQuestion?.questionId || null;
        const returnedOptions = Array.isArray(returnedQuestion?.options) ? returnedQuestion.options : [];

        if (persistedQuestionId) {
          setCourse(prev => ({
            ...prev,
            modules: prev.modules.map(m => {
              if (m.id !== moduleId || !m.evaluation) return m;
              return {
                ...m,
                evaluation: {
                  ...m.evaluation,
                  questions: m.evaluation.questions.map(q => {
                    if (q.id !== question.id) return q;

                    if (!returnedOptions.length) {
                      return { ...q, id: persistedQuestionId };
                    }

                    const nextOptions = q.options.map((o, idx) => ({
                      ...o,
                      id: returnedOptions[idx]?.id || o.id
                    }));

                    return { ...q, id: persistedQuestionId, options: nextOptions };
                  })
                }
              };
            })
          }));
        }
      } else {
        baseQ.id = question.id;
        if (question.type === 'multiple') {
          await evaluationService.updateSingleChoiceQuestion(Number(id), mod.id, mod.evaluation.id, question.id, baseQ);
        } else {
          await evaluationService.updateTrueFalseQuestion(Number(id), mod.id, mod.evaluation.id, question.id, baseQ);
        }
      }
    } catch (e) {
      console.error('Error auto-guardando pregunta', e);
    }
  };

  const syncQuestionUpdate = (moduleId: string, question: Question) => {
    const debounceKey = `${moduleId}::${question.id}`;
    const existingTimer = questionAutosaveTimersRef.current[debounceKey];
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    questionAutosaveTimersRef.current[debounceKey] = setTimeout(() => {
      persistQuestionUpdate(moduleId, question).finally(() => {
        delete questionAutosaveTimersRef.current[debounceKey];
      });
    }, 600);
  };

  const updateQuestion = (moduleId: string, questionId: string, field: keyof Question, value: any) => {
    let updatedQuestion: Question | undefined;
    setCourse((prevCourse) => {
      const newModules = prevCourse.modules.map(m => {
        if (m.id === moduleId && m.evaluation) {
          const newQuestions = m.evaluation.questions.map(q => {
            if (q.id === questionId) {
              updatedQuestion = { ...q, [field]: value };
              return updatedQuestion;
            }
            return q;
          });
          return { ...m, evaluation: { ...m.evaluation, questions: newQuestions } };
        }
        return m;
      });
      return { ...prevCourse, modules: newModules };
    });

    // Guardado debounced opcional o manual se recomienda aquí si no hay un botón explícito
  };

  const upsertEvaluationMetadata = async (moduleId: string): Promise<string | null> => {
    if (!id || id === 'new') return null;

    const mod = course.modules.find(m => m.id === moduleId);
    if (!mod || !mod.evaluation || mod.id.startsWith('new_')) return null;

    const evalMetaPayload = {
      title: mod.evaluation.title || 'Evaluación',
      type: 'TEST',
      maxGrade: 10,
      passingScore: 7,
      timeLimitMinutes: mod.evaluation.timeLimitMinutes || 60,
      maxAttempts: mod.evaluation.attempts || 1,
      questionsComeback: mod.evaluation.allowComeback || false
    };

    const isNewEval = !mod.evaluation.id || /^\d+$/.test(mod.evaluation.id) || mod.evaluation.id.startsWith('new_');
    if (isNewEval) {
      const evalRes = await evaluationService.createMetadata(Number(id), moduleId, evalMetaPayload);
      const evalData = evalRes.data?.data || evalRes.data;
      const evalRefId = typeof evalData === 'string' ? evalData : (evalData?.refId || evalData?.evaluationRefId || evalData?.id);

      if (evalRefId) {
        setCourse(prev => ({
          ...prev,
          modules: prev.modules.map(m => m.id === moduleId && m.evaluation ? { ...m, evaluation: { ...m.evaluation, id: evalRefId } } : m)
        }));
      }
      return evalRefId || null;
    }

    await evaluationService.updateMetadata(Number(id), moduleId, mod.evaluation.id, evalMetaPayload);
    return mod.evaluation.id;
  };

  const handleSaveSingleEvaluation = async (moduleId: string) => {
    if (!id || id === 'new') {
      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'Guarde el curso primero para guardar evaluaciones.' } }));
      return;
    }

    const mod = course.modules.find(m => m.id === moduleId);
    if (!mod || !mod.evaluation) {
      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'No hay evaluación para guardar en este módulo.' } }));
      return;
    }

    if (mod.id.startsWith('new_')) {
      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'Primero guarde el curso para persistir el módulo.' } }));
      return;
    }

    setSavingEvaluationByModule(prev => ({ ...prev, [moduleId]: true }));
    setEvaluationMessageByModule(prev => {
      const next = { ...prev };
      delete next[moduleId];
      return next;
    });

    try {
      const evalRefId = await upsertEvaluationMetadata(moduleId);
      if (!evalRefId) {
        setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'No se pudo guardar metadata de la evaluación.' } }));
        return;
      }

      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'success', text: 'Metadatos guardados (sin tocar preguntas).' } }));
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'No se pudo guardar la evaluación.';
      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: msg } }));
    } finally {
      setSavingEvaluationByModule(prev => ({ ...prev, [moduleId]: false }));
    }
  };

  const handleConsolidateSingleEvaluation = async (moduleId: string) => {
    if (!loadedEvaluationQuestionsByModule.has(moduleId)) {
      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'Primero cargue las preguntas de esta evaluación para consolidar.' } }));
      return;
    }

    if (!id || id === 'new') {
      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'Guarde el curso primero para consolidar.' } }));
      return;
    }

    const mod = course.modules.find(m => m.id === moduleId);
    if (!mod || !mod.evaluation) {
      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'No hay evaluación para consolidar.' } }));
      return;
    }

    setSavingEvaluationByModule(prev => ({ ...prev, [moduleId]: true }));
    try {
      const evalRefId = await upsertEvaluationMetadata(moduleId);
      if (!evalRefId) {
        setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: 'No se pudo preparar metadata para consolidar.' } }));
        return;
      }

      const questionsPayload = mod.evaluation.questions.map(q => {
        const isNewQ = q.id.startsWith('new_');
        const baseQ: any = {
          type: q.type === 'multiple' ? 'SINGLE_CHOICE' : 'TRUE_FALSE',
          text: q.text,
          points: 1
        };
        if (!isNewQ) baseQ.id = q.id;

        if (q.type === 'multiple') {
          baseQ.options = q.options.filter(o => o.text.trim() !== '').map(o => ({
            id: o.id,
            text: o.text,
            isCorrect: o.isCorrect
          }));
          baseQ.correctAnswer = null;
        } else {
          baseQ.options = [];
          const correctOpt = q.options.find(o => o.isCorrect);
          baseQ.correctAnswer = correctOpt ? correctOpt.text === 'Verdadero' : false;
        }
        return baseQ;
      });

      await evaluationService.replaceQuestions(Number(id), moduleId, evalRefId, questionsPayload);
      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'success', text: 'Evaluación consolidada (preguntas reemplazadas).' } }));
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'No se pudo consolidar la evaluación.';
      setEvaluationMessageByModule(prev => ({ ...prev, [moduleId]: { type: 'error', text: msg } }));
    } finally {
      setSavingEvaluationByModule(prev => ({ ...prev, [moduleId]: false }));
    }
  };

  const handleSaveGeneralInfo = async () => {
    setIsSavingGeneralInfo(true);
    setGeneralInfoMessage(null);

    try {
      let finalMetaId = metadataId || course.metadataId || null;

      if (id === 'new') {
        const metaRes = await courseService.createCourseMetadata({
          title: course.title,
          description: course.description
        });
        finalMetaId = typeof metaRes.data?.data === 'number' || typeof metaRes.data?.data === 'string'
          ? metaRes.data.data
          : (metaRes.data?.data?.id || metaRes.data?.id);

        if (!finalMetaId) {
          throw new Error('No se pudo crear metadata del curso.');
        }

        setMetadataId(finalMetaId);

        const createRes = await courseService.createCourse({
          metadataId: finalMetaId,
          estimatedDuration: course.estimatedDuration || '1 mes',
          price: Number(course.price) || 0,
          studentsLimit: course.studentsLimit || 0,
          courseDetails: {
            whatYouWillLearn: course.courseDetails?.whatYouWillLearn || [],
            includedMaterials: course.courseDetails?.includedMaterials || [],
            requirements: course.courseDetails?.requirements || [],
            targetAudience: course.courseDetails?.targetAudience || []
          },
          attributes: {
            contentHours: course.attributes?.contentHours || 10,
            hasCertificate: course.attributes?.hasCertificate || false,
            lifetimeAccess: course.attributes?.lifetimeAccess || false,
            level: course.attributes?.level || 'BEGINNER',
            guaranteeDays: course.attributes?.guaranteeDays || 0,
            lastUpdated: course.attributes?.lastUpdated
              ? new Date(course.attributes.lastUpdated).toISOString()
              : new Date().toISOString()
          },
          supportedLanguages: (course.supportedLanguages && course.supportedLanguages.length > 0) ? course.supportedLanguages : ['ES'],
          periodId: periodId || availablePeriods[0]?.id || 1
        });

        const newCourseId = typeof createRes.data?.data === 'number' || typeof createRes.data?.data === 'string'
          ? createRes.data.data
          : (createRes.data?.data?.id || createRes.data?.id);

        setGeneralInfoMessage({ type: 'success', text: 'Información general creada correctamente.' });
        if (newCourseId) {
          navigate(`/admin/courses/${newCourseId}`);
        }
        return;
      }

      if (finalMetaId) {
        await courseService.updateCourseMetadata(finalMetaId, {
          title: course.title,
          description: course.description
        });
      } else {
        const metaRes = await courseService.createCourseMetadata({
          title: course.title,
          description: course.description
        });
        finalMetaId = typeof metaRes.data?.data === 'number' || typeof metaRes.data?.data === 'string'
          ? metaRes.data.data
          : (metaRes.data?.data?.id || metaRes.data?.id);
        setMetadataId(finalMetaId);
      }

      const payload = {
        metadataId: finalMetaId,
        estimatedDuration: course.estimatedDuration || '1 mes',
        price: Number(course.price) || 0,
        studentsLimit: course.studentsLimit || 0,
        courseDetails: {
          whatYouWillLearn: course.courseDetails?.whatYouWillLearn || [],
          includedMaterials: course.courseDetails?.includedMaterials || [],
          requirements: course.courseDetails?.requirements || [],
          targetAudience: course.courseDetails?.targetAudience || []
        },
        attributes: {
          contentHours: course.attributes?.contentHours || 10,
          hasCertificate: course.attributes?.hasCertificate || false,
          lifetimeAccess: course.attributes?.lifetimeAccess || false,
          level: course.attributes?.level || 'BEGINNER',
          guaranteeDays: course.attributes?.guaranteeDays || 0,
          lastUpdated: course.attributes?.lastUpdated
            ? new Date(course.attributes.lastUpdated).toISOString()
            : new Date().toISOString()
        },
        supportedLanguages: (course.supportedLanguages && course.supportedLanguages.length > 0) ? course.supportedLanguages : ['ES'],
        periodId: periodId || availablePeriods[0]?.id || 1
      };

      await courseService.updateCourseInfo(Number(id), payload);
      setGeneralInfoMessage({ type: 'success', text: 'Información general actualizada correctamente.' });
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'No se pudo guardar la información general.';
      setGeneralInfoMessage({ type: 'error', text: msg });
    } finally {
      setIsSavingGeneralInfo(false);
    }
  };

  // === Image Upload Handlers ===
  const handleCourseImageSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setImageMessage({ type: 'error', text: 'Solo se permiten archivos de imagen (JPG, PNG, WebP, etc.).' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageMessage({ type: 'error', text: 'La imagen no puede superar 5MB.' });
      return;
    }
    setCourseImageFile(file);
    setCourseImagePreview(URL.createObjectURL(file));
    setImageMessage(null);
  };

  const handleUploadCourseImage = async () => {
    const effectiveMetaId = metadataId || course.metadataId;
    if (!effectiveMetaId) {
      setImageMessage({ type: 'error', text: 'Primero guarde la información general del curso para obtener un ID de metadata.' });
      return;
    }
    if (!courseImageFile) {
      setImageMessage({ type: 'error', text: 'Seleccione una imagen primero.' });
      return;
    }

    setIsUploadingImage(true);
    setImageMessage(null);
    try {
      const res = await courseService.uploadCourseImage(effectiveMetaId, courseImageFile);
      const data = res.data?.data || res.data;
      // Si el backend devuelve la URL de la imagen guardada
      if (data?.imageUrl || data?.image_url || data?.image) {
        setCourseImagePreview(data.imageUrl || data.image_url || data.image);
      }
      setCourseImageFile(null);
      setImageMessage({ type: 'success', text: 'Imagen del curso subida correctamente.' });
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'No se pudo subir la imagen.';
      setImageMessage({ type: 'error', text: msg });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleRemoveCourseImage = () => {
    setCourseImageFile(null);
    setCourseImagePreview(null);
    setImageMessage(null);
    if (courseImageInputRef.current) courseImageInputRef.current.value = '';
  };

  const handleSave = async () => {
    try {
      setIsLoading(true);
      if (activeTab === 'evaluations') {
        alert('En Evaluaciones use los botones por módulo: Guardar metadatos o Consolidar preguntas.');
        return;
      }

      if (id === 'new') {
        const metaRes = await courseService.createCourseMetadata({
          title: course.title,
          description: course.description
        });
        // Extraer correctamente el ID ya que el backend retorna directamente el número en 'data' (ej. { data: 25 })
        const newMetadataId = typeof metaRes.data?.data === 'number' || typeof metaRes.data?.data === 'string'
          ? metaRes.data.data
          : (metaRes.data?.data?.id || metaRes.data?.id);

        const createRes = await courseService.createCourse({
          metadataId: newMetadataId,
          estimatedDuration: course.estimatedDuration,
          price: Number(course.price) || 0,
          studentsLimit: course.studentsLimit,
          courseDetails: {
            whatYouWillLearn: course.courseDetails?.whatYouWillLearn || [],
            includedMaterials: course.courseDetails?.includedMaterials || [],
            requirements: course.courseDetails?.requirements || [],
            targetAudience: course.courseDetails?.targetAudience || []
          },
          attributes: {
            contentHours: course.attributes?.contentHours || 10,
            hasCertificate: course.attributes?.hasCertificate || false,
            lifetimeAccess: course.attributes?.lifetimeAccess || false,
            level: course.attributes?.level || "BEGINNER",
            guaranteeDays: course.attributes?.guaranteeDays || 0,
            lastUpdated: new Date().toISOString()
          },
          supportedLanguages: (course.supportedLanguages && course.supportedLanguages.length > 0) ? course.supportedLanguages : ["ES"],
          periodId: periodId || availablePeriods[0]?.id || 1
        });

        const newCourseId = typeof createRes.data?.data === 'number' || typeof createRes.data?.data === 'string'
          ? createRes.data.data
          : (createRes.data?.data?.id || createRes.data?.id);

        // Create modules and lessons
        for (let i = 0; i < course.modules.length; i++) {
          const mod = course.modules[i];
          const modRes = await courseService.createModule(newCourseId, {
            title: mod.title,
            orderIndex: i + 1
          });
          const newModId = typeof modRes.data?.data === 'number' || typeof modRes.data?.data === 'string'
            ? modRes.data.data
            : (modRes.data?.data?.id || modRes.data?.id);

          if (mod.lessons.length > 0 && newModId) {
            const lessonsPayload = {
              lessons: mod.lessons.map((l, lIdx) => ({
                title: l.title,
                orderIndex: lIdx + 1,
                requiresCheck: l.requiresCheck,
                resources: [{
                  title: l.title,
                  url: l.contentUrl,
                  type: l.type,
                  contentType: 'url'
                }]
              }))
            };
            await courseService.addModuleLessons(newCourseId, newModId, lessonsPayload.lessons);
          }

          // Guardar Evauación si existe
          if (mod.evaluation) {
            const evalMetaPayload = {
              title: mod.evaluation.title || 'Evaluación',
              type: "TEST",
              maxGrade: 10,
              passingScore: 7,
              timeLimitMinutes: mod.evaluation.timeLimitMinutes || 60,
              maxAttempts: mod.evaluation.attempts || 1,
              questionsComeback: mod.evaluation.allowComeback || false
            };

            try {
              const evalRes = await evaluationService.createMetadata(newCourseId, newModId, evalMetaPayload);
              const evalData = evalRes.data?.data || evalRes.data;
              const evalRefId = typeof evalData === 'string' ? evalData : (evalData?.refId || evalData?.evaluationRefId || evalData?.id);

              if (evalRefId && mod.evaluation.questions.length > 0) {
                const questionsPayload = mod.evaluation.questions.map(q => {
                  const baseQ: any = {
                    type: q.type === 'multiple' ? 'SINGLE_CHOICE' : 'TRUE_FALSE',
                    text: q.text,
                    points: 1
                  };
                  if (q.type === 'multiple') {
                    baseQ.options = q.options.filter(o => o.text.trim() !== '').map(o => ({
                      id: o.id,
                      text: o.text,
                      isCorrect: o.isCorrect
                    }));
                    baseQ.correctAnswer = null;
                  } else {
                    baseQ.options = [];
                    const cOpt = q.options.find(o => o.isCorrect);
                    baseQ.correctAnswer = cOpt ? cOpt.text === 'Verdadero' : false;
                  }
                  return baseQ;
                });
                await evaluationService.replaceQuestions(newCourseId, newModId, evalRefId, questionsPayload);
              }
            } catch (evalErr: any) {
              console.error("Error guardando evaluación para módulo nuevo", evalErr);
              throw new Error("Error guardando evaluación para el módulo " + (i + 1) + ": " + (evalErr.response?.data?.message || evalErr.message));
            }
          }
        }
        alert('Curso creado exitosamente');
        navigate('/admin/courses');

      } else {
        // Edit existing course
        let finalMetaId = metadataId || course.metadataId;

        // Si tenemos un metadataId válido, lo actualizamos. Si no, creamos uno nuevo.
        if (finalMetaId) {
          try {
            await courseService.updateCourseMetadata(finalMetaId, {
              title: course.title,
              description: course.description
            });
          } catch (e) {
            console.warn('Error updating metadata, might not exist, creating new one instead', e);
            // Fallback en caso de que tengamos un ID pero ese ID ya no exista en la DB (por ejemplo si fue eliminado manualmente y da 404 al hacer PUT)
            try {
              const metaRes = await courseService.createCourseMetadata({
                title: course.title,
                description: course.description
              });
              finalMetaId = typeof metaRes.data?.data === 'number' || typeof metaRes.data?.data === 'string'
                ? metaRes.data.data
                : (metaRes.data?.data?.id || metaRes.data?.id);
              setMetadataId(finalMetaId);
            } catch (postErr) {
              console.error('Error creando metadata de recuperación', postErr);
            }
          }
        } else {
          // Si por alguna razón un curso viejo no tenía metadata enlazada
          try {
            const metaRes = await courseService.createCourseMetadata({
              title: course.title,
              description: course.description
            });
            finalMetaId = typeof metaRes.data?.data === 'number' || typeof metaRes.data?.data === 'string'
              ? metaRes.data.data
              : (metaRes.data?.data?.id || metaRes.data?.id);
            setMetadataId(finalMetaId); // Guardarlo en estado
          } catch (e) {
            console.error('Error creando nueva metadata durante edicion', e);
          }
        }

        try {
          // ACTUALIZAR CURSO EXISTENTE

          // 1. Actualizar General Info
          const payload = {
            metadataId: finalMetaId, // Usar el metadata extraido o creado (sin fallback a 1)
            estimatedDuration: course.estimatedDuration || "1 mes",
            price: Number(course.price) || 0,
            studentsLimit: course.studentsLimit || 0,
            courseDetails: {
              whatYouWillLearn: course.courseDetails?.whatYouWillLearn || [],
              includedMaterials: course.courseDetails?.includedMaterials || [],
              requirements: course.courseDetails?.requirements || [],
              targetAudience: course.courseDetails?.targetAudience || []
            },
            attributes: {
              contentHours: course.attributes?.contentHours || 10,
              hasCertificate: course.attributes?.hasCertificate || false,
              lifetimeAccess: course.attributes?.lifetimeAccess || false,
              level: course.attributes?.level || "BEGINNER",
              guaranteeDays: course.attributes?.guaranteeDays || 0,
              lastUpdated: course.attributes?.lastUpdated ? new Date(course.attributes.lastUpdated).toISOString() : new Date().toISOString()
            },
            supportedLanguages: (course.supportedLanguages && course.supportedLanguages.length > 0) ? course.supportedLanguages : ["ES"],
            periodId: periodId || availablePeriods[0]?.id || 1
          };

          await axios.put(`/api/v1/courses/${id}/general-info`, payload);

          const shouldSyncLearningContent = activeTab === 'modules' || activeTab === 'evaluations';
          if (!shouldSyncLearningContent) {
            alert('Información general actualizada exitosamente.');
            navigate('/admin/courses');
            return;
          }

          // 2. Sincronizar Módulos y Lecciones
          for (let i = 0; i < course.modules.length; i++) {
            const mod = course.modules[i];
            let currentModId = mod.id;

            // Guardar o Actualizar el Metadata del Módulo
            if (mod.id.startsWith('new_')) {
              const modRes = await courseService.createModule(Number(id), {
                title: mod.title,
                orderIndex: i + 1
              });
              currentModId = typeof modRes.data?.data === 'number' || typeof modRes.data?.data === 'string'
                ? modRes.data.data
                : (modRes.data?.data?.id || modRes.data?.id || mod.id);
            } else {
              await courseService.updateModuleMetadata(Number(id), currentModId, {
                title: mod.title,
                orderIndex: i + 1
              });
            }

            // Guardar o Actualizar Lecciones en lote (PUT reemplaza o actualiza dependiendo del backend)
            if (mod.lessons && mod.lessons.length > 0) {
              const lessonsPayload = {
                lessons: mod.lessons.map((l, lIdx) => ({
                  title: l.title,
                  orderIndex: lIdx + 1,
                  requiresCheck: l.requiresCheck,
                  resources: [{
                    title: l.title,
                    url: l.contentUrl,
                    type: l.type,
                    contentType: 'url'
                  }]
                }))
              };

              if (mod.id.startsWith('new_')) {
                await courseService.addModuleLessons(Number(id), currentModId, lessonsPayload.lessons);
              } else {
                await courseService.updateModuleLessonsContent(Number(id), currentModId, lessonsPayload.lessons);
              }
            }
            // Eliminado el envio de arrays vacios para lecciones ya que ocasiona error 400 NotEmpty en el backend

            // Sincronizar Evaluación
            if (mod.evaluation) {
              const evalMetaPayload = {
                title: mod.evaluation.title || 'Evaluación',
                type: "TEST",
                maxGrade: 10,
                passingScore: 7,
                timeLimitMinutes: mod.evaluation.timeLimitMinutes || 60,
                maxAttempts: mod.evaluation.attempts || 1,
                questionsComeback: mod.evaluation.allowComeback || false
              };

              let evalRefId: string | null = null;
              const isNewEval = !mod.evaluation.id || /^\d+$/.test(mod.evaluation.id) || mod.evaluation.id.startsWith('new_');

              try {
                if (isNewEval) {
                  const evalRes = await evaluationService.createMetadata(Number(id), currentModId, evalMetaPayload);
                  const evalData = evalRes.data?.data || evalRes.data;
                  evalRefId = typeof evalData === 'string' ? evalData : (evalData?.refId || evalData?.evaluationRefId || evalData?.id);
                } else {
                  evalRefId = mod.evaluation.id;
                  await evaluationService.updateMetadata(Number(id), currentModId, evalRefId, evalMetaPayload);
                }

                if (evalRefId && loadedEvaluationQuestionsByModule.has(mod.id)) {
                  const questionsPayload = mod.evaluation.questions.map(q => {
                    const isNewQ = q.id.startsWith('new_');
                    const baseQ: any = {
                      type: q.type === 'multiple' ? 'SINGLE_CHOICE' : 'TRUE_FALSE',
                      text: q.text,
                      points: 1
                    };
                    if (!isNewQ) baseQ.id = q.id;

                    if (q.type === 'multiple') {
                      baseQ.options = q.options.filter(o => o.text.trim() !== '').map(o => ({
                        id: o.id,
                        text: o.text,
                        isCorrect: o.isCorrect
                      }));
                      baseQ.correctAnswer = null;
                    } else {
                      baseQ.options = [];
                      const correctOpt = q.options.find(o => o.isCorrect);
                      baseQ.correctAnswer = correctOpt ? correctOpt.text === 'Verdadero' : false;
                    }
                    return baseQ;
                  });
                  await evaluationService.replaceQuestions(Number(id), currentModId, evalRefId, questionsPayload);
                }
              } catch (evaluationErr: any) {
                console.error("Error sincronizando evaluación para módulo", currentModId, evaluationErr);
                throw new Error("Error sincronizando evaluación para el módulo " + (i + 1) + ": " + (evaluationErr.response?.data?.message || evaluationErr.message));
              }
            }
          }

          alert('Curso actualizado exitosamente (Información general, Módulos y Lecciones)');
          navigate('/admin/courses');

        } catch (e: any) {
          console.error("Detalle del error al actualizar general-info o modulos:", e.response?.data);
          throw new Error('Error en el backend o guardando modulos. ' + (e.response?.data?.message || e.message));
        }
      }
    } catch (err) {
      console.error(err);
      alert('Error guardando el curso');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="admin-container admin-course-form">
      <div className="admin-header">
        <button className="btn-icon" onClick={() => navigate('/admin/courses')}><ArrowLeft /> Volver</button>
        <h2>{id === 'new' ? 'Crear Nuevo Curso' : 'Editar Curso'}</h2>
        <button type="button" style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} onClick={handleSave}>Guardar Oculto</button>
      </div>

      <div className="admin-tabs">
        <button type="button" className={`tab-btn ${activeTab === 'general' ? 'active' : ''}`} onClick={() => setActiveTab('general')}>1. Información General</button>
        <button type="button" className={`tab-btn ${activeTab === 'modules' ? 'active' : ''}`} onClick={() => setActiveTab('modules')}>2. Módulos y Lecciones</button>
        <button type="button" className={`tab-btn ${activeTab === 'evaluations' ? 'active' : ''}`} onClick={() => setActiveTab('evaluations')}>3. Evaluaciones</button>
        <button type="button" className={`tab-btn ${activeTab === 'students' ? 'active' : ''}`} onClick={() => setActiveTab('students')}>4. Estudiantes</button>
        <button type="button" className={`tab-btn ${activeTab === 'periods' ? 'active' : ''}`} onClick={() => setActiveTab('periods')} style={{ display: 'none' }}>5. Periodos Académicos</button>
      </div>

      <form className="admin-form" onSubmit={e => e.preventDefault()}>

        {activeTab === 'general' && (
          <div className="tab-content fade-in">
            <div className="form-group">
              <label>Título del Curso</label>
              <input type="text" value={course.title} onChange={e => setCourse({ ...course, title: e.target.value })} placeholder="Ej: Introducción al Derecho" required />
            </div>
            <div className="form-group">
              <label>Descripción</label>
              <textarea value={course.description} onChange={e => setCourse({ ...course, description: e.target.value })} rows={3}></textarea>
            </div>

            {/* === Imagen del Curso === */}
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ImageIcon size={16} /> Imagen del Curso
              </label>
              <div
                style={{
                  display: 'flex',
                  gap: '1.5rem',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap'
                }}
              >
                {/* Preview */}
                <div
                  style={{
                    width: '220px',
                    height: '140px',
                    borderRadius: '12px',
                    border: courseImagePreview ? '2px solid var(--color-primary, #4f46e5)' : '2px dashed #cbd5e1',
                    background: courseImagePreview ? 'transparent' : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    flexShrink: 0
                  }}
                >
                  {courseImagePreview ? (
                    <>
                      <img
                        src={courseImagePreview}
                        alt="Preview del curso"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <button
                        type="button"
                        onClick={handleRemoveCourseImage}
                        style={{
                          position: 'absolute',
                          top: '6px',
                          right: '6px',
                          background: 'rgba(0,0,0,0.6)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '50%',
                          width: '24px',
                          height: '24px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 0
                        }}
                        title="Quitar imagen"
                      >
                        <X size={14} />
                      </button>
                    </>
                  ) : (
                    <div style={{ textAlign: 'center', color: '#94a3b8' }}>
                      <ImageIcon size={32} />
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem' }}>Sin imagen</p>
                    </div>
                  )}
                </div>

                {/* Upload Area */}
                <div style={{ flex: 1, minWidth: '240px' }}>
                  <div
                    onDragOver={e => { e.preventDefault(); e.currentTarget.style.borderColor = '#4f46e5'; }}
                    onDragLeave={e => { e.currentTarget.style.borderColor = '#cbd5e1'; }}
                    onDrop={e => {
                      e.preventDefault();
                      e.currentTarget.style.borderColor = '#cbd5e1';
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleCourseImageSelect(file);
                    }}
                    onClick={() => courseImageInputRef.current?.click()}
                    style={{
                      border: '2px dashed #cbd5e1',
                      borderRadius: '12px',
                      padding: '1.25rem',
                      textAlign: 'center',
                      cursor: 'pointer',
                      background: '#fafbfc',
                      transition: 'border-color 0.2s, background 0.2s'
                    }}
                  >
                    <Upload size={24} style={{ color: '#64748b', marginBottom: '0.5rem' }} />
                    <p style={{ margin: 0, fontSize: '0.875rem', color: '#475569', fontWeight: 500 }}>
                      Arrastra una imagen aquí o <span style={{ color: '#4f46e5', textDecoration: 'underline' }}>selecciona un archivo</span>
                    </p>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
                      JPG, PNG o WebP • Máximo 5MB
                    </p>
                  </div>
                  <input
                    ref={courseImageInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) handleCourseImageSelect(file);
                    }}
                  />

                  {courseImageFile && (
                    <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontSize: '0.85rem', color: '#334155' }}>
                        📎 {courseImageFile.name} ({(courseImageFile.size / 1024).toFixed(0)} KB)
                      </span>
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={isUploadingImage}
                        onClick={handleUploadCourseImage}
                        style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
                      >
                        <Upload size={14} /> {isUploadingImage ? 'Subiendo...' : 'Subir Imagen'}
                      </button>
                    </div>
                  )}

                  {imageMessage && (
                    <p style={{
                      marginTop: '0.5rem',
                      fontSize: '0.85rem',
                      color: imageMessage.type === 'success' ? '#15803d' : '#dc2626',
                      fontWeight: 500
                    }}>
                      {imageMessage.type === 'success' ? '✅' : '❌'} {imageMessage.text}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>Periodo (Requerido base)</label>
              <select value={periodId || ''} onChange={e => setPeriodId(Number(e.target.value))} required>
                <option value="" disabled>-- Seleccione Periodo --</option>
                {availablePeriods.map(p => (
                  <option key={p.id} value={p.id}>{p.name} {p.year ? `(${p.year})` : ''}</option>
                ))}
              </select>
            </div>

            <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Duración Estimada</label>
                <input type="text" value={course.estimatedDuration} onChange={e => setCourse({ ...course, estimatedDuration: e.target.value })} placeholder="Ej: 4 semanas" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Precio ($)</label>
                <input type="number" value={course.price} onChange={e => setCourse({ ...course, price: parseFloat(e.target.value) || 0 })} min="0" step="0.01" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Límite de Estudiantes</label>
                <input type="number" value={course.studentsLimit} onChange={e => setCourse({ ...course, studentsLimit: parseInt(e.target.value) || 0 })} min="1" />
              </div>
            </div>

            <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Nivel del Curso</label>
                <select value={course.attributes.level} onChange={e => setCourse({ ...course, attributes: { ...course.attributes, level: e.target.value as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' } })}>
                  <option value="BEGINNER">Principiante</option>
                  <option value="INTERMEDIATE">Intermedio</option>
                  <option value="ADVANCED">Avanzado</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Horas de Contenido</label>
                <input type="number" value={course.attributes.contentHours} onChange={e => setCourse({ ...course, attributes: { ...course.attributes, contentHours: parseInt(e.target.value) || 1 } })} min="1" />
              </div>
            </div>

            <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" id="hasCertificate" checked={course.attributes.hasCertificate} onChange={e => setCourse({ ...course, attributes: { ...course.attributes, hasCertificate: e.target.checked } })} />
                <label htmlFor="hasCertificate" style={{ marginBottom: 0 }}>Incluye Certificado</label>
              </div>
              <div className="form-group" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" id="lifetimeAccess" checked={course.attributes.lifetimeAccess} onChange={e => setCourse({ ...course, attributes: { ...course.attributes, lifetimeAccess: e.target.checked } })} />
                <label htmlFor="lifetimeAccess" style={{ marginBottom: 0 }}>Acceso de por vida</label>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={{ display: 'inline-block', marginRight: '0.5rem' }}>Días de Garantía:</label>
                <input type="number" value={course.attributes.guaranteeDays} onChange={e => setCourse({ ...course, attributes: { ...course.attributes, guaranteeDays: parseInt(e.target.value) || 0 } })} min="0" max="365" style={{ width: '80px' }} />
              </div>
            </div>

            <div className="form-group">
              <label>¿Qué aprenderán? (Separado por comas)</label>
              <input type="text" value={(course.courseDetails.whatYouWillLearn || []).join(', ')} onChange={e => setCourse({ ...course, courseDetails: { ...course.courseDetails, whatYouWillLearn: e.target.value.split(',').map(s => s.trim()) } })} placeholder="Ej: Fundamentos, Práctica..." />
            </div>
            <div className="form-group">
              <label>Requisitos (Separado por comas)</label>
              <input type="text" value={(course.courseDetails.requirements || []).join(', ')} onChange={e => setCourse({ ...course, courseDetails: { ...course.courseDetails, requirements: e.target.value.split(',').map(s => s.trim()) } })} placeholder="Ej: Conocimientos básicos..." />
            </div>

            <div className="form-group">
              <label>Público Objetivo / ¿A quién va dirigido? (Separado por comas)</label>
              <input type="text" value={(course.courseDetails.targetAudience || []).join(', ')} onChange={e => setCourse({ ...course, courseDetails: { ...course.courseDetails, targetAudience: e.target.value.split(',').map(s => s.trim()) } })} placeholder="Ej: Estudiantes, Profesionales..." />
            </div>
            <div className="form-group">
              <label>Materiales Incluidos (Separado por comas)</label>
              <input type="text" value={(course.courseDetails.includedMaterials || []).join(', ')} onChange={e => setCourse({ ...course, courseDetails: { ...course.courseDetails, includedMaterials: e.target.value.split(',').map(s => s.trim()) } })} placeholder="Ej: PDFs, Plantillas, software..." />
            </div>

            <div className="form-group">
              <label>Información / Requisitos Faltantes (Notas Internas)</label>
              <textarea value={course.missingInfo} onChange={e => setCourse({ ...course, missingInfo: e.target.value })} rows={2} placeholder="Escriba cosas que falten agregar o requisitos previos..."></textarea>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn-primary"
                disabled={isSavingGeneralInfo}
                onClick={handleSaveGeneralInfo}
              >
                <Save size={16} /> {isSavingGeneralInfo ? 'Guardando...' : 'Guardar Información General'}
              </button>
              {generalInfoMessage && (
                <span style={{ color: generalInfoMessage.type === 'success' ? '#15803d' : '#dc2626', fontSize: '0.9rem' }}>
                  {generalInfoMessage.text}
                </span>
              )}
            </div>
          </div>
        )}

        {activeTab === 'modules' && (
          <div className="tab-content fade-in">
            <div className="section-header">
              <h3>Módulos y Lecciones</h3>

            </div>

            {course.modules.length === 0 && <p className="empty-state">No hay módulos definidos.</p>}

            {course.modules.map((mod, mIndex) => (
              <div key={mod.id} className="module-card">
                <div className="module-header">
                  <span className="module-number">Módulo {mIndex + 1}</span>
                  <input type="text" value={mod.title} onChange={e => updateModule(mod.id, 'title', e.target.value)} placeholder="Título del módulo" className="module-title-input" />
                  <label className="checkbox-label">
                    <input type="checkbox" checked={mod.isRequiredModule} onChange={e => updateModule(mod.id, 'isRequiredModule', e.target.checked)} />
                    Obligatorio
                  </label>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={!!savingModuleById[mod.id]}
                    onClick={() => handleSaveSingleModule(mod.id)}
                  >
                    <Save size={14} /> {savingModuleById[mod.id] ? 'Guardando...' : 'Guardar'}
                  </button>
                  <button type="button" className="btn-danger-icon" onClick={() => removeModule(mod.id)}><Trash2 size={18} /></button>
                </div>
                {moduleMessageById[mod.id] && (
                  <p style={{ marginTop: '0.75rem', color: moduleMessageById[mod.id].type === 'success' ? '#15803d' : '#dc2626', fontSize: '0.9rem' }}>
                    {moduleMessageById[mod.id].text}
                  </p>
                )}

                {/* Resumen de Lecciones */}
                <div className="module-footer">
                  <div className="module-info">
                    <span className="info-label">Lecciones Añadidas:</span>
                    <span className="status-badge completed">
                      {mod.lessons.length || 0}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setEditingLessonsFor({ moduleId: mod.id, title: mod.title || `Módulo ${mIndex + 1}` })}
                  >
                    <ExternalLink size={16} /> Administrar Lecciones
                  </button>
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary" onClick={addModule}><Plus size={16} /> Agregar Módulo</button>
          </div>
        )}


        {activeTab === 'evaluations' && (
          <div className="tab-content fade-in">
            <div className="section-header">
              <h3>Evaluaciones por Módulo</h3>
            </div>

            {course.modules.length === 0 && <p className="empty-state">Agregue módulos primero para configurar sus evaluaciones.</p>}

            {course.modules.map((mod, mIndex) => (
              <div key={mod.id} className="module-card">
                <div className="module-header" style={{ justifyContent: 'space-between' }}>
                  <span className="module-number">Módulo {mIndex + 1}: {mod.title || 'Sin Título'}</span>
                  {!mod.evaluation ? (
                    <button type="button" className="btn-secondary" onClick={() => addEvaluationToModule(mod.id)}><Plus size={16} /> Añadir Evaluación</button>
                  ) : (
                    <button type="button" className="btn-danger-icon" onClick={() => removeEvaluationFromModule(mod.id)}><Trash2 size={16} /> Quitar Evaluación</button>
                  )}
                </div>

                {mod.evaluation && (
                  <div className="eval-settings-grid">
                    <div className="form-group">
                      <label>Título de la Evaluación</label>
                      <input type="text" value={mod.evaluation.title} onChange={e => updateEvaluation(mod.id, 'title', e.target.value)} placeholder="Ej: Examen del Módulo 1" />
                    </div>
                    <div className="form-group">
                      <label>Texto Informativo</label>
                      <textarea value={mod.evaluation.infoText} onChange={e => updateEvaluation(mod.id, 'infoText', e.target.value)} placeholder="Instrucciones previas..." rows={1}></textarea>
                    </div>
                    <div className="form-group-row">
                      <div className="form-group">
                        <label>Intentos Permitidos</label>
                        <input type="number" min="1" value={mod.evaluation.attempts} onChange={e => updateEvaluation(mod.id, 'attempts', parseInt(e.target.value))} />
                      </div>
                      <div className="form-group">
                        <label>Tiempo Límite (Minutos)</label>
                        <input type="number" min="0" value={mod.evaluation.timeLimitMinutes} onChange={e => updateEvaluation(mod.id, 'timeLimitMinutes', parseInt(e.target.value))} />
                      </div>
                      <div className="form-group">
                        <label>Cierre / Deadline</label>
                        <input type="datetime-local" value={mod.evaluation.deadline} onChange={e => updateEvaluation(mod.id, 'deadline', e.target.value)} />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="checkbox-label">
                        <input type="checkbox" checked={mod.evaluation.allowComeback} onChange={e => updateEvaluation(mod.id, 'allowComeback', e.target.checked)} />
                        Permitir Comeback (Retroceder a preguntas anteriores)
                      </label>
                    </div>

                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <span style={{ fontWeight: 500, color: '#1e293b' }}>Preguntas Configuradas:</span>
                        <span className="status-badge" style={{ marginLeft: '0.5rem', background: '#e0f2fe', color: '#1d4ed8' }}>
                          {mod.evaluation.questions.length || 0}
                        </span>
                        {!loadedEvaluationQuestionsByModule.has(mod.id) && (
                          <span style={{ marginLeft: '0.5rem', color: '#64748b', fontSize: '0.85rem' }}>
                            (carga independiente pendiente)
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={!!savingEvaluationByModule[mod.id]}
                          onClick={() => handleSaveSingleEvaluation(mod.id)}
                        >
                          <Save size={16} /> {savingEvaluationByModule[mod.id] ? 'Guardando...' : 'Guardar metadatos'}
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={!!savingEvaluationByModule[mod.id] || !loadedEvaluationQuestionsByModule.has(mod.id)}
                          onClick={() => handleConsolidateSingleEvaluation(mod.id)}
                          title={!loadedEvaluationQuestionsByModule.has(mod.id) ? 'Abra Administrar Preguntas para cargar y luego consolidar.' : 'Reemplaza el banco de preguntas de esta evaluación.'}
                        >
                          <Save size={16} /> Consolidar preguntas
                        </button>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={async () => {
                            await hydrateEvaluationForModule(mod.id);
                            setEditingQuestionsFor({ moduleId: mod.id, title: mod.evaluation?.title || 'Evaluación' });
                            setQuestionPage(1);
                          }}
                        >
                          <ExternalLink size={16} /> Administrar Preguntas
                        </button>
                      </div>
                    </div>
                    {evaluationMessageByModule[mod.id] && (
                      <p style={{ marginTop: '0.75rem', color: evaluationMessageByModule[mod.id].type === 'success' ? '#15803d' : '#dc2626', fontSize: '0.9rem' }}>
                        {evaluationMessageByModule[mod.id].text}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Vista sobrepuesta dedicada al Constructor de Preguntas para un módulo/evaluación específico */}
        {editingQuestionsFor && (
          <div className="admin-modal-overlay">
            <div className="admin-modal-content admin-question-maker" style={{ maxWidth: '1200px', display: 'flex', flexDirection: 'column' }}>
              <div className="admin-modal-header" style={{ marginBottom: 0, paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#1e293b' }}>Constructor de Preguntas</h2>
                  <p className="subtitle" style={{ margin: '0.25rem 0 0 0' }}>Editando preguntas para: <strong>{editingQuestionsFor.title}</strong></p>
                </div>
                <button type="button" className="btn-secondary" onClick={() => setEditingQuestionsFor(null)}>
                  Cerrar
                </button>
              </div>

              {(() => {
                const mod = course.modules.find(m => m.id === editingQuestionsFor.moduleId);
                if (!mod || !mod.evaluation) return null;

                const totalQuestions = mod.evaluation.questions.length;
                const totalPages = Math.ceil(totalQuestions / QUESTIONS_PER_PAGE) || 1;
                const paginatedQuestions = mod.evaluation.questions.slice(
                  (questionPage - 1) * QUESTIONS_PER_PAGE,
                  questionPage * QUESTIONS_PER_PAGE
                );

                return (
                  <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
                    {/* Sidebar de Navegación Rápida */}
                    <div style={{ width: '250px', background: '#f8fafc', borderRight: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column' }}>
                      <div style={{ padding: '1rem', borderBottom: '1px solid #e2e8f0', fontWeight: 600, color: '#334155', display: 'flex', justifyContent: 'space-between' }}>
                        Navegación
                        <span className="status-badge" style={{ background: '#e0f2fe', color: '#1d4ed8' }}>{totalQuestions}</span>
                      </div>
                      <div style={{ overflowY: 'auto', flex: 1, padding: '0.5rem' }}>
                        {Array.from({ length: totalPages }).map((_, pIndex) => (
                          <div key={pIndex} style={{ marginBottom: '1rem' }}>
                            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', marginBottom: '0.5rem', paddingLeft: '0.5rem' }}>
                              Página {pIndex + 1}
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.25rem' }}>
                              {mod.evaluation!.questions.slice(pIndex * QUESTIONS_PER_PAGE, (pIndex + 1) * QUESTIONS_PER_PAGE).map((_, qIndexOnPage) => {
                                const globalQIndex = (pIndex * QUESTIONS_PER_PAGE) + qIndexOnPage;
                                const isCurrentPage = questionPage === (pIndex + 1);
                                return (
                                  <button
                                    key={globalQIndex}
                                    type="button"
                                    onClick={() => setQuestionPage(pIndex + 1)}
                                    style={{
                                      padding: '0.25rem',
                                      border: isCurrentPage ? '1px solid #2563eb' : '1px solid #cbd5e1',
                                      background: isCurrentPage ? '#eff6ff' : '#ffffff',
                                      color: isCurrentPage ? '#1d4ed8' : '#475569',
                                      borderRadius: '4px',
                                      cursor: 'pointer',
                                      fontSize: '0.85rem'
                                    }}
                                    title={`Ir a Pregunta ${globalQIndex + 1} (Página ${pIndex + 1})`}
                                  >
                                    Q{globalQIndex + 1}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        {totalQuestions === 0 && (
                          <div style={{ padding: '1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem', fontStyle: 'italic' }}>
                            Sin preguntas
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Área Principal de Edición de Preguntas */}
                    <div className="admin-modal-body" style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', maxHeight: 'calc(90vh - 80px)' }}>
                      <div className="lessons-section" style={{ borderLeft: 'none', paddingLeft: 0, marginTop: 0 }}>
                        {totalQuestions === 0 && <span className="empty-state-small" style={{ marginBottom: '2rem' }}>Aún no hay preguntas añadidas a esta evaluación.</span>}

                        {paginatedQuestions.map((q, index) => {
                          const globalIndex = (questionPage - 1) * QUESTIONS_PER_PAGE + index;
                          return (
                            <div key={q.id} className="lesson-card" style={{ background: '#f8fafc', borderLeft: '4px solid #cbd5e1' }}>
                              <div className="lesson-header" style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
                                <span style={{ fontWeight: 600, color: '#475569' }}>
                                  Pregunta {globalIndex + 1} <span style={{ fontWeight: 'normal', fontSize: '0.85em', color: '#64748b' }}>({q.type === 'multiple' ? 'Opción Múltiple' : 'Verdadero o Falso'})</span>
                                </span>
                                <button type="button" className="btn-danger-icon" onClick={() => removeQuestion(mod.id, q.id)}><Trash2 size={16} /></button>
                              </div>
                              <div className="lesson-body" style={{ paddingTop: '0.75rem' }}>
                                <textarea
                                  value={q.text}
                                  onChange={e => updateQuestion(mod.id, q.id, 'text', e.target.value)}
                                  onBlur={e => {
                                    syncQuestionUpdate(mod.id, { ...q, text: e.target.value });
                                  }}
                                  placeholder="Escriba la pregunta aquí..."
                                  rows={2}
                                ></textarea>

                                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                  <span style={{ fontWeight: 500, fontSize: '0.9rem', color: '#334155' }}>Opciones de Respuesta:</span>
                                  {q.options.map((opt, oIndex) => (
                                    <div key={oIndex} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.25rem 0' }}>
                                      {q.type === 'boolean' && (
                                        <input
                                          type="radio"
                                          name={`correct_${q.id}`}
                                          checked={opt.isCorrect}
                                          onChange={() => {
                                            updateQuestionOptionCorrect(mod.id, q.id, oIndex);
                                            const newOptions = q.options.map((o, idx) => ({ ...o, isCorrect: idx === oIndex }));
                                            syncQuestionUpdate(mod.id, { ...q, options: newOptions });
                                          }}
                                          style={{ width: '18px', height: '18px', accentColor: '#2563eb', cursor: 'pointer' }}
                                        />
                                      )}

                                      {q.type === 'multiple' ? (
                                        <>
                                          <span style={{ fontSize: '0.9rem', color: '#64748b', minWidth: '70px' }}>Opción {oIndex + 1}</span>
                                          <input
                                            type="text"
                                            value={opt.text}
                                            onChange={e => updateQuestionOption(mod.id, q.id, oIndex, e.target.value)}
                                            onBlur={e => {
                                              const newOptions = [...q.options];
                                              newOptions[oIndex] = { ...newOptions[oIndex], text: e.target.value };
                                              syncQuestionUpdate(mod.id, { ...q, options: newOptions });
                                            }}
                                            placeholder={`Opción ${oIndex + 1}`}
                                            style={{ flex: 1, padding: '0.5rem', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                          />
                                          {q.options.length > 2 && (
                                            <button type="button" className="btn-danger-icon" onClick={() => {
                                              removeQuestionOption(mod.id, q.id, oIndex);
                                              const newOptions = q.options.filter((_, i) => i !== oIndex);
                                              if (opt.isCorrect && newOptions.length > 0) newOptions[0].isCorrect = true;
                                              syncQuestionUpdate(mod.id, { ...q, options: newOptions });
                                            }}>
                                              <Trash2 size={14} />
                                            </button>
                                          )}
                                        </>
                                      ) : (
                                        <span style={{ flex: 1, padding: '0.5rem', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '4px' }}>{opt.text}</span>
                                      )}
                                    </div>
                                  ))}

                                  {q.type === 'multiple' && (
                                    <div style={{ marginTop: '0.5rem' }}>
                                      <button type="button" className="btn-text" onClick={() => {
                                        addQuestionOption(mod.id, q.id);
                                        syncQuestionUpdate(mod.id, { ...q, options: [...q.options, { text: '', isCorrect: false }] });
                                      }} style={{ justifyContent: 'flex-start', paddingLeft: 0, paddingBottom: '1rem' }}>
                                        <Plus size={14} /> Agregar otra opción
                                      </button>

                                      <div style={{ padding: '1rem', background: '#e0f2fe', borderRadius: '8px', border: '1px solid #bae6fd', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <span style={{ fontWeight: 600, color: '#0369a1' }}>Respuesta Correcta:</span>
                                        <select
                                          value={q.options.findIndex(o => o.isCorrect)}
                                          onChange={e => {
                                            const idx = parseInt(e.target.value);
                                            updateQuestionOptionCorrect(mod.id, q.id, idx);
                                            const newOptions = q.options.map((o, i) => ({ ...o, isCorrect: i === idx }));
                                            syncQuestionUpdate(mod.id, { ...q, options: newOptions });
                                          }}
                                          style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                                        >
                                          <option value="-1" disabled>-- Seleccione cuál es la correcta --</option>
                                          {q.options.map((opt, idx) => (
                                            <option key={idx} value={idx}>Opción {idx + 1}: {opt.text || '(Vacía)'}</option>
                                          ))}
                                        </select>
                                      </div>
                                    </div>
                                  )}
                                  {!q.options.some(o => o.isCorrect) && (
                                    <span style={{ color: '#dc2626', fontSize: '0.8rem', display: 'block', marginTop: '0.5rem' }}>* Debe seleccionar la respuesta correcta.</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* Controles de Paginación Inferiores */}
                        {totalPages > 1 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', padding: '1rem', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              disabled={questionPage === 1}
                              onClick={() => setQuestionPage(p => p - 1)}
                            >
                              <ArrowLeft size={16} /> Anterior
                            </button>
                            <span style={{ fontWeight: 500, color: '#475569' }}>
                              Página {questionPage} de {totalPages}
                            </span>
                            <button
                              type="button"
                              className="btn-secondary"
                              disabled={questionPage === totalPages}
                              onClick={() => setQuestionPage(p => p + 1)}
                              style={{ flexDirection: 'row-reverse' }}
                            >
                              <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} /> Siguiente
                            </button>
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', padding: '1rem', background: '#f1f5f9', borderRadius: '8px', border: '1px dashed #cbd5e1', justifyContent: 'center' }}>
                          <button type="button" className="btn-primary" onClick={() => {
                            addQuestion(mod.id, 'multiple');
                            // Si añade pregunta y se pasa del limite de la página actual, mandarlo a la ultima pagina
                            const newTotal = totalQuestions + 1;
                            const newTotalPages = Math.ceil(newTotal / QUESTIONS_PER_PAGE);
                            setQuestionPage(newTotalPages);
                          }}><Plus size={16} /> Pregunta Opción Múltiple</button>

                          <button type="button" className="btn-secondary" style={{ background: 'white' }} onClick={() => {
                            addQuestion(mod.id, 'boolean');
                            const newTotal = totalQuestions + 1;
                            const newTotalPages = Math.ceil(newTotal / QUESTIONS_PER_PAGE);
                            setQuestionPage(newTotalPages);
                          }}><Plus size={16} /> Pregunta Verdadero/Falso</button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Vista sobrepuesta dedicada al Administrador de Lecciones para un módulo específico */}
        {editingLessonsFor && (
          <div className="admin-modal-overlay">
            <div className="admin-modal-content" style={{ maxWidth: '800px' }}>
              <div className="admin-modal-header">
                <div>
                  <h3>Administrar Lecciones</h3>
                  <p className="subtitle">Módulo: {editingLessonsFor.title}</p>
                </div>
                <button type="button" className="btn-secondary" onClick={() => setEditingLessonsFor(null)}>
                  Cerrar
                </button>
              </div>

              <div className="admin-modal-body" style={{ maxHeight: 'calc(90vh - 80px)', overflowY: 'auto' }}>
                {(() => {
                  const mod = course.modules.find(m => m.id === editingLessonsFor.moduleId);
                  if (!mod) return null;

                  return (
                    <div className="lessons-section">
                      <div className="section-header">
                        <h4>Listado de Lecciones</h4>
                      </div>

                      {mod.lessons.length === 0 && <span className="empty-state-small">Aún no hay lecciones configuradas. Haga clic en Agregar Nueva Lección.</span>}

                      {mod.lessons.map((lesson, lIndex) => (
                        <div key={lesson.id} className="lesson-card">
                          <div className="lesson-header">
                            <span className="lesson-number">Lección {lIndex + 1}</span>
                            <input type="text" value={lesson.title} onChange={e => updateLesson(mod.id, lesson.id, 'title', e.target.value)} placeholder="Título de la lección..." className="lesson-title-input" />
                            <button type="button" className="btn-danger-icon" onClick={() => removeLesson(mod.id, lesson.id)}><Trash2 size={16} /></button>
                          </div>
                          <div className="lesson-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '0.5rem' }}>

                            <div className="form-grid">
                              <div className="form-group">
                                <label>Tipo de Recurso</label>
                                <select
                                  value={lesson.type}
                                  onChange={e => updateLesson(mod.id, lesson.id, 'type', e.target.value)}
                                >
                                  <option value="LINK">Enlace Externo</option>
                                  <option value="VIDEO">Video</option>
                                  <option value="DOCUMENT">Documento (PDF/Otro)</option>

                                  <option value="AUDIO">Audio</option>
                                  <option value="IMAGE">Imagen</option>
                                  <option value="OTHER">Otro</option>
                                </select>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', paddingTop: '1.25rem' }}>
                                <label className="checkbox-label" style={{ marginBottom: 0 }}>
                                  <input
                                    type="checkbox"
                                    checked={lesson.requiresCheck}
                                    onChange={e => updateLesson(mod.id, lesson.id, 'requiresCheck', e.target.checked)}
                                  />
                                  <strong>Requiere verificación (Check)</strong>
                                </label>
                              </div>

                            </div>

                            <div className="form-group">
                              <label>URL del Contenido / Video (iframe)</label>
                              <textarea
                                value={lesson.contentUrl}
                                onChange={e => updateLesson(mod.id, lesson.id, 'contentUrl', e.target.value)}
                                placeholder="https://... o <iframe src=...>"
                                rows={2}
                              ></textarea>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.75rem' }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                disabled={!!uploadingLessonResourceByLessonId[lesson.id]}
                                onClick={() => saveLessonResourceUrl(mod.id, lesson.id)}
                              >
                                <Save size={14} /> {uploadingLessonResourceByLessonId[lesson.id] ? 'Guardando...' : 'Guardar Recurso (URL/Tipo)'}
                              </button>

                              {lessonMessageByLessonId[lesson.id] && (
                                <span style={{ color: lessonMessageByLessonId[lesson.id].type === 'success' ? '#15803d' : '#dc2626', fontSize: '0.85rem' }}>
                                  {lessonMessageByLessonId[lesson.id].text}
                                </span>
                              )}
                            </div>
                          </div>

                        </div>

                      ))}
                      <button type="button" className="btn-text" onClick={() => addLesson(mod.id)} style={{ paddingRight: 0 }}>
                        <Plus size={14} /> Agregar Nueva Lección
                      </button>
                    </div>

                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'students' && (
          <div className="tab-content fade-in">
            <div className="section-header">
              <h3>Estudiantes Matriculados</h3>
              {id !== 'new' && <button type="button" className="btn-primary" onClick={handleManualEnroll}><Plus size={16} /> Matricular Estudiante</button>}
            </div>
            <p className="subtitle" style={{ marginBottom: '1.5rem' }}>Vista de los estudiantes inscritos en este curso y su estado de matrícula.</p>

            {id === 'new' ? (
              <p className="empty-state">Guarde el curso primero para gestionar estudiantes.</p>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID Matrícula</th>
                    <th>Nombres</th>
                    <th>Progreso</th>
                    <th>Fecha Matrícula</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {students.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem' }}>No hay estudiantes matriculados en este curso.</td></tr>
                  )}
                  {students.map(student => (
                    <tr key={student.id}>
                      <td>{student.id}</td>
                      <td>{student.names}</td>
                      <td><strong>{student.progress}</strong></td>
                      <td>{student.enrolledDate}</td>
                      <td>
                        <select
                          value={student.status}
                          onChange={e => updateStudentStatus(student.id, e.target.value as StudentRef['status'])}
                          style={{ padding: '0.25rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', background: 'transparent', color: 'inherit', fontSize: '0.85rem' }}
                        >
                          <option value="PENDING">Pendiente</option>
                          <option value="ACTIVE">Activo</option>
                          <option value="COMPLETED">Completado</option>
                          <option value="CANCELLED">Cancelado</option>
                          <option value="DROPPED">Abandonado</option>
                        </select>
                      </td>
                      <td style={{ display: 'flex', gap: '0.5rem' }}>
                        {student.progress === '100%' || student.status === 'COMPLETED' ? (
                          <button type="button" className="btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={() => downloadCertificate(student.id)}>Certificado</button>
                        ) : null}
                        <button type="button" className="btn-danger-icon" onClick={() => removeStudent(student.id)}><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'periods' && (
          <div className="tab-content fade-in">
            <div className="section-header">
              <h3>Periodos Académicos Activos</h3>
            </div>
            <p className="subtitle" style={{ marginBottom: '1.5rem' }}>Vincule este curso a un periodo académico específico y a sus paralelos u ofertas correspondientes.</p>

            <div className="module-card">
              {coursePeriods.map((period) => (
                <div key={period.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', borderBottom: '1px solid #e2e8f0' }}>
                  <div>
                    <strong style={{ fontSize: '1.1rem', color: '#1e293b' }}>{period.name}</strong>
                    <p style={{ margin: '0.2rem 0', color: '#64748b', fontSize: '0.85rem' }}>Año: {period.year}</p>
                  </div>
                  <button
                    type="button"
                    className={period.isLinked ? 'btn-secondary' : 'btn-primary'}
                    disabled={period.isLinked}
                    onClick={async () => {
                      if (id === 'new') {
                        alert("Guarde el curso primero para vincular periodos adicionales.");
                        return;
                      }
                      try {
                        await courseService.linkCourseToPeriod(period.id, Number(id));
                        setCoursePeriods(coursePeriods.map(p => p.id === period.id ? { ...p, isLinked: true } : p));
                        alert("Período vinculado exitosamente.");
                      } catch (err) {
                        alert("Error al vincular el curso al período.");
                        console.error(err);
                      }
                    }}
                    style={{ padding: '0.5rem 1rem', width: '150px', justifyContent: 'center' }}
                  >
                    {period.isLinked ? 'Vinculado' : 'Vincular Variante'}
                  </button>
                </div>
              ))}
              {coursePeriods.length === 0 && <p style={{ padding: '1rem' }}>No hay periodos disponibles.</p>}
              <div style={{ padding: '1rem', background: '#f8fafc', borderTop: '1px solid #cbd5e1' }}>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0 }}>
                  * El Periodo Base configurado en <b>Información General</b> asocia el curso principal. Estos son periodos adicionales donde el curso puede ser ofertado. La gestión completa se hace en el módulo de Distribución General.
                </p>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
