import { useNavigate } from 'react-router-dom';
import { Users, Clock, Award, BookOpen, ArrowRight, BarChart3 } from 'lucide-react';
import { Course } from '../types';
import { useApp } from '../context/AppContext';
import './CourseCard.css';

interface Props {
  course: Course;
}

/* ── Helpers ────────────────────────────────── */

/** Map a category / title to a curated icon set for the hero area */
const CATEGORY_ICONS: Record<string, string> = {
  'Resolución de Conflictos': '⚖️',
  'Derechos Humanos': '🛡️',
  'Derecho de Familia': '👨‍👩‍👧',
  'Liderazgo': '🧠',
  'Derecho Internacional': '🌍',
  'Derecho Penal': '🔬',
  'General': '📚',
};

/** Generate a nice gradient from the bgColor seed */
function heroGradient(bgColor: string): string {
  return `linear-gradient(135deg, ${bgColor}cc 0%, ${bgColor}55 50%, ${bgColor}22 100%)`;
}

/** Map course level to a readable pill style */
function levelConfig(level: string) {
  switch (level) {
    case 'Principiante': return { label: 'Principiante', className: 'level-beginner' };
    case 'Intermedio': return { label: 'Intermedio', className: 'level-intermediate' };
    case 'Avanzado': return { label: 'Avanzado', className: 'level-advanced' };
    default: return { label: level || 'General', className: 'level-beginner' };
  }
}

/** Compute total modules count */
function getModulesCount(course: Course): number {
  return course.modules?.length || 0;
}

export default function CourseCard({ course }: Props) {
  const { selectCourse } = useApp();
  const navigate = useNavigate();

  const handleClick = () => {
    selectCourse(course);
    navigate(`/course/${course.id}`);
  };

  const discount = course.originalPrice > 0
    ? Math.round((1 - course.price / course.originalPrice) * 100)
    : 0;

  const lvl = levelConfig(course.level);
  const icon = course.emoji || CATEGORY_ICONS[course.category] || '📚';
  const modulesCount = getModulesCount(course);

  return (
    <div className="course-card group cursor-pointer overflow-hidden transition-all duration-500 hover:-translate-y-2" onClick={handleClick}
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '4px' }}>
      {/* ── Hero area with pattern + gradient ─── */}
      <div
        className={`course-card-hero relative h-48 overflow-hidden ${course.imageUrl ? 'has-image' : ''}`}
        style={course.imageUrl ? {
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.8) 100%), url(${course.imageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        } : { background: heroGradient(course.bgColor || '#6366f1') }}
      >
        <span className="course-emoji absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl drop-shadow-2xl z-20 transition-transform duration-500 group-hover:scale-125">{icon}</span>

        {/* Badges */}
        <div className="hero-badges absolute top-4 left-4 flex flex-wrap gap-2 z-30">
          {discount > 0 && (
            <span className="px-2 py-1 bg-red-600 text-white text-[10px] font-black tracking-widest uppercase rounded-sm">-{discount}% OFF</span>
          )}
          {course.price === 0 && (
            <span className="px-2 py-1 bg-emerald-600 text-white text-[10px] font-black tracking-widest uppercase rounded-sm">GRATIS</span>
          )}
          {course.certificate && (
            <span className="px-2 py-1 bg-black/60 backdrop-blur-md border border-amber-500/30 text-amber-500 text-[10px] font-black tracking-widest uppercase rounded-sm flex items-center gap-1">
              <Award size={10} /> CERTIFICADO
            </span>
          )}
        </div>

        {/* Level pill – bottom left */}
        {/* <span className="absolute bottom-4 left-4 px-3 py-1 bg-black/40 backdrop-blur-md border border-white/10 text-white/70 text-[10px] font-bold tracking-widest uppercase rounded-sm flex items-center gap-2 z-30">
          <BarChart3 size={11} className="text-amber-500/70" />
          {lvl.label}
        </span> */}
      </div>

      {/* ── Body ─── */}
      <div className="card-body p-6">
        {/* <div className="inline-block px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-500 text-[9px] font-black tracking-[0.2em] uppercase mb-4" style={{ borderRadius: '2px' }}>
          {course.category || 'General'}
        </div> */}
        <h3 className="text-white font-black text-lg uppercase tracking-wider mb-2 line-clamp-2 leading-tight group-hover:text-amber-500 transition-colors duration-300">{course.title}</h3>
        <p className="text-stone-500 text-xs leading-relaxed mb-6 line-clamp-2 italic">{course.description}</p>

        {/* Meta row */}
        <div className="flex flex-wrap gap-4 pt-4 border-t border-white/5 mb-6">
          <span className="flex items-center gap-1.5 text-stone-400 text-[10px] font-bold tracking-widest uppercase">
            <Clock size={12} className="text-amber-500/50" />
            {course.totalDuration || (course as any).duration || 'Por definir'}
          </span>
          <span className="flex items-center gap-1.5 text-stone-400 text-[10px] font-bold tracking-widest uppercase">
            <Users size={12} className="text-amber-500/50" />
            {(course.students ?? 0).toLocaleString()} Alumnos
          </span>
        </div>

        {/* Footer: price + CTA */}
        <div className="flex items-center justify-between gap-4">
          <div className="course-card-price">
            {course.price === 0 ? (
              <span className="text-emerald-500 font-black tracking-widest uppercase">Gratis</span>
            ) : (
              <div className="flex flex-col">
                <span className="text-white font-black text-xl tracking-tighter">${course.price}</span>
                {course.originalPrice > course.price && (
                  <span className="text-stone-600 line-through text-xs">${course.originalPrice}</span>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 text-amber-500 group-hover:gap-4 transition-all duration-300">
            <span className="text-[10px] font-black tracking-[0.3em] uppercase">Explorar</span>
            <ArrowRight size={14} />
          </div>
        </div>
      </div>

      {/* Hover decoration line */}
      <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-amber-600 to-amber-300 w-0 group-hover:w-full transition-all duration-500" />
    </div>
  );
}
