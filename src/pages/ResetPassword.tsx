import { useState, FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { authService } from '../services/auth.service';
import './Login.css';

export default function ResetPassword() {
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

  // If token is in URL, lock the input.
  const isTokenFixed = !!tokenFromUrl;

  const validate = () => {
    if (!token) return 'El token es requerido.';
    if (password.length < 8) return 'La contraseña debe tener mínimo 8 caracteres.';
    if (password !== passwordConfirmation) return 'Las contraseñas no coinciden.';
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
      showToast(data.message || 'Contraseña actualizada correctamente.', 'success');
      navigate('/login');
    } catch (err: any) {
      setError(err.response?.data?.message || 'El token ingresado es inválido o ha expirado.');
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
          <h1 className="auth-title font-display">Nueva Contraseña</h1>
          <p className="auth-subtitle">Ingresa tu código de seguridad y tu nueva clave.</p>
        </div>

        {error && <div className="auth-error-box">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label className="form-label">Código de Seguridad (Token)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Ej: d83hbd82b..."
              value={token}
              onChange={e => setToken(e.target.value)}
              disabled={isTokenFixed}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Nueva Contraseña</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-input"
                placeholder="Mínimo 8 caracteres"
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
            <label className="form-label">Confirmar Contraseña</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-input"
                placeholder="Mínimo 8 caracteres"
                value={passwordConfirmation}
                onChange={e => setPasswordConfirmation(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
            {loading ? <span className="spinner" /> : null}
            {loading ? 'Guardando...' : 'Actualizar Contraseña'}
          </button>
        </form>
      </div>
    </div>
  );
}
