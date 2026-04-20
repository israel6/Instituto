import { X, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface LanguageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLanguage: (lang: string) => void;
}

export default function LanguageModal({ isOpen, onClose, onSelectLanguage }: LanguageModalProps) {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-md bg-stone-900 border border-amber-500/30 rounded-sm overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'linear-gradient(135deg, #1a2408 0%, #2d4012 100%)',
        }}
      >
        {/* Cabecera */}
        <div className="p-6 border-b border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Globe className="text-amber-500" size={24} />
            <h2 className="text-xl font-bold tracking-widest uppercase" style={{ color: '#e6c96a', letterSpacing: '0.15em' }}>
              {t('language.title')}
            </h2>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-8 grid grid-cols-1 gap-4">
          <p className="text-stone-400 text-sm uppercase tracking-widest mb-2 text-center">{t('language.choose')}</p>
          
          <button
            onClick={() => { onSelectLanguage('es'); onClose(); }}
            className="flex items-center justify-between p-4 bg-black/40 border border-white/5 hover:border-amber-500/50 hover:bg-amber-500/10 transition-all group"
          >
            <div className="flex items-center gap-4">
              <img src="https://flagcdn.com/w40/ec.png" alt="Español" className="w-10 h-auto rounded-sm group-hover:scale-105 transition-transform" />
              <span className="text-stone-100 font-bold tracking-widest uppercase">Español</span>
            </div>
            <div className="w-2 h-2 rounded-full bg-amber-500/0 group-hover:bg-amber-500 transition-all shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
          </button>

          <button
            onClick={() => { onSelectLanguage('en'); onClose(); }}
            className="flex items-center justify-between p-4 bg-black/40 border border-white/5 hover:border-amber-500/50 hover:bg-amber-500/10 transition-all group"
          >
            <div className="flex items-center gap-4">
              <img src="https://flagcdn.com/w40/gb.png" alt="English" className="w-10 h-auto rounded-sm group-hover:scale-105 transition-transform" />
              <span className="text-stone-100 font-bold tracking-widest uppercase">English</span>
            </div>
            <div className="w-2 h-2 rounded-full bg-amber-500/0 group-hover:bg-amber-500 transition-all shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
          </button>
        </div>

        {/* Decoración inferior */}
        <div className="h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent opacity-50" />
      </div>
    </div>
  );
}
