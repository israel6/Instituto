import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Clock, Award, ArrowRight } from 'lucide-react';
import { Course } from '../types';
import { useApp } from '../context/AppContext';
import { useTranslation } from 'react-i18next';
import './CourseCard.css';

interface Props {
  course: Course;
}

const CATEGORY_ICONS: Record<string, string> = {
  'Resolución de Conflictos': '⚖️',
  'Derechos Humanos': '🛡️',
  'Derecho de Familia': '👨‍👩‍👧',
  'Liderazgo': '🧠',
  'Derecho Internacional': '🌍',
  'Derecho Penal': '🔬',
  'General': '📚',
};

// Función de traducción ultrasónica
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

function heroGradient(bgColor: string): string {
  return `linear-gradient(135deg, ${bgColor}cc 0%, ${bgColor}55 50%, ${bgColor}22 100%)`;
}

export default function CourseCard({ course }: Props) {
  const { t, i18n } = useTranslation();
  const { selectCourse } = useApp();
  const navigate = useNavigate();

  // Estados locales para los textos traducidos
  const [displayTitle, setDisplayTitle] = useState(course.title);
  const [displayDesc, setDisplayDesc] = useState(course.description);
  const [displayDuration, setDisplayDuration] = useState(course.totalDuration || (course as any).duration || '');

  useEffect(() => {
    const targetLang = i18n.language.split('-')[0];
    const originalDuration = course.totalDuration || (course as any).duration || '';
    
    if (targetLang === 'es') {
      setDisplayTitle(course.title);
      setDisplayDesc(course.description);
      setDisplayDuration(originalDuration);
    } else {
      // Traducir los 3 campos dinámicos
      translateText(course.title, targetLang).then(setDisplayTitle);
      translateText(course.description, targetLang).then(setDisplayDesc);
      if (originalDuration) {
        translateText(originalDuration, targetLang).then(setDisplayDuration);
      }
    }
  }, [i18n.language, course.title, course.description, course.totalDuration]);

  const handleClick = () => {
    selectCourse(course);
    navigate(`/course/${course.id}`);
  };

  const discount = course.originalPrice > 0
    ? Math.round((1 - course.price / course.originalPrice) * 100)
    : 0;

  const icon = course.emoji || CATEGORY_ICONS[course.category] || '📚';

  return (
    <div className="course-card group cursor-pointer overflow-hidden transition-all duration-500 hover:-translate-y-2" onClick={handleClick}
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '4px' }}>
      <div
        className={`course-card-hero relative h-64 overflow-hidden ${course.imageUrl ? 'has-image' : ''}`}
        style={course.imageUrl ? {
          backgroundImage: `url(${course.imageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        } : { background: heroGradient(course.bgColor || '#6366f1') }}
      >
        <span className="course-emoji absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl drop-shadow-2xl z-20 transition-transform duration-500 group-hover:scale-125">{icon}</span>

        <div className="hero-badges absolute top-4 left-4 flex flex-wrap gap-2 z-30">
          {discount > 0 && (
            <span className="px-2 py-1 bg-red-600 text-white text-[10px] font-black tracking-widest uppercase rounded-sm">-{discount}% {t('course.off')}</span>
          )}
          {course.price === 0 && (
            <span className="px-2 py-1 bg-emerald-600 text-white text-[10px] font-black tracking-widest uppercase rounded-sm">{t('course.free')}</span>
          )}
          {course.certificate && (
            <span className="px-2 py-1 bg-black/60 backdrop-blur-md border border-amber-500/30 text-amber-500 text-[10px] font-black tracking-widest uppercase rounded-sm flex items-center gap-1">
              <Award size={10} /> {t('course.certificate')}
            </span>
          )}
        </div>
      </div>

      <div className="card-body p-6">
        <h3 className="text-white font-black text-lg uppercase tracking-wider mb-2 line-clamp-2 leading-tight group-hover:text-amber-500 transition-colors duration-300">
          {displayTitle}
        </h3>
        <p className="text-stone-500 text-xs leading-relaxed mb-6 line-clamp-2 italic">
          {displayDesc}
        </p>

        <div className="flex flex-wrap gap-4 pt-4 border-t border-white/5 mb-6">
          <span className="flex items-center gap-1.5 text-stone-400 text-[10px] font-bold tracking-widest uppercase">
            <Clock size={12} className="text-amber-500/50" />
            <span>{displayDuration || t('course.undefined_duration')}</span>
          </span>
          <span className="flex items-center gap-1.5 text-stone-400 text-[10px] font-bold tracking-widest uppercase">
            <Users size={12} className="text-amber-500/50" />
            <span translate="no" className="notranslate">{(course.students ?? 0).toLocaleString()}</span> {t('course.students')}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="course-card-price">
            {course.price === 0 ? (
              <span className="text-emerald-500 font-black tracking-widest uppercase">{t('course.free')}</span>
            ) : (
              <div className="flex flex-col">
                <span className="text-white font-black text-xl tracking-tighter notranslate" translate="no">${course.price}</span>
                {course.originalPrice > course.price && (
                  <span className="text-stone-600 line-through text-xs notranslate" translate="no">${course.originalPrice}</span>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 text-amber-500 group-hover:gap-4 transition-all duration-300">
            <span className="text-[10px] font-black tracking-[0.3em] uppercase">{t('course.explore')}</span>
            <ArrowRight size={14} />
          </div>
        </div>
      </div>
    </div>
  );
}
