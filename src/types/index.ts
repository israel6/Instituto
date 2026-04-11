export interface Lesson {
  id: number;
  title: string;
  duration: string;
  contentUrl?: string;
}

export interface Module {
  id: number;
  title: string;
  duration: string;
  lessons: number;
  contentUrl?: string;
  lessonList?: Lesson[];
}

export interface Course {
  id: number;
  emoji: string;
  category: string;
  title: string;
  instructor: string;
  price: number;
  originalPrice: number;
  rating: number;
  students: number;
  description: string;
  bgColor: string;
  modules: Module[];
  totalDuration: string;
  level: 'Principiante' | 'Intermedio' | 'Avanzado';
  language: string;
  certificate: boolean;
  tags: string[];
  imageUrl?: string;
}

// ─── User & Auth ─────────────────────────────────────────────────────────────
export interface User {
  id: string;
  name?: string; // Legacy fallback
  username?: string;
  names: string;
  lastname: string;
  surname?: string;
  email: string;
  avatar?: string;
  createdAt?: string;
  roles?: string[];
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

// ─── Payment ─────────────────────────────────────────────────────────────────
export interface PaymentPayload {
  courseId: number;
  method: 'card' | 'paypal';
  cardNumber?: string;
  cardHolder?: string;
  expiry?: string;
  cvv?: string;
  amount: number;
}

export interface PaymentIntent {
  transactionId: string;
  status: 'approved' | 'declined' | 'pending';
  amount: number;
  currency: string;
  method: string;
  timestamp: string;
}

// ─── API ─────────────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// ─── Enrolled Courses & Certificates ──────────────────────────────────────────
export interface EnrolledCourse {
  enrollmentId?: number | string;
  courseId: number;
  enrolledAt: string;
  progress: number;
  lastAccessed?: string;
}

export interface Certificate {
  id: string;
  courseId: number;
  courseTitle: string;
  issuedAt: string;
  downloadUrl?: string;
}

// ─── UI ──────────────────────────────────────────────────────────────────────
export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

export type Screen =
  | 'home'
  | 'catalog'
  | 'login'
  | 'register'
  | 'course-detail'
  | 'checkout'
  | 'payment-success'
  | 'dashboard';
