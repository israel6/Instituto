import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import CourseCard from '../components/CourseCard';
import './Home.css';

export default function Home() {
  const { state } = useApp();
  const navigate = useNavigate();

  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-bg" />
        <div className="container hero-content animate-slide-up">
          <div className="hero-badge badge badge-hero">
            <span className="dot"></span> INSCRIPCIONES ABIERTAS 2026
          </div>

          <h1 className="hero-title">
            Superior Institute of <br />
            <span className="hero-highlight">Human Rights</span>
          </h1>

          <div className="quote-box">
            <span className="quote-mark">“</span>
            <p className="quote-text">
              "No hay caminos para la paz; la paz es el camino"
            </p>
            <p className="quote-author">— Mahatma Gandhi</p>
          </div>

          <div className="hero-cta-text">
            <h3 className="hero-cta-title">Empieza tu certificación ahora.</h3>
            <p className="hero-cta-desc">No dejes pasar la oportunidad de transformar tu futuro profesional.</p>
          </div>

          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/register')}>
              Inscríbete Ahora <ArrowRight size={18} />
            </button>
            <button className="btn btn-outline btn-lg" onClick={() => navigate('/catalog')}>
              Ver Certificaciones
            </button>
          </div>

          <div className="hero-stats">
            <div className="hero-stat">
              <span className="hero-stat-val">500+</span>
              <span className="hero-stat-lbl">Estudiantes Activos</span>
            </div>
            <div className="stat-divider"></div>
            <div className="hero-stat">
              <span className="hero-stat-val">15+</span>
              <span className="hero-stat-lbl">Países</span>
            </div>
            <div className="stat-divider"></div>
            <div className="hero-stat">
              <span className="hero-stat-val">95%</span>
              <span className="hero-stat-lbl">Satisfacción</span>
            </div>
          </div>

          <div className="scroll-indicator">
            <div className="mouse">
              <div className="wheel"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Certifications Section */}
      <section className="certifications-section section">
        <div className="container">
          <div className="text-center">
            <div className="badge badge-promo"><span className="dot"></span> NUESTROS PROGRAMAS</div>
            <h2 className="section-title">Certificaciones <span className="text-primary">Disponibles</span></h2>
            <p className="section-subtitle">Ingresa y obtén información completa sobre nuestros programas de certificación internacional</p>
          </div>

          <div className="courses-grid">
            {state.courses.slice(0, 4).map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>

          <div className="text-center" style={{ marginTop: '40px' }}>
            <button className="btn btn-primary" onClick={() => navigate('/catalog')}>
              Ver Todas las Certificaciones <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
