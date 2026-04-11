import { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Chrome } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { authService } from '../services/auth.service';
import './Register.css';

export default function Register() {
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
    if (!form.names.trim() || form.names.trim().length < 2) e.names = 'Mín. 2 caracteres';
    if (!form.lastname.trim() || form.lastname.trim().length < 2) e.lastname = 'Mín. 2 caracteres';
    if (!form.email) e.email = 'Requerido';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Inválido';
    if (!form.password) e.password = 'Requerido';
    else if (form.password.length < 8) e.password = 'Mín. 8 caracteres';
    if (form.password !== form.confirm) e.confirm = 'No coinciden';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);

    // Generar un username derivado del email, truncado a 20 caracteres (min 5, max 20)
    let emailPrefix = form.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '');
    if (emailPrefix.length < 5) emailPrefix = (emailPrefix + 'user1234').substring(0, 5);
    const username = emailPrefix.substring(0, 20);

    // Asegurarse de enviar 'surname' aunque sea opcional para el backend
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
        showToast('¡Registro iniciado! Por favor verifica tu correo.', 'success');
      } else {
        const msg = data.message || (data as { error?: string }).error || 'No se pudo completar el registro.';
        setErrors({ general: msg });
        showToast(msg, 'error');
      }
    } catch (err: any) {
      const serverMsg = err.response?.data?.message || err.response?.data?.error;
      if (serverMsg && err.response?.status < 500) {
        setErrors({ general: serverMsg });
        showToast(serverMsg, 'error');
      } else {
        setErrors({ general: 'Error de conexión con el servidor.' });
        showToast('Error de conexión con el servidor.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    const mockUser = { id: 'demo-1', names: form.names || 'Demo', lastname: form.lastname || 'User', email: form.email || 'demo@sihr.com', createdAt: new Date().toISOString() };
    login(mockUser, 'demo-token-123');
    showToast('¡Sesión demo iniciada!', 'success');
    navigate('/dashboard');
  };

  const handleGoogleSuccess = async (response: CredentialResponse) => {
    if (!response.credential) return;
    setLoading(true);
    try {
      const { data } = await authService.registerWithGoogle(response.credential, true);
      const token = data.jwt || data.token || data.data?.token;

      // Si la respuesta es exitosa o contiene un token
      if (token || data.success) {
        const user = {
          id: data.username || 'google-user',
          names: data.username || 'Usuario Google',
          lastname: '',
          email: ''
        };
        // Si nos da token iniciamos sesión directo, de lo contrario lo enviamos al login
        if (token) {
          login(user, token);
          showToast('¡Cuenta creada exitosamente!', 'success');
          navigate('/dashboard');
        } else {
          showToast('¡Registro con Google exitoso! Inicia sesión.', 'success');
          navigate('/login');
        }
      } else {
        showToast(data.message || 'No se pudo completar el registro con Google.', 'error');
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Error en el servidor al registrar con Google.', 'error');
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
            <h1 className="auth-title font-display">Verifica tu correo</h1>
            <p className="auth-subtitle" style={{ marginTop: '1rem' }}>
              Hemos enviado un enlace de confirmación a:<br />
              <strong>{registeredEmail}</strong>
            </p>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-light)', marginTop: '20px', marginBottom: '30px' }}>
            Revisa tu bandeja de entrada (y la carpeta de spam o correo no deseado) y haz clic en el enlace para activar tu cuenta.
          </p>
          <Link to="/login" className="btn btn-outline btn-lg auth-submit w-full" style={{ display: 'inline-block', lineHeight: '1.5' }}>
            Ir al inicio de sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="register-page" style={{ background: 'linear-gradient(135deg, #2a3a10 0%, #1a2a08 100%)', minHeight: '100-screen' }}>
      <div className="register-card animate-slide-up" style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(200,169,74,0.2)', borderRadius: '4px' }}>
        <div className="register-logo">
          <img src="/logo3.png" alt="SIHR" className="register-logo-img" style={{ filter: 'drop-shadow(0 0 10px rgba(200,169,74,0.3))' }} />
        </div>

        <h1 className="register-title font-display" style={{ color: '#fff', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Crea tu cuenta gratis</h1>
        <p className="register-subtitle" style={{ color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.2em' }}>Accede desde cualquier parte del mundo</p>

        {errors.general && <div className="register-error-box" style={{ background: 'rgba(255,0,0,0.1)', borderLeft: '3px solid #f00', color: '#ffbaba', padding: '10px', fontSize: '12px', marginBottom: '20px' }}>{errors.general}</div>}

        <form onSubmit={handleSubmit} className="register-form" noValidate>
          <div className="r-form-row">
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>NOMBRES</label>
              <input type="text" className={`r-form-input ${errors.names ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="María José" value={form.names} onChange={e => set('names', e.target.value)} />
              {errors.names && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.names}</span>}
            </div>
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>A. PATERNO</label>
              <input type="text" className={`r-form-input ${errors.lastname ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="Andrade" value={form.lastname} onChange={e => set('lastname', e.target.value)} />
              {errors.lastname && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.lastname}</span>}
            </div>
          </div>

          <div className="r-form-row">
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: 'rgba(255,255,255,0.4)', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>A. MATERNO (OPCIONAL)</label>
              <input type="text" className={`r-form-input`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                placeholder="Gómez" value={form.surname} onChange={e => set('surname', e.target.value)} />
            </div>
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>CORREO ELECTRÓNICO</label>
              <input type="email" className={`r-form-input ${errors.email ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="tu@email.com" value={form.email} onChange={e => set('email', e.target.value)} />
              {errors.email && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.email}</span>}
            </div>
          </div>

          <div className="r-form-row">
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>CONTRASEÑA</label>
              <input type="password" className={`r-form-input ${errors.password ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="Mín. 8 caracteres" value={form.password} onChange={e => set('password', e.target.value)} />
              {errors.password && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.password}</span>}
            </div>
            <div className="r-form-group">
              <label className="r-form-label" style={{ color: '#c8a94a', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.1em' }}>CONFIRMAR</label>
              <input type="password" className={`r-form-input ${errors.confirm ? 'error' : ''}`}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(200,169,74,0.2)', color: '#fff' }}
                placeholder="Repite tu contraseña" value={form.confirm} onChange={e => set('confirm', e.target.value)} />
              {errors.confirm && <span style={{ color: '#ff4d4d', fontSize: '0.75rem' }}>{errors.confirm}</span>}
            </div>
          </div>

          <p className="register-terms" style={{ color: 'rgba(255,255,255,0.4)', fontSize: '9px', textAlign: 'center', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Al registrarte aceptas nuestros Términos de uso y Política de privacidad.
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
            {loading ? 'Procesando...' : 'Crear cuenta gratis'}
          </button>
        </form>

        <div className="register-divider"><span style={{ color: 'rgba(255,255,255,0.3)', background: 'transparent' }}>o regístrate con</span></div>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {
              showToast('Falló el registro con Google', 'error');
            }}
            useOneTap
            shape="rectangular"
            theme="filled_black"
            text="signup_with"
            size="large"
          />
        </div>

        <p className="register-login-link" style={{ color: 'rgba(255,255,255,0.5)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          ¿Ya tienes cuenta? <Link to="/login" style={{ color: '#c8a94a', fontWeight: 'bold' }}>Inicia sesión</Link>
        </p>
      </div>
    </div>
  );
}
