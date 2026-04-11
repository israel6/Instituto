import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  UserPlus, 
  MoreVertical, 
  Mail, 
  Phone, 
  GraduationCap, 
  ShieldCheck,
  Filter,
  Download,
  Trash2,
  Edit
} from 'lucide-react';
import './Admin.css';

interface User {
  id: string;
  names: string;
  email: string;
  phone: string;
  role: 'STUDENT' | 'ADMIN' | 'TEACHER';
  status: 'ACTIVE' | 'PENDING' | 'INACTIVE';
  enrolledCourses: number;
}

const MOCK_USERS: User[] = [
  { id: '1', names: 'Juan Pérez', email: 'juan.perez@ejercito.ec', phone: '0987654321', role: 'STUDENT', status: 'ACTIVE', enrolledCourses: 3 },
  { id: '2', names: 'María García', email: 'm.garcia@mil.ec', phone: '0998877665', role: 'STUDENT', status: 'ACTIVE', enrolledCourses: 1 },
  { id: '3', names: 'Carlos Rodríguez', email: 'c.rodriguez@siohr.com', phone: '0912345678', role: 'ADMIN', status: 'ACTIVE', enrolledCourses: 0 },
  { id: '4', names: 'Ana Martínez', email: 'a.martinez@edu.ec', phone: '0965432109', role: 'STUDENT', status: 'PENDING', enrolledCourses: 2 },
  { id: '5', names: 'Luis López', email: 'l.lopez@ejercito.ec', phone: '0977889900', role: 'TEACHER', status: 'ACTIVE', enrolledCourses: 5 },
];

export default function AdminUsers() {
  const [searchTerm, setSearchTerm] = useState('');
  const [users] = useState<User[]>(MOCK_USERS);

  const filteredUsers = users.filter(u => 
    u.names.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="admin-container">
      <header className="admin-header">
        <div>
          <h2>Gestión de Usuarios y Alumnos</h2>
          <p className="subtitle">Base de datos institucional de personal y estudiantes matriculados</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-secondary">
            <Download size={18} /> Exportar
          </button>
          <button className="btn-primary">
            <UserPlus size={18} /> Nuevo Usuario
          </button>
        </div>
      </header>

      <div className="admin-stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Users size={24} /></div>
          <div className="stat-info">
            <h3>{users.length}</h3>
            <p>Usuarios Totales</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><GraduationCap size={24} /></div>
          <div className="stat-info">
            <h3>{users.filter(u => u.role === 'STUDENT').length}</h3>
            <p>Alumnos Activos</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><ShieldCheck size={24} /></div>
          <div className="stat-info">
            <h3>{users.filter(u => u.role === 'ADMIN').length}</h3>
            <p>Administradores</p>
          </div>
        </div>
      </div>

      <div className="tab-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', gap: '16px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
            <input 
              type="text" 
              placeholder="Buscar por nombre, email o cédula..." 
              style={{ width: '100%', paddingLeft: '48px', height: '48px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '2px', color: '#fff' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="btn-secondary">
            <Filter size={18} /> Filtros
          </button>
        </div>

        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombres y Apellidos</th>
                <th>Contacto</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Cursos</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map(user => (
                <tr key={user.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '2px', background: 'rgba(200,169,74,0.1)', display: 'flex', alignItems: 'center', justifyCenter: 'center', color: '#c8a94a', fontWeight: 'bold', justifyContent: 'center' }}>
                        {user.names.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 'bold' }}>{user.names}</div>
                        <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>ID: {user.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.85rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Mail size={12} className="text-amber-500" /> {user.email}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                        <Phone size={12} className="text-amber-500" /> {user.phone}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="status-badge" style={{ background: 'rgba(255,255,255,0.05)', color: '#fff' }}>
                      {user.role}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${user.status === 'ACTIVE' ? 'completed' : user.status === 'PENDING' ? 'pending' : ''}`}>
                      {user.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{user.enrolledCourses}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-icon-link" title="Editar"><Edit size={16} /></button>
                      <button className="btn-danger-icon" title="Eliminar"><Trash2 size={16} /></button>
                      <button className="btn-icon-link"><MoreVertical size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
