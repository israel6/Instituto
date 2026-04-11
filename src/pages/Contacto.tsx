import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, MessageSquare, User, Tag } from 'lucide-react';
import './Contacto.css';

export default function Contacto() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, you would send this to an API
    alert('Mensaje enviado correctamente. Nos pondremos en contacto pronto.');
    setFormData({ name: '', email: '', subject: '', message: '' });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="contacto-page animate-fade">
      <div className="contacto-container">
        <header className="contacto-header animate-slide-up">
          <div className="badge badge-primary mb-md">NUESTRA SEDE</div>
          <h1 className="section-title">Superior Institute of <span className="text-primary">Human Rights</span></h1>
          <p className="section-subtitle">Tu camino hacia la excelencia en derechos humanos comienza aquí.</p>
        </header>

        <div className="contacto-grid">
          {/* Contact Info */}
          <div className="contacto-info animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="info-card glass">
              <div className="info-icon">
                <Mail size={24} />
              </div>
              <div className="info-content">
                <h3>Correo Electrónico</h3>
                <p>admsihr@gmail.com</p>
                <p>info@sihr.edu</p>
              </div>
            </div>

            <div className="info-card glass">
              <div className="info-icon">
                <Phone size={24} />
              </div>
              <div className="info-content">
                <h3>Teléfonos</h3>
                <p>+1 (800) 123-4567</p>
                <p>+34 912 345 678</p>
              </div>
            </div>

            <div className="info-card glass">
              <div className="info-icon">
                <MapPin size={24} />
              </div>
              <div className="info-content">
                <h3>Ubicación</h3>
                <p>3603 Greenlee drive</p>
                <p>Código postal 95117</p>
                <p>San Jose, California, USA</p>
              </div>
            </div>

            <div className="info-card glass" style={{ marginTop: 'auto', borderLeft: '4px solid var(--color-primary)' }}>
              <div className="info-content">
                <h3 className="text-primary">Horario de Atención</h3>
                <p>Lunes a Viernes: 09:00 - 18:00 (CET)</p>
                <p>Sábados: 09:00 - 13:00 (CET)</p>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="contacto-form-container glass animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <h2 className="form-title">Envíanos un <span className="text-primary">Mensaje</span></h2>
            <p className="form-desc">Completa el formulario a continuación y un coordinador académico te responderá en menos de 24 horas.</p>

            <form className="contacto-form" onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Nombre Completo</label>
                  <div className="input-with-icon">
                    <User className="input-icon" size={18} />
                    <input
                      type="text"
                      name="name"
                      className="form-input"
                      placeholder="Ej. Juan Pérez"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <div className="input-with-icon">
                    <Mail className="input-icon" size={18} />
                    <input
                      type="email"
                      name="email"
                      className="form-input"
                      placeholder="juan@ejemplo.com"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Asunto</label>
                <div className="input-with-icon">
                  <Tag className="input-icon" size={18} />
                  <input
                    type="text"
                    name="subject"
                    className="form-input"
                    placeholder="¿En qué podemos ayudarte?"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Mensaje</label>
                <div className="input-with-icon">
                  <MessageSquare className="input-icon" style={{ top: '15px', transform: 'none' }} size={18} />
                  <textarea
                    name="message"
                    className="form-input"
                    style={{ minHeight: '120px', paddingLeft: '42px', paddingTop: '12px' }}
                    placeholder="Escribe tu consulta aquí..."
                    value={formData.message}
                    onChange={handleChange}
                    required
                  ></textarea>
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '10px' }}>
                Enviar Mensaje <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
