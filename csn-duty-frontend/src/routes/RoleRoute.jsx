import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';

export default function RoleRoute({ allowedRole }) {
  const { isAuthenticated, isAdmin } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole === ROLES.ADMIN && !isAdmin) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (allowedRole === ROLES.OFFICER && isAdmin) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
