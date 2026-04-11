import { useNavigate } from 'react-router-dom';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import './PaymentSuccess.css';

export default function PaymentSuccess() {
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

        <h1 className="success-title font-display">¡Pago Exitoso!</h1>
        <p className="success-subtitle">
          Tu inscripción se ha confirmado. Ya puedes comenzar a aprender.
        </p>

        {course && (
          <div className="success-course">
            <span className="success-emoji">{course.emoji}</span>
            <div>
              <p className="success-course-title">{course.title}</p>
              <p className="text-muted text-sm">Por {course.instructor.replace(' Institute', '')}</p>
            </div>
          </div>
        )}

        <div className="success-details">
          <div className="success-detail-row">
            <span className="text-muted">Estado del pago</span>
            <span className="badge badge-success">✓ Aprobado</span>
          </div>
          <div className="success-detail-row">
            <span className="text-muted">Monto cobrado</span>
            <span className="text-primary font-bold">${course?.price ?? 0}</span>
          </div>
          <div className="success-detail-row">
            <span className="text-muted">ID de transacción</span>
            <span className="text-subtle text-sm">TXN-{Date.now()}</span>
          </div>
        </div>

        <div className="success-actions">
          <button className="btn btn-primary btn-lg" onClick={() => navigate(`/course/${course?.id || 1}`)}>
            Comenzar a aprender ahora <ArrowRight size={18} />
          </button>
          <button className="btn btn-outline btn-lg" onClick={() => navigate('/dashboard')}>
            Ver todos mis cursos
          </button>
        </div>

        <p className="success-footer">
          📧 Recibirás un email de confirmación con los detalles del curso.
        </p>
      </div>
    </div>
  );
}
