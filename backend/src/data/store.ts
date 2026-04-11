import pool from '../config/db';
import { UserRecord, EnrollmentRecord, CourseRecord } from '../types';

// ─── In-memory fallback (cuando MySQL no está disponible) ─────────────────────
const memUsers: UserRecord[] = [];
const memEnrollments: { userId: string; courseId: number }[] = [];
let useMemory = false;

// Detectar si la BD está disponible
pool.execute('SELECT 1').catch(() => { useMemory = true; });

/** Mismo catálogo que `src/data/courses.ts` (ids alineados con inscripciones y detalle). */
export const coursesCatalog: CourseRecord[] = [
  { id: 1, title: 'Certificación Internacional de Jueces de Paz', instructor: 'SIHR Institute', price: 350, originalPrice: 500, category: 'Resolución de Conflictos', rating: 4.9, students: 1250, level: 'Avanzado', totalDuration: '150 horas' },
  { id: 2, title: 'Certificación Mentes Brillantes', instructor: 'SIHR Institute', price: 200, originalPrice: 300, category: 'Liderazgo', rating: 4.8, students: 850, level: 'Intermedio', totalDuration: '80 horas' },
  { id: 3, title: 'Certificación en Derechos Humanos', instructor: 'SIHR Institute', price: 300, originalPrice: 450, category: 'Derechos Humanos', rating: 4.9, students: 1100, level: 'Intermedio', totalDuration: '1600 horas' },
  { id: 4, title: 'Certificación en Derechos y Protección de Menores y de la Mujer', instructor: 'SIHR Institute', price: 300, originalPrice: 420, category: 'Derecho de Familia', rating: 4.9, students: 950, level: 'Avanzado', totalDuration: '120 horas' },
  { id: 5, title: 'Certificación en Diplomacia y Relaciones Internacionales', instructor: 'SIHR Institute', price: 300, originalPrice: 450, category: 'Derecho Internacional', rating: 4.7, students: 620, level: 'Intermedio', totalDuration: '200 horas' },
  { id: 6, title: 'Certificación en Criminología', instructor: 'SIHR Institute', price: 300, originalPrice: 420, category: 'Derecho Penal', rating: 4.8, students: 1400, level: 'Avanzado', totalDuration: 'Por definir' },
  { id: 7, title: 'Certificación en Peritaje Internacional', instructor: 'SIHR Institute', price: 300, originalPrice: 450, category: 'Derecho Penal', rating: 4.8, students: 480, level: 'Avanzado', totalDuration: '200 horas' },
];

export async function getUserByEmail(email: string): Promise<UserRecord | undefined> {
  if (useMemory) return memUsers.find(u => u.email === email);
  try {
    const [rows] = await pool.execute<any[]>('SELECT id, names as name, email, password as passwordHash, created_at as createdAt FROM app_user WHERE email = ?', [email]);
    return rows[0] as UserRecord | undefined;
  } catch {
    useMemory = true;
    return memUsers.find(u => u.email === email);
  }
}

export async function getUserById(id: string): Promise<UserRecord | undefined> {
  if (useMemory) return memUsers.find(u => u.id === id);
  try {
    const [rows] = await pool.execute<any[]>('SELECT id, names as name, email, password as passwordHash, created_at as createdAt FROM app_user WHERE id = ?', [id]);
    return rows[0] as UserRecord | undefined;
  } catch {
    useMemory = true;
    return memUsers.find(u => u.id === id);
  }
}

export function getCourseById(id: number): CourseRecord | undefined {
  return coursesCatalog.find(c => c.id === id);
}

export async function createUser(user: UserRecord): Promise<void> {
  if (useMemory) { memUsers.push(user); return; }
  try {
    await pool.execute(
      `INSERT INTO app_user (is_account_non_expired, is_account_non_locked, is_credentials_non_expired, is_enabled, username, email, names, password) VALUES (1, 1, 1, 1, ?, ?, ?, ?)`,
      [user.email, user.email, user.name, user.passwordHash]
    );
  } catch {
    useMemory = true;
    memUsers.push(user);
  }
}

export async function createEnrollment(userId: string, courseId: number): Promise<void> {
  if (useMemory) { memEnrollments.push({ userId, courseId }); return; }
  try {
    await pool.execute('INSERT INTO enrollments (userId, courseId) VALUES (?, ?)', [userId, courseId]);
  } catch {
    useMemory = true;
    memEnrollments.push({ userId, courseId });
  }
}

export async function isUserEnrolled(userId: string, courseId: number): Promise<boolean> {
  if (useMemory) return memEnrollments.some(e => e.userId === userId && e.courseId === courseId);
  try {
    const [rows] = await pool.execute<any[]>('SELECT id FROM enrollments WHERE userId = ? AND courseId = ?', [userId, courseId]);
    return (rows as any[]).length > 0;
  } catch {
    useMemory = true;
    return memEnrollments.some(e => e.userId === userId && e.courseId === courseId);
  }
}

export async function getUserEnrollments(userId: string): Promise<(EnrollmentRecord & { course: CourseRecord | undefined })[]> {
  if (useMemory) return memEnrollments.filter(e => e.userId === userId).map(e => ({ ...e, course: getCourseById(e.courseId) } as any));
  try {
    const [rows] = await pool.execute<any[]>('SELECT * FROM enrollments WHERE userId = ?', [userId]);
    return (rows as EnrollmentRecord[]).map(e => ({ ...e, course: getCourseById(e.courseId) }));
  } catch {
    useMemory = true;
    return memEnrollments.filter(e => e.userId === userId).map(e => ({ ...e, course: getCourseById(e.courseId) } as any));
  }
}
