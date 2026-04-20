/**
 * ModuleViewer.tsx
 * Visor de lecciones con inyección de traducción automática y ocultación total de la UI de Google.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import './ModuleViewer.css';

interface ModuleViewerProps {
  url: string;
  title: string;
  onClose: () => void;
  onProgress?: (percent: number) => void;
}

const COUNTDOWN_START = 2;

export default function ModuleViewer({ url, title, onClose, onProgress }: ModuleViewerProps) {
  const { i18n } = useTranslation();
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(COUNTDOWN_START);
  const [allTabsVisited, setAllTabsVisited] = useState(false);
  const [iframeReady, setIframeReady] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const normalizedUrl = useMemo(() => {
    try {
      return encodeURI(decodeURI(url));
    } catch {
      return url;
    }
  }, [url]);

  // Protección Local (Ventana Principal)
  useEffect(() => {
    const handleContext = (e: MouseEvent) => e.preventDefault();
    const handleKeys = (e: KeyboardEvent) => {
      if (e.key === 'F12' || 
          (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) || 
          (e.ctrlKey && (e.key === 'u' || e.key === 's'))) {
        e.preventDefault();
      }
    };
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      e.clipboardData?.setData('text/plain', '⚠️ Este contenido está protegido por SIHR');
    };

    document.addEventListener('contextmenu', handleContext);
    document.addEventListener('keydown', handleKeys);
    document.addEventListener('copy', handleCopy);

    return () => {
      document.removeEventListener('contextmenu', handleContext);
      document.removeEventListener('keydown', handleKeys);
      document.removeEventListener('copy', handleCopy);
    };
  }, []);

  const injectSecurityAndTranslation = () => {
    if (!iframeRef.current || !iframeReady) return;
    
    const targetLang = i18n.language.split('-')[0];

    try {
      const doc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
      if (!doc) return;

      // --- 1. SEGURIDAD DENTRO DEL IFRAME ---
      const securityHandler = (e: any) => e.preventDefault();
      const securityKeyHandler = (e: KeyboardEvent) => {
        if (e.key === 'F12' || (e.ctrlKey && (e.key === 'u' || e.key === 's'))) e.preventDefault();
      };
      const securityCopyHandler = (e: any) => {
        e.preventDefault();
        e.clipboardData?.setData('text/plain', '⚠️ Este contenido está protegido por SIHR');
      };

      doc.addEventListener('contextmenu', securityHandler);
      doc.addEventListener('keydown', securityKeyHandler);
      doc.addEventListener('copy', securityCopyHandler);

      // --- 2. TRADUCCIÓN ---
      if (targetLang !== 'es') {
        const cookieValue = `googtrans=/es/${targetLang}`;
        doc.cookie = `${cookieValue}; path=/`; 
        document.cookie = `${cookieValue}; path=/`;

        const styleId = 'hide-google-ui-styles';
        if (!doc.getElementById(styleId)) {
          const style = doc.createElement('style');
          style.id = styleId;
          style.innerHTML = `
            .goog-te-banner-frame, .goog-te-banner, .skiptranslate, .goog-te-gadget-icon { display: none !important; visibility: hidden !important; height: 0 !important; }
            body { top: 0px !important; position: static !important; }
            .goog-tooltip, .goog-tooltip:hover, .goog-text-highlight { display: none !important; background-color: transparent !important; box-shadow: none !important; }
            .VIpgJd-Zvi9nc-ORHb-nS-akv, .VIpgJd-Zvi9nc-ORHb-nS-akv-Le0w0b { display: none !important; }
            #google_translate_element { display: none !important; }
          `;
          doc.head.appendChild(style);
        }

        if (!doc.getElementById('google_translate_script')) {
          const gDiv = doc.createElement('div');
          gDiv.id = 'google_translate_element';
          gDiv.style.display = 'none';
          doc.body.prepend(gDiv);

          const initScript = doc.createElement('script');
          initScript.innerHTML = `
            function googleTranslateElementInit() {
              new google.translate.TranslateElement({ pageLanguage: 'es', includedLanguages: '${targetLang}', autoDisplay: false }, 'google_translate_element');
            }
          `;
          doc.head.appendChild(initScript);

          const script = doc.createElement('script');
          script.id = 'google_translate_script';
          script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
          doc.head.appendChild(script);
        }
      }
    } catch (e) {
      console.warn("Seguridad/Traducción limitada por CORS:", e);
    }
  };

  useEffect(() => {
    if (iframeReady) {
      const timer = setTimeout(injectSecurityAndTranslation, 300);
      return () => clearTimeout(timer);
    }
  }, [i18n.language, iframeReady]);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data === 'all_tabs_visited') {
        setAllTabsVisited(true);
        setProgress(100);
        onProgress?.(100);
      }
    };
    window.addEventListener('message', handleMessage);

    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setProgress(100);
          onProgress?.(100);
          return 0;
        }
        const next = prev - 1;
        const elapsed = COUNTDOWN_START - next;
        const newProgress = Math.min(Math.round((elapsed / COUNTDOWN_START) * 100), 100);
        setProgress(p => {
          const updated = Math.max(p, newProgress);
          onProgress?.(updated);
          return updated;
        });
        return next;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const handleClose = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (allTabsVisited || timeLeft === 0) {
      onProgress?.(100);
    } else {
      onProgress?.(progress);
    }
    onClose();
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="module-viewer-overlay">
      <div className="module-viewer-container no-copy" style={{ userSelect: 'text' }}>
        <div className="module-viewer-header">
          <div className="module-viewer-title-group">
            <h3 className="module-viewer-title">{title}</h3>
          </div>

          <div className="module-viewer-meta">
            <span className={`module-viewer-timer ${timeLeft > 0 ? 'pulsing' : ''}`}>
              {timeLeft > 0 ? `⏱  ${timeStr}` : '✅'}
            </span>
            {allTabsVisited && <span style={{ color: '#22c55e', fontSize: '0.8rem', fontWeight: 700 }}>✓ Todo visto</span>}
            <div className="module-viewer-progress-bar">
              <div className="module-viewer-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span className="module-viewer-pct">{progress}%</span>
          </div>

          <button className="module-viewer-close" onClick={handleClose}>
            <X size={20} />
          </button>
        </div>
        <div className="module-viewer-content">
          <iframe
            ref={iframeRef}
            src={normalizedUrl}
            title={title}
            className="module-viewer-iframe"
            frameBorder="0"
            onLoad={() => setIframeReady(true)}
          />
        </div>
      </div>
    </div>
  );
}
