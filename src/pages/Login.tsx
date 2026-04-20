import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { authService } from '../services/auth.service';
import { jwtDecode } from 'jwt-decode';
import { useTranslation } from 'react-i18next';
import './Login.css';

type DecodedToken = {
  id?: number | string;
  userId?: number | string;
  appUserId?: number | string;
  sub?: number | string;
};

function resolveNumericId(data: Record<string, unknown>, token?: string): number | null {
  const directId = Number(data.id ?? data.userId ?? data.appUserId);
  if (Number.isFinite(directId)) return directId;

  if (!token) return null;

  try {
    const decoded = jwtDecode<DecodedToken>(token);
    const tokenId = Number(decoded.id ?? decoded.userId ?? decoded.appUserId ?? decoded.sub);
    return Number.isFinite(tokenId) ? tokenId : null;
  } catch {
    return null;
  }
}

export default function Login() {
  const { t } = useTranslation();
  const { login, showToast } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});

  const validate = () => {
    const e: typeof errors = {};
    if (!email) e.email = t('auth.errors.email_required');
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = t('auth.errors.invalid_email');
    if (!password) e.password = t('auth.errors.pwd_required');
    else if (password.length < 6) e.password = t('auth.errors.min_6');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleResend = async () => {
    if (!email) {
      setErrors({ email: t('auth.errors.email_required') });
      return;
    }
    setResending(true);
    try {
      await authService.resendVerification(email);
      showToast(t('auth.resend_success'), 'success');
    } catch (err: any) {
      // Usaremos un mensaje genérico para cualquier fallo en este paso (seguridad y simplicidad)
      showToast(t('auth.email_resend_error'), 'error');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { data } = await authService.login(email, password);
      const payload = data as Record<string, unknown>;

      if (payload.status || payload.jwt) {
        const token = String(payload.jwt || '');
        const numericId = resolveNumericId(payload, token);
        if (!numericId) {
          const msg = t('auth.errors.no_numeric_id');
          setErrors({ general: msg });
          showToast(msg, 'error');
          return;
        }

        const user = {
          id: String(numericId),
          names: String(payload.username || email.split('@')[0]),
          lastname: '',
          email: email,
          roles: Array.isArray(payload.roles) ? (payload.roles as string[]) : []
        };
        login(user, token);
        showToast(t('auth.welcome_back'), 'success');

        const isAdmin = user.roles.some((r: string) =>
          r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN'
        );
        if (isAdmin) {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      } else {
        let msg = String(payload.message || t('auth.errors.login_failed'));
        // Superponemos nuestro mensaje corto si detectamos el del backend
        if (msg.toLowerCase().includes('credenciales son inválidas') || msg.toLowerCase().includes('invalid credentials')) {
          msg = t('auth.errors.invalid_credentials');
        }
        setErrors({ general: msg });
        showToast(msg, 'error');
      }
    } catch (err: unknown) {
      const maybeErr = err as { response?: { status?: number; data?: { message?: string; error?: string } } };
      let serverMsg = maybeErr.response?.data?.message || maybeErr.response?.data?.error;

      if (serverMsg && (maybeErr.response?.status ?? 500) < 500) {
        // Superponemos nuestro mensaje corto aquí también
        if (serverMsg.toLowerCase().includes('credenciales son inválidas') || serverMsg.toLowerCase().includes('invalid credentials')) {
          serverMsg = t('auth.errors.invalid_credentials');
        }
        setErrors({ general: serverMsg });
        showToast(serverMsg, 'error');
      } else {
        showToast(t('auth.errors.server_error'), 'error');
        setErrors({ general: t('auth.errors.db_error') });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (response: CredentialResponse) => {
    if (!response.credential) return;
    setLoading(true);
    try {
      const { data } = await authService.authenticateWithGoogle(response.credential, true);
      const payload = data as Record<string, unknown>;
      const token = String(payload.jwt || '');
      const numericId = resolveNumericId(payload, token);

      if (token && numericId) {
        const user = {
          id: String(numericId),
          names: String(payload.username || 'Usuario Google'),
          lastname: '',
          email: '',
          roles: Array.isArray(payload.roles) ? (payload.roles as string[]) : []
        };
        login(user, token);
        showToast(t('auth.welcome_google'), 'success');

        const isAdmin = user.roles.some((r: string) =>
          r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN'
        );
        if (isAdmin) navigate('/admin');
        else navigate('/dashboard');
      } else {
        showToast(t('auth.errors.google_failed'), 'error');
      }
    } catch (err: unknown) {
      const maybeErr = err as { response?: { data?: { message?: string } } };
      let msg = maybeErr.response?.data?.message || t('auth.errors.server_error');
      if (msg.toLowerCase().includes('google')) {
        showToast(msg, 'error');
      } else {
        showToast(t('auth.errors.google_failed'), 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page" style={{ background: 'linear-gradient(135deg, #2a3a10 0%, #1a2a08 100%)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>

      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] bg-amber-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[40%] h-[40%] bg-green-500/10 blur-[120px] rounded-full" />
      </div>

      <div className="auth-card animate-slide-up" style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(200,169,74,0.2)', borderRadius: '4px', position: 'relative', zIndex: 10, padding: '40px', maxWidth: '400px', width: '90%' }}>
        <div className="auth-header text-center mb-8">
          <img src="/logo3.png" alt="SIHR" style={{ width: '80px', margin: '0 auto 20px', filter: 'drop-shadow(0 0 10px rgba(200,169,74,0.3))' }} />
          <h1 className="auth-title font-display" style={{ color: '#fff', textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '24px' }}>
            {t('auth.login_title')}
          </h1>
          <p className="auth-subtitle" style={{ color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.2em' }}>
            {t('auth.no_account')} <Link to="/register" style={{ color: '#c8a94a', fontWeight: 'bold' }}>{t('auth.register_free')}</Link>
          </p>
        </div>

        <div className="social-buttons" style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {
              showToast(t('auth.errors.google_failed'), 'error');
            }}
            useOneTap
            shape="rectangular"
            theme="filled_black"
            text="continue_with"
            size="large"
          />
        </div>

        <div className="divider" style={{ textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: '20px', position: 'relative' }}>
          <span style={{ background: 'transparent', padding: '0 10px' }}>
            {t('auth.or_continue_email')}
          </span>
        </div>

        {errors.general && (
          <div className="auth-error-box" style={{ background: 'rgba(255,0,0,0.1)', borderLeft: '3px solid #f00', color: '#ffbaba', padding: '10px', fontSize: '12px', marginBottom: '20px' }}>{errors.general}</div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label className="form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>
              EMAIL
            </label>
            <div className="input-with-icon" style={{ position: 'relative' }}>
              <Mail size={16} className="input-icon" style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(200,169,74,0.5)' }} />
              <input
                type="email"
                className={`form-input ${errors.email ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff', padding: '12px 15px 12px 45px', width: '100%', outline: 'none', borderRadius: '2px' }}
                placeholder="tu@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="username"
              />
            </div>
            {errors.email && <span className="form-error" style={{ color: '#ff4d4d', fontSize: '10px', fontWeight: 'bold' }}>{errors.email}</span>}
          </div>

          <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label className="form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>
              {t('auth.password').toUpperCase()}
            </label>
            <div className="input-with-icon" style={{ position: 'relative' }}>
              <Lock size={16} className="input-icon" style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(200,169,74,0.5)' }} />
              <input
                type={showPwd ? 'text' : 'password'}
                className={`form-input ${errors.password ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff', padding: '12px 45px 12px 45px', width: '100%', outline: 'none', borderRadius: '2px' }}
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button type="button" className="pwd-toggle" onClick={() => setShowPwd(p => !p)} style={{ position: 'absolute', right: '15px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer' }}>
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <span className="form-error" style={{ color: '#ff4d4d', fontSize: '10px', fontWeight: 'bold' }}>{errors.password}</span>}
          </div>

          <div className="auth-forgot" style={{ textAlign: 'right' }}>
            <Link to="/forgot-password" style={{ color: 'rgba(255,255,255,0.4)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {t('auth.forgot_pwd')}
            </Link>
          </div>

          <button type="submit" className="auth-submit" disabled={loading}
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
              gap: '10px',
              marginTop: '10px'
            }}
          >
            {loading ? <span className="spinner" style={{ width: '16px', height: '16px', border: '2px solid rgba(26,42,8,0.3)', borderTopColor: '#1a2a08', borderRadius: '50%', animation: 'spin 1s linear infinite' }} /> : null}
            {loading ? t('auth.logging_in') : t('auth.login_btn')}
          </button>
        </form>

        <div style={{ marginTop: '30px', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '20px' }}>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>
            {t('auth.resend_text')}
          </p>
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            style={{
              color: resending ? 'rgba(255,255,255,0.2)' : '#c8a94a',
              background: 'none',
              border: 'none',
              fontWeight: 'bold',
              fontSize: '11px',
              textTransform: 'uppercase',
              cursor: resending ? 'default' : 'pointer',
              letterSpacing: '0.1em',
              transition: 'color 0.2s'
            }}
          >
            {resending ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                <span className="spinner" style={{ width: '12px', height: '12px', border: '2px solid rgba(200,169,74,0.3)', borderTopColor: '#c8a94a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                {t('auth.processing')}
              </span>
            ) : t('auth.resend_btn')}
          </button>
        </div>
      </div>
    </div>
  );
}
