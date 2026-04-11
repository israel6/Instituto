import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Users, Settings, BarChart } from 'lucide-react';
import './Admin.css';

export default function AdminDashboard() {
  return (
    <div className="admin-container">
      <div className="admin-header">
        <h2>Panel de Administración Superior</h2>
      </div>
      
      <div className="admin-stats-grid">
        <div className="stat-card">
          <div className="stat-icon bg-blue"><BookOpen size={24} /></div>
          <div className="stat-info">
            <h3>12</h3>
            <p>Cursos Activos</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon bg-green"><Users size={24} /></div>
          <div className="stat-info">
            <h3>1,250</h3>
            <p>Estudiantes</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon bg-purple"><BarChart size={24} /></div>
          <div className="stat-info">
            <h3>85%</h3>
            <p>Tasa de Aprobación</p>
          </div>
        </div>
      </div>
 
      <div className="admin-grid">
        <Link to="/admin/courses" className="admin-module-card">
          <div className="module-icon"><BookOpen size={40} /></div>
          <h3>Gestión de Cursos</h3>
          <p>Crea y edita el plan de estudios, incluye creador de módulos, unidades y evaluaciones.</p>
        </Link>
        <Link to="/admin/users" className="admin-module-card">
          <div className="module-icon"><Users size={40} /></div>
          <h3>Usuarios y Alumnos</h3>
          <p>Gestiona matrículas, progreso y certificaciones.</p>
        </Link>
        <div className="admin-module-card disabled-card" style={{ display: 'none' }}>
          <div className="module-icon"><Settings size={40} /></div>
          <h3>Configuración</h3>
          <p>Ajustes generales del sistema e integraciones. (Próximamente)</p>
        </div>
      </div>
    </div>
  );
}

