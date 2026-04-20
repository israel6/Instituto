import { Router, Request, Response } from 'express';
import { coursesCatalog, getUserEnrollments, getCourseById, createEnrollment, isUserEnrolled } from '../data/store';
import { requireAuth } from '../middleware/auth';
import { EnrollmentRecord } from '../types';

const router = Router();

// GET /api/courses
router.get('/', (_req: Request, res: Response): void => {
  res.json({ success: true, data: coursesCatalog });
});

// GET /api/courses/catalog (paginated response expected by frontend)
router.get('/catalog', (_req: Request, res: Response): void => {
  res.json({ success: true, data: { content: coursesCatalog, totalPages: 1 } });
});

// GET /api/courses/user/enrolled (protected) — must come before :id
router.get('/user/enrolled', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const enrolled = await getUserEnrollments(req.user!.userId);
  res.json({ success: true, data: enrolled });
});

// GET /api/courses/:id
router.get('/:id', (req: Request, res: Response): void => {
  const course = getCourseById(Number(req.params.id));
  if (!course) {
    res.status(404).json({ success: false, error: 'Curso no encontrado' });
    return;
  }
  res.json({ success: true, data: course });
});

// POST /api/courses/:id/enroll (protected)
router.post('/:id/enroll', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const courseId = Number(req.params.id);
  const course = getCourseById(courseId);
  if (!course) {
    res.status(404).json({ success: false, error: 'Curso no encontrado' });
    return;
  }

  const userId = req.user!.userId;
  const alreadyEnrolled = await isUserEnrolled(userId, courseId);

  if (alreadyEnrolled) {
    res.status(409).json({ success: false, error: 'Ya estás inscrito en este curso' });
    return;
  }

  await createEnrollment(userId, courseId);
  
  const newEnrollment: EnrollmentRecord = {
    userId,
    courseId,
    enrolledAt: new Date().toISOString(),
    progress: 0,
  };
  
  res.status(201).json({ success: true, data: newEnrollment, message: '¡Inscripción exitosa!' });
});

// POST /api/courses/:id/payment (protected, simulates payment processing)
router.post('/:id/payment', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const courseId = Number(req.params.id);
  const course = getCourseById(courseId);
  if (!course) {
    res.status(404).json({ success: false, error: 'Curso no encontrado' });
    return;
  }

  const { method, cardNumber, amount } = req.body;
  const transactionId = `TXN_${Date.now()}_${Math.random().toString(36).slice(2).toUpperCase()}`;

  // Simulate test cards
  const rawCard = (cardNumber || '').replace(/\s/g, '');
  if (method === 'card' && rawCard === '4111111111111117') {
    res.status(402).json({ success: false, error: 'Tarjeta rechazada', code: 'CARD_DECLINED' });
    return;
  }

  // Auto-enroll on successful payment
  const userId = req.user!.userId;
  const alreadyEnrolled = await isUserEnrolled(userId, courseId);
  if (!alreadyEnrolled) {
    await createEnrollment(userId, courseId);
  }

  res.json({
    success: true,
    data: {
      transactionId,
      status: 'approved',
      amount: amount || course.price,
      currency: 'USD',
      method: method || 'card',
      timestamp: new Date().toISOString(),
    }
  });
});

export default router;
