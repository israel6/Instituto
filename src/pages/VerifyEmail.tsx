import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../services/auth.service';

export default function VerifyEmail() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage(t('auth.verify_page.error_invalid'));
      return;
    }

    const verify = async () => {
      try {
        await authService.verifyEmail(token);
        setStatus('success');
      } catch (err: any) {
        setStatus('error');
        setMessage(err.response?.data?.message || t('auth.verify_page.error_generic'));
      }
    };

    verify();
  }, [token, t]);

  return (
    <div className="auth-page">
      <div className="auth-bg" />
      <div className="auth-card card animate-slide-up text-center">
        {status === 'loading' && (
          <div>
            <div className="auth-emoji">⏳</div>
            <h1 className="auth-title font-display">{t('auth.verify_page.loading_title')}</h1>
            <p className="auth-subtitle">{t('auth.verify_page.loading_subtitle')}</p>
            <div className="spinner" style={{ margin: '2rem auto', width: '40px', height: '40px' }} />
          </div>
        )}

        {status === 'success' && (
          <div>
            <div className="auth-emoji">✅</div>
            <h1 className="auth-title font-display">{t('auth.verify_page.success_title')}</h1>
            <p className="auth-subtitle">{t('auth.verify_page.success_subtitle')}</p>
            <Link to="/login" className="btn btn-primary btn-lg mt-4 w-full" style={{ display: 'inline-block', lineHeight: '1.5' }}>
              {t('auth.login_btn')}
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div>
            <div className="auth-emoji">❌</div>
            <h1 className="auth-title font-display">{t('auth.verify_page.error_title')}</h1>
            <p className="auth-subtitle text-error">{message}</p>
            <Link to="/login" className="btn btn-outline btn-lg mt-4 w-full" style={{ display: 'inline-block', lineHeight: '1.5' }}>
              {t('auth.verify_page.back_to_login')}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

