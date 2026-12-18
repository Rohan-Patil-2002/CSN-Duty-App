import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  CalendarCheck,
  ClipboardList,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Send,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import masterDataService from '../services/masterDataService';
import { formatDate, formatFullName } from '../utils/formatters';
import { extractErrorMessage } from '../utils/errorHandler';
import { ROLES } from '../utils/constants';
import { Button, ConfirmDialog, Input, Modal, Select, StatusBadge } from '../components/common';
import PoliceEmblem from '../components/PoliceEmblem';
import './adminLayout.css';

const ADMIN_SIDEBAR_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/officers', label: 'Officers', icon: Users },
  { to: '/admin/duties', label: 'Duty Management', icon: ClipboardList },
  { to: '/admin/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/admin/shifts', label: 'Shifts', icon: Clock },
  { to: '/admin/notices', label: 'Notices', icon: Bell },
  { to: '/admin/activity-logs', label: 'Admin Activity Logs', icon: Activity },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(false);

  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendingNotice, setSendingNotice] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    subject: '',
    description: '',
    noticeType: 'ANNOUNCEMENT',
    targetZone: 'ALL',
    priority: 'NORMAL',
  });

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadNotices = useCallback(async () => {
    setLoadingNotices(true);
    try {
      const data = await masterDataService.getNotices('ALL');
      setNotices(Array.isArray(data) ? data : []);
    } catch {
      // Non-blocking in topbar
    } finally {
      setLoadingNotices(false);
    }
  }, []);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  // Close sidebar on Escape key
  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  // Close notification dropdown on outside click or Escape key
  useEffect(() => {
    if (!bellOpen) return undefined;
    const handleClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bellOpen]);

  const handleNavClick = () => {
    if (window.innerWidth <= 1024) {
      setSidebarOpen(false);
    }
  };

  const handleSendNotice = async (e) => {
    e.preventDefault();
    if (!noticeForm.subject.trim() || !noticeForm.description.trim()) {
      toast.error('Subject and message are required.');
      return;
    }

    setSendingNotice(true);
    try {
      const msg = await masterDataService.sendNotice({
        ...noticeForm,
        roleId: user?.role?.roleId || ROLES.ADMIN_ROLE_ID,
      });
      toast.success(typeof msg === 'string' ? msg : 'Notification sent to officers.');
      setSendModalOpen(false);
      setNoticeForm({
        subject: '',
        description: '',
        noticeType: 'ANNOUNCEMENT',
        targetZone: 'ALL',
        priority: 'NORMAL',
      });
      await loadNotices();
      window.dispatchEvent(new CustomEvent('csn:notices-updated'));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to send notification.'));
    } finally {
      setSendingNotice(false);
    }
  };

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
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Close navigation sidebar' : 'Open navigation sidebar'}
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <X size={19} /> : <Menu size={19} />}
            </button>

            <Link to="/admin/dashboard" className="admin-brand">
              <div style={{ width: 38, height: 42, flexShrink: 0 }}>
                <PoliceEmblem className="w-full h-full" />
              </div>
              <div>
                <div className="admin-brand-name">CSN Duty</div>
                <div className="admin-brand-sub">Admin Command Portal</div>
              </div>
            </Link>
          </div>

          <div className="admin-topbar-actions">
            <div className="admin-bell-wrap" ref={bellRef}>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => setBellOpen((prev) => !prev)}
                aria-label="Notifications"
              >
                <Bell size={18} />
                {notices.length > 0 && (
                  <span className="admin-bell-badge">{notices.length}</span>
                )}
              </button>

              {bellOpen && (
                <div className="admin-bell-dropdown">
                  <div className="admin-bell-dropdown-header">
                    <strong style={{ fontSize: '13.5px', color: 'var(--navy-900)' }}>
                      Notifications ({notices.length})
                    </strong>
                    <Button
                      size="sm"
                      onClick={() => {
                        setBellOpen(false);
                        setSendModalOpen(true);
                      }}
                    >
                      <Send size={13} />
                      Send Announcement
                    </Button>
                  </div>

                  <div className="admin-bell-dropdown-list">
                    {loadingNotices ? (
                      <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        Loading notifications...
                      </div>
                    ) : notices.length === 0 ? (
                      <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No announcements found.
                      </div>
                    ) : (
                      notices.slice(0, 6).map((n, idx) => (
                        <div key={n.id || idx} className="admin-bell-item">
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                            <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                              {n.subject}
                            </strong>
                            <StatusBadge
                              status={n.priority || 'NORMAL'}
                              variant={n.priority === 'HIGH' ? 'danger' : 'info'}
                            />
                          </div>
                          <p style={{ margin: '0 0 4px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                            {n.description}
                          </p>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            Zone: {n.targetZone || 'ALL'} • {formatDate(n.createdAt)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="admin-profile-pill">
              <div className="admin-profile-avatar">
                <User size={16} />
              </div>
              <div className="admin-profile-text">
                <div className="admin-profile-name">{formatFullName(user)}</div>
                <div className="admin-profile-role">{user?.rankName || 'Administrator'}</div>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setLogoutConfirmOpen(true)}
              style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="admin-body-wrap">
        <div
          className={`admin-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />

        <aside
          className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}
          aria-label="Admin Navigation Sidebar"
        >
          <nav className="admin-sidebar-nav">
            <div className="admin-sidebar-label">Administration</div>
            {ADMIN_SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={handleNavClick}
                  className={({ isActive }) =>
                    `admin-sidebar-link ${isActive ? 'active' : ''}`
                  }
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="admin-sidebar-footer">
            <div>Badge: {user?.badgeNo || '—'}</div>
            <div>Zone: {user?.zone || '—'}</div>
          </div>
        </aside>

        <main className="admin-main-content">
          <Outlet />
        </main>
      </div>

      <Modal
        isOpen={sendModalOpen}
        onClose={() => setSendModalOpen(false)}
        title="Send Announcement to Officers"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSendModalOpen(false)} disabled={sendingNotice}>
              Cancel
            </Button>
            <Button type="submit" form="admin-send-notice-form" loading={sendingNotice}>
              <Send size={15} />
              Send Notification
            </Button>
          </>
        }
      >
        <form id="admin-send-notice-form" onSubmit={handleSendNotice} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Input
            label="Subject"
            name="subject"
            placeholder="Enter announcement title"
            value={noticeForm.subject}
            onChange={(e) => setNoticeForm((prev) => ({ ...prev, subject: e.target.value }))}
            required
          />
          <div className="form-group">
            <label htmlFor="notice-desc" className="form-label">
              Message <span style={{ color: 'var(--danger-700)' }}>*</span>
            </label>
            <textarea
              id="notice-desc"
              rows={4}
              className="form-control"
              placeholder="Write announcement details for officers..."
              value={noticeForm.description}
              onChange={(e) => setNoticeForm((prev) => ({ ...prev, description: e.target.value }))}
              required
            />
          </div>
          <div className="admin-notice-grid">
            <Select
              label="Priority"
              name="priority"
              value={noticeForm.priority}
              onChange={(e) => setNoticeForm((prev) => ({ ...prev, priority: e.target.value }))}
              options={['NORMAL', 'HIGH', 'URGENT']}
              placeholder=""
            />
            <Input
              label="Target Zone"
              name="targetZone"
              placeholder="ALL or Zone name"
              value={noticeForm.targetZone}
              onChange={(e) => setNoticeForm((prev) => ({ ...prev, targetZone: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Confirm Logout"
        message="Are you sure you want to sign out of CSN Duty?"
        confirmText="Sign Out"
        variant="primary"
        loading={loggingOut}
      />
    </div>
  );
}
