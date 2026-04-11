import React, { useState } from 'react';
import { ArrowLeft, Save, Mail, CreditCard, PaintBucket, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Admin.css';
export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState<'general' | 'payment' | 'email' | 'security'>('general');
  const [settings, setSettings] = useState({
    siteName: 'SIOHR Academia',
    contactEmail: 'soporte@siohr.com',
    currency: 'USD',
    paypalClientId: 'AZ-xxxx-xxxx',
    stripeKey: 'pk_test_xxxx',
    smtpHost: 'smtp.mailgun.org',
    smtpUser: 'postmaster@mg.siohr.com'
  });
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setSettings({ ...settings, [e.target.name]: e.target.value });
  };
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Configuración guardada (Modo Demo)');
  };
  return (
    <div className="admin-container admin-course-form">
      <div className="admin-header">
        <Link to="/admin" className="btn-icon">
          <ArrowLeft /> Volver
        </Link>
        <h2>Configuración del Sistema</h2>
        <button type="button" className="btn-primary" onClick={handleSave}><Save size={18} /> Guardar Cambios</button>
      </div>
      <div className="admin-tabs">
        <button type="button" className={+""+	ab-btn "$"{(activeTab === 'general' ? 'active' : '')}+""} onClick={() => setActiveTab('general')}>
          <PaintBucket size={16} /> General
        </button>
        <button type="button" className={+""+	ab-btn "$"{(activeTab === 'payment' ? 'active' : '')}+""} onClick={() => setActiveTab('payment')}>
          <CreditCard size={16} /> Pagos
        </button>
        <button type="button" className={+""+	ab-btn "$"{(activeTab === 'email' ? 'active' : '')}+""} onClick={() => setActiveTab('email')}>
          <Mail size={16} /> Correo y Notificaciones
        </button>
        <button type="button" className={+""+	ab-btn "$"{(activeTab === 'security' ? 'active' : '')}+""} onClick={() => setActiveTab('security')}>
          <Shield size={16} /> Seguridad
        </button>
      </div>
      <form className="admin-form" onSubmit={handleSave}>
        {activeTab === 'general' && (
          <div className="tab-content fade-in">
            <h3 style={{ marginBottom: '1rem' }}>Información Básica</h3>
            <div className="form-group">
              <label>Nombre del Sitio</label>
              <input type="text" name="siteName" value={settings.siteName} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Correo de Contacto Oficial</label>
              <input type="email" name="contactEmail" value={settings.contactEmail} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Moneda Base</label>
              <select name="currency" value={settings.currency} onChange={handleChange} className="form-control">
                <option value="USD">Dólares Estadounidenses (USD)</option>
                <option value="EUR">Euros (EUR)</option>
                <option value="PEN">Soles (PEN)</option>
                <option value="MXN">Peso Mexicano (MXN)</option>
              </select>
            </div>
          </div>
        )}
        {activeTab === 'payment' && (
          <div className="tab-content fade-in">
            <h3 style={{ marginBottom: '1rem' }}>Integración de Pasarelas</h3>
            <div className="form-group">
              <label>PayPal Client ID</label>
              <input type="password" name="paypalClientId" value={settings.paypalClientId} onChange={handleChange} />
              <small style={{ color: '#64748b' }}>Usado para los botones de PayPal directo (Smart Buttons).</small>
            </div>
            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label>Stripe Publishable Key</label>
              <input type="password" name="stripeKey" value={settings.stripeKey} onChange={handleChange} />
            </div>
          </div>
        )}
        {activeTab === 'email' && (
          <div className="tab-content fade-in">
            <h3 style={{ marginBottom: '1rem' }}>Configuración SMTP</h3>
            <div className="form-group">
              <label>Servidor SMTP (Host)</label>
              <input type="text" name="smtpHost" value={settings.smtpHost} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Usuario SMTP</label>
              <input type="text" name="smtpUser" value={settings.smtpUser} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Contraseña SMTP</label>
              <input type="password" defaultValue="********" />
            </div>
          </div>
        )}
        {activeTab === 'security' && (
          <div className="tab-content fade-in">
            <h3 style={{ marginBottom: '1rem' }}>Políticas de Seguridad</h3>
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center' }}>
                <input type="checkbox" defaultChecked style={{ marginRight: '0.5rem' }} />
                Exigir contraseñas seguras (mínimo 8 caracteres, números y símbolos)
              </label>
            </div>
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center' }}>
                <input type="checkbox" defaultChecked style={{ marginRight: '0.5rem' }} />
                Bloquear cuenta después de 5 intentos fallidos de inicio de sesión
              </label>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
