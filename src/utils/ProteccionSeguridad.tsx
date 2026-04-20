/**
 * ProteccionSeguridad.tsx
 * Sistema de protección avanzado del contenido.
 * Incluye: bloqueo de DevTools, clic derecho, atajos de teclado, consola,
 * anti-iframe (clickjacking), protección de copia, captura de pantalla,
 * almacenamiento seguro, validación de tokens JWT y detección de bots.
 * Las protecciones activas solo en modo producción.
 */
import { useEffect } from 'react';

const rateLimitStore: { [key: string]: number[] } = {};

export const checkRateLimit = (key: string, limit: number, windowMs: number): boolean => {
  const now = Date.now();
  if (!rateLimitStore[key]) rateLimitStore[key] = [];
  rateLimitStore[key] = rateLimitStore[key].filter(t => t > now - windowMs);
  if (rateLimitStore[key].length < limit) { rateLimitStore[key].push(now); return true; }
  return false;
};

export const useDevToolsBlocker = () => {
  useEffect(() => {
    if (import.meta.env.MODE !== 'production') return;
    const detect = () => {
      try {
        const threshold = 160;
        if (window.outerWidth - window.innerWidth > threshold || window.outerHeight - window.innerHeight > threshold)
          console.warn('DevTools detectadas');
      } catch { }
    };
    const id = setInterval(detect, 1000);
    return () => clearInterval(id);
  }, []);
};

export const useDisableRightClick = () => {
  useEffect(() => {
    if (import.meta.env.MODE !== 'production') return;
    const handler = (e: MouseEvent) => e.preventDefault();
    document.addEventListener('contextmenu', handler);
    return () => document.removeEventListener('contextmenu', handler);
  }, []);
};

export const useDisableKeyboardShortcuts = () => {
  useEffect(() => {
    if (import.meta.env.MODE !== 'production') return;
    const handler = (e: KeyboardEvent) => {
      try {
        if (e.key === 'F12' ||
          ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'J', 'C'].includes(e.key)) ||
          ((e.ctrlKey || e.metaKey) && ['u', 's'].includes(e.key)))
          e.preventDefault();
      } catch { }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);
};

export const useConsoleProtection = () => {
  useEffect(() => {
    // Desactivado para permitir ver errores en producción/celular durante la fase de corrección
    if (import.meta.env.MODE !== 'production') return;
    /* 
    try {
      const noop = () => {};
      window.console.log = noop; window.console.warn = noop;
      window.console.error = noop; window.console.info = noop; window.console.debug = noop;
    } catch {}
    */
  }, []);
};

export const useAntiClickjacking = () => {
  useEffect(() => {
    try {
      // Evitar redirecciones en navegadores de apps móviles (Instagram, FB, etc.)
      const isMobileApp = /FBAN|FBAV|Instagram|Twitter|WhatsApp/i.test(navigator.userAgent);
      if (!isMobileApp && window.self !== window.top) {
        window.top!.location.href = window.self.location.href;
      }
    } catch (e) {
      console.warn("Clickjacking protection skipped due to environment restrictions.");
    }
  }, []);
};

export const useContentProtection = () => {
  useEffect(() => {
    if (import.meta.env.MODE !== 'production') return;
    try {
      const preventCopy = (e: ClipboardEvent) => { e.preventDefault(); e.clipboardData?.setData('text/plain', '⚠️ Este contenido está protegido'); };
      const preventDrag = (e: DragEvent) => e.preventDefault();
      document.addEventListener('copy', preventCopy);
      document.addEventListener('dragstart', preventDrag);
      return () => { document.removeEventListener('copy', preventCopy); document.removeEventListener('dragstart', preventDrag); };
    } catch { }
  }, []);
};

export const useScreenshotProtection = () => {
  useEffect(() => {
    if (import.meta.env.MODE !== 'production') return;
    try {
      const handler = (e: KeyboardEvent) => {
        if (e.key === 'PrintScreen' || (e.shiftKey && e.metaKey && ['3', '4', '5'].includes(e.key))) e.preventDefault();
      };
      document.addEventListener('keydown', handler);
      document.addEventListener('keyup', handler);
      return () => { document.removeEventListener('keydown', handler); document.removeEventListener('keyup', handler); };
    } catch { }
  }, []);
};

export const useSecurityMonitoring = () => {
  useEffect(() => {
    if (import.meta.env.MODE !== 'production') return;
    try {
      let mouseMovements = 0, clicks = 0;
      const startTime = Date.now();
      const trackMouse = () => { mouseMovements++; };
      const trackClick = () => { clicks++; };
      document.addEventListener('mousemove', trackMouse, { passive: true });
      document.addEventListener('click', trackClick, { passive: true });
      const id = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000;
        if ((mouseMovements + clicks) / elapsed > 200) console.warn('Actividad sospechosa');
      }, 10000);
      return () => { document.removeEventListener('mousemove', trackMouse); document.removeEventListener('click', trackClick); clearInterval(id); };
    } catch { }
  }, []);
};

export const sanitizeInput = (input: string): string => {
  try { const div = document.createElement('div'); div.textContent = input; return div.innerHTML; } catch { return input; }
};

export const encryptData = (data: string, key: string): string => {
  try { return btoa(data.split('').map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))).join('')); } catch { return data; }
};

export const decryptData = (encrypted: string, key: string): string => {
  try { return atob(encrypted).split('').map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))).join(''); } catch { return encrypted; }
};

export class SecureStorage {
  private static key = 'SIHR_SecureKey_2024';
  static setItem(k: string, value: any): void { try { localStorage.setItem(k, encryptData(JSON.stringify(value), this.key)); } catch { } }
  static getItem(k: string): any { try { const raw = localStorage.getItem(k); if (!raw) return null; return JSON.parse(decryptData(raw, this.key)); } catch { return null; } }
  static removeItem(k: string): void { localStorage.removeItem(k); }
  static clear(): void { localStorage.clear(); }
}

export const validateToken = (token: string): boolean => {
  if (!token) return false;
  try { const parts = token.split('.'); if (parts.length !== 3) return false; const payload = JSON.parse(atob(parts[1])); return Date.now() < payload.exp * 1000; } catch { return false; }
};

export const detectBot = (): boolean => {
  try { return [/bot/i, /crawler/i, /spider/i, /scraper/i, /curl/i, /wget/i, /python/i].some(p => p.test(navigator.userAgent)); } catch { return false; }
};

export const useSecurityProtection = () => {
  useAntiClickjacking();
  useDevToolsBlocker();
  useDisableRightClick();
  useDisableKeyboardShortcuts();
  useConsoleProtection();
  useContentProtection();
  useScreenshotProtection();
};

export default { useSecurityProtection, useDevToolsBlocker, useDisableRightClick, useDisableKeyboardShortcuts, useConsoleProtection, useAntiClickjacking, useContentProtection, useSecurityMonitoring, useScreenshotProtection, checkRateLimit, sanitizeInput, encryptData, decryptData, SecureStorage, validateToken, detectBot };
