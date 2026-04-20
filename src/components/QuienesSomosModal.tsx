import { X, Shield, BookOpen, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function QuienesSomosModal({ isOpen, onClose }: Props) {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(10, 18, 5, 0.85)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-sm"
        style={{
          background: 'linear-gradient(160deg, #1a2a08 0%, #2d4012 40%, #1e3010 100%)',
          border: '1px solid #c8a94a',
          boxShadow: '0 0 40px rgba(200,169,74,0.2), inset 0 0 60px rgba(0,0,0,0.3)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, #e6c96a, transparent)' }} />
        <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, #c8a94a, transparent)' }} />
        <br></br>
        <div className="px-8 py-5 border-b border-amber-800/40" style={{ paddingLeft: '10%', paddingRight: '10%' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield size={24} style={{ color: '#c8a94a' }} />
              <h2 className="text-xl font-bold tracking-widest uppercase" style={{ color: '#e6c96a' }}>
                {t('about.title')}
              </h2>
            </div>
            <br></br>
            <button
              onClick={onClose}
              className="p-1 transition-colors hover:text-amber-400"
              style={{ color: '#c8a94a' }}
            >
              <X size={22} />
            </button>
          </div>
        </div>
        <div className="py-10 space-y-12" style={{ paddingLeft: '12%', paddingRight: '12%' }}>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <BookOpen size={20} style={{ color: '#c8a94a' }} />
              <h3 className="text-lg font-bold tracking-widest uppercase" style={{ color: '#c8a94a' }}>
                {t('about.m_title')}
              </h3>
            </div>
            <br></br>
            <p className="text-stone-300 leading-relaxed text-sm">
              {t('about.m_desc')}
            </p>
          </section>

          <section>
            <br></br>
            <div className="flex items-center gap-3 mb-4">
              <Shield size={20} style={{ color: '#c8a94a' }} />
              <h3 className="text-lg font-bold tracking-widest uppercase" style={{ color: '#c8a94a' }}>
                {t('about.key_aspects')}
              </h3>
            </div>
            <br></br>
            <ul className="space-y-3">
              {[
                { title: t('about.a1_t'), desc: t('about.a1_d') },
                { title: t('about.a2_t'), desc: t('about.a2_d') },
                { title: t('about.a3_t'), desc: t('about.a3_d') },
                { title: t('about.a4_t'), desc: t('about.a4_d') },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3" style={{ marginBottom: '5px' }}>
                  <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: '#c8a94a' }} />
                  <span className="text-stone-300 text-sm leading-relaxed">
                    <span className="font-semibold" style={{ color: '#e6c96a' }}>{item.title}:</span>{' '}
                    {item.desc}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <br></br>
          <section>
            <h3 className="text-base font-bold tracking-widest uppercase mb-3" style={{ color: '#c8a94a' }}>
              {t('about.method_title')}
            </h3>
            <br></br>
            <ul className="space-y-3">
              {[
                { title: t('about.me1_t'), desc: t('about.me1_d') },
                { title: t('about.me2_t'), desc: t('about.me2_d') },
                { title: t('about.me3_t'), desc: t('about.me3_d') },
                { title: t('about.me4_t'), desc: t('about.me4_d') },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3" style={{ marginBottom: '5px' }}>
                  <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: '#c8a94a' }} />
                  <span className="text-stone-300 text-sm leading-relaxed">
                    <span className="font-semibold" style={{ color: '#e6c96a' }}>{item.title}:</span>{' '}
                    {item.desc}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, #c8a94a40, transparent)' }} />
          <br></br>
          <section>
            <div className="flex items-center gap-3 mb-4">
              <Eye size={20} style={{ color: '#c8a94a' }} />
              <h3 className="text-lg font-bold tracking-widest uppercase" style={{ color: '#c8a94a' }}>
                {t('about.intel_title')}
              </h3>

            </div>
            <br></br>
            <p className="text-stone-300 leading-relaxed text-sm mb-5">
              {t('about.intel_desc')}
            </p>
            <br></br>
            <h4 className="text-base font-bold tracking-wider uppercase mb-3" style={{ color: '#c8a94a' }}>
              {t('about.intel_options')}
            </h4>
            <br></br>
            <ul className="space-y-3">
              {[
                { title: t('about.in1_t'), desc: t('about.in1_d') },
                { title: t('about.in2_t'), desc: t('about.in2_d') },
                { title: t('about.in3_t'), desc: t('about.in3_d') },
                { title: t('about.in4_t'), desc: t('about.in4_d') },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3" style={{ marginBottom: '5px' }}>
                  <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: '#c8a94a' }} />
                  <span className="text-stone-300 text-sm leading-relaxed">
                    <span className="font-semibold" style={{ color: '#e6c96a' }}>{item.title}:</span>{' '}
                    {item.desc}
                  </span>
                </li>
              ))}
            </ul>
            <br></br>
          </section>
        </div>
      </div>
    </div>
  );
}
