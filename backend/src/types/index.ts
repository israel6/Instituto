export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface EnrollmentRecord {
  userId: string;
  courseId: number;
  enrolledAt: string;
  progress: number;
}

export interface CourseRecord {
  id: number;
  title: string;
  instructor: string;
  price: number;
  originalPrice: number;
  category: string;
  rating: number;
  students: number;
  level: string;
  totalDuration: string;
}

export interface JWTPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

// Extend Express Request
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}
