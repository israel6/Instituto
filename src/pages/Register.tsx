import { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { authService } from '../services/auth.service';
import { useTranslation } from 'react-i18next';
import './Register.css';

export default function Register() {
  const { t } = useTranslation();
  const { login, showToast } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    names: '',
    lastname: '',
    surname: '',
    email: '',
    password: '',
    confirm: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.names.trim() || form.names.trim().length < 2) e.names = t('auth.errors.min_2');
    if (!form.lastname.trim() || form.lastname.trim().length < 2) e.lastname = t('auth.errors.min_2');
    if (!form.email) e.email = t('auth.errors.required');
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = t('auth.errors.invalid_email');
    if (!form.password) e.password = t('auth.errors.required');
    else if (form.password.length < 8) e.password = t('auth.errors.min_8');
    if (form.password !== form.confirm) e.confirm = t('auth.errors.no_match');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);

    let emailPrefix = form.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '');
    if (emailPrefix.length < 5) emailPrefix = (emailPrefix + 'user1234').substring(0, 5);
    const username = emailPrefix.substring(0, 20);

    const defaultSurname = form.surname && form.surname.trim().length >= 2 ? form.surname.trim() : 'N/A';

    try {
      const { data } = await authService.register({
        email: form.email,
        password: form.password,
        names: form.names.trim(),
        lastname: form.lastname.trim(),
        surname: defaultSurname,
        username: username,
        acceptedTerms: true
      });
      if (data.success || data.message === 'User registered successfully') {
        setRegisteredEmail(form.email);
        showToast(t('auth.errors.general_error'), 'success'); // O un mensaje de éxito traducido si prefieres
      } else {
        const msg = data.message || (data as { error?: string }).error || t('auth.errors.general_error');
        setErrors({ general: msg });
        showToast(msg, 'error');
      }
    } catch (err: any) {
      const serverMsg = err.response?.data?.message || err.response?.data?.error;
      if (serverMsg && err.response?.status < 500) {
        setErrors({ general: serverMsg });
        showToast(serverMsg, 'error');
      } else {
        setErrors({ general: t('auth.errors.connection_error') });
        showToast(t('auth.errors.connection_error'), 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (response: CredentialResponse) => {
    if (!response.credential) return;
    setLoading(true);
    try {
      const { data } = await authService.registerWithGoogle(response.credential, true);
      const token = data.jwt || data.token || data.data?.token;

      if (token || data.success) {
        const user = {
          id: data.username || 'google-user',
          names: data.username || 'Usuario Google',
          lastname: '',
          email: ''
        };
        if (token) {
          login(user, token);
          showToast('Success!', 'success');
          navigate('/dashboard');
        } else {
          showToast('Success!', 'success');
          navigate('/login');
        }
      } else {
        showToast(data.message || t('auth.errors.google_failed'), 'error');
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || t('auth.errors.connection_error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  if (registeredEmail) {
    return (
      <div className="auth-page">
        <div className="auth-bg" />
        <div className="auth-card card animate-slide-up text-center">
          <div className="auth-header">
            <div className="auth-emoji">✉️</div>
            <h1 className="auth-title font-display">{t('auth.verify_title')}</h1>
            <p className="auth-subtitle" style={{ marginTop: '1rem' }}>
              {t('auth.verify_desc')}<br />
              <strong>{registeredEmail}</strong>
            </p>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-light)', marginTop: '20px', marginBottom: '30px' }}>
            {t('auth.verify_instruction')}
          </p>
          <Link to="/login" className="btn btn-outline btn-lg auth-submit w-full" style={{ display: 'inline-block', lineHeight: '1.5' }}>
            {t('auth.go_to_login')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="register-page" style={{ background: 'linear-gradient(135deg, #2a3a10 0%, #1a2a08 100%)', minHeight: '100vh' }}>
      <div className="register-card animate-slide-up" style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(200,169,74,0.2)', borderRadius: '4px' }}>
        <div className="register-logo">
          <img src="/logo3.png" alt="SIHR" className="register-logo-img" style={{ filter: 'drop-shadow(0 0 10px rgba(200,169,74,0.3))' }} />
        </div>

        <h1 className="register-title font-display" style={{ color: '#fff', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {t('auth.register_title')}
        </h1>
        <p className="register-subtitle" style={{ color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.2em' }}>
          {t('auth.register_subtitle')}
        </p>

        {errors.general && <div className="register-error-box" style={{ background: 'rgba(255,0,0,0.1)', borderLeft: '3px solid #f00', color: '#ffbaba', padding: '10px', fontSize: '12px', marginBottom: '20px' }}>{errors.general}</div>}

        <form onSubmit={handleSubmit} className="register-form" noValidate>
          <div className="r-form-row">
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>
                {t('auth.names')}
              </label>
              <input type="text" className={`r-form-input ${errors.names ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="María José" value={form.names} onChange={e => set('names', e.target.value)} />
              {errors.names && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.names}</span>}
            </div>
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>
                {t('auth.lastname')}
              </label>
              <input type="text" className={`r-form-input ${errors.lastname ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="Andrade" value={form.lastname} onChange={e => set('lastname', e.target.value)} />
              {errors.lastname && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.lastname}</span>}
            </div>
          </div>

          <div className="r-form-row">
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: 'rgba(255,255,255,0.4)', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>
                {t('auth.surname')}
              </label>
              <input type="text" className={`r-form-input`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                placeholder="Gómez" value={form.surname} onChange={e => set('surname', e.target.value)} />
            </div>
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>
                {t('auth.email')}
              </label>
              <input type="email" className={`r-form-input ${errors.email ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="tu@email.com" value={form.email} onChange={e => set('email', e.target.value)} />
              {errors.email && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.email}</span>}
            </div>
          </div>

          <div className="r-form-row">
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>
                {t('auth.password')}
              </label>
              <input type="password" className={`r-form-input ${errors.password ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="Mín. 8 caracteres" value={form.password} onChange={e => set('password', e.target.value)} />
              {errors.password && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.password}</span>}
            </div>
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>
                {t('auth.confirm')}
              </label>
              <input type="password" className={`r-form-input ${errors.confirm ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="Repite tu contraseña" value={form.confirm} onChange={e => set('confirm', e.target.value)} />
              {errors.confirm && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.confirm}</span>}
            </div>
          </div>

          <p className="register-terms" style={{ color: 'rgba(255,255,255,0.4)', fontSize: '9px', textAlign: 'center', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            {t('auth.terms')}
          </p>

          <button type="submit" className="r-btn-submit" disabled={loading}
            style={{
              background: 'linear-gradient(135deg, #b8941a, #e6c96a)',
              color: '#1a2a08',
              clipPath: 'polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)',
              fontWeight: 'bold',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              padding: '15px',
              border: 'none',
              cursor: 'pointer',
              width: '100%',
              transition: 'transform 0.2s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
          >
            {loading ? <span className="spinner" style={{ marginRight: '8px' }} /> : null}
            {loading ? t('auth.processing') : t('auth.create_account')}
          </button>
        </form>

        <div className="register-divider">
          <span style={{ color: 'rgba(255,255,255,0.3)', background: 'transparent' }}>
            {t('auth.or_register_with')}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {
              showToast(t('auth.errors.google_failed'), 'error');
            }}
            useOneTap
            shape="rectangular"
            theme="filled_black"
            text="signup_with"
            size="large"
          />
        </div>

        <p className="register-login-link" style={{ color: 'rgba(255,255,255,0.5)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {t('auth.already_have_account')} <Link to="/login" style={{ color: '#c8a94a', fontWeight: 'bold' }}>{t('auth.login_now')}</Link>
        </p>
      </div>
    </div>
  );
}
