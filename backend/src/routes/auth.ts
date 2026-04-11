import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getUserByEmail, getUserById, createUser } from '../data/store';
import { requireAuth, signToken } from '../middleware/auth';
import { UserRecord } from '../types';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const { names, name, email, password, lastname, surname } = req.body;
  const displayName = names || name || email.split('@')[0];

  if (!email || !password) {
    res.status(400).json({ success: false, error: 'Email y contraseña requeridos' });
    return;
  }
  if (!/\S+@\S+\.\S+/.test(email)) {
    res.status(400).json({ success: false, error: 'Email inválido' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ success: false, error: 'La contraseña debe tener al menos 6 caracteres' });
    return;
  }
  if (await getUserByEmail(email)) {
    res.status(409).json({ success: false, error: 'Este email ya está registrado' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const id = `user_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const newUser: UserRecord = { id, name: displayName, email, passwordHash, createdAt: new Date().toISOString() };
  
  await createUser(newUser);

  const token = signToken({ userId: id, email });
  const { passwordHash: _, ...safeUser } = newUser;

  res.status(201).json({ success: true, data: { user: { ...safeUser, names: displayName, lastname: lastname || '', createdAt: newUser.createdAt }, token } });
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ success: false, error: 'Email y contraseña requeridos' });
    return;
  }

  const user = await getUserByEmail(email);
  if (!user) {
    res.status(401).json({ success: false, error: 'Credenciales incorrectas' });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ success: false, error: 'Credenciales incorrectas' });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email });
  const { passwordHash: _, ...safeUser } = user;

  res.json({ success: true, data: { user: { ...safeUser, names: (user as any).names || user.name, createdAt: user.createdAt }, token } });
});

// GET /api/auth/me (protected)
router.get('/me', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = await getUserById(req.user!.userId);
  if (!user) {
    res.status(404).json({ success: false, error: 'Usuario no encontrado' });
    return;
  }
  const { passwordHash: _, ...safeUser } = user;
  res.json({ success: true, data: safeUser });
});

export default router;
