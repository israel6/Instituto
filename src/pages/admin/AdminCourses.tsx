import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Edit, Book, ChevronRight, Trash2 } from 'lucide-react';
import { courseService } from '../../services/course.service';
import { useApp } from '../../context/AppContext';
import './Admin.css';

export default function AdminCourses() {
  const { showToast } = useApp();
  const [courses, setCourses] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = () => {
    courseService.getAllCourses()
      .then(res => {
        const data = res.data?.data?.content || res.data?.data || [];
        setCourses(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        showToast('Error cargando cursos desde el administrador', 'error');
        console.error('Error fetching admin courses:', err);
      });
  };

  const handleDelete = (id: string) => {
    if (window.confirm('¿Está seguro de que desea eliminar este curso por completo?')) {
      courseService.deleteCourse(id)
        .then(() => {
          showToast('Curso eliminado correctamente', 'success');
          setCourses(courses.filter(c => c.id !== id));
        })
        .catch(err => {
          showToast(err.response?.data?.message || 'Error eliminando curso', 'error');
        });
    }
  };

  // Usamos courseMetadata.title si viene del backend real (metadata), o title si es mock/legacy
  const getCourseTitle = (c: any) => c?.courseMetadata?.title || c?.title || 'Curso sin título';

  const filteredCourses = courses.filter(c => getCourseTitle(c).toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="admin-container">
      <div className="admin-header">
        <div>
          <h2>Gestión de Cursos</h2>
          <p className="subtitle">Administra los programas académicos, módulos y unidades</p>
        </div>
        <Link to="/admin/courses/new" className="btn-primary">
          <Plus size={18} /> Crear Nuevo Curso
        </Link>
      </div>

      <div className="admin-filters">
        <div className="search-bar">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Buscar cursos..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Título del Curso</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredCourses.map(course => (
              <tr key={course.id}>
                <td>#{course.id}</td>
                <td className="font-medium">{getCourseTitle(course)}</td>
                <td style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <Link to={`/admin/courses/${course.id}`} className="btn-icon-link">
                    <Edit size={18} />
                  </Link>
                  <button type="button" className="btn-danger-icon" onClick={() => handleDelete(course.id)}>
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
