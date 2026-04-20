import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { authService } from '../services/auth.service';
import { useTranslation } from 'react-i18next';
import './Login.css';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const { showToast } = useApp();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return setError(t('auth.reset.error_required'));
    
    setLoading(true);
    setError('');
    try {
      await authService.forgotPassword(email);
      setSuccess(true);
      showToast(t('auth.reset.success_toast'), 'success');
    } catch (err: any) {
      setError(err.response?.data?.message || t('auth.reset.error_toast'));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-bg" />
        <div className="auth-card card animate-slide-up text-center">
          <div className="auth-header">
            <div className="auth-emoji">📬</div>
            <h1 className="auth-title font-display">{t('auth.reset.success_title')}</h1>
            <p className="auth-subtitle">{t('auth.reset.success_desc')} <strong>{email}</strong></p>
          </div>
          <Link to="/login" className="btn btn-outline btn-lg auth-submit w-full mt-4" style={{display: 'inline-block', lineHeight: '1.5'}}>
            {t('auth.reset.success_btn')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-bg" />
      <div className="auth-card card animate-slide-up">
        <div className="auth-header">
          <div className="auth-emoji">🔑</div>
          <h1 className="auth-title font-display">{t('auth.reset.title')}</h1>
          <p className="auth-subtitle">{t('auth.reset.subtitle')}</p>
        </div>
        
        {error && <div className="auth-error-box">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label className="form-label">{t('auth.email')}</label>
            <div className="input-with-icon">
              <Mail size={16} className="input-icon" />
              <input
                type="email"
                className="form-input"
                placeholder="tu@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
            {loading ? <span className="spinner" /> : null}
            {loading ? t('auth.reset.sending') : t('auth.reset.submit')}
          </button>
          
          <div style={{marginTop: '24px', textAlign: 'center'}}>
            <Link to="/login" className="auth-link" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}}>
              <ArrowLeft size={16} /> {t('auth.reset.back_to_login')}
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
