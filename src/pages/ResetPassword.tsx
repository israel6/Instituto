import { useState, FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { authService } from '../services/auth.service';
import { useTranslation } from 'react-i18next';
import './Login.css';

export default function ResetPassword() {
  const { t } = useTranslation();
  const { showToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';

  const [token, setToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isTokenFixed = !!tokenFromUrl;

  const validate = () => {
    if (!token) return t('auth.new_pwd.error_token');
    if (password.length < 8) return t('auth.new_pwd.error_min');
    if (password !== passwordConfirmation) return t('auth.new_pwd.error_match');
    return '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const valError = validate();
    if (valError) return setError(valError);

    setLoading(true);
    setError('');
    
    try {
      const { data } = await authService.resetPassword(token, password);
      showToast(data.message || t('auth.new_pwd.success_toast'), 'success');
      navigate('/login');
    } catch (err: any) {
      setError(err.response?.data?.message || t('auth.new_pwd.error_toast'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg" />
      <div className="auth-card card animate-slide-up">
        <div className="auth-header">
          <div className="auth-emoji">🛡️</div>
          <h1 className="auth-title font-display">{t('auth.new_pwd.title')}</h1>
          <p className="auth-subtitle">{t('auth.new_pwd.subtitle')}</p>
        </div>

        {error && <div className="auth-error-box">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label className="form-label">{t('auth.new_pwd.label_token')}</label>
            <input
              type="text"
              className="form-input"
              placeholder={t('auth.new_pwd.placeholder_token')}
              value={token}
              onChange={e => setToken(e.target.value)}
              disabled={isTokenFixed}
            />
          </div>

          <div className="form-group">
            <label className="form-label">{t('auth.new_pwd.label_pwd')}</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-input"
                placeholder={t('auth.new_pwd.placeholder_pwd')}
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={{ paddingRight: '44px' }}
              />
              <button type="button" className="pwd-toggle" onClick={() => setShowPwd(p => !p)}>
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">{t('auth.new_pwd.label_confirm')}</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-input"
                placeholder={t('auth.new_pwd.placeholder_pwd')}
                value={passwordConfirmation}
                onChange={e => setPasswordConfirmation(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
            {loading ? <span className="spinner" /> : null}
            {loading ? t('auth.new_pwd.saving') : t('auth.new_pwd.submit')}
          </button>
        </form>
      </div>
    </div>
  );
}
