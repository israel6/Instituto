import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTranslation } from 'react-i18next';
import './PaymentSuccess.css';

// Función auxiliar para traducción rápida vía Google API
async function translateText(text: string, targetLang: string): Promise<string> {
  if (!text || !targetLang || targetLang === 'es') return text;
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

// Componente para manejar la traducción individual
function TranslatedText({ text }: { text: string }) {
  const { i18n } = useTranslation();
  const [displayText, setDisplayText] = useState(text);

  useEffect(() => {
    const targetLang = i18n.language.split('-')[0];
    if (targetLang === 'es') {
      setDisplayText(text);
    } else {
      translateText(text, targetLang).then(setDisplayText);
    }
  }, [i18n.language, text]);

  return <>{displayText}</>;
}

export default function PaymentSuccess() {
  const { t, i18n } = useTranslation();
  const { state } = useApp();
  const navigate = useNavigate();
  const course = state.selectedCourse;

  return (
    <div className="success-page">
      <div className="success-bg" />
      <div className="success-card card card-body animate-slide-up">
        <div className="success-icon-wrap">
          <div className="success-icon">
            <CheckCircle size={48} />
          </div>
          <div className="success-rings" />
        </div>

        <h1 className="success-title font-display">{t('ps.title')}</h1>
        <p className="success-subtitle">
          {t('ps.subtitle')}
        </p>

        {course && (
          <div className="success-course">
            <span className="success-emoji">{course.emoji}</span>
            <div>
              <p className="success-course-title"><TranslatedText text={course.title} /></p>
            </div>
          </div>
        )}

        <div className="success-details">
          <div className="success-detail-row">
            <span className="text-muted">{t('ps.status_label')}</span>
            <span className="badge badge-success">✓ {t('ps.status_val')}</span>
          </div>
          <div className="success-detail-row">
            <span className="text-muted">{t('ps.amount_label')}</span>
            <span className="text-primary font-bold">${course?.price ?? 0}</span>
          </div>
          <div className="success-detail-row">
            <span className="text-muted">{t('ps.tx_label')}</span>
            <span className="text-subtle text-sm">TXN-{Date.now()}</span>
          </div>
        </div>

        <div className="success-actions">
          <button className="btn btn-primary btn-lg" onClick={() => navigate(`/course/${course?.id || 1}`)}>
            {t('ps.btn_start')} <ArrowRight size={18} />
          </button>
          <button className="btn btn-outline btn-lg" onClick={() => navigate('/dashboard')}>
            {t('ps.btn_dash')}
          </button>
        </div>

        <p className="success-footer">
          📧 {t('ps.footer')}
        </p>
      </div>
    </div>
  );
}
