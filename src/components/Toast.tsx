import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Toast as ToastType } from '../types';
import './Toast.css';

const icons = {
  success: <CheckCircle size={18} />,
  error: <XCircle size={18} />,
  warning: <AlertCircle size={18} />,
  info: <Info size={18} />,
};

function ToastItem({ toast }: { toast: ToastType }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLeaving(true), 3700);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`toast toast-${toast.type} ${leaving ? 'leaving' : ''}`}>
      <span className="toast-icon">{icons[toast.type]}</span>
      <span className="toast-message">{toast.message}</span>
      <button className="toast-close" onClick={() => setLeaving(true)}>
        <X size={14} />
      </button>
    </div>
  );
}

export default function Toast() {
  const { state } = useApp();

  return (
    <div className="toast-container">
      {state.toasts.map((toast: ToastType) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
