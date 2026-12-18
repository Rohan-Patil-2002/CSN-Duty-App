import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Eye,
  LogOut,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import adminActivityService from '../../services/adminActivityService';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { extractErrorMessage } from '../../utils/errorHandler';
import {
  Alert,
  Button,
  EmptyState,
  Loader,
  Select,
  StatusBadge,
} from '../../components/common';
import AdminActivityModal from './AdminActivityModal';
import './AdminActivityPage.css';

function getSessionStatusBadge(status) {
  switch ((status || '').toUpperCase()) {
    case 'ACTIVE':
      return { label: 'Active', variant: 'success' };
    case 'EXPIRED':
      return { label: 'Expired', variant: 'warning' };
    default:
      return { label: 'Logged Out', variant: 'neutral' };
  }
}

export default function AdminActivityPage() {
  const toast = useToast();

  // Summary state
  const [summary, setSummary] = useState({
    totalLoginSessions: 0,
    activeSessions: 0,
    loggedOutSessions: 0,
    expiredSessions: 0,
    totalAdminAccounts: 0,
  });
  const [loadingSummary, setLoadingSummary] = useState(true);

  // Table & pagination state
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Filters & Search
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [adminId, setAdminId] = useState('');
  const [loginDate, setLoginDate] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [status, setStatus] = useState('ALL');
  const [sort, setSort] = useState('latest');
  const [adminOptions, setAdminOptions] = useState([]);

  // View Details Modal
  const [selectedActivity, setSelectedActivity] = useState(null);

  useEffect(() => {
    let active = true;
    adminActivityService
      .getAdminOptions()
      .then((list) => {
        if (active) setAdminOptions(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const data = await adminActivityService.getSummary();
      setSummary({
        totalLoginSessions: data?.totalLoginSessions ?? 0,
        activeSessions: data?.activeSessions ?? 0,
        loggedOutSessions: data?.loggedOutSessions ?? 0,
        expiredSessions: data?.expiredSessions ?? 0,
        totalAdminAccounts: data?.totalAdminAccounts ?? 0,
      });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load activity summary.'));
    } finally {
      setLoadingSummary(false);
    }
  }, [toast]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminActivityService.getActivityLogs({
        adminId: adminId || undefined,
        search: debouncedSearch.trim(),
        loginDate: loginDate || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        status,
        sort,
        page,
        size,
      });
      setLogs(Array.isArray(data?.content) ? data.content : []);
      setTotalElements(data?.totalElements ?? 0);
      setTotalPages(Math.max(1, data?.totalPages ?? 1));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin activity logs.'));
    } finally {
      setLoading(false);
    }
  }, [adminId, debouncedSearch, loginDate, fromDate, toDate, status, sort, page, size]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleResetFilters = () => {
    setSearchInput('');
    setAdminId('');
    setLoginDate('');
    setFromDate('');
    setToDate('');
    setStatus('ALL');
    setSort('latest');
    setPage(0);
  };

  const handleRefresh = () => {
    fetchSummary();
    fetchLogs();
  };

  const startItem = totalElements === 0 ? 0 : page * size + 1;
  const endItem = Math.min((page + 1) * size, totalElements);

  return (
    <div className="admin-activity-page">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Admin Activity Logs</h1>
          <p className="page-subtitle">
            Monitor administrator login sessions, logout timestamps, session durations, and active access.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={handleRefresh}>
          <RefreshCw size={14} />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="activity-stats-grid">
        <div className="activity-stat-card total">
          <div>
            <div className="activity-stat-label">Total Login Sessions</div>
            <div className="activity-stat-value">
              {loadingSummary ? '—' : summary.totalLoginSessions}
            </div>
          </div>
          <div className="activity-stat-icon total">
            <Activity size={20} />
          </div>
        </div>

        <div className="activity-stat-card active">
          <div>
            <div className="activity-stat-label">Active Sessions</div>
            <div className="activity-stat-value">
              {loadingSummary ? '—' : summary.activeSessions}
            </div>
          </div>
          <div className="activity-stat-icon active">
            <ShieldCheck size={20} />
          </div>
        </div>

        <div className="activity-stat-card logged-out">
          <div>
            <div className="activity-stat-label">Logged Out Sessions</div>
            <div className="activity-stat-value">
              {loadingSummary ? '—' : summary.loggedOutSessions}
            </div>
          </div>
          <div className="activity-stat-icon logged-out">
            <LogOut size={20} />
          </div>
        </div>

        <div className="activity-stat-card admins">
          <div>
            <div className="activity-stat-label">Total Admin Accounts</div>
            <div className="activity-stat-value">
              {loadingSummary ? '—' : summary.totalAdminAccounts}
            </div>
          </div>
          <div className="activity-stat-icon admins">
            <Users size={20} />
          </div>
        </div>
      </div>

      {/* Search & Filters Toolbar */}
      <div className="activity-toolbar">
        <div className="activity-toolbar-row">
          <div className="ui-search-input-wrap activity-search-wrap">
            <Search size={16} className="ui-search-icon" />
            <input
              type="text"
              className="form-control ui-search-input"
              placeholder="Search by Admin Name or Username / Email..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(0);
              }}
              aria-label="Search admin activity logs"
            />
          </div>

          <Select
            name="adminId"
            value={adminId}
            onChange={(e) => {
              setAdminId(e.target.value);
              setPage(0);
            }}
            placeholder="All Admins"
            options={adminOptions.map((a) => ({
              value: String(a.adminId),
              label: `${a.adminName} (${a.username})`,
            }))}
            aria-label="Filter by Admin"
          />

          <Select
            name="status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'ACTIVE', label: 'Active' },
              { value: 'LOGGED_OUT', label: 'Logged Out' },
              { value: 'EXPIRED', label: 'Expired' },
            ]}
            placeholder=""
            aria-label="Filter by Session Status"
          />

          <Select
            name="sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(0);
            }}
            options={[
              { value: 'latest', label: 'Latest Login First' },
              { value: 'oldest', label: 'Oldest Login First' },
            ]}
            placeholder=""
            aria-label="Sort activity logs"
          />
        </div>

        <div className="activity-date-row">
          <div className="activity-date-field">
            <label htmlFor="act-login-date">Login Date</label>
            <input
              id="act-login-date"
              type="date"
              className="form-control"
              value={loginDate}
              onChange={(e) => {
                setLoginDate(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <div className="activity-date-field">
            <label htmlFor="act-from-date">From Date</label>
            <input
              id="act-from-date"
              type="date"
              className="form-control"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <div className="activity-date-field">
            <label htmlFor="act-to-date">To Date</label>
            <input
              id="act-to-date"
              type="date"
              className="form-control"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <Button variant="secondary" size="sm" onClick={handleResetFilters}>
            <RotateCcw size={14} />
            Reset Filters
          </Button>
        </div>
      </div>

      {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

      {/* Activity Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <Loader fullPage text="Loading admin activity logs..." />
        ) : logs.length === 0 ? (
          <EmptyState
            title="No activity logs found"
            description="No admin login sessions match your selected search or filter criteria."
            action={
              <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: '64px' }}>Sr. No.</th>
                    <th>Admin Name</th>
                    <th>Username / Email</th>
                    <th>Login Date</th>
                    <th>Login Time</th>
                    <th>Logout Date</th>
                    <th>Logout Time</th>
                    <th>Session Duration</th>
                    <th>IP Address</th>
                    <th>Device / Browser</th>
                    <th>Session Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((row, idx) => {
                    const badge = getSessionStatusBadge(row.sessionStatus);
                    const deviceBrowser =
                      row.device === '-' && row.browser === '-'
                        ? '-'
                        : `${row.device !== '-' ? row.device : ''} / ${row.browser !== '-' ? row.browser : ''}`
                            .replace(/^ \/ | \/ $/g, '');

                    return (
                      <tr key={row.id}>
                        <td>{page * size + idx + 1}</td>
                        <td style={{ fontWeight: 600, color: 'var(--navy-900)' }}>
                          {row.adminName || '-'}
                        </td>
                        <td>{row.username || '-'}</td>
                        <td>{row.loginDate || '-'}</td>
                        <td>{row.loginTime || '-'}</td>
                        <td>{row.logoutDate || '-'}</td>
                        <td>{row.logoutTime || '-'}</td>
                        <td>
                          <span className="activity-duration-pill">
                            {row.sessionDuration || '-'}
                          </span>
                        </td>
                        <td>{row.ipAddress || '-'}</td>
                        <td>{deviceBrowser || '-'}</td>
                        <td>
                          <StatusBadge status={badge.label} variant={badge.variant} />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedActivity(row)}
                          >
                            <Eye size={14} />
                            View Details
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="ui-pagination">
              <div>
                Showing <strong>{startItem}</strong>–<strong>{endItem}</strong> of{' '}
                <strong>{totalElements}</strong> sessions
              </div>

              <div className="ui-pagination-controls">
                <select
                  className="form-control"
                  style={{ width: 'auto', padding: '5px 8px', fontSize: '12.5px' }}
                  value={size}
                  onChange={(e) => {
                    setSize(Number(e.target.value));
                    setPage(0);
                  }}
                  aria-label="Rows per page"
                >
                  {[10, 25, 50].map((s) => (
                    <option key={s} value={s}>
                      {s} / page
                    </option>
                  ))}
                </select>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={15} />
                </Button>
                <span style={{ fontSize: '12.5px', padding: '0 4px' }}>
                  Page {page + 1} of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight size={15} />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <AdminActivityModal
        isOpen={Boolean(selectedActivity)}
        onClose={() => setSelectedActivity(null)}
        activity={selectedActivity}
      />
    </div>
  );
}
