/**
 * routes/payment.ts
 * Ruta de procesamiento de pagos.
 * POST /api/payment/process - Procesa pago con tarjeta o PayPal.
 * Simula aprobación/rechazo según número de tarjeta de prueba.
 * Requiere autenticación JWT.
 */
import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';

const router = Router();

const APPROVED_CARD = '4111111111111111';
const DECLINED_CARD = '4111111111111117';

function cardBrand(num: string): string {
  if (/^4/.test(num)) return 'Visa';
  if (/^5[1-5]/.test(num)) return 'Mastercard';
  if (/^3[47]/.test(num)) return 'Amex';
  return 'Unknown';
}

function randomTxId(prefix = 'TXN'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

router.post('/process', requireAuth, (req: Request, res: Response) => {
  const { method, cardNumber, expiry, cvv, amount, courseId } = req.body;
  const userId = (req as any).user?.userId || (req as any).user?.id || 'unknown';

  if (method === 'paypal') {
    return res.json({ success: true, data: { transactionId: randomTxId('PP'), status: 'approved', amount, currency: 'USD', method: 'paypal', timestamp: new Date().toISOString(), userId } });
  }

  const raw = (cardNumber || '').replace(/\D/g, '');
  if (!raw || raw.length !== 16) return res.status(400).json({ success: false, error: 'Número de tarjeta inválido' });
  if (!expiry || expiry.length < 4) return res.status(400).json({ success: false, error: 'Fecha de vencimiento inválida' });
  if (!cvv || cvv.length < 3) return res.status(400).json({ success: false, error: 'CVV inválido' });

  if (raw === DECLINED_CARD) {
    return res.status(402).json({ success: false, error: 'Tarjeta rechazada', data: { transactionId: randomTxId(), status: 'declined', amount, currency: 'USD' } });
  }

  return res.json({ success: true, data: { transactionId: randomTxId(), status: 'approved', amount, currency: 'USD', method: 'card', brand: cardBrand(raw), last4: raw.slice(-4), timestamp: new Date().toISOString(), userId, courseId } });
});

export default router;
