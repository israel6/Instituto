import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Shield, Lock, CheckCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import './Checkout.css';

type Step = 'summary' | 'payment' | 'confirm';

function formatCard(val: string) {
  return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}
function formatExpiry(val: string) {
  const digits = val.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

export default function Checkout() {
  const { state, enroll, showToast } = useApp();
  const navigate = useNavigate();
  const course = state.selectedCourse;
  const [step, setStep] = useState<Step>('summary');
  const [method, setMethod] = useState<'card' | 'paypal'>('card');
  const [loading, setLoading] = useState(false);
  const [card, setCard] = useState({ number: '', holder: '', expiry: '', cvv: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!course) {
    navigate('/catalog');
    return null;
  }

  const steps: Step[] = ['summary', 'payment', 'confirm'];
  const stepLabels = ['Resumen', 'Pago', 'Confirmación'];

  const validate = () => {
    if (method === 'paypal') return true;
    const e: Record<string, string> = {};
    const raw = card.number.replace(/\s/g, '');
    if (raw.length !== 16) e.number = 'Número de tarjeta inválido';
    if (!card.holder.trim()) e.holder = 'Nombre obligatorio';
    if (card.expiry.length !== 5) e.expiry = 'Fecha inválida (MM/AA)';
    if (card.cvv.length < 3) e.cvv = 'CVV inválido';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);

    // Real payment processing via PHP Gateway
    try {
      const { data: resp } = await api.post(`/api/payment/process`, {
        method,
        cardNumber: card.number.replace(/\s/g, ''),
        expiry: card.expiry,
        cvv: card.cvv,
        amount: course.price
      });

      if (resp.success) {
        if (course) await enroll(course.id);
        navigate('/payment-success');
        showToast('¡Pago exitoso! Bienvenido al curso 🎉', 'success');
      } else {
        showToast(resp.error || 'Pago rechazado', 'error');
      }
    } catch (err: unknown) {
      const maybeErr = err as { response?: { data?: { error?: string } } };
      const msg = maybeErr.response?.data?.error || 'Error en el procesador de pagos';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="checkout-page">
      <div className="checkout-bg" />
      <div className="container checkout-container">
        {/* Steps Indicator */}
        <div className="steps-indicator">
          {steps.map((s, i) => (
            <div key={s} className={`step-item ${step === s ? 'active' : steps.indexOf(step) > i ? 'done' : ''}`}>
              <div className="step-circle">
                {steps.indexOf(step) > i ? <CheckCircle size={16} /> : i + 1}
              </div>
              <span className="step-label">{stepLabels[i]}</span>
              {i < steps.length - 1 && <div className="step-line" />}
            </div>
          ))}
        </div>

        <div className="checkout-body">
          {/* ORDER SUMMARY */}
          {step === 'summary' && (
            <div className="checkout-card card card-body animate-slide-up">
              <h2 className="checkout-title">Resumen del pedido</h2>
              <div className="order-item">
                <div className="order-emoji">{course.emoji}</div>
                <div className="order-info">
                  <h3 className="order-course-title">{course.title}</h3>
                  <div className="order-badges">
                    <span className="badge badge-accent">{course.category}</span>
                    <span className="badge badge-primary">{course.level}</span>
                  </div>
                </div>
              </div>
              <div className="order-total">
                <div className="order-row"><span>Subtotal</span><span>${course.price}</span></div>
                {course.originalPrice > course.price && (
                  <div className="order-row discount">
                    <span>Descuento</span>
                    <span>-${course.originalPrice - course.price}</span>
                  </div>
                )}
                <div className="order-divider" />
                <div className="order-row total"><span>Total</span><span className="total-price">${course.price}</span></div>
              </div>
              <div className="security-badges">
                <span><Shield size={14} /> SSL Seguro</span>
                <span><Lock size={14} /> Cifrado 256-bit</span>
              </div>
              <button className="btn btn-primary btn-lg checkout-cta" onClick={() => setStep('payment')}>
                Continuar al pago →
              </button>
              <button
                className="btn btn-secondary btn-lg checkout-cta"
                style={{ marginTop: '10px' }}
                onClick={async () => {
                  setLoading(true);
                  try {

                    await enroll(course.id);
                    navigate('/payment-success');
                    showToast('¡Inscripción exitosa en la base de datos! 🎉', 'success');
                  } catch (err: unknown) {
                    const maybeErr = err as { response?: { data?: { message?: string } }; message?: string };
                    console.error("Error al inscribir usuario en la BD:", err);
                    showToast(maybeErr.response?.data?.message || maybeErr.message || 'Error al conectar con la base de datos', 'error');
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
              >
                {loading ? 'Procesando...' : 'Inscribirse sin pago'}
              </button>
            </div>
          )}

          {/* PAYMENT */}
          {step === 'payment' && (
            <div className="checkout-card card card-body animate-slide-up">
              <h2 className="checkout-title">Método de pago</h2>

              {/* Tab selector */}
              <div className="payment-tabs">
                <button className={`payment-tab ${method === 'card' ? 'active' : ''}`} onClick={() => setMethod('card')}>
                  <CreditCard size={18} /> Tarjeta
                </button>
                <button className={`payment-tab ${method === 'paypal' ? 'active' : ''}`} onClick={() => setMethod('paypal')}>
                  💙 PayPal
                </button>
              </div>

              <form onSubmit={handlePay} className="payment-form">
                {method === 'card' ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">Número de tarjeta</label>
                      <div className="input-with-icon">
                        <CreditCard size={16} className="input-icon" />
                        <input
                          type="text"
                          className={`form-input card-input ${errors.number ? 'error' : ''}`}
                          placeholder="4111 1111 1111 1111"
                          value={card.number}
                          onChange={e => setCard(c => ({ ...c, number: formatCard(e.target.value) }))}
                          maxLength={19}
                        />
                      </div>
                      {errors.number && <span className="form-error">{errors.number}</span>}
                      <span className="form-error" style={{ color: 'var(--color-text-subtle)', fontStyle: 'italic' }}>
                        Aprobada: 4111 1111 1111 1111 · Rechazada: 4111 1111 1111 1117
                      </span>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Nombre en la tarjeta</label>
                      <input
                        type="text"
                        className={`form-input ${errors.holder ? 'error' : ''}`}
                        placeholder="Juan García"
                        value={card.holder}
                        onChange={e => setCard(c => ({ ...c, holder: e.target.value }))}
                      />
                      {errors.holder && <span className="form-error">{errors.holder}</span>}
                    </div>

                    <div className="card-row">
                      <div className="form-group">
                        <label className="form-label">Vencimiento</label>
                        <input
                          type="text"
                          className={`form-input ${errors.expiry ? 'error' : ''}`}
                          placeholder="MM/AA"
                          value={card.expiry}
                          onChange={e => setCard(c => ({ ...c, expiry: formatExpiry(e.target.value) }))}
                          maxLength={5}
                        />
                        {errors.expiry && <span className="form-error">{errors.expiry}</span>}
                      </div>
                      <div className="form-group">
                        <label className="form-label">CVV</label>
                        <div className="input-with-icon">
                          <Lock size={16} className="input-icon" />
                          <input
                            type="password"
                            className={`form-input ${errors.cvv ? 'error' : ''}`}
                            placeholder="•••"
                            value={card.cvv}
                            onChange={e => setCard(c => ({ ...c, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                            maxLength={4}
                          />
                        </div>
                        {errors.cvv && <span className="form-error">{errors.cvv}</span>}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="paypal-section">
                    <div className="paypal-icon">💙</div>
                    <p className="text-muted">Serás redirigido a PayPal para completar el pago de forma segura.</p>
                  </div>
                )}

                <div className="checkout-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setStep('summary')}>← Atrás</button>
                  <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                    {loading ? <><span className="spinner" /> Procesando...</> : `Pagar $${course.price}`}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
