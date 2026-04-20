import { useState, useEffect, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Shield, Lock, CheckCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { useTranslation } from 'react-i18next';
import './Checkout.css';

// Función auxiliar para traducción rápida vía Google API
async function translateText(text: string, targetLang: string): Promise<string> {
  if (!text || !targetLang || targetLang === 'es') return text;
  try {
    const response = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`
    );
    const data = await response.json();
    return data[0].map((item: any) => item[0]).join('');
  } catch (error) {
    return text;
  }
}

// Componente para manejar la traducción individual
function TranslatedText({ text }: { text: string }) {
  const { i18n } = useTranslation();
  const [displayText, setDisplayText] = useState(text);

  useEffect(() => {
    const targetLang = i18n.language.split('-')[0];
    if (targetLang === 'es') {
      setDisplayText(text);
    } else {
      translateText(text, targetLang).then(setDisplayText);
    }
  }, [i18n.language, text]);

  return <>{displayText}</>;
}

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
  const { t } = useTranslation();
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
  const stepLabels = [t('chk.steps.summary'), t('chk.steps.payment'), t('chk.steps.confirm')];

  const validate = () => {
    if (method === 'paypal') return true;
    const e: Record<string, string> = {};
    const raw = card.number.replace(/\s/g, '');
    if (raw.length !== 16) e.number = t('chk.errors.card_invalid');
    if (!card.holder.trim()) e.holder = t('chk.errors.holder_required');
    if (card.expiry.length !== 5) e.expiry = t('chk.errors.expiry_invalid');
    if (card.cvv.length < 3) e.cvv = t('chk.errors.cvv_invalid');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);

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
        showToast(t('chk.toast_success'), 'success');
      } else {
        showToast(resp.error || t('chk.errors.payment_failed'), 'error');
      }
    } catch (err: unknown) {
      const maybeErr = err as { response?: { data?: { error?: string } } };
      const msg = maybeErr.response?.data?.error || t('chk.errors.server_error');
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
              <h2 className="checkout-title">{t('chk.summary_title')}</h2>
              <div className="order-item">
                <div className="order-emoji">{course.emoji}</div>
                <div className="order-info">
                  <h3 className="order-course-title">
                    <TranslatedText text={course.title} />
                  </h3>
                  <div className="order-badges">
                    <span className="badge badge-accent">{course.category}</span>
                    <span className="badge badge-primary">{course.level}</span>
                  </div>
                </div>
              </div>
              <div className="order-total">
                <div className="order-row"><span>{t('chk.subtotal')}</span><span>${course.price}</span></div>
                {course.originalPrice > course.price && (
                  <div className="order-row discount">
                    <span>{t('chk.discount')}</span>
                    <span>-${course.originalPrice - course.price}</span>
                  </div>
                )}
                <div className="order-divider" />
                <div className="order-row total"><span>{t('chk.total')}</span><span className="total-price">${course.price}</span></div>
              </div>
              <div className="security-badges">
                <span><Shield size={14} /> {t('chk.security_ssl')}</span>
                <span><Lock size={14} /> {t('chk.security_enc')}</span>
              </div>
              <button className="btn btn-primary btn-lg checkout-cta" onClick={() => setStep('payment')}>
                {t('chk.btn_continue')} →
              </button>
              <button
                className="btn btn-secondary btn-lg checkout-cta"
                style={{ marginTop: '10px' }}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await enroll(course.id);
                    navigate('/payment-success');
                    showToast(t('chk.toast_db_success'), 'success');
                  } catch (err: unknown) {
                    const maybeErr = err as { response?: { data?: { message?: string } }; message?: string };
                    showToast(maybeErr.response?.data?.message || maybeErr.message || t('chk.errors.db_error'), 'error');
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
              >
                {loading ? t('chk.processing') : t('chk.btn_enroll_free')}
              </button>
            </div>
          )}

          {/* PAYMENT */}
          {step === 'payment' && (
            <div className="checkout-card card card-body animate-slide-up">
              <h2 className="checkout-title">{t('chk.payment_title')}</h2>

              <div className="payment-tabs">
                <button className={`payment-tab ${method === 'card' ? 'active' : ''}`} onClick={() => setMethod('card')}>
                  <CreditCard size={18} /> {t('chk.method_card')}
                </button>
                <button className={`payment-tab ${method === 'paypal' ? 'active' : ''}`} onClick={() => setMethod('paypal')}>
                  💙 {t('chk.method_paypal')}
                </button>
              </div>

              <form onSubmit={handlePay} className="payment-form">
                {method === 'card' ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">{t('chk.label_number')}</label>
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
                        {t('chk.errors.demo_hint')}
                      </span>
                    </div>

                    <div className="form-group">
                      <label className="form-label">{t('chk.label_holder')}</label>
                      <input
                        type="text"
                        className={`form-input ${errors.holder ? 'error' : ''}`}
                        placeholder={t('chk.placeholder_holder')}
                        value={card.holder}
                        onChange={e => setCard(c => ({ ...c, holder: e.target.value }))}
                      />
                      {errors.holder && <span className="form-error">{errors.holder}</span>}
                    </div>

                    <div className="card-row">
                      <div className="form-group">
                        <label className="form-label">{t('chk.label_expiry')}</label>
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
                        <label className="form-label">{t('chk.label_cvv')}</label>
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
                    <p className="text-muted">{t('chk.paypal_desc')}</p>
                  </div>
                )}

                <div className="checkout-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setStep('summary')}>← {t('chk.btn_back')}</button>
                  <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                    {loading ? <><span className="spinner" /> {t('chk.processing')}</> : `${t('chk.btn_pay')} $${course.price}`}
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
