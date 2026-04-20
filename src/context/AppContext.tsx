import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { User, Course, EnrolledCourse, Toast, ToastType } from '../types';
import { api } from '../services/api';
import { courses as localCourses } from '../data/courses';
import { enrollmentService } from '../services/enrollment.service';

type ApiItem = Record<string, unknown>;
type ApiEnrollment = {
  id?: number | string;
  enrollmentId?: number | string;
  courseId?: number | string;
  course_id?: number | string;
  course?: { id?: number | string } | number | string;
  courseDto?: { id?: number | string };
  courseResponse?: { id?: number | string };
  progress?: number | string;
  status?: string;
  enrolledAt?: string;
  enrolled_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  lastAccessed?: string;
};

type ApiCourse = {
  id?: number | string;
  title?: unknown;
  instructor?: unknown;
  price?: unknown;
  originalPrice?: unknown;
  category?: unknown;
  description?: unknown;
  rating?: unknown;
  students?: unknown;
  level?: unknown;
  estimatedDuration?: unknown;
  totalDuration?: unknown;
  modules?: unknown;
  tags?: unknown;
};

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function asLevel(value: unknown, fallback: Course['level'] = 'Principiante'): Course['level'] {
  return value === 'Principiante' || value === 'Intermedio' || value === 'Avanzado' ? value : fallback;
}

function asModules(value: unknown): Course['modules'] {
  return Array.isArray(value) ? (value as Course['modules']) : [];
}

const COURSE_PALETTE = ['#6366f1', '#3b82f6', '#10b981', '#f97316', '#ec4899', '#8b5cf6', '#14b8a6', '#eab308'];

function mapApiCourseToCourse(c: ApiCourse, index = 0): Course | null {
  const id = asNumber(c.id, 0);
  if (id <= 0) return null;

  return {
    id,
    title: asString(c.title, 'Sin título'),
    instructor: asString(c.instructor, 'ISDH Institute'),
    price: asNumber(c.price, 0),
    originalPrice: asNumber(c.originalPrice, asNumber(c.price, 0)),
    category: asString(c.category, 'General'),
    description: asString(c.description, 'Sin descripción'),
    rating: asNumber(c.rating, 5),
    students: asNumber(c.students, 0),
    level: asLevel(c.level),
    totalDuration: asString(c.estimatedDuration, asString(c.totalDuration, 'Por definir')),
    modules: asModules(c.modules),
    emoji: '📚',
    bgColor: COURSE_PALETTE[index % COURSE_PALETTE.length],
    language: 'Español',
    certificate: true,
    tags: asStringArray(c.tags),
  };
}

// Soporta distintas variantes de ApResponse (data.content, content, data o array plano)
function extractApiList(body: unknown): ApiItem[] {
  const candidate = body as {
    data?: { content?: unknown;[key: string]: unknown } | unknown[];
    content?: unknown;
  };

  if (Array.isArray(candidate)) return candidate as ApiItem[];
  if (Array.isArray(candidate?.data) && candidate.data.every(item => typeof item === 'object' && item !== null)) {
    return candidate.data as ApiItem[];
  }
  if (Array.isArray(candidate?.content) && candidate.content.every(item => typeof item === 'object' && item !== null)) {
    return candidate.content as ApiItem[];
  }

  const nested = (candidate?.data as { content?: unknown } | undefined)?.content;
  if (Array.isArray(nested) && nested.every(item => typeof item === 'object' && item !== null)) {
    return nested as ApiItem[];
  }

  return [];
}

function toFiniteNumber(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function resolveCourseId(e: ApiEnrollment): number | null {
  const fromDirect = toFiniteNumber(e.courseId ?? e.course_id);
  if (fromDirect != null) return fromDirect;

  if (typeof e.course === 'number' || typeof e.course === 'string') {
    return toFiniteNumber(e.course);
  }

  return toFiniteNumber(e.course?.id ?? e.courseDto?.id ?? e.courseResponse?.id);
}

function readCachedEnrollments(userId: string): EnrolledCourse[] {
  try {
    const raw = localStorage.getItem(`enrolledCourses_${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as EnrolledCourse[]) : [];
  } catch {
    return [];
  }
}

async function fetchEnrollmentsWithFallback(): Promise<ApiItem[]> {
  const baseParams = {
    page: 0,
    size: 200,
    sortBy: 'enrolledAt', // El sorting por defecto ahora es 'enrolledAt' según el nuevo doc
    direction: 'DESC' as const,
  };

  try {
    // Usamos la nueva ruta 'me' que no requiere appUserId
    const response = await api.get('/api/v1/enrollments/me', {
      params: baseParams,
    });
    return extractApiList(response.data);
  } catch (err) {
    console.error("Error en la nueva ruta /enrollments/me:", err);
    throw err;
  }
}


// ─── State ────────────────────────────────────────────────────────────────────
interface AppState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  selectedCourse: Course | null;
  enrolledCourses: EnrolledCourse[];
  toasts: Toast[];
  courses: Course[];
  coursesLoading: boolean;
}

// ─── Actions ──────────────────────────────────────────────────────────────────
type Action =
  | { type: 'LOGIN'; payload: { user: User; token: string } }
  | { type: 'LOGOUT' }
  | { type: 'SELECT_COURSE'; payload: Course }
  | { type: 'ENROLL'; payload: number }
  | { type: 'ADD_TOAST'; payload: Toast }
  | { type: 'REMOVE_TOAST'; payload: string }
  | { type: 'SET_PROGRESS'; payload: { courseId: number; progress: number } }
  | { type: 'SET_COURSES'; payload: Course[] }
  | { type: 'SET_ENROLLED_COURSES'; payload: EnrolledCourse[] };

// ─── Reducer ─────────────────────────────────────────────────────────────────
function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOGIN':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        enrolledCourses: state.user?.id === action.payload.user.id ? state.enrolledCourses : [],
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        enrolledCourses: [],
      };
    case 'SELECT_COURSE':
      return { ...state, selectedCourse: action.payload };
    case 'ENROLL': {
      const already = state.enrolledCourses.some(e => e.courseId === action.payload);
      if (already) return state;
      const newEnrollment: EnrolledCourse = {
        courseId: action.payload,
        enrolledAt: new Date().toISOString(),
        progress: 0,
      };
      return { ...state, enrolledCourses: [...state.enrolledCourses, newEnrollment] };
    }
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, action.payload] };
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) };
    case 'SET_PROGRESS': {
      const updated = state.enrolledCourses.map(e =>
        e.courseId === action.payload.courseId
          ? { ...e, progress: action.payload.progress, lastAccessed: new Date().toISOString() }
          : e
      );
      return { ...state, enrolledCourses: updated };
    }
    case 'SET_COURSES':
      return { ...state, courses: action.payload, coursesLoading: false };
    case 'SET_ENROLLED_COURSES':
      return { ...state, enrolledCourses: action.payload };
    default:
      return state;
  }
}

// ─── Context ─────────────────────────────────────────────────────────────────
interface AppContextValue {
  state: AppState;
  login: (user: User, token: string) => void;
  logout: () => void;
  selectCourse: (course: Course) => void;
  enroll: (courseId: number) => Promise<void>;
  showToast: (message: string, type?: ToastType) => void;
  setProgress: (courseId: number, progress: number) => void;
  syncProgress: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────
const initialState: AppState = {
  user: null,
  token: null,
  isAuthenticated: false,
  selectedCourse: null,
  enrolledCourses: [],
  toasts: [],
  courses: [],
  coursesLoading: true,
};

function loadFromStorage(): Partial<AppState> {
  try {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    if (token && user) {
      const parsedUser = JSON.parse(user);
      const enrolled = localStorage.getItem(`enrolledCourses_${parsedUser.id}`);
      return {
        token,
        user: parsedUser,
        isAuthenticated: true,
        enrolledCourses: enrolled ? JSON.parse(enrolled) : [],
      };
    }
  } catch {
    /* ignore */
  }
  return {};
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, {
    ...initialState,
    courses: localCourses, // pre-cargar cursos locales inmediatamente
    ...loadFromStorage(),
  });
  const coursesRef = useRef<Course[]>(state.courses);

  useEffect(() => {
    coursesRef.current = state.courses;
  }, [state.courses]);

  // Siempre intenta cargar cursos desde la API. Si falla (ej. 401 sin sesión), usa localCourses como fallback.
  useEffect(() => {
    api.get('/api/v1/courses/catalog', {
      params: {
        page: 0,
        size: 200,
        sortBy: 'id',
        direction: 'DESC',
      },
    })
      .then(({ data: body }) => {
        const list = extractApiList(body);
        if (list.length === 0) {
          dispatch({ type: 'SET_COURSES', payload: localCourses });
          return;
        }

        const apiById = new Map<number, ApiCourse>(
          list
            .map((item) => item as ApiCourse)
            .filter((c) => toFiniteNumber(c.id) != null)
            .map((c) => [Number(c.id), c])
        );
        const PALETTE = ['#6366f1', '#3b82f6', '#10b981', '#f97316', '#ec4899', '#8b5cf6', '#14b8a6', '#eab308'];

        const merged: Course[] = localCourses.map((loc) => {
          const c = apiById.get(loc.id);
          if (!c) return loc;
          const level = asLevel(c.level, loc.level);
          apiById.delete(loc.id);
          return {
            ...loc,
            title: asString(c.title, loc.title),
            instructor: asString(c.instructor, loc.instructor),
            price: asNumber(c.price, loc.price),
            originalPrice: asNumber(c.originalPrice, loc.originalPrice),
            category: asString(c.category, loc.category),
            rating: asNumber(c.rating, loc.rating),
            students: asNumber(c.students, loc.students),
            level,
            totalDuration: asString(c.estimatedDuration, asString(c.totalDuration, loc.totalDuration)),
            modules: loc.modules?.length ? loc.modules : asModules(c.modules),
            tags: asStringArray(c.tags).length ? asStringArray(c.tags) : (loc.tags || []),
          };
        });

        const newCoursesFromApi: Course[] = Array.from(apiById.values()).map((c, index) => {
          const level = asLevel(c.level);
          return {
            id: asNumber(c.id, 0),
            title: asString(c.title, 'Sin título'),
            instructor: asString(c.instructor, 'ISDH Institute'),
            price: asNumber(c.price, 0),
            originalPrice: asNumber(c.originalPrice, asNumber(c.price, 0)),
            category: asString(c.category, 'General'),
            description: asString(c.description, 'Sin descripción'),
            rating: asNumber(c.rating, 5),
            students: asNumber(c.students, 0),
            level,
            totalDuration: asString(c.estimatedDuration, asString(c.totalDuration, 'Por definir')),
            modules: asModules(c.modules),
            emoji: '📚',
            bgColor: PALETTE[index % PALETTE.length],
            language: 'Español',
            certificate: true,
            tags: asStringArray(c.tags),
          };
        }).filter((c) => c.id > 0);

        dispatch({ type: 'SET_COURSES', payload: [...merged, ...newCoursesFromApi] });
      })
      .catch((err) => {
        // 401 es esperado sin sesión — no ensuciar la consola
        const status = err?.response?.status;
        if (status !== 401) {
          console.warn("Error cargando catálogo desde API:", status || err.message);
        }
        dispatch({ type: 'SET_COURSES', payload: localCourses });
      });
  }, [state.token]);


  // Fetch enrolled courses when authenticated (ruta real del backend)
  useEffect(() => {
    if (state.token && state.user?.id) {
      const userIdValue = state.user.id;
      const isNumeric = !isNaN(Number(userIdValue));
      if (!isNumeric) {
        dispatch({ type: 'SET_ENROLLED_COURSES', payload: [] });
        return;
      }

      fetchEnrollmentsWithFallback()
        .then((list) => {
          const mapped: EnrolledCourse[] = list.map((item) => {
            const e = item as ApiEnrollment;
            const courseId = resolveCourseId(e);
            return {
              enrollmentId: e.id || e.enrollmentId,
              courseId: courseId ?? NaN,
              progress:
                e.progress != null
                  ? Number(e.progress)
                  : e.status === 'COMPLETED'
                    ? 100
                    : 0,
              enrolledAt: e.enrolledAt || e.enrolled_at || e.createdAt || new Date().toISOString(),
              lastAccessed: e.updated_at || e.updatedAt || e.lastAccessed || new Date().toISOString(),
            };
          })
            .filter((e) => Number.isFinite(e.courseId) && e.courseId > 0);

          dispatch({ type: 'SET_ENROLLED_COURSES', payload: mapped });

          // Evitamos lanzarle ráfagas de 20+ peticiones al servidor (Error 429)
          // Solo sincronizamos el progreso si es realmente necesario o de forma controlada
          const syncProgressSequentially = async () => {
            // Solo sincronizamos los 5 más recientes para no saturar
            const toSync = mapped.slice(0, 5);
            for (const e of toSync) {
              try {
                const res = await enrollmentService.getProgress(Number(e.enrollmentId));
                const payload = res.value?.data || res.data;
                const progressData = payload?.data || payload;
                if (progressData && typeof progressData.percentage === 'number') {
                  dispatch({
                    type: 'SET_PROGRESS',
                    payload: { courseId: progressData.courseId, progress: progressData.percentage }
                  });
                }
              } catch (e) { }
              // Pequeña espera entre peticiones para ser gentiles con el firewall
              await new Promise(r => setTimeout(r, 100));
            }
          };
          syncProgressSequentially();

          // Solo pedimos detalles de cursos que NO tengamos en memoria
          const enrolledIds = Array.from(new Set(mapped.map((e) => e.courseId)));
          const existingIds = new Set(coursesRef.current.map((c) => c.id));
          const missingIds = enrolledIds.filter((id) => !existingIds.has(id));

          if (missingIds.length > 0) {
            // Pedimos los faltantes uno por uno con delay
            const fetchMissing = async () => {
              for (const id of missingIds) {
                try {
                  const r = await api.get(`/api/v1/courses/${id}`);
                  const raw = r.data?.data || r.data;
                  const mappedCourse = mapApiCourseToCourse(raw as ApiCourse);
                  if (mappedCourse) {
                    dispatch({ type: 'SET_COURSES', payload: [...coursesRef.current, mappedCourse] });
                  }
                } catch (e) { }
                await new Promise(r => setTimeout(r, 200));
              }
            };
            fetchMissing();
          }
        })
        .catch(err => {
          console.error('Error fetching enrolled courses', err);
          dispatch({ type: 'SET_ENROLLED_COURSES', payload: readCachedEnrollments(userIdValue) });
        });
    } else {
      dispatch({ type: 'SET_ENROLLED_COURSES', payload: [] });
    }
  }, [state.token, state.user?.id]);

  // Persist auth to localStorage con protección contra excepciones en modo incógnito
  useEffect(() => {
    try {
      if (state.token && state.user) {
        localStorage.setItem('token', state.token);
        localStorage.setItem('user', JSON.stringify(state.user));
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('enrolledCourses');
      }
    } catch (e) {
      console.warn("No se pudo persistir la sesión en LocalStorage (posible modo incógnito):", e);
    }
  }, [state.token, state.user]);

  // Persist enrolled courses per user con protección
  useEffect(() => {
    try {
      if (state.isAuthenticated && state.user) {
        localStorage.setItem(`enrolledCourses_${state.user.id}`, JSON.stringify(state.enrolledCourses));
      }
    } catch (e) {
      console.warn("No se pudo persistir los cursos en LocalStorage:", e);
    }
  }, [state.enrolledCourses, state.isAuthenticated, state.user]);

  const login = useCallback((user: User, token: string) => {
    dispatch({ type: 'LOGIN', payload: { user, token } });
  }, []);

  const logout = useCallback(() => {
    dispatch({ type: 'LOGOUT' });
  }, []);

  const selectCourse = useCallback((course: Course) => {
    dispatch({ type: 'SELECT_COURSE', payload: course });
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    dispatch({ type: 'ADD_TOAST', payload: { id, message, type } });
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', payload: id }), 4000);
  }, []);

  const enroll = useCallback(async (courseId: number) => {
    const rawId = state.user?.id;
    const userId = rawId && !isNaN(Number(rawId)) ? Number(rawId) : null;

    if (!userId) {
      const error = new Error('Tu sesión no tiene un ID numérico válido. Cierra sesión e inicia nuevamente.');
      showToast(error.message, 'error');
      throw error;
    }

    try {
      await enrollmentService.create(userId, courseId);
      dispatch({ type: 'ENROLL', payload: courseId });
    } catch (err: unknown) {
      const maybeErr = err as { response?: { data?: { message?: string; error?: string } } };
      const msg = maybeErr.response?.data?.message || maybeErr.response?.data?.error || 'No se pudo completar la matrícula';
      showToast(msg, 'error');
      throw err;
    }
  }, [state.user?.id, showToast]);

  const setProgress = useCallback((courseId: number, progress: number) => {
    dispatch({ type: 'SET_PROGRESS', payload: { courseId, progress } });
  }, []);

  const syncProgress = useCallback(async () => {
    if (!state.isAuthenticated || state.enrolledCourses.length === 0) return;
    const results = await Promise.allSettled(
      state.enrolledCourses.map(e => enrollmentService.getProgress(Number(e.enrollmentId)))
    );
    results.forEach(res => {
      if (res.status === 'fulfilled') {
        const payload = res.value.data as { data?: { courseId: number; percentage: number } };
        if (payload.data && typeof payload.data.percentage === 'number') {
          dispatch({
            type: 'SET_PROGRESS',
            payload: { courseId: payload.data.courseId, progress: payload.data.percentage }
          });
        }
      }
    });
  }, [state.isAuthenticated, state.enrolledCourses]);

  return (
    <AppContext.Provider value={{ state, login, logout, selectCourse, enroll, showToast, setProgress, syncProgress }}>
      {children}
    </AppContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
