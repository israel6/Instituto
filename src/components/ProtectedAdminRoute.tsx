import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

interface Props {
  children: React.ReactNode;
}

export default function ProtectedAdminRoute({ children }: Props) {
  const { state } = useApp();
  
  if (!state.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const isAdmin = state.user?.roles?.some(role => 
    role.toUpperCase() === 'ADMIN' || role.toUpperCase() === 'ROLE_ADMIN'
  );

  if (!isAdmin) {
    // Si no es admin, redirigir al dashboard de estudiante
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

