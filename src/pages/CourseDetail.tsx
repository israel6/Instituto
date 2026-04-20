/**
 * CourseDetail.tsx
 * Página de detalle de un curso.
 */
import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Award, CheckCircle, FileText, ChevronRight, X, Clock, Video, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { courseService } from '../services/course.service';
import ModuleViewer from '../components/ModuleViewer';
import ExamViewer from '../components/ExamViewer';
import { useSecurity } from '../hooks/useSecurity';
import { useTranslation } from 'react-i18next';
import './CourseDetail.css';

// Función auxiliar para traducción rápida vía Google API
async function translateText(text: string, targetLang: string): Promise<string> {
  if (!text || !targetLang || targetLang === 'es') return text;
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

// Componente para manejar la traducción individual de los títulos de módulos
function TranslatedText({ text }: { text: string }) {
  const { i18n } = useTranslation();
  const [displayText, setDisplayText] = useState(text);

  useEffect(() => {
    const targetLang = i18n.language.split('-')[0];
    if (targetLang === 'es') {
      setDisplayText(text);
    } else {
      translateText(text, targetLang).then(setDisplayText);
    }
  }, [i18n.language, text]);

  return <>{displayText}</>;
}

export default function CourseDetail() {
  const { t, i18n } = useTranslation();
  const { state, showToast, enroll, selectCourse } = useApp();
  const navigate = useNavigate();
  const { id } = useParams();

  const [openModule, setOpenModule] = useState<number | null>(null);
  const [activeMaterial, setActiveMaterial] = useState<{ url: string; title: string; materialId?: number } | null>(null);
  const [activeExam, setActiveExam] = useState<{ examId: string; title: string } | null>(null);
  const [progressTree, setProgressTree] = useState<any[] | null>(null);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [apiCourseData, setApiCourseData] = useState<any>(null);
  const [apiOverview, setApiOverview] = useState<any>(null);
  const [loadingCourse, setLoadingCourse] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);

  // Estados para traducciones (solo título y descripción)
  const [translatedInfo, setTranslatedInfo] = useState({ title: '', description: '' });

  useSecurity();

  useEffect(() => {
    if (id && (!state.selectedCourse || state.selectedCourse.id !== parseInt(id))) {
      const found = state.courses.find(c => c.id === parseInt(id));
      if (found) selectCourse(found);
    }
  }, [id, state.selectedCourse, selectCourse, state.courses]);

  useEffect(() => {
    if (!id) return;

    courseService.getCourseById(id)
      .then(res => {
        const c = res.data?.data || res.data;
        if (c) setApiCourseData(c);
        setLoadingCourse(false);
      })
      .catch(err => {
        console.error("Error loading course", err);
        setLoadingCourse(false);
      });

    courseService.getModulesOverview(id)
      .then(res => {
        const mods = res.data?.data || res.data;
        if (Array.isArray(mods)) setApiOverview(mods);
      })
      .catch(err => console.error("Error loading modules", err));
  }, [id]);

  const courseFromState = state.selectedCourse || state.courses.find(c => c.id === parseInt(id || ''));
  const course = apiCourseData
    ? { ...courseFromState, ...apiCourseData, description: apiCourseData.description || courseFromState?.description }
    : courseFromState;

  const isEnrolled = state.enrolledCourses.some(e => e.courseId === course?.id);

  // --- Lógica de Traducción solo para Título y Descripción ---
  useEffect(() => {
    const targetLang = i18n.language.split('-')[0];
    if (!course) return;

    if (targetLang === 'es') {
      setTranslatedInfo({ title: course.title, description: course.description });
      return;
    }

    const performTranslation = async () => {
      const [tTitle, tDesc] = await Promise.all([
        translateText(course.title, targetLang),
        translateText(course.description, targetLang)
      ]);
      setTranslatedInfo({ title: tTitle, description: tDesc });
    };

    performTranslation();
  }, [course?.title, course?.description, i18n.language]);

  async function fetchProgress() {
    if (!course?.id) return;
    try {
      const { data: baseData } = await courseService.getLearningContent(course.id);
      const baseTree = baseData.data || baseData.modules || baseData;
      setProgressTree(baseTree);

      if (isEnrolled) {
        const res = await courseService.getLearningContentWithChecks(course.id);
        const resData = res.data?.data || res.data;
        const modules = resData?.modules || (Array.isArray(resData) ? resData : []);

        const newCompleted = new Set(completedLessons);
        modules.forEach((mod: any) => {
          if (mod.lessons) {
            mod.lessons.forEach((l: any) => {
              if (l.completed) newCompleted.add(String(l.id));
            });
          }
        });
        setCompletedLessons(newCompleted);
      }
    } catch (err) {
      console.error("Error fetching progress:", err);
    }
  }

  const orderedModules = useMemo(() => {
    let rawModules = progressTree || course?.modules || apiOverview || [];
    if (!Array.isArray(rawModules) && rawModules.modules) {
      rawModules = rawModules.modules;
    } else if (!Array.isArray(rawModules) && rawModules.content) {
      rawModules = rawModules.content;
    }
    const modules = Array.isArray(rawModules) ? rawModules : [];

    const getModuleNumber = (mod: any) => {
      const title = String(mod?.title || '');
      const byLabel = title.match(/(?:m[oó]dulo|modulo)\s*(\d+)/i);
      if (byLabel) return Number(byLabel[1]);
      const byAny = title.match(/\b(\d+)\b/);
      return byAny ? Number(byAny[1]) : Number.MAX_SAFE_INTEGER;
    };

    return [...modules].sort((a, b) => {
      const na = getModuleNumber(a);
      const nb = getModuleNumber(b);
      if (na !== nb) return na - nb;
      return Number(a?.id || 0) - Number(b?.id || 0);
    });
  }, [progressTree, course?.modules, apiOverview]);

  useEffect(() => {
    if (course?.id && state.user?.id) {
      try {
        const saved = localStorage.getItem(`progress_${course.id}_${state.user.id}`);
        if (saved) setCompletedLessons(new Set(JSON.parse(saved)));
      } catch { }
    }
  }, [course?.id, state.user?.id]);

  const markLessonComplete = async (lessonKey: string) => {
    if (!course?.id || !state.user?.id) return;
    const isLocalCourse = course.id === 10;
    if (!isLocalCourse) {
      const enrollment = state.enrolledCourses.find(e => e.courseId === course.id);
      const enrollmentId = enrollment ? enrollment.enrollmentId : null;
      if (enrollmentId) {
        try {
          await courseService.completeLesson(enrollmentId, lessonKey);
        } catch (err) {
          console.error(err);
          return;
        }
      }
    }

    showToast(t('cd.toast_lesson_done'), 'success');
    setCompletedLessons(prev => {
      const next = new Set(prev);
      next.add(lessonKey);
      localStorage.setItem(`progress_${course.id}_${state.user!.id}`, JSON.stringify([...next]));
      return next;
    });
  };

  useEffect(() => { fetchProgress(); }, [state.token, course?.id]);

  const syncProgress = async () => {
    if (!id) return;
    setLoadingModules(true);
    try {
      await fetchProgress();
      showToast(t('cd.toast_sync_success'), 'success');
    } catch (err) {
      console.error(err);
      showToast(t('cd.toast_sync_error'), 'error');
    } finally {
      setLoadingModules(false);
    }
  };

  if (!course) {
    return <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>{t('cd.loading')}</div>;
  }

  const handleCompleteMaterial = async (materialId: number) => {
    const isLocalCourse = course?.id === 10;
    if (!isLocalCourse) {
      const enrollment = state.enrolledCourses.find(e => e.courseId === course?.id);
      const enrollmentId = enrollment ? enrollment.enrollmentId : null;
      if (enrollmentId) {
        try {
          await courseService.completeLesson(enrollmentId, materialId);
        } catch (err: any) {
          showToast(err.response?.data?.message || 'Warning', 'warning');
          return;
        }
      }
    }

    showToast(t('cd.toast_lesson_done'), 'success');
    if (progressTree) {
      const updated = progressTree.map((mod: any) => ({
        ...mod,
        units: mod.units?.map((unit: any) => ({
          ...unit,
          materials: unit.materials?.map((m: any) =>
            m.id === materialId ? { ...m, is_completed: true } : m
          )
        }))
      }));
      setProgressTree(updated);
    }

    setCompletedLessons(prev => {
      const next = new Set(prev);
      next.add(String(materialId));
      if (course?.id && state.user?.id) {
        localStorage.setItem(`progress_${course.id}_${state.user.id}`, JSON.stringify([...next]));
      }
      return next;
    });
  };

  const handleStartExam = (examId: string, title: string) => {
    setActiveExam({ examId, title });
  };

  const handleEnroll = async () => {
    if (isEnrolled) { showToast('✓', 'success'); return; }
    if (!state.isAuthenticated) { showToast('Account?', 'warning'); navigate('/login'); return; }
    if (course.price === 0) {
      try {
        await enroll(course.id);
        navigate('/payment-success');
      } catch { }
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="course-detail animate-fade no-copy">
      {/* Hero */}
      {!(course.id === 10 && isEnrolled) && (
        <div
          className={`course-detail-hero${course.id === 1 ? ' hero-jueces-paz' : ''}`}
          style={course.id === 1 ? {} : { background: `linear-gradient(135deg, #1a2a08, ${course.bgColor || '#2a3a10'})` }}
        >
          <div className="container course-hero-content">
            <div className="course-hero-left">
              {course.id !== 1 && <div className="badge" style={{ background: 'rgba(200,169,74,0.1)', color: '#c8a94a', border: '1px solid rgba(200,169,74,0.3)', textTransform: 'uppercase', fontWeight: 900, fontSize: '0.7rem', letterSpacing: '0.1em' }}>{course.category}</div>}
              <h1 className="course-hero-title font-display">{translatedInfo.title || course.title}</h1>
              <p className="course-hero-desc">{translatedInfo.description || course.description}</p>
            </div>
          </div>
        </div>
      )}

      <div className={course.id === 10 && isEnrolled ? "" : "container course-detail-body"} style={course.id === 10 && isEnrolled ? { padding: 0, margin: 0, width: '100vw' } : {}}>
        <div className={course.id === 10 && isEnrolled ? "" : "course-detail-main"}>
          {course.id === 10 ? (
            <div style={{
              width: '100%',
              height: isEnrolled ? 'calc(100vh - 60px)' : '500px',
              borderRadius: isEnrolled ? '0' : '25px',
              overflow: 'hidden',
              boxShadow: isEnrolled ? 'none' : '0 10px 30px rgba(0,0,0,0.15)',
              background: 'transparent',
              position: 'relative'
            }}>
              {isEnrolled ? (
                <iframe
                  src="/courses/seres-brillantes/modulos/dashboard/dashboard.html"
                  style={{ width: '100%', height: '100%', border: 'none', background: 'transparent' }}
                  title="Dashboard Seres Brillantes"
                />
              ) : (
                <div style={{
                  width: '100%',
                  height: '100%',
                  background: 'linear-gradient(135deg, #1e293b, #0f172a)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  textAlign: 'center',
                  padding: '2rem',
                  border: '1px solid rgba(255,255,255,0.05)'
                }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem', textShadow: '0 0 20px rgba(99, 102, 241, 0.5)' }}>🔒</div>
                  <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem', fontWeight: 'bold', letterSpacing: '-0.5px' }}>{t('cd.locked_title')}</h2>
                  <p style={{ fontSize: '1.2rem', maxWidth: '600px', marginBottom: '2.5rem', color: '#94a3b8', lineHeight: '1.5' }}>
                    {t('cd.locked_desc')}
                  </p>
                  <button onClick={handleEnroll} className="btn-primary" style={{ padding: '16px 48px', fontSize: '1.2rem', borderRadius: '50px', fontWeight: 'bold', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', border: 'none', color: 'white', cursor: 'pointer', boxShadow: '0 10px 25px -5px rgba(99, 102, 241, 0.5)', transition: 'transform 0.2s ease' }} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                    {course.price === 0 ? t('cd.unlock_free') : `${t('cd.unlock_price')} • $${course.price}`}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <section className="course-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 className="module-cards-title" style={{ marginBottom: '4px' }}>{t('cd.modules_title')}</h2>
                  <p className="module-cards-subtitle" style={{ margin: 0 }}>{t('cd.modules_subtitle')}</p>
                  <p className="module-cards-subtitle" style={{ margin: 0 }}>{t('cd.task_reminder')} superiorinstitutehumanringhts@gmail.com</p>
                </div>
                {isEnrolled && (
                  <button
                    className={`btn btn-primary btn-sm ${loadingModules ? 'loading' : ''}`}
                    onClick={syncProgress}
                    disabled={loadingModules}
                    style={{ borderRadius: '50px', padding: '10px 20px' }}
                  >
                    {loadingModules ? t('nav.syncing') : `🔄 ${t('cd.sync_progress')}`}
                  </button>
                )}
              </div>
              <div className="module-cards-grid">
                {orderedModules.map((mod: any, i: number) => {
                  const lessonsCount = Array.isArray(mod.lessons) ? mod.lessons.length : 0;
                  const evaluationsCount = Array.isArray(mod.evaluations) ? mod.evaluations.length : 0;
                  const totalMaterials = mod.units
                    ? mod.units.reduce((acc: number, u: any) => acc + (u.materials?.length || 0), 0)
                    : (mod.lessonList?.length || (lessonsCount + evaluationsCount));

                  const completedMaterials = mod.units
                    ? mod.units.reduce((acc: number, u: any) => acc + (u.materials?.filter((m: any) => m.is_completed || m.completed || completedLessons.has(String(m.id)))?.length || 0), 0)
                    : mod.lessonList
                      ? mod.lessonList.filter((l: any) => l.completed || completedLessons.has(l.title) || completedLessons.has(String(l.id))).length
                      : (
                        (Array.isArray(mod.lessons) ? mod.lessons.filter((l: any) => l.completed || completedLessons.has(String(l.id)) || completedLessons.has(l.title)).length : 0) +
                        (Array.isArray(mod.evaluations) ? mod.evaluations.filter((e: any) => e.is_passed).length : 0)
                      );

                  const progress = totalMaterials > 0 ? Math.round((completedMaterials / totalMaterials) * 100) : 0;
                  const isCompleted = progress === 100;
                  const hasProgress = progress > 0 && progress < 100;
                  return (
                    <div key={mod.id} className="module-card" onClick={() => setOpenModule(i)}>
                      <div className="module-card-header">
                        <div className="module-card-icon"><BookOpen size={20} /></div>
                        <span className={`module-card-status-icon ${isCompleted ? 'completed' : hasProgress ? 'in-progress' : ''}`}>
                          {isCompleted ? '✓' : hasProgress ? '◷' : ''}
                        </span>
                      </div>
                      <h3 className="module-card-title"><TranslatedText text={mod.title} /></h3>
                      <p className="module-card-desc text-muted text-sm">{mod.description || ''}</p>
                      <div className="module-card-progress">
                        <div className="module-card-progress-header">
                          <span className="text-sm font-bold">{t('cd.progress')}</span>
                          <span className={`text-sm font-bold ${isCompleted ? 'text-success' : ''}`}>{progress}%</span>
                        </div>
                        <div className="module-card-progress-bar">
                          <div className="module-card-progress-fill" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                      <div className="module-card-footer">
                        <span className="text-sm text-muted">{totalMaterials} {t('cd.lessons')}</span>
                        <span className={`module-card-badge ${isCompleted ? 'badge-completed' : hasProgress ? 'badge-progress' : 'badge-pending'}`}>
                          {isCompleted ? t('cd.status_completed') : hasProgress ? t('cd.status_progress') : t('cd.status_pending')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {openModule !== null && orderedModules[openModule] && (() => {
                const mod = orderedModules[openModule];
                return (
                  <div className="module-modal-overlay" onClick={() => setOpenModule(null)}>
                    <div className="module-modal" onClick={e => e.stopPropagation()}>
                      <div className="module-modal-header">
                        <div className="module-card-icon"><BookOpen size={20} /></div>
                        <h3 className="module-modal-title">
                          <TranslatedText text={mod.title} />
                        </h3>
                        <button className="module-modal-close" onClick={() => setOpenModule(null)}>✕</button>
                      </div>
                      <div className="module-modal-body">
                        {mod.units ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {mod.units.map((unit: any) => (
                              <div key={unit.id}>
                                <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--color-text)' }}>{unit.title}</h4>
                                <div className="lesson-list">
                                  {unit.materials.map((m: any) => (
                                    <div key={m.id} className="lesson-item">
                                      <div className="lesson-item-info">
                                        <span className="lesson-dot" style={{ background: m.is_completed ? '#4ade80' : '' }} />
                                        <span className={`lesson-title ${m.is_locked ? 'text-muted' : ''}`}>
                                          <TranslatedText text={m.title} />
                                        </span>
                                      </div>
                                      <div style={{ display: 'flex', gap: '8px' }}>
                                        {!m.is_locked && isEnrolled && (
                                          <button
                                            className="btn btn-outline btn-sm module-action"
                                            onClick={() => setActiveMaterial({
                                              url: m.url || m.contentUrl || (m.type === 'VIDEO' ? 'https://www.youtube.com/embed/v_KjU-rO7V8' : 'about:blank'),
                                              title: m.title,
                                              materialId: m.id
                                            })}
                                          >
                                            {m.type === 'VIDEO' ? t('cd.view_video') : m.type === 'DOCUMENT' ? t('cd.view_doc') : t('cd.view_content')}
                                          </button>
                                        )}
                                        {isEnrolled && (
                                          <button className={`btn btn-sm module-action ${m.is_completed ? 'btn-success' : 'btn-outline'}`} disabled={m.is_locked || m.is_completed} onClick={() => handleCompleteMaterial(m.id)} style={{ minWidth: 100 }}>
                                            {m.is_completed ? '✓' : (m.is_locked ? '🔒' : t('cd.complete_btn'))}
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                  {unit.exams.map((ex: any) => (
                                    <div key={`exam-${ex.id}`} className="lesson-item" style={{ background: 'rgba(59,130,246,0.08)', borderLeft: '3px solid #3b82f6', marginTop: 8 }}>
                                      <div className="lesson-item-info">
                                        <span className="lesson-dot" style={{ background: ex.is_passed ? '#3b82f6' : '' }} />
                                        <span className={`lesson-title ${ex.is_locked ? 'text-muted' : ''}`} style={{ fontWeight: 600 }}>📝 {ex.title}</span>
                                      </div>
                                      <button className={`btn btn-sm module-action ${ex.is_passed ? 'btn-success' : 'btn-primary'}`} disabled={ex.is_locked || ex.is_passed} onClick={() => handleStartExam(ex.id, ex.title)} style={{ minWidth: 100 }}>
                                        {ex.is_passed ? `✓ ${t('cd.exam_passed')}` : (ex.is_locked ? '🔒' : t('cd.exam_do'))}
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="lesson-list">
                            {Array.isArray(mod.lessons) && mod.lessons.map((lesson: any, j: number) => {
                              const res = lesson.resources && lesson.resources[0];
                              const lessonUrl = res?.url || lesson.contentUrl || (res?.type === 'VIDEO' ? 'https://www.youtube.com/embed/v_KjU-rO7V8' : 'about:blank');
                              const lessonId = String(lesson.id || j);
                              const isCompleted = lesson.completed || completedLessons.has(lessonId) || completedLessons.has(lesson.title);
                              return (
                                <div key={lessonId} className="lesson-item">
                                  <div className="lesson-item-info">
                                    <span className="lesson-dot" style={{ background: isCompleted ? '#4ade80' : '' }} />
                                    <span className="lesson-title">
                                      <TranslatedText text={lesson.title || `Lesson ${j + 1}`} />
                                    </span>
                                    {res?.type === 'VIDEO' && <Video size={14} className="text-muted" />}
                                  </div>
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    <button
                                      className="btn btn-outline btn-sm module-action"
                                      disabled={!isEnrolled}
                                      onClick={() => {
                                        if (!isEnrolled) {
                                          showToast(t('cd.toast_enroll_msg'), 'warning');
                                          return;
                                        }
                                        setActiveMaterial({ url: lessonUrl, title: lesson.title || `Lesson ${j + 1}`, materialId: lesson.id });
                                      }}
                                    >
                                      {isEnrolled ? (res?.type === 'VIDEO' ? t('cd.view_video') : t('cd.view_lesson')) : t('cd.locked')}
                                    </button>
                                    {isEnrolled && (
                                      <button className={`btn btn-sm module-action ${isCompleted ? 'btn-success' : ''}`} disabled={isCompleted} style={{ minWidth: 100 }}>
                                        {isCompleted ? '✓' : '✖'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                            {Array.isArray(mod.evaluations) && mod.evaluations.map((ex: any, j: number) => (
                              <div key={ex.id || `eval-${j}`} className="lesson-item" style={{ background: 'rgba(59,130,246,0.08)', borderLeft: '3px solid #3b82f6', marginTop: 8 }}>
                                <div className="lesson-item-info">
                                  <span className="lesson-dot" style={{ background: ex.is_passed ? '#3b82f6' : '' }} />
                                  <span className={`lesson-title ${!isEnrolled ? 'text-muted' : ''}`} style={{ fontWeight: 600 }}>📝 {ex.title}</span>
                                </div>
                                <button
                                  className={`btn btn-sm module-action ${ex.is_passed ? 'btn-success' : 'btn-primary'}`}
                                  disabled={!isEnrolled || ex.is_passed}
                                  onClick={() => isEnrolled ? handleStartExam(ex.id, ex.title) : showToast(t('cd.toast_enroll_msg'), 'warning')}
                                  style={{ minWidth: 100 }}
                                >
                                  {isEnrolled ? (ex.is_passed ? `✓ ${t('cd.exam_passed')}` : t('cd.exam_do')) : '🔒'}
                                </button>
                              </div>
                            ))}
                            {(!mod.units && !mod.lessons && !mod.lessonList && !mod.evaluations) && (
                              <div className="lesson-item">
                                <div className="lesson-item-info">
                                  <span className="lesson-dot" />
                                  <span className="lesson-title text-muted" style={{ padding: '0.5rem 0' }}>{t('cd.protected_msg')}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </section>
          )}
        </div>

        {!isEnrolled && (
          <aside className="course-sidebar">
            <div className="sidebar-card card card-body">
              <div className="sidebar-price">
                {course.price === 0 ? (
                  <span className="sidebar-price-free">{t('cd.sidebar_free')}</span>
                ) : (
                  <span className="sidebar-price-current">${course.price}</span>
                )}
              </div>
              <button className="btn btn-lg sidebar-enroll btn-primary" onClick={handleEnroll}>
                {course.price === 0 ? t('cd.sidebar_enroll_free') : `${t('cd.sidebar_buy')} $${course.price}`}
                <ArrowRight size={18} />
              </button>
              <div className="sidebar-features">
                <div className="sidebar-feature">{t('cd.sidebar_cert')}</div>
                <div className="sidebar-feature">{t('cd.sidebar_lifetime')}</div>
                <div className="sidebar-feature">{course.level}</div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {activeMaterial && (
        <ModuleViewer
          url={activeMaterial.url}
          title={activeMaterial.title}
          onProgress={(percent) => {
            if (percent >= 100 && activeMaterial.materialId) {
              handleCompleteMaterial(activeMaterial.materialId);
            }
          }}
          onClose={() => {
            setActiveMaterial(null);
            syncProgress();
          }}
        />
      )}

      {activeExam && course && (
        <ExamViewer
          courseId={course.id}
          examId={activeExam.examId}
          title={activeExam.title}
          onClose={() => setActiveExam(null)}
          onSuccess={() => {
            fetchProgress();
            setActiveExam(null);
            showToast(t('cd.toast_passed_auto'), 'success');
          }}
        />
      )}
    </div>
  );
}
