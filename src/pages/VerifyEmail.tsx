import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authService } from '../services/auth.service';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('El enlace de verificación no es válido o está incompleto.');
      return;
    }

    const verify = async () => {
      try {
        await authService.verifyEmail(token);
        setStatus('success');
      } catch (err: any) {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Hubo un error al verificar tu cuenta. Es posible que el enlace haya expirado o la cuenta ya esté verificada.');
      }
    };

    verify();
  }, [token]);

  return (
    <div className="auth-page">
      <div className="auth-bg" />
      <div className="auth-card card animate-slide-up text-center">
        {status === 'loading' && (
          <div>
            <div className="auth-emoji">⏳</div>
            <h1 className="auth-title font-display">Verificando...</h1>
            <p className="auth-subtitle">Espera un momento mientras verificamos tu correo.</p>
            <div className="spinner" style={{ margin: '2rem auto', width: '40px', height: '40px' }} />
          </div>
        )}

        {status === 'success' && (
          <div>
            <div className="auth-emoji">✅</div>
            <h1 className="auth-title font-display">¡Cuenta Verificada!</h1>
            <p className="auth-subtitle">Tu correo electrónico ha sido confirmado exitosamente.</p>
            <Link to="/login" className="btn btn-primary btn-lg mt-4 w-full" style={{ display: 'inline-block', lineHeight: '1.5' }}>
              Iniciar Sesión
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div>
            <div className="auth-emoji">❌</div>
            <h1 className="auth-title font-display">Error de Verificación</h1>
            <p className="auth-subtitle text-error">{message}</p>
            <Link to="/login" className="btn btn-outline btn-lg mt-4 w-full" style={{ display: 'inline-block', lineHeight: '1.5' }}>
              Volver al inicio
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

