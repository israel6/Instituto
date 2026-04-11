/**
 * Navbar.tsx
 * Barra de navegación principal.
 * Muestra el logo, enlaces de navegación, selector de idioma (banderas EC/GB),
 * menú de usuario autenticado y botón de inicio de sesión.
 */
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search, Phone, LogOut, User, LayoutDashboard, Menu, X, ChevronDown
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import './Navbar.css';

function setGoogleTranslateLang(lang: string) {
  const domain = window.location.hostname === 'localhost' ? 'localhost' : window.location.hostname;
  document.cookie = `googtrans=/es/${lang}; path=/; domain=${domain}`;
  document.cookie = `googtrans=/es/${lang}; path=/`;
  window.location.reload();
}

export default function Navbar() {
  const { state, logout, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    showToast('Sesión cerrada', 'info');
    navigate('/');
    setAvatarOpen(false);
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="navbar glass">
      <div className="container navbar-inner">
        {/* Logo */}
        <Link to="/" className="navbar-logo">
          <div className="navbar-logo-icon">
            <img src="/logo3.png" alt="SIHR Logo" style={{ height: '75px', objectFit: 'contain' }} />
          </div>
          <div className="navbar-logo-text">
            <span className="logo-title">SIHR</span>
            <span className="logo-subtitle">Superior Institute of Human Rights</span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <div className="navbar-links">
          <Link to="/" className={`navbar-link ${isActive('/') ? 'active' : ''}`}>Inicio</Link>
          <div className="navbar-link dropdown-parent historia-dropdown">
            Historia <ChevronDown size={14} />
            <div className="historia-menu">
              <Link to="/quienes-somos" className="historia-item">Quiénes Somos</Link>
              <Link to="/cuerpo-de-paz" className="historia-item">Cuerpo de Paz Internacional</Link>
            </div>
          </div>
          <Link to="/catalog" className={`navbar-link ${isActive('/catalog') ? 'active' : ''} dropdown-parent`}>
            Certificaciones <ChevronDown size={14} />
          </Link>
          <Link to="/register" className={`navbar-link ${isActive('/register') ? 'active' : ''}`}>Regístrate</Link>
          <Link to="#" className="navbar-link">Información</Link>
        </div>

        {/* Right Side */}
        <div className="navbar-right">
          <button className="icon-btn search-btn"><Search size={18} /></button>

          <Link to="/contacto" className="contact-btn">
            <Phone size={14} /> Contacto
          </Link>

          {state.isAuthenticated ? (
            <div className="avatar-menu">
              <button className="avatar-trigger" onClick={() => setAvatarOpen(prev => !prev)}>
                <div className="avatar">
                  {state.user?.names ? state.user.names.charAt(0).toUpperCase() : 'U'}
                </div>
                <span className="avatar-name">{state.user?.names?.split(' ')[0] || 'Estudiante'}</span>
                <ChevronDown size={14} className={`avatar-chevron ${avatarOpen ? 'open' : ''}`} />
              </button>
              {avatarOpen && (
                <div className="navbar-dropdown">
                  <div className="dropdown-header">
                    <div className="avatar avatar-lg">{state.user?.names ? state.user.names.charAt(0).toUpperCase() : 'U'}</div>
                    <div>
                      <p className="dropdown-name">{state.user?.names} {state.user?.lastname}</p>
                      <p className="dropdown-email">{state.user?.email}</p>
                    </div>
                  </div>
                  <div className="dropdown-divider" />
                  {state.user?.roles?.some(r => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN') ? (
                    <Link to="/admin" className="dropdown-item" onClick={() => setAvatarOpen(false)}>
                      <LayoutDashboard size={15} /> Panel de Administrador
                    </Link>
                  ) : (
                    <Link to="/dashboard" className="dropdown-item" onClick={() => setAvatarOpen(false)}>
                      <LayoutDashboard size={15} /> Mi Dashboard
                    </Link>
                  )}
                  <Link to="/dashboard?tab=profile" className="dropdown-item" onClick={() => setAvatarOpen(false)}>
                    <User size={15} /> Mi Perfil
                  </Link>
                  <div className="dropdown-divider" />
                  <button className="dropdown-item danger" onClick={handleLogout}>
                    <LogOut size={15} /> Cerrar Sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="navbar-auth">
              <Link to="/login" className="btn btn-primary btn-sm login-btn">Iniciar Sesión</Link>
            </div>
          )}

          {/* Language flags - extremo derecho */}
          <div className="lang-switcher">
            <button className="lang-flag" onClick={() => setGoogleTranslateLang('en')} title="English">
              <img src="https://flagcdn.com/w40/gb.png" alt="English" width="28" height="20" />
            </button>
            <button className="lang-flag" onClick={() => setGoogleTranslateLang('es')} title="Español">
              <img src="https://flagcdn.com/w40/ec.png" alt="Español" width="28" height="20" />
            </button>
          </div>

          {/* Mobile Hamburger */}
          <button
            className="navbar-hamburger"
            onClick={() => setMenuOpen(prev => !prev)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="navbar-mobile-menu glass">
          <Link to="/" className="mobile-link" onClick={() => setMenuOpen(false)}>Inicio</Link>
          <div className="mobile-link">Historia</div>
          <Link to="/catalog" className="mobile-link" onClick={() => setMenuOpen(false)}>Certificaciones</Link>
          <Link to="/register" className="mobile-link" onClick={() => setMenuOpen(false)}>Regístrate</Link>
          <div className="mobile-link">Información</div>
          {state.isAuthenticated ? (
            <>
              {state.user?.roles?.some(r => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN') ? (
                <Link to="/admin" className="mobile-link" onClick={() => setMenuOpen(false)}>Panel de Administrador</Link>
              ) : (
                <Link to="/dashboard" className="mobile-link" onClick={() => setMenuOpen(false)}>Dashboard</Link>
              )}
              <button className="mobile-link danger" onClick={() => { handleLogout(); setMenuOpen(false); }}>
                Cerrar sesión
              </button>
            </>
          ) : (
            <Link to="/login" className="mobile-link primary" onClick={() => setMenuOpen(false)}>Iniciar Sesión</Link>
          )}
        </div>
      )}
    </nav>
  );
}
