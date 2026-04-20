/**
 * Dashboard.tsx
 * Panel principal del estudiante.
 * Muestra el hero de bienvenida, frase del momento, estadísticas de progreso,
 * cursos inscritos, certificados obtenidos y perfil del usuario.
 */
import { useState, FormEvent, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, Award, Clock, Download, Edit3, Save, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Course } from '../types';
import { useTranslation } from 'react-i18next';
import './Dashboard.css';

// Función auxiliar para traducción rápida vía Google API
async function translateText(text: string, targetLang: string): Promise<string> {
  if (!text || targetLang === 'es') return text;
  try {
    const response = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`
    );
    const data = await response.json();
    return data[0].map((item: any) => item[0]).join('');
  } catch (error) {
    return text;
  }
}

// Componente para manejar la traducción individual de los títulos
function EnrolledCourseTitle({ title }: { title: string }) {
  const { i18n } = useTranslation();
  const [displayTitle, setDisplayTitle] = useState(title);

  useEffect(() => {
    const targetLang = i18n.language.split('-')[0];
    if (targetLang === 'es') {
      setDisplayTitle(title);
    } else {
      translateText(title, targetLang).then(setDisplayTitle);
    }
  }, [i18n.language, title]);

  return <>{displayTitle}</>;
}

type Tab = 'courses' | 'certificates' | 'profile';

function normalizeTab(t: string | null): Tab {
  if (t === 'courses' || t === 'certificates' || t === 'profile') return t;
  return 'courses';
}

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const { state, showToast, selectCourse } = useApp();
  const navigate = useNavigate();

  // Bloque de seguridad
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
  const quotes = t('dash.quotes', { returnObjects: true }) as string[];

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
    if (file.size > 2 * 1024 * 1024) {
      showToast(t('dash.profile.error_avatar_size'), 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setAvatarUrl(url);
      localStorage.setItem(`avatar_${state.user?.id}`, url);
      showToast(t('dash.profile.toast_avatar_success'), 'success');
    };
    reader.readAsDataURL(file);
  };

  const fallbackCourse = (courseId: number): Course => ({
    id: courseId,
    emoji: '📘',
    category: 'General',
    title: `Course #${courseId}`,
    instructor: 'ISDH Institute',
    price: 0,
    originalPrice: 0,
    rating: 5,
    students: 0,
    description: 'Enrolled course. Details not available in current catalog.',
    bgColor: '#64748b',
    modules: [],
    totalDuration: t('course.undefined_duration'),
    level: 'Beginner',
    language: 'Spanish',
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
    showToast(t('dash.profile.toast_updated'), 'success');
  };

  const avgProgress = useMemo(() => {
    return enrolledCourses.length > 0
      ? Math.round(enrolledCourses.reduce((acc, e) => acc + e.progress, 0) / enrolledCourses.length)
      : 0;
  }, [enrolledCourses]);

  const getProgressLabel = (avg: number) => {
    if (avg >= 80) return t('dash.stat_avg_excellent');
    if (avg >= 50) return t('dash.stat_avg_good');
    return t('dash.stat_avg_keep');
  };

  return (
    <div className={`dashboard${tab === 'profile' ? ' dashboard-profile-bg' : ''}`}>
      {tab !== 'profile' && <>
        {/* Dashboard Hero */}
        <div className="dashboard-hero">
          <img src="/logo3.png" alt="SIHR" className="dashboard-hero-logo" />
          <h1 className="dashboard-hero-title">{t('dash.welcome')}</h1>
          <p className="dashboard-hero-subtitle">{t('dash.subtitle')}</p>
        </div>

        {/* Frase del momento */}
        <div className="container">
          <div className="dashboard-quote">
            <div className="dashboard-quote-icon">✦</div>
            <div style={{ flex: 1 }}>
              <span className="dashboard-quote-label">{t('dash.quote_label')}</span>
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
          <h2 className="dashboard-stats-title"><span>↗</span> {t('dash.stats_title')}</h2>
          <div className="dashboard-stats-grid">
            <div className="dash-stat-card">
              <div className="dash-stat-card-icon">📚</div>
              <p className="dash-stat-card-label">{t('dash.stat_enrolled')}</p>
              <p className="dash-stat-card-value">{enrolledCourses.length}</p>
              <p className="dash-stat-card-sub">{t('dash.stat_enrolled_sub')}</p>
            </div>
            {/* <div className="dash-stat-card">
              <div className="dash-stat-card-icon">✓</div>
              <p className="dash-stat-card-label">{t('dash.stat_completed_mods')}</p>
              <p className="dash-stat-card-value">{enrolledCourses.reduce((acc, e) => acc + (e.progress >= 100 ? 1 : 0), 0)}</p>
              <p className="dash-stat-card-sub">{t('dash.stat_completed_mods_sub')} {enrolledCourses.reduce((acc, e) => acc + (e.course?.modules?.length || 0), 0)}</p>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-card-icon">🏆</div>
              <p className="dash-stat-card-label">{t('dash.stat_certs')}</p>
              <p className="dash-stat-card-value">{completedCourses.length}</p>
              <p className="dash-stat-card-sub">{t('dash.stat_certs_sub')}</p>
            </div> */}
            <div className="dash-stat-card">
              <div className="dash-stat-card-icon">🎓</div>
              <p className="dash-stat-card-label">{t('dash.stat_avg')}</p>
              <p className="dash-stat-card-value">{avgProgress}%</p>
              <p className="dash-stat-card-sub">{getProgressLabel(avgProgress)}</p>
            </div>
          </div>
        </div>
      </div>}

      <div className="container dashboard-body">
        {/* Tabs - ocultos en perfil */}
        {tab !== 'profile' && (
          <div className="tabs dashboard-tabs">
            <button className={`tab-btn ${tab === 'courses' ? 'active' : ''}`} onClick={() => setTab('courses')}>
              <BookOpen size={16} /> {t('dash.tabs.courses')}
              {enrolledCourses.length > 0 && <span className="tab-count">{enrolledCourses.length}</span>}
            </button>
            {/* <button className={`tab-btn ${tab === 'certificates' ? 'active' : ''}`} onClick={() => setTab('certificates')}>
              <Award size={16} /> {t('dash.tabs.certificates')}
              {completedCourses.length > 0 && <span className="tab-count">{completedCourses.length}</span>}
            </button> */}
          </div>
        )}

        {/* MY COURSES */}
        {tab === 'courses' && (
          <div className="tab-content animate-fade">
            {enrolledCourses.length === 0 ? (
              <div className="empty-state">
                <span style={{ fontSize: '3rem' }}>📚</span>
                <h3>{t('dash.empty_courses')}</h3>
                <p className="text-muted">{t('dash.empty_courses_desc')}</p>
                <a href="/catalog" className="btn btn-primary">{t('dash.btn_see_courses')}</a>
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
                      <h3 className="enrolled-title">
                        <EnrolledCourseTitle title={course!.title} />
                      </h3>
                      <p className="text-subtle text-sm" style={{ marginTop: 4 }}>
                        <Clock size={12} style={{ display: 'inline', marginRight: 4 }} />
                        {t('dash.enrolled_label')}: {new Date(enrolledAt).toLocaleDateString(i18n.language, { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                      <div className="progress-row">
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${progress}%` }} />
                        </div>
                        <span className="progress-pct">{progress}%</span>
                      </div>
                      {progress >= 100 && <span className="badge badge-success">✓ {t('dash.status_completed')}</span>}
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
        {/* {tab === 'certificates' && (
          <div className="tab-content animate-fade">
            {completedCourses.length === 0 ? (
              <div className="empty-state">
                <span style={{ fontSize: '3rem' }}>🏆</span>
                <h3>{t('dash.empty_certs')}</h3>
                <p className="text-muted">{t('dash.empty_certs_desc')}</p>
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
                      <p className="text-muted text-sm">{t('ps.by')} {enrollment.course!.instructor.replace(' Institute', '')}</p>
                      <p className="text-subtle text-sm">Emitido: {new Date().toLocaleDateString(i18n.language, { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                    </div>
                    <a
                      href={`/api/v1/certificates/enrollments/${enrollment.enrollmentId}/download`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline btn-sm"
                      onClick={(e) => {
                        if (!enrollment.enrollmentId) {
                          e.preventDefault();
                          showToast(t('dash.toast_no_enroll_id'), 'error');
                        } else {
                          showToast(t('dash.toast_downloading'), 'info');
                        }
                      }}
                    >
                      <Download size={14} /> {t('dash.btn_download')}
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )} */}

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
                    <edit3 size={13} />
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
                  </label>
                </div>
                <div>
                  <h2 className="profile-name">{state.user?.names} {state.user?.lastname}</h2>
                  <p className="text-muted text-sm">{state.user?.email}</p>
                  <p className="text-subtle text-sm">{t('dash.profile.member_since')} {new Date(state.user?.createdAt || Date.now()).toLocaleDateString(i18n.language, { month: 'long', year: 'numeric' })}</p>
                </div>
                <button className="btn btn-outline btn-sm profile-edit-btn" onClick={() => setEditing(e => !e)}>
                  {editing ? <><X size={14} /> {t('dash.profile.btn_cancel')}</> : <><Edit3 size={14} /> {t('dash.profile.btn_edit')}</>}
                </button>
              </div>

              {editing ? (
                <form onSubmit={handleSaveProfile} className="profile-form">
                  <div className="form-group">
                    <label className="form-label">{t('dash.profile.label_name')}</label>
                    <input type="text" className="form-input" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">{t('dash.profile.label_email')}</label>
                    <input type="email" className="form-input" value={profile.email} onChange={e => setProfile(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <button type="submit" className="btn btn-primary"><Save size={16} /> {t('dash.profile.btn_save')}</button>
                </form>
              ) : (
                <div className="profile-details">
                  <div className="profile-detail"><span className="text-muted">{t('dash.profile.label_name')}</span><span>{state.user?.names}</span></div>
                  <div className="profile-detail"><span className="text-muted">{t('dash.profile.label_email')}</span><span>{state.user?.email}</span></div>
                  <div className="profile-detail"><span className="text-muted">{t('dash.stat_enrolled')}</span><span>{enrolledCourses.length}</span></div>
                  <div className="profile-detail"><span className="text-muted">{t('dash.stat_certs')}</span><span>{completedCourses.length}</span></div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
