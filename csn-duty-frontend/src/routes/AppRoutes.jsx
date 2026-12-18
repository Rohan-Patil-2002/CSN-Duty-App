import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import AdminLayout from '../layouts/AdminLayout';
import OfficerLayout from '../layouts/OfficerLayout';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import UnauthorizedPage from '../pages/common/UnauthorizedPage';
import NotFoundPage from '../pages/common/NotFoundPage';
import PhasePlaceholderPage from '../pages/common/PhasePlaceholderPage';
import AdminDashboard from '../pages/admin/AdminDashboard';
import OfficersPage from '../pages/admin/OfficersPage';
import DutyManagementPage from '../pages/admin/DutyManagementPage';
import AttendancePage from '../pages/admin/AttendancePage';
import ShiftManagementPage from '../pages/admin/ShiftManagementPage';
import AdminNoticesPage from '../pages/admin/AdminNoticesPage';
import AdminActivityPage from '../pages/admin/AdminActivityPage';
import OfficerDashboard from '../pages/officer/OfficerDashboard';
import MyDuties from '../pages/officer/MyDuties';
import OfficerAttendance from '../pages/officer/OfficerAttendance';
import OfficerNoticesPage from '../pages/officer/OfficerNoticesPage';
import MyProfile from '../pages/officer/MyProfile';

function HomeRedirect() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin/dashboard' : '/officer/dashboard'} replace />;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/officer/dashboard'} replace />;
  }
  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        {/* Admin Portal */}
        <Route element={<RoleRoute allowedRole={ROLES.ADMIN} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route
              path="dashboard"
              element={<AdminDashboard />}
            />
            <Route
              path="officers"
              element={<OfficersPage />}
            />
            <Route
              path="duties"
              element={<DutyManagementPage />}
            />
            <Route
              path="attendance"
              element={<AttendancePage />}
            />
            <Route
              path="shifts"
              element={<ShiftManagementPage />}
            />
            <Route
              path="notices"
              element={<AdminNoticesPage />}
            />
            <Route
              path="activity-logs"
              element={<AdminActivityPage />}
            />
          </Route>
        </Route>

        {/* Officer Portal */}
        <Route element={<RoleRoute allowedRole={ROLES.OFFICER} />}>
          <Route path="/officer" element={<OfficerLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route
              path="dashboard"
              element={<OfficerDashboard />}
            />
            <Route
              path="duties"
              element={<MyDuties />}
            />
            <Route
              path="attendance"
              element={<OfficerAttendance />}
            />
            <Route
              path="notices"
              element={<OfficerNoticesPage />}
            />
            <Route
              path="profile"
              element={<MyProfile />}
            />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
