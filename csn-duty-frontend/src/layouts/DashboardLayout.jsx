import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { formatFullName } from '../utils/formatters';
import { APP_NAME } from '../utils/constants';
import { Button, ConfirmDialog } from '../components/common';
import PoliceEmblem from '../components/PoliceEmblem';
import './layout.css';

export default function DashboardLayout({ portalLabel, navItems = [] }) {
  const { user, logout, roleName } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.info('You have been signed out.');
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
      setLogoutConfirmOpen(false);
    }
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div style={{ width: 38, height: 42, flexShrink: 0 }}>
            <PoliceEmblem className="w-full h-full" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sidebar-brand-title">{APP_NAME}</div>
            <div className="sidebar-brand-sub">{portalLabel}</div>
          </div>
          {sidebarOpen && (
            <button
              type="button"
              className="navbar-menu-btn"
              style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Main Navigation">
          <div className="sidebar-section-label">Navigation</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'active' : ''}`
                }
              >
                {Icon && <Icon size={18} />}
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div>Badge: {user?.badgeNo || '—'}</div>
          <div>Zone: {user?.zone || '—'}</div>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-navbar">
          <div className="navbar-left">
            <button
              type="button"
              className="navbar-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <span className="navbar-portal-badge">
              <ShieldCheck size={14} />
              {portalLabel}
            </span>
          </div>

          <div className="navbar-right">
            <div className="navbar-user-info">
              <div className="navbar-user-name">{formatFullName(user)}</div>
              <div className="navbar-user-meta">
                {user?.rankName || roleName} • {user?.mobileNo || ''}
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setLogoutConfirmOpen(true)}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </Button>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Confirm Logout"
        message="Are you sure you want to sign out of CSN Duty App?"
        confirmText="Sign Out"
        variant="primary"
        loading={loggingOut}
      />
    </div>
  );
}
