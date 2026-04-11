/**
 * ModuleViewer.tsx
 * Visor de lecciones en pantalla completa.
 * Muestra el contenido HTML/iframe de una lección.
 * Rastrea el tiempo de visualización (cada 30s = +25% progreso)
 * y detecta cuando se visitan todas las pestañas del contenido.
 * Al cerrar, marca la lección como completada si se cumplieron las condiciones.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { X, ExternalLink } from 'lucide-react';
import './ModuleViewer.css';

interface ModuleViewerProps {
  url: string;
  title: string;
  onClose: () => void;
  onProgress?: (percent: number) => void;
}

const COUNTDOWN_START = 2; // 1:30 en segundos

export default function ModuleViewer({ url, title, onClose, onProgress }: ModuleViewerProps) {
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(COUNTDOWN_START);
  const [allTabsVisited, setAllTabsVisited] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const normalizedUrl = useMemo(() => {
    try {
      return encodeURI(decodeURI(url));
    } catch {
      return url;
    }
  }, [url]);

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
        // Calcular progreso proporcional al tiempo transcurrido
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
      <div className="module-viewer-container no-copy">
        <div className="module-viewer-header">
          <div className="module-viewer-title-group">
            <h3 className="module-viewer-title">{title}</h3>
          </div>
          <div className="module-viewer-meta">
            <span className={`module-viewer-timer ${timeLeft > 0 ? 'pulsing' : ''}`}>
              {timeLeft > 0 ? `⏱ Quedan ${timeStr}` : '✅ Completado'}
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
          <iframe src={normalizedUrl} title={title} className="module-viewer-iframe" frameBorder="0" />
        </div>
      </div>
    </div>
  );
}
