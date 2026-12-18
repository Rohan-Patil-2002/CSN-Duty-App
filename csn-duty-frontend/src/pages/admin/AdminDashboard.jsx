import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  History,
  Info,
  RefreshCw,
  Users,
} from 'lucide-react';
import dashboardService from '../../services/dashboardService';
import dutyService from '../../services/dutyService';
import masterDataService from '../../services/masterDataService';
import { useShifts } from '../../context/ShiftContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatDate, getTodayISO } from '../../utils/formatters';
import { DUTY_TYPES } from '../../utils/constants';
import {
  Alert,
  Button,
  DataTable,
  EmptyState,
  Loader,
  SearchFilterBar,
  Select,
  StatusBadge,
} from '../../components/common';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const todayISO = getTodayISO();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Backend state
  const [dashboardStats, setDashboardStats] = useState(null);
  const [todayCounts, setTodayCounts] = useState(null);
  const [assignedUsers, setAssignedUsers] = useState([]);
  const [offices, setOffices] = useState([]);
  const { activeShifts } = useShifts();
  const shiftsCount = activeShifts.length;
  const [notices, setNotices] = useState([]);

  // Duty Assignments filters
  const [dutySearch, setDutySearch] = useState('');
  const [selectedOffice, setSelectedOffice] = useState('ALL');
  const [selectedDutyType, setSelectedDutyType] = useState('ALL');
  const [filteringDuties, setFilteringDuties] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, countsRes, assignedRes, officesRes, noticesRes] =
        await Promise.all([
          dashboardService.getDashboardStats(),
          dashboardService.getCountsByDate(todayISO),
          dutyService.filterAssignedUsers('ALL', 'ALL'),
          masterDataService.getAllOffices(),
          masterDataService.getNotices('ALL'),
        ]);

      setDashboardStats(statsRes);
      setTodayCounts(countsRes);
      setAssignedUsers(Array.isArray(assignedRes) ? assignedRes : []);
      setOffices(Array.isArray(officesRes) ? officesRes : []);
      setNotices(Array.isArray(noticesRes) ? noticesRes : []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [todayISO]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    const onNoticesUpdated = () => {
      masterDataService
        .getNotices('ALL')
        .then((res) => setNotices(Array.isArray(res) ? res : []))
        .catch(() => {});
    };
    window.addEventListener('csn:notices-updated', onNoticesUpdated);
    return () => window.removeEventListener('csn:notices-updated', onNoticesUpdated);
  }, []);

  const handleFilterAssignments = async (officeName, dutyType) => {
    setSelectedOffice(officeName);
    setSelectedDutyType(dutyType);
    setFilteringDuties(true);
    try {
      const data = await dutyService.filterAssignedUsers(officeName, dutyType);
      setAssignedUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to filter today\'s assignments.'));
    } finally {
      setFilteringDuties(false);
    }
  };

  const filteredAssignments = useMemo(() => {
    const q = dutySearch.trim().toLowerCase();
    if (!q) return assignedUsers;
    return assignedUsers.filter(
      (item) =>
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.badgeNo || '').toLowerCase().includes(q) ||
        String(item.officeName || '').toLowerCase().includes(q) ||
        String(item.zone || '').toLowerCase().includes(q)
    );
  }, [assignedUsers, dutySearch]);

  const dutyColumns = [
    {
      key: 'name',
      header: 'Officer Name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.name || '—'}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Badge: {row.badgeNo || '—'} • {row.rankName || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'officeName',
      header: 'Duty Location / Office',
      render: (row) => row.officeName || '—',
    },
    {
      key: 'zone',
      header: 'Zone',
      render: (row) => row.zone || '—',
    },
    {
      key: 'dutyType',
      header: 'Duty Type',
      render: (row) => (
        <StatusBadge
          status={row.dutyType || 'NORMAL'}
          variant={row.dutyType === 'FIXED' ? 'info' : 'success'}
        />
      ),
    },
  ];

  const summaryCards = [
    {
      title: 'Officers',
      icon: Users,
      metric: dashboardStats?.totalUsers ?? '—',
      desc: 'Total registered officers',
      actionLabel: 'Manage Officers',
      onClick: () => navigate('/admin/officers'),
    },
    {
      title: 'Duty Management',
      icon: ClipboardList,
      metric: `${todayCounts?.assignedToday ?? 0} / ${todayCounts?.totalDuties ?? 0}`,
      desc: 'Assigned today / Total duty types',
      actionLabel: 'Manage Duties',
      onClick: () => navigate('/admin/duties'),
    },
    {
      title: 'Attendance',
      icon: CalendarCheck,
      metric: `${dashboardStats?.present ?? 0} Present`,
      desc: `${dashboardStats?.absent ?? 0} Absent • ${dashboardStats?.onDuty ?? 0} On Duty`,
      actionLabel: 'View Attendance',
      onClick: () => navigate('/admin/attendance'),
    },
    {
      title: 'Leave Applications',
      icon: FileSpreadsheet,
      metric: 'API Pending',
      desc: 'Backend leave management endpoints not yet implemented',
      actionLabel: 'Details',
      onClick: () =>
        toast.info('Leave Applications require backend REST endpoints (not present in duty_droid).'),
    },
    {
      title: 'Shift Management',
      icon: Clock,
      metric: `${shiftsCount} Shifts`,
      desc: 'Configured duty shifts',
      actionLabel: 'Manage Shifts',
      onClick: () => navigate('/admin/shifts'),
    },
    {
      title: 'Login & Logout',
      icon: History,
      metric: 'API Pending',
      desc: 'AdminLoginLog has no GET REST endpoint in backend',
      actionLabel: 'Details',
      onClick: () =>
        toast.info('Login & Logout history requires a backend GET endpoint on AdminLoginLog.'),
    },
  ];

  if (loading) {
    return <Loader fullPage text="Loading Admin Dashboard..." />;
  }

  return (
    <div className="admin-dash-stack">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Live operational overview for {formatDate(todayISO)}
          </p>
        </div>
        <Button variant="secondary" onClick={loadDashboardData}>
          <RefreshCw size={15} />
          Refresh Data
        </Button>
      </div>

      <Alert type="error" message={error} />

      {/* PRIORITY 1: Today's Duty Assignments */}
      <section className="dash-section-card" aria-labelledby="today-duties-heading">
        <div className="dash-section-header">
          <div>
            <h2 id="today-duties-heading" className="dash-section-title">
              <ClipboardList size={20} />
              Today&apos;s Duty Assignments
            </h2>
            <p className="dash-section-sub">
              Showing {assignedUsers.length} assigned officer(s) for {formatDate(todayISO)} •{' '}
              {todayCounts?.offToday ?? 0} officer(s) off-duty
            </p>
          </div>
          <Button size="sm" onClick={() => navigate('/admin/duties')}>
            Assign / Manage Duties
            <ArrowRight size={14} />
          </Button>
        </div>

        <SearchFilterBar
          searchValue={dutySearch}
          onSearchChange={setDutySearch}
          searchPlaceholder="Search by officer name, badge no, office, or zone..."
        >
          <div style={{ minWidth: '180px' }}>
            <Select
              aria-label="Filter by Office"
              value={selectedOffice}
              onChange={(e) => handleFilterAssignments(e.target.value, selectedDutyType)}
              options={[
                { value: 'ALL', label: 'All Offices' },
                ...offices.map((o) => ({ value: o.officeName, label: o.officeName })),
              ]}
              placeholder=""
            />
          </div>
          <div style={{ minWidth: '160px' }}>
            <Select
              aria-label="Filter by Duty Type"
              value={selectedDutyType}
              onChange={(e) => handleFilterAssignments(selectedOffice, e.target.value)}
              options={[
                { value: 'ALL', label: 'All Duty Types' },
                ...DUTY_TYPES.map((t) => ({ value: t, label: t })),
              ]}
              placeholder=""
            />
          </div>
        </SearchFilterBar>

        <DataTable
          columns={dutyColumns}
          data={filteredAssignments}
          loading={filteringDuties}
          rowKey="userId"
          pageSize={10}
          emptyTitle="No duty assignments for today"
          emptyDescription="No officers are currently assigned for today matching the selected filters."
        />
      </section>

      {/* PRIORITY 2: Today's Attendance Status */}
      <section className="dash-section-card" aria-labelledby="today-attendance-heading">
        <div className="dash-section-header">
          <div>
            <h2 id="today-attendance-heading" className="dash-section-title">
              <CalendarCheck size={20} />
              Today&apos;s Attendance Status
            </h2>
            <p className="dash-section-sub">
              Real-time counts from /api/dashboard
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/admin/attendance')}>
            Attendance Module
            <ArrowRight size={14} />
          </Button>
        </div>

        <div className="att-kpi-grid">
          <div className="att-kpi-box">
            <div className="att-kpi-label">Total Officers</div>
            <div className="att-kpi-value">{dashboardStats?.totalUsers ?? 0}</div>
          </div>
          <div className="att-kpi-box highlight-success">
            <div className="att-kpi-label">Present</div>
            <div className="att-kpi-value">{dashboardStats?.present ?? 0}</div>
          </div>
          <div className="att-kpi-box highlight-danger">
            <div className="att-kpi-label">Absent</div>
            <div className="att-kpi-value">{dashboardStats?.absent ?? 0}</div>
          </div>
          <div className="att-kpi-box highlight-info">
            <div className="att-kpi-label">On Duty</div>
            <div className="att-kpi-value">{dashboardStats?.onDuty ?? 0}</div>
          </div>
          <div className="att-kpi-box highlight-warning">
            <div className="att-kpi-label">Not Assigned Today</div>
            <div className="att-kpi-value">{dashboardStats?.notAssignedToday ?? 0}</div>
          </div>
        </div>

        <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
          <EmptyState
            icon={Info}
            title="Detailed All-Officer Attendance Table Requires Backend API"
            description="The backend currently exposes per-officer /api/attendance/today/{userId} only. An admin endpoint returning all officers' check-in/check-out records for today is needed to populate the full attendance table."
          />
        </div>
      </section>

      {/* PRIORITY 3: 6 Dashboard Summary Cards */}
      <section aria-labelledby="summary-cards-heading">
        <div className="dash-section-header" style={{ marginBottom: '12px' }}>
          <h2 id="summary-cards-heading" className="dash-section-title">
            Administration Modules
          </h2>
        </div>

        <div className="summary-cards-grid">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="summary-card">
                <div className="summary-card-top">
                  <div>
                    <h3 className="summary-card-title">{card.title}</h3>
                    <div className="summary-card-metric">{card.metric}</div>
                    <p className="summary-card-desc">{card.desc}</p>
                  </div>
                  <div className="summary-card-icon">
                    <Icon size={20} />
                  </div>
                </div>
                <div>
                  <Button variant="secondary" size="sm" onClick={card.onClick}>
                    {card.actionLabel}
                    <ArrowRight size={14} />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* PRIORITY 4: Recent Notifications and Admin Announcements */}
      <section className="dash-section-card" aria-labelledby="recent-notices-heading">
        <div className="dash-section-header">
          <div>
            <h2 id="recent-notices-heading" className="dash-section-title">
              <Bell size={20} />
              Recent Notifications &amp; Admin Announcements
            </h2>
            <p className="dash-section-sub">
              Latest announcements broadcast to officers
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/admin/notices')}>
            View All Notices
            <ArrowRight size={14} />
          </Button>
        </div>

        {notices.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No announcements yet"
            description="Use the notification bell in the top bar to send an announcement to officers."
          />
        ) : (
          <div className="notices-grid">
            {notices.slice(0, 6).map((n, idx) => (
              <div key={n.id || idx} className="notice-card-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <strong style={{ fontSize: '14px', color: 'var(--navy-900)' }}>
                    {n.subject}
                  </strong>
                  <StatusBadge
                    status={n.priority || 'NORMAL'}
                    variant={n.priority === 'HIGH' || n.priority === 'URGENT' ? 'danger' : 'info'}
                  />
                </div>
                <p style={{ margin: '0 0 8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {n.description}
                </p>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                  Target Zone: {n.targetZone || 'ALL'} • {formatDate(n.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
