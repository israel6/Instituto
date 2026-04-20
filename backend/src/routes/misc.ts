import { Router, Request, Response } from 'express';

const router = Router();

// Evaluaciones mock
router.get('/courses/:courseId/evaluations/:refId/summary', (req, res) => {
  res.json({ success: true, data: { status: 'pending', score: 0 } });
});

router.post('/attempts/start', (req, res) => {
  res.json({ success: true, data: { id: 'attempt_123', status: 'in_progress' } });
});

router.get('/attempts/:attemptId/questions', (req, res) => {
  res.json({ success: true, data: [] });
});

router.post('/attempts/:attemptId/submit', (req, res) => {
  res.json({ success: true, data: { score: 100, passed: true } });
});

// Enrollments mock
router.get('/enrollments/:id/progress', (req, res) => {
  res.json({ success: true, data: { completedPercentage: 50, completedLessons: [] } });
});

router.post('/enrollments/:id/lessons/:lessonId/complete', (req, res) => {
  res.json({ success: true, data: { status: 'completed' } });
});

// Certificates mock
router.get('/certificates/:id', (req, res) => {
  res.json({ success: true, data: { url: '/certificado-fondo.jpeg' } });
});

// Catalog and admin mock routes that might be missing in courses.ts
router.get('/courses/catalog', (req, res) => {
  const { coursesCatalog } = require('../data/store');
  res.json({ success: true, data: { content: coursesCatalog, totalPages: 1 } });
});

router.get('/courses/:id/learning-content', (req, res) => {
  res.json({ success: true, data: { modules: [] } });
});

export default router;
