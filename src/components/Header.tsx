import { useState, useRef, useEffect } from 'react';
import QuienesSomosModal from './QuienesSomosModal';
import ContactosModal from './ContactosModal';
import LanguageModal from './LanguageModal';
import { useNavigate, Link } from 'react-router-dom';
import { Menu, X, ChevronDown, User as UserIcon, LayoutDashboard, LogOut, Globe } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTranslation } from 'react-i18next';

interface HeaderProps {
  onRegister: () => void;
  onLogin: () => void;
}

export default function Header({ onRegister, onLogin }: HeaderProps) {
  const { t, i18n } = useTranslation();
  const { state, logout } = useApp();
  const [showQuienesSomos, setShowQuienesSomos] = useState(false);
  const [showContactos, setShowContactos] = useState(false);
  const [showLanguage, setShowLanguage] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef<HTMLDivElement>(null);

  const setLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    setShowLanguage(false);
    setIsMenuOpen(false);
  };

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setShowUserMenu(false);
  };

  return (
    <>
      <header className="relative w-full z-50 transition-all duration-300" style={{
        backgroundImage: 'linear-gradient(rgba(42, 58, 16, 0.4), rgba(26, 42, 8, 0.5)), url("/img/header-bg.jpg")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}>
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `
              radial-gradient(ellipse 80px 60px at 5% 20%, #1a2a08 0%, transparent 100%),
              radial-gradient(ellipse 120px 80px at 15% 70%, #5a7a28 0%, transparent 100%),
              radial-gradient(ellipse 60px 100px at 25% 40%, #1a2a08 0%, transparent 100%),
              radial-gradient(ellipse 100px 70px at 35% 80%, #2d4012 0%, transparent 100%),
              radial-gradient(ellipse 90px 55px at 45% 15%, #6a8a30 0%, transparent 100%),
              radial-gradient(ellipse 70px 90px at 55% 60%, #1a2a08 0%, transparent 100%),
              radial-gradient(ellipse 110px 65px at 65% 30%, #4a6a1e 0%, transparent 100%),
              radial-gradient(ellipse 85px 75px at 75% 75%, #1a2a08 0%, transparent 100%),
              radial-gradient(ellipse 95px 60px at 85% 45%, #5a7a28 0%, transparent 100%),
              radial-gradient(ellipse 65px 85px at 95% 20%, #2d4012 0%, transparent 100%),
              radial-gradient(ellipse 100px 80px at 50% 85%, #3d5218 0%, transparent 100%)
            `
          }}
        />

        <div className="relative z-10 px-6 py-4">
          <div className="flex justify-between lg:grid lg:grid-cols-3 items-center">
            {/* IZQUIERDA: LOGO PEACE CORPS */}
            <div className="flex items-center justify-start">
              <img
                src="/peace_corps.png"
                alt="Peace Corps"
                className="h-24 md:h-32 w-auto object-contain drop-shadow-lg"
              />
            </div>

            {/* CENTRO: BOTÓN QUIENES SOMOS */}
            <div className="hidden lg:flex justify-center">
              <button
                onClick={() => setShowQuienesSomos(true)}
                className="min-w-[200px] min-h-[35px] px-8 py-2.5 font-bold text-sm tracking-widest uppercase border-2 transition-all duration-300 hover:scale-105 active:scale-95"
                style={{
                  border: '2px solid #c8a94a',
                  color: '#c8a94a',
                  borderColor: '#c8a94a',
                  background: 'rgba(0,0,0,0.4)',
                  letterSpacing: '0.20em',
                  boxShadow: '0 0 15px rgba(200,169,74,0.3)'
                }}
              >
                {t('nav.about')}
              </button>
            </div>

            {/* DERECHA: LOGO COMPACT + IDIOMA */}
            <div className="flex items-center justify-end gap-5">
              <button
                onClick={() => setShowLanguage(true)}
                style={{
                  background: 'linear-gradient(135deg, #b8941a, #e6c96a)',
                  color: '#1a2a08',
                }}
                className="min-w-[100px] min-h-[30px] hidden lg:flex items-center justify-center gap-2 text-amber-500 font-bold tracking-widest uppercase text-[10px] px-4 py-1.5 hover:bg-amber-600/10 transition-all rounded-full shadow-md"
              >
                <Globe size={14} /> {i18n.language === 'es' ? 'Idioma' : 'Language'}
              </button>

              <img
                src="/compct.png"
                alt="UN Global Compact"
                className="h-24 md:h-32 w-auto object-contain drop-shadow-lg"
                style={{ filter: 'brightness(1.2) contrast(1.1)' }}
              />
            </div>
          </div>

          <div className="header-mobile-toggle flex lg:hidden flex-col items-center justify-center mt-4 pt-4 border-t border-amber-500/20 gap-3">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="min-w-[220px] flex items-center justify-center gap-3 font-bold tracking-[0.1em] uppercase text-xs px-6 py-3 transition-all active:scale-95 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #b8941a, #e6c96a)',
                color: '#1a2a08',
                clipPath: 'polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)',
                boxShadow: '0 5px 20px rgba(0,0,0,0.4)'
              }}
            >
              {isMenuOpen ? (
                <>
                  <X size={18} /> {i18n.language === 'es' ? 'Cerrar Menú' : 'Close Menu'}
                </>
              ) : (
                <>
                  <Menu size={18} /> {i18n.language === 'es' ? 'Menú Principal' : 'Main Menu'}
                </>
              )}
            </button>
          </div>

          <nav className="hidden lg:flex items-center justify-center gap-6 mt-3 pt-3 border-t border-amber-700/40">
            <button
              className="min-w-[150px] min-h-[35px] px-5 py-1.5 text-sm font-semibold tracking-wider uppercase text-stone-300 hover:text-amber-400 transition-all duration-300"
              style={{
                background: 'linear-gradient(135deg, #b8941a, #e6c96a)',
                color: '#1a2a08',
                clipPath: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)'
              }}
              onClick={() => navigate('/')}
            >
              {t('nav.home')}
            </button>

            {!state.isAuthenticated ? (
              <>
                <button
                  onClick={() => navigate('/register')}
                  className="min-w-[150px] min-h-[35px] px-5 py-1.5 text-sm font-semibold tracking-wider uppercase transition-all duration-300 hover:scale-105"
                  style={{
                    background: 'linear-gradient(135deg, #b8941a, #e6c96a)',
                    color: '#1a2a08',
                    clipPath: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)'
                  }}
                >
                  {t('nav.register')}
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="min-w-[150px] min-h-[35px] px-5 py-1.5 text-sm font-semibold tracking-wider uppercase transition-all duration-300 hover:scale-105"
                  style={{
                    background: 'linear-gradient(135deg, #b8941a, #e6c96a)',
                    color: '#1a2a08',
                    clipPath: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)'
                  }}
                >
                  {t('nav.login')}
                </button>
              </>
            ) : (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="min-w-[180px] min-h-[35px] px-5 py-1.5 text-sm font-bold tracking-wider uppercase transition-all duration-300 border border-amber-600/50 flex items-center justify-center gap-2"
                  style={{
                    color: '#e6c96a',
                    background: showUserMenu ? 'rgba(200,169,74,0.25)' : 'rgba(200,169,74,0.1)',
                    clipPath: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)',
                    boxShadow: showUserMenu ? '0 0 15px rgba(200,169,74,0.2)' : 'none'
                  }}
                >
                  <UserIcon size={16} />
                  {t('nav.profile')} <ChevronDown size={14} className={`transition-transform duration-300 ${showUserMenu ? 'rotate-180' : ''}`} />
                </button>

                {showUserMenu && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-72 z-[100]">
                    <div className="bg-stone-900/95 border border-amber-500/30 shadow-2xl overflow-hidden backdrop-blur-xl rounded-sm">
                      <div className="p-5 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1a2408 0%, #2d4012 100%)' }}>
                        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />
                        <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1 opacity-80">
                          {i18n.language === 'es' ? 'Sesión Activa' : 'Active Session'}
                        </p>
                        <p className="text-base font-bold text-stone-100 truncate">{state.user?.names}</p>
                      </div>

                      <div className="p-2 bg-black/40">
                        {state.user?.roles?.some(r => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN') ? (
                          <Link
                            to="/admin"
                            className="flex items-center gap-4 px-6 py-4 text-sm font-bold tracking-widest uppercase text-amber-500 hover:bg-amber-500/10 hover:text-amber-400 transition-all duration-200 border-b border-white/5"
                            onClick={() => setShowUserMenu(false)}
                          >
                            <LayoutDashboard size={18} /> Panel Admin
                          </Link>
                        ) : (
                          <Link
                            to="/dashboard"
                            className="flex items-center gap-4 px-6 py-4 text-sm font-bold tracking-widest uppercase text-stone-300 hover:bg-amber-500/10 hover:text-amber-400 transition-all duration-200 border-b border-white/5"
                            onClick={() => setShowUserMenu(false)}
                          >
                            <LayoutDashboard size={18} className="text-amber-600" /> {t('nav.dashboard')}
                          </Link>
                        )}

                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-4 px-6 py-4 text-sm font-bold tracking-widest uppercase text-stone-300 hover:bg-red-900/20 hover:text-red-400 transition-all duration-200"
                        >
                          <LogOut size={18} className="text-red-500" /> {t('nav.logout')}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              className="min-w-[150px] min-h-[35px] px-5 py-1.5 text-sm font-semibold tracking-wider uppercase text-stone-300 hover:text-amber-400 transition-all duration-300"
              style={{
                background: 'linear-gradient(135deg, #b8941a, #e6c96a)',
                color: '#1a2a08',
                clipPath: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)'
              }}
              onClick={() => navigate('/catalog')}
            >
              {t('nav.courses')}
            </button>
            <button
              onClick={() => setShowContactos(true)}
              className="min-w-[150px] min-h-[35px] px-5 py-1.5 text-sm font-semibold tracking-wider uppercase text-stone-300 hover:text-amber-400 transition-all duration-300"
              style={{
                background: 'linear-gradient(135deg, #b8941a, #e6c96a)',
                color: '#1a2a08',
                clipPath: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)'
              }}
            >
              {t('nav.contacts')}
            </button>
          </nav>

          {/* Menú Móvil */}
          {isMenuOpen && (
            <div className="lg:hidden mt-4 pt-6 pb-6 px-4 border-t border-amber-700/40 flex flex-col gap-4 bg-black/70 backdrop-blur-lg shadow-2xl rounded-sm">
              <button onClick={() => { navigate('/'); setIsMenuOpen(false); }} className="text-stone-300 uppercase tracking-widest text-xs py-2 border-b border-white/5">{t('nav.home')}</button>

              {!state.isAuthenticated ? (
                <>
                  <button onClick={() => { navigate('/register'); setIsMenuOpen(false); }} className="text-stone-300 uppercase tracking-widest text-xs py-2 border-b border-white/5">{t('nav.register')}</button>
                  <button onClick={() => { navigate('/login'); setIsMenuOpen(false); }} className="text-stone-300 uppercase tracking-widest text-xs py-2 border-b border-white/5">{t('nav.login')}</button>
                </>
              ) : (
                <>
                  <button onClick={() => { handleLogout(); setIsMenuOpen(false); }} className="text-red-400 uppercase tracking-widest text-xs py-2">{t('nav.logout')}</button>

                </>
              )}
              <button onClick={() => { navigate('/dashboard'); setIsMenuOpen(false); }} className="text-stone-300 uppercase tracking-widest text-xs py-2 border-b border-white/5">{t('nav.dashboard')}</button>

              <button onClick={() => { navigate('/catalog'); setIsMenuOpen(false); }} className="text-stone-300 uppercase tracking-widest text-xs py-2 border-b border-white/5">{t('nav.courses')}</button>
              <button onClick={() => { setShowContactos(true); setIsMenuOpen(false); }} className="text-stone-300 uppercase tracking-widest text-xs py-2">{t('nav.contacts')}</button>
              <button onClick={() => { setShowQuienesSomos(true); setIsMenuOpen(false); }} className="text-amber-500 font-bold uppercase tracking-widest text-xs py-2">{t('nav.about')}</button>
              <button
                onClick={() => setShowLanguage(true)}
                className="min-w-[180px] flex items-center justify-center gap-2 font-bold tracking-[0.15em] uppercase text-[10px] px-4 py-2 transition-all border border-amber-500/40 bg-black/40 text-amber-500 rounded-sm"
                style={{
                  clipPath: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)'
                }}
              >
                <Globe size={14} /> {i18n.language === 'es' ? 'Cambiar Idioma' : 'Change Language'}
              </button>
            </div>

          )}
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, #c8a94a, #e6c96a, #c8a94a, transparent)' }} />
      </header>

      <QuienesSomosModal isOpen={showQuienesSomos} onClose={() => setShowQuienesSomos(false)} />
      <ContactosModal isOpen={showContactos} onClose={() => setShowContactos(false)} />
      <LanguageModal
        isOpen={showLanguage}
        onClose={() => setShowLanguage(false)}
        onSelectLanguage={setLanguage}
      />
    </>
  );
}
