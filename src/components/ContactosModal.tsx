import { X, MapPin, Phone, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function ContactosModal({ isOpen, onClose }: Props) {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(10, 18, 5, 0.85)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-sm"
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
        <div className="flex items-center justify-between px-8 py-5 border-b border-amber-800/40" style={{ paddingLeft: '10%', paddingRight: '10%' }}>
          <div className="flex items-center gap-3">
            <Mail size={22} style={{ color: '#c8a94a' }} />
            <h2 className="text-xl font-bold tracking-widest uppercase" style={{ color: '#e6c96a' }}>
              {t('contact.title')}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-1 transition-colors hover:text-amber-400"
            style={{ color: '#c8a94a' }}
          >
            <X size={22} />
          </button>
        </div>

        <div className="px-8 py-8 space-y-6" style={{ paddingLeft: '12%', paddingRight: '12%', paddingTop: '10%', paddingBottom: '10%' }}>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-sm" style={{ background: 'rgba(200,169,74,0.15)', border: '1px solid #c8a94a40' }}>
              <MapPin size={20} style={{ color: '#c8a94a' }} />
            </div>
            <div>
              <p className="text-xs font-bold tracking-widest uppercase mb-1" style={{ color: '#c8a94a' }}>{t('contact.address')}</p>
              <p className="text-stone-300 text-sm leading-relaxed translate-no notranslate">
                3603 Greenlee Drive<br />
                San Jose, California<br />
                <span style={{ color: '#e6c96a' }}>{t('contact.zip')}: 95117</span>
              </p>
            </div>
          </div>
          <br></br>
          <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, #c8a94a30, transparent)' }} />
          <br></br>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-sm" style={{ background: 'rgba(200,169,74,0.15)', border: '1px solid #c8a94a40' }}>
              <Phone size={20} style={{ color: '#c8a94a' }} />
            </div>
            <div>
              <p className="text-xs font-bold tracking-widest uppercase mb-1" style={{ color: '#c8a94a' }}>{t('contact.phone')}</p>
              <p className="text-stone-300 text-sm">
                <a
                  href="tel:+13059272566"
                  className="transition-colors hover:text-amber-400 notranslate"
                  style={{ color: '#e6c96a' }}
                  translate="no"
                >
                  +1 (305) 927-2566
                </a>
              </p>
            </div>
          </div>

          <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, #c8a94a30, transparent)' }} />
          <br></br>
          <div className="pt-2">
            <p className="text-xs text-stone-500 text-center tracking-wider uppercase">
              Superior Institute of Human Rights
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
