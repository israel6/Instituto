import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { authService } from '../services/auth.service';
import './Login.css';

export default function ForgotPassword() {
  const { showToast } = useApp();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return setError('Ingresa tu correo');
    
    setLoading(true);
    setError('');
    try {
      await authService.forgotPassword(email);
      setSuccess(true);
      showToast('Correo de recuperación enviado.', 'success');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al enviar el correo. Verifica tu conexión.');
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
            <h1 className="auth-title font-display">Revisa tu bandeja</h1>
            <p className="auth-subtitle">Hemos enviado un enlace de recuperación a: <strong>{email}</strong></p>
          </div>
          <Link to="/login" className="btn btn-outline btn-lg auth-submit w-full mt-4" style={{display: 'inline-block', lineHeight: '1.5'}}>
            Volver al login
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
          <h1 className="auth-title font-display">Recuperar contraseña</h1>
          <p className="auth-subtitle">Ingresa tu correo para recibir un token de reseteo.</p>
        </div>
        
        {error && <div className="auth-error-box">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label className="form-label">Correo Electrónico</label>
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
            {loading ? 'Enviando...' : 'Enviar correo de recuperación'}
          </button>
          
          <div style={{marginTop: '24px', textAlign: 'center'}}>
            <Link to="/login" className="auth-link" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}}>
              <ArrowLeft size={16} /> Volver al Inicio de Sesión
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
