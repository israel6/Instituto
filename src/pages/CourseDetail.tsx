/**
 * CourseDetail.tsx
 * Página de detalle de un curso.
 * Muestra el hero del curso, módulos de aprendizaje en grid de cards,
 * modal de contenido de lección, y sidebar de compra (solo si no está inscrito).
 * Gestiona el progreso local de lecciones completadas.
 */
import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, PlayCircle, Award, CheckCircle, FileText, ChevronRight, X, Clock, Video, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { courseService } from '../services/course.service';
import ModuleViewer from '../components/ModuleViewer';
import ExamViewer from '../components/ExamViewer';
import { useSecurity } from '../hooks/useSecurity';
import './CourseDetail.css';

export default function CourseDetail() {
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

  useSecurity();

  useEffect(() => {
    if (id && (!state.selectedCourse || state.selectedCourse.id !== parseInt(id))) {
      const found = state.courses.find(c => c.id === parseInt(id));
      if (found) selectCourse(found);
    }
  }, [id, state.selectedCourse, selectCourse, state.courses]);

  // Fetch full course details & overview from API
  useEffect(() => {
    // Si viene ID de React Router o state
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

  const courseBase = state.selectedCourse || state.courses.find(c => c.id === parseInt(id || '1')) || state.courses[0];
  const course = apiCourseData ? { ...courseBase, ...apiCourseData, description: apiCourseData.description || courseBase?.description } : courseBase;

  const isEnrolled = state.enrolledCourses.some(e => e.courseId === course?.id);
  const orderedModules = useMemo(() => {
    // Priorizamos progressTree (si tiene progreso) o course?.modules (que trae las relaciones completas) 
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
    console.log("markLessonComplete iniciado. lessonKey:", lessonKey);
    console.log("course:", course?.id, "user:", state.user?.id);
    if (!course?.id || !state.user?.id) {
      console.error("Falta course.id o user.id - abortando");
      return;
    }

    // Si no es un curso local, llamar al API de complete
    const isLocalCourse = course.id === 10;
    console.log("isLocalCourse:", isLocalCourse);
    if (!isLocalCourse) {
      const enrollment = state.enrolledCourses.find(e => e.courseId === course.id);
      const enrollmentId = enrollment ? enrollment.enrollmentId : null;
      console.log("enrollmentId encontrado:", enrollmentId, "en base a courseId:", course.id);
      if (enrollmentId) {
        try {
          console.log(`Intentando POST al servidor: completeLesson(enrollmentId: ${enrollmentId}, lessonKey: ${lessonKey})`);
          await courseService.completeLesson(enrollmentId, lessonKey);
          console.log("POST completado con éxito");
        } catch (err: any) {
          console.error("Error devuelto por servidor:", err);

          // Si falla en backend real, abortamos el optimistic update
          return;
        }
      } else {
        console.warn("No se encontró enrollmentId para este curso en enrolledCourses:", state.enrolledCourses);
      }
    }

    // Optimistic update
    showToast('¡Lección completada! ✓', 'success');
    setCompletedLessons(prev => {
      const next = new Set(prev);
      next.add(lessonKey);
      localStorage.setItem(`progress_${course.id}_${state.user!.id}`, JSON.stringify([...next]));
      console.log("Estado local de completados actualizado:", Array.from(next));
      return next;
    });
  };

  useEffect(() => { fetchProgress(); }, [state.token, course?.id]);

  const syncProgress = async () => {
    if (!id) return;
    setLoadingModules(true);
    try {
      // Reutilizamos fetchProgress que ya carga primero las URLs 
      // y luego marca los checks sin romper el visor.
      await fetchProgress();
      showToast('✓ Progreso sincronizado', 'success');
    } catch (err) {
      console.error(err);
      showToast('Error al sincronizar', 'error');
    } finally {
      setLoadingModules(false);
    }
  };


  if (!course) {
    return <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>Cargando contenido...</div>;
  }

  const handleCompleteMaterial = async (materialId: number) => {
    console.log("handleCompleteMaterial iniciado. materialId:", materialId);
    console.log("course:", course?.id, "user:", state.user?.id);
    const isLocalCourse = course?.id === 10;
    console.log("isLocalCourse:", isLocalCourse);

    if (!isLocalCourse) {
      const enrollment = state.enrolledCourses.find(e => e.courseId === course?.id);
      const enrollmentId = enrollment ? enrollment.enrollmentId : null;
      console.log("enrollmentId encontrado:", enrollmentId);
      if (enrollmentId) {
        try {
          console.log(`Intentando POST al servidor: completeLesson(enrollmentId: ${enrollmentId}, materialId: ${materialId})`);
          await courseService.completeLesson(enrollmentId, materialId);
          console.log("POST completado con éxito");
        } catch (err: any) {
          console.error("Error devuelto por servidor:", err);
          showToast(err.response?.data?.message || 'Recuerda sincronizar tu progreso', 'warning');
          return;
        }
      } else {
        console.warn("No se encontró enrollmentId en enrolledCourses:", state.enrolledCourses);
      }
    }

    // Optimistic Update Tree Elements
    showToast('¡Lección completada! ✓', 'success');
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

    // Update local set and cache to persist visually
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

  const fetchProgress = async () => {
    if (!course) return;
    try {
      // PASO 1: Cargar SIEMPRE el contenido base (con URLs)
      const { data: baseData } = await courseService.getLearningContent(course.id);
      const baseTree = baseData.data || baseData.modules || baseData;
      setProgressTree(baseTree);

      // PASO 2: Si está inscrito, usar with-checks SOLO para marcar completadas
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
      console.error("Error al cargar progreso sincronizado", err);
    }
  };


  const handleEnroll = async () => {
    if (isEnrolled) { showToast('Ya estás inscrito. ¡Aprende mucho! 🚀', 'success'); return; }
    if (!state.isAuthenticated) { showToast('Inicia sesión para inscribirte', 'warning'); navigate('/login'); return; }
    if (course.price === 0) {
      try {
        await enroll(course.id);
        navigate('/payment-success');
      } catch {
        // Error se maneja en el contexto
      }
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
              <h1 className="course-hero-title font-display">{course.title}</h1>
              <p className="course-hero-desc">{course.description}</p>
            </div>
          </div>
        </div>
      )}

      <div className={course.id === 10 && isEnrolled ? "" : "container course-detail-body"} style={course.id === 10 && isEnrolled ? { padding: 0, margin: 0, width: '100vw' } : {}}>
        <div className={course.id === 10 && isEnrolled ? "" : "course-detail-main"}>
          {/* Módulos de Aprendizaje */}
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
                  <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem', fontWeight: 'bold', letterSpacing: '-0.5px' }}>Dashboard Bloqueado</h2>
                  <p style={{ fontSize: '1.2rem', maxWidth: '600px', marginBottom: '2.5rem', color: '#94a3b8', lineHeight: '1.5' }}>
                    Inscríbete en este curso interactivo para desbloquear el Sandbox Inmersivo y todo el contenido de Seres Brillantes.
                  </p>
                  <button onClick={handleEnroll} className="btn-primary" style={{ padding: '16px 48px', fontSize: '1.2rem', borderRadius: '50px', fontWeight: 'bold', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', border: 'none', color: 'white', cursor: 'pointer', boxShadow: '0 10px 25px -5px rgba(99, 102, 241, 0.5)', transition: 'transform 0.2s ease' }} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                    {course.price === 0 ? 'Desbloquear Gratis' : `Desbloquear Módulo • $${course.price}`}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <section className="course-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 className="module-cards-title" style={{ marginBottom: '4px' }}>Módulos de Aprendizaje</h2>
                  <p className="module-cards-subtitle" style={{ margin: 0 }}>Explora y avanza en tu camino de aprendizaje</p>
                  <p className="module-cards-subtitle" style={{ margin: 0 }}>Recuerda enviar tus tareas a este correo: superiorinstitutehumanringhts@gmail.com</p>
                </div>
                {isEnrolled && (
                  <button
                    className={`btn btn-primary btn-sm ${loadingModules ? 'loading' : ''}`}
                    onClick={syncProgress}
                    disabled={loadingModules}
                    style={{ borderRadius: '50px', padding: '10px 20px' }}
                  >
                    {loadingModules ? 'Sincronizando...' : '🔄 Sincronizar progreso'}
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
                      <h3 className="module-card-title">{mod.title}</h3>
                      <p className="module-card-desc text-muted text-sm">{mod.description || ''}</p>
                      <div className="module-card-progress">
                        <div className="module-card-progress-header">
                          <span className="text-sm font-bold">Progreso</span>
                          <span className={`text-sm font-bold ${isCompleted ? 'text-success' : ''}`}>{progress}%</span>
                        </div>
                        <div className="module-card-progress-bar">
                          <div className="module-card-progress-fill" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                      <div className="module-card-footer">
                        <span className="text-sm text-muted">{totalMaterials} lecciones</span>
                        <span className={`module-card-badge ${isCompleted ? 'badge-completed' : hasProgress ? 'badge-progress' : 'badge-pending'}`}>
                          {isCompleted ? 'Completado' : hasProgress ? 'En Progreso' : 'Pendiente'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Modal de módulo */}
              {openModule !== null && orderedModules[openModule] && (() => {
                const mod = orderedModules[openModule];
                return (
                  <div className="module-modal-overlay" onClick={() => setOpenModule(null)}>
                    <div className="module-modal" onClick={e => e.stopPropagation()}>
                      <div className="module-modal-header">
                        <div className="module-card-icon"><BookOpen size={20} /></div>
                        <h3 className="module-modal-title">{mod.title}</h3>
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
                                        <span className={`lesson-title ${m.is_locked ? 'text-muted' : ''}`}>{m.title}</span>
                                      </div>
                                      <div style={{ display: 'flex', gap: '8px' }}>
                                        {!m.is_locked && isEnrolled && (
                                          <button
                                            className="btn btn-outline btn-sm module-action"
                                            onClick={() => setActiveMaterial({
                                              // Fallback al placeholder local si la BD aún no devuelve URLs válidas para cada recurso
                                              url: m.url || m.contentUrl || (m.type === 'VIDEO' ? 'https://www.youtube.com/embed/v_KjU-rO7V8' : 'about:blank'),
                                              title: m.title,
                                              materialId: m.id
                                            })}
                                          >
                                            {m.type === 'VIDEO' ? 'Ver vídeo' : m.type === 'DOCUMENT' ? 'Leer documento' : 'Ver contenido'}
                                          </button>
                                        )}
                                        {isEnrolled && (
                                          <button className={`btn btn-sm module-action ${m.is_completed ? 'btn-success' : 'btn-outline'}`} disabled={m.is_locked || m.is_completed} onClick={() => handleCompleteMaterial(m.id)} style={{ minWidth: 100 }}>
                                            {m.is_completed ? '✓' : (m.is_locked ? '🔒' : 'Completar')}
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
                                        {ex.is_passed ? '✓ Aprobado' : (ex.is_locked ? '🔒' : 'Hacer')}
                                      </button>
                                    </div>

                                  ))}

                                </div>

                              </div>

                            ))}

                          </div>

                        ) : (
                          <div className="lesson-list">
                            {/* Fallback para dummy data local */}
                            {(!Array.isArray(mod.lessons) && Array.isArray(mod.lessonList)) && mod.lessonList.map((lesson: any, j: number) => (
                              <div key={lesson.id || j} className="lesson-item">
                                <div className="lesson-item-info">
                                  <span className="lesson-dot" style={{ background: completedLessons.has(lesson.id || lesson.title) ? '#4ade80' : '' }} />
                                  <span className="lesson-title">{lesson.title}</span>
                                  {lesson.duration && <span className="lesson-duration text-xs text-muted">{lesson.duration}</span>}
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    className="btn btn-outline btn-sm module-action"
                                    disabled={!isEnrolled}
                                    onClick={() => {
                                      if (!isEnrolled) {
                                        showToast('Debes comprar el curso para ver esta lección.', 'warning');
                                        return;
                                      }
                                      setActiveMaterial({ url: lesson.contentUrl || 'about:blank', title: lesson.title, materialId: lesson.id });
                                    }}
                                  >
                                    {isEnrolled ? 'Ver lección' : 'Bloqueado'}
                                  </button>
                                  {isEnrolled && (
                                    <button
                                      className={`btn btn-sm module-action ${completedLessons.has(lesson.id || lesson.title) ? 'btn-success' : 'btn-outline'}`}
                                      disabled={completedLessons.has(lesson.id || lesson.title)}
                                      onClick={() => markLessonComplete(lesson.id || lesson.title)}
                                      style={{ minWidth: 100 }}
                                    >
                                      {completedLessons.has(lesson.id || lesson.title) ? '✓' : 'Completar'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}

                            {Array.isArray(mod.lessons) && mod.lessons.map((lesson: any, j: number) => {
                              // Extract URL from resources if available
                              const res = lesson.resources && lesson.resources[0];
                              const lessonUrl = res?.url || lesson.contentUrl || (res?.type === 'VIDEO' ? 'https://www.youtube.com/embed/v_KjU-rO7V8' : 'about:blank');
                              const lessonId = String(lesson.id || j);
                              const isCompleted = lesson.completed || completedLessons.has(lessonId) || completedLessons.has(lesson.title);
                              return (
                                <div key={lessonId} className="lesson-item">
                                  <div className="lesson-item-info">
                                    <span className="lesson-dot" style={{ background: isCompleted ? '#4ade80' : '' }} />
                                    <span className="lesson-title">{lesson.title || `Lección ${j + 1}`}</span>
                                    {res?.type === 'VIDEO' && <Video size={14} className="text-muted" />}
                                  </div>
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    <button
                                      className="btn btn-outline btn-sm module-action"
                                      disabled={!isEnrolled}
                                      onClick={() => {
                                        if (!isEnrolled) {
                                          showToast('Debes comprar el curso para ver esta lección.', 'warning');
                                          return;
                                        }
                                        setActiveMaterial({ url: lessonUrl, title: lesson.title || `Lección ${j + 1}`, materialId: lesson.id });
                                      }}
                                    >
                                      {isEnrolled ? (res?.type === 'VIDEO' ? 'Ver vídeo' : 'Ver lección') : 'Bloqueado'}
                                    </button>
                                    {isEnrolled && (
                                      <button
                                        className={`btn btn-sm module-action ${isCompleted ? 'btn-success' : ''}`}
                                        disabled={isCompleted}

                                        style={{ minWidth: 100 }}
                                      >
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
                                  <span className={`lesson-title ${!isEnrolled ? 'text-muted' : ''}`} style={{ fontWeight: 600 }}>📝 {ex.title || 'Evaluación'}</span>
                                </div>
                                <button
                                  className={`btn btn-sm module-action ${ex.is_passed ? 'btn-success' : 'btn-primary'}`}
                                  disabled={!isEnrolled || ex.is_passed}
                                  onClick={() => isEnrolled ? handleStartExam(ex.id, ex.title) : showToast('Debes comprar el curso.', 'warning')}
                                  style={{ minWidth: 100 }}
                                >
                                  {isEnrolled ? (ex.is_passed ? '✓ Aprobado' : 'Hacer') : '🔒'}
                                </button>
                              </div>
                            ))}
                            {!Array.isArray(mod.lessons) && !Array.isArray(mod.lessonList) && typeof mod.lessons === 'number' && Array.from({ length: mod.lessons }, (_: any, j: number) => (
                              <div key={j} className="lesson-item">
                                <div className="lesson-item-info">
                                  <span className="lesson-dot" />
                                  <span className="lesson-title">{`Lección ${j + 1}: Tema del módulo`}</span>
                                </div>
                                <button className="btn btn-outline btn-sm module-action" disabled>Bloqueado</button>
                              </div>
                            ))}
                            {(!mod.lessons && !mod.lessonList && !mod.evaluations) && (
                              <div className="lesson-item">
                                <div className="lesson-item-info">
                                  <span className="lesson-dot" />
                                  <span className="lesson-title text-muted" style={{ padding: '0.5rem 0' }}>Contenido protegido. Inscríbete para ver el temario.</span>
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

        {/* Sidebar - oculto cuando inscrito */}
        {!isEnrolled && (
          <aside className="course-sidebar">
            <div className="sidebar-card card card-body">
              <div className="sidebar-price">
                {course.price === 0 ? (
                  <span className="sidebar-price-free">Gratis</span>
                ) : (
                  <>
                    <span className="sidebar-price-current">${course.price}</span>
                  </>
                )}
              </div>
              <button className="btn btn-lg sidebar-enroll btn-primary" onClick={handleEnroll}>
                {course.price === 0 ? 'Inscribirse gratis' : `Comprar por $${course.price}`}
                <ArrowRight size={18} />
              </button>
              <div className="sidebar-features">
                <div className="sidebar-feature">Certificado incluido</div>
                <div className="sidebar-feature">Acceso de por vida</div>
                <div className="sidebar-feature">{course.language}</div>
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
            // Ya no marcamos como completo aquí automáticamente; 
            // dependemos de que onProgress llegue a 100 con el contador.
            setActiveMaterial(null);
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
            showToast('¡Felicitaciones! Completaste el examen con éxito.', 'success');
          }}
        />
      )}
    </div>
  );
}
