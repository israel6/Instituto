/**
 * Dashboard.tsx
 * Panel principal del estudiante.
 * Muestra el hero de bienvenida, frase del momento, estadísticas de progreso,
 * cursos inscritos, certificados obtenidos y perfil del usuario.
 */
import { useState, FormEvent, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, Award, Clock, Download, Edit3, Save, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Course } from '../types';
import './Dashboard.css';

type Tab = 'courses' | 'certificates' | 'profile';

function normalizeTab(t: string | null): Tab {
  if (t === 'courses' || t === 'certificates' || t === 'profile') return t;
  return 'courses';
}

export default function Dashboard() {
  const { state, showToast, selectCourse } = useApp();
  const navigate = useNavigate();

  // Bloque de seguridad: si por alguna razón el estado de usuario se pierde 
  // momentáneamente durante la redirección, evitamos el crash.
  if (!state.isAuthenticated || !state.user) {
    return <div className="dashboard-loading" style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
      <span className="spinner" style={{ borderColor: 'var(--color-primary)' }}></span>
    </div>;
  }
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => normalizeTab(searchParams.get('tab')));
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState({ name: state.user?.names || '', email: state.user?.email || '' });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => localStorage.getItem(`avatar_${state.user?.id}`) || null);

  const [quoteIndex, setQuoteIndex] = useState(0);
  const quotes = [
    '"El futuro pertenece a aquellos que creen en la belleza de sus sueños."',
    '"La educación es el arma más poderosa que puedes usar para cambiar el mundo."',
    '"El conocimiento es poder. La información es liberadora."',
    '"No hay atajos para ningún lugar que valga la pena ir."',
    '"El éxito es la suma de pequeños esfuerzos repetidos día tras día."',
  ];

  useEffect(() => {
    setTab(normalizeTab(searchParams.get('tab')));
  }, [searchParams]);

  useEffect(() => {
    const interval = setInterval(() => setQuoteIndex(i => (i + 1) % quotes.length), 5000);
    return () => clearInterval(interval);
  }, [quotes.length]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast('La imagen no debe superar 2MB', 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setAvatarUrl(url);
      localStorage.setItem(`avatar_${state.user?.id}`, url);
      showToast('Foto de perfil actualizada', 'success');
    };
    reader.readAsDataURL(file);
  };

  const fallbackCourse = (courseId: number): Course => ({
    id: courseId,
    emoji: '📘',
    category: 'General',
    title: `Curso #${courseId}`,
    instructor: 'ISDH Institute',
    price: 0,
    originalPrice: 0,
    rating: 5,
    students: 0,
    description: 'Curso matriculado. Detalles no disponibles en el catálogo actual.',
    bgColor: '#64748b',
    modules: [],
    totalDuration: 'Por definir',
    level: 'Principiante',
    language: 'Español',
    certificate: true,
    tags: [],
  });

  const enrolledCourses = state.enrolledCourses.map(e => ({
    ...e,
    enrollmentId: e.enrollmentId,
    course: state.courses.find(c => c.id === e.courseId) || fallbackCourse(e.courseId),
  }));

  const completedCourses = enrolledCourses.filter(e => e.progress >= 100);

  const handleSaveProfile = (ev: FormEvent) => {
    ev.preventDefault();
    setEditing(false);
    showToast('Perfil actualizado correctamente', 'success');
  };

  return (
    <div className={`dashboard${tab === 'profile' ? ' dashboard-profile-bg' : ''}`}>
      {tab !== 'profile' && <>
        {/* Dashboard Hero */}
        <div className="dashboard-hero">
          <img src="/logo3.png" alt="SIHR" className="dashboard-hero-logo" />
          <h1 className="dashboard-hero-title">Bienvenido a tu Dashboard</h1>
          <p className="dashboard-hero-subtitle">Tu progreso en el camino hacia la excelencia</p>
        </div>

        {/* Frase del momento */}
        <div className="container">
          <div className="dashboard-quote">
            <div className="dashboard-quote-icon">✦</div>
            <div style={{ flex: 1 }}>
              <span className="dashboard-quote-label">FRASE DEL MOMENTO</span>
              <p className="dashboard-quote-text">{quotes[quoteIndex]}</p>
              <div className="dashboard-quote-dots">
                {quotes.map((_, i) => (
                  <span key={i} className={`quote-dot ${i === quoteIndex ? 'active' : ''}`} onClick={() => setQuoteIndex(i)} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </>}

      {/* Estadísticas de Progreso */}
      {tab !== 'profile' && <div className="container">
        <div className="dashboard-stats-section">
          <h2 className="dashboard-stats-title"><span>↗</span> Estadísticas de Progreso</h2>
          <div className="dashboard-stats-grid">
            <div className="dash-stat-card">
              <div className="dash-stat-card-icon">📚</div>
              <p className="dash-stat-card-label">Cursos Inscritos</p>
              <p className="dash-stat-card-value">{enrolledCourses.length}</p>
              <p className="dash-stat-card-sub">cursos activos</p>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-card-icon">✓</div>
              <p className="dash-stat-card-label">Módulos Completados</p>
              <p className="dash-stat-card-value">{enrolledCourses.reduce((acc, e) => acc + (e.progress >= 100 ? 1 : 0), 0)}</p>
              <p className="dash-stat-card-sub">de {enrolledCourses.reduce((acc, e) => acc + (e.course?.modules?.length || 0), 0)} totales</p>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-card-icon">🏆</div>
              <p className="dash-stat-card-label">Certificados</p>
              <p className="dash-stat-card-value">{completedCourses.length}</p>
              <p className="dash-stat-card-sub">obtenidos hasta ahora</p>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-card-icon">🎓</div>
              <p className="dash-stat-card-label">Promedio General</p>
              <p className="dash-stat-card-value">
                {enrolledCourses.length > 0
                  ? Math.round(enrolledCourses.reduce((acc, e) => acc + e.progress, 0) / enrolledCourses.length)
                  : 0}%
              </p>
              <p className="dash-stat-card-sub">{(() => {
                const avg = enrolledCourses.length > 0 ? Math.round(enrolledCourses.reduce((acc, e) => acc + e.progress, 0) / enrolledCourses.length) : 0;
                return avg >= 80 ? 'excelente progreso' : avg >= 50 ? 'buen progreso' : 'sigue adelante';
              })()}</p>
            </div>
          </div>
        </div>
      </div>}

      <div className="container dashboard-body">
        {/* Tabs - ocultos en perfil */}
        {tab !== 'profile' && (
          <div className="tabs dashboard-tabs">
            <button className={`tab-btn ${tab === 'courses' ? 'active' : ''}`} onClick={() => setTab('courses')}>
              <BookOpen size={16} /> Mis Cursos
              {enrolledCourses.length > 0 && <span className="tab-count">{enrolledCourses.length}</span>}
            </button>
            <button className={`tab-btn ${tab === 'certificates' ? 'active' : ''}`} onClick={() => setTab('certificates')}>
              <Award size={16} /> Certificados
              {completedCourses.length > 0 && <span className="tab-count">{completedCourses.length}</span>}
            </button>
          </div>
        )}

        {/* MY COURSES */}
        {tab === 'courses' && (
          <div className="tab-content animate-fade">
            {enrolledCourses.length === 0 ? (
              <div className="empty-state">
                <span style={{ fontSize: '3rem' }}>📚</span>
                <h3>Aún no tienes cursos</h3>
                <p className="text-muted">Explora nuestro catálogo y comienza a aprender</p>
                <a href="/catalog" className="btn btn-primary">Ver cursos</a>
              </div>
            ) : (
              <div className="courses-list">
                {enrolledCourses.map(({ course, progress, enrolledAt }) => (
                  <div
                    key={course!.id}
                    className="enrolled-card card card-body clickable"
                    onClick={() => { selectCourse(course!); navigate(`/course/${course!.id}`); }}
                  >
                    <div className="enrolled-emoji" style={{ background: course!.bgColor }}>{course!.emoji}</div>
                    <div className="enrolled-info">
                      <h3 className="enrolled-title">{course!.title}</h3>
                      {/* <p className="text-muted text-sm">Por {course!.instructor.replace(' Institute', '')}</p> */}
                      <p className="text-subtle text-sm" style={{ marginTop: 4 }}>
                        <Clock size={12} style={{ display: 'inline', marginRight: 4 }} />
                        Inscrito: {new Date(enrolledAt).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                      <div className="progress-row">
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${progress}%` }} />
                        </div>
                        <span className="progress-pct">{progress}%</span>
                      </div>
                      {progress >= 100 && <span className="badge badge-success">✓ Completado</span>}
                    </div>
                    <div className="enrolled-actions" onClick={e => e.stopPropagation()}>

                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CERTIFICATES */}
        {tab === 'certificates' && (
          <div className="tab-content animate-fade">
            {completedCourses.length === 0 ? (
              <div className="empty-state">
                <span style={{ fontSize: '3rem' }}>🏆</span>
                <h3>Aún no tienes certificados</h3>
                <p className="text-muted">Completa tus cursos al 100% para obtener tu certificado</p>
              </div>
            ) : (
              <div className="certificates-grid">
                {completedCourses.map((enrollment) => (
                  <div key={enrollment.courseId} className="certificate-card card card-body">
                    <div className="certificate-badge" style={{ background: enrollment.course!.bgColor }}>
                      <Award size={32} />
                    </div>
                    <div className="certificate-info">
                      <h3 className="certificate-title">{enrollment.course!.title}</h3>
                      <p className="text-muted text-sm">Por {enrollment.course!.instructor.replace(' Institute', '')}</p>
                      <p className="text-subtle text-sm">Emitido: {new Date().toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                    </div>
                    <a
                      href={`/api/v1/certificates/enrollments/${enrollment.enrollmentId}/download`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline btn-sm"
                      onClick={(e) => {
                        if (!enrollment.enrollmentId) {
                          e.preventDefault();
                          showToast('Identificador de matrícula no encontrado para descargar 📄', 'error');
                        } else {
                          showToast('Descargando certificado...', 'info');
                        }
                      }}
                    >
                      <Download size={14} /> Descargar
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PROFILE */}
        {tab === 'profile' && (
          <div className="tab-content animate-fade">
            <div className="profile-card card card-body">
              <div className="profile-header">
                <div className="profile-avatar-wrapper">
                  <div className="profile-avatar">
                    {avatarUrl
                      ? <img src={avatarUrl} alt="Avatar" className="profile-avatar-img" />
                      : (state.user?.names ? state.user.names.charAt(0).toUpperCase() : 'U')
                    }
                  </div>
                  <label className="profile-avatar-edit" title="Cambiar foto">
                    <Edit3 size={13} />
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
                  </label>
                </div>
                <div>
                  <h2 className="profile-name">{state.user?.names} {state.user?.lastname}</h2>
                  <p className="text-muted text-sm">{state.user?.email}</p>
                  <p className="text-subtle text-sm">Miembro desde {new Date(state.user?.createdAt || Date.now()).toLocaleDateString('es', { month: 'long', year: 'numeric' })}</p>
                </div>
                <button className="btn btn-outline btn-sm profile-edit-btn" onClick={() => setEditing(e => !e)}>
                  {editing ? <><X size={14} /> Cancelar</> : <><Edit3 size={14} /> Editar</>}
                </button>
              </div>

              {editing ? (
                <form onSubmit={handleSaveProfile} className="profile-form">
                  <div className="form-group">
                    <label className="form-label">Nombre completo</label>
                    <input type="text" className="form-input" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={profile.email} onChange={e => setProfile(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <button type="submit" className="btn btn-primary"><Save size={16} /> Guardar cambios</button>
                </form>
              ) : (
                <div className="profile-details">
                  <div className="profile-detail"><span className="text-muted">Nombre</span><span>{state.user?.names}</span></div>
                  <div className="profile-detail"><span className="text-muted">Email</span><span>{state.user?.email}</span></div>
                  <div className="profile-detail"><span className="text-muted">Cursos inscritos</span><span>{enrolledCourses.length}</span></div>
                  <div className="profile-detail"><span className="text-muted">Certificados</span><span>{completedCourses.length}</span></div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
