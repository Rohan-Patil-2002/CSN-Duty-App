import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  ClipboardList,
  Clock,
  Eye,
  MapPin,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Users,
} from 'lucide-react';
import officerDutyService from '../../services/officerDutyService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate, formatTime } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import {
  Alert,
  Button,
  EmptyState,
  Loader,
  Select,
  StatusBadge,
} from '../../components/common';
import MyDutyDetailsModal from './MyDutyDetailsModal';
import './MyDuties.css';

function getStatusVariant(status) {
  switch ((status || '').toUpperCase()) {
    case 'ACTIVE':
      return 'success';
    case 'UPCOMING':
      return 'info';
    default:
      return 'neutral';
  }
}

export default function MyDuties() {
  const [todayDuties, setTodayDuties] = useState([]);
  const [duties, setDuties] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [offices, setOffices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [officeId, setOfficeId] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);

  // Modal
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);

  const loadMyDuties = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const res = await officerDutyService.getMyDuties({
          status: statusFilter,
          date: dateFilter || undefined,
          departmentId: departmentId || undefined,
          officeId: officeId || undefined,
          search: debouncedSearch.trim(),
        });
        setTodayDuties(Array.isArray(res?.todayDuties) ? res.todayDuties : []);
        setDuties(Array.isArray(res?.duties) ? res.duties : []);
        if (Array.isArray(res?.departments)) setDepartments(res.departments);
        if (Array.isArray(res?.offices)) setOffices(res.offices);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load your assigned duties.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter, dateFilter, departmentId, officeId, debouncedSearch]
  );

  useEffect(() => {
    loadMyDuties(false);
  }, [loadMyDuties]);

  const handleResetFilters = () => {
    setStatusFilter('ALL');
    setDateFilter('');
    setDepartmentId('');
    setOfficeId('');
    setSearchInput('');
  };

  return (
    <div className="my-duties-page">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">My Duties</h1>
          <p className="page-subtitle">
            View your today&apos;s duty assignments, assigned team members, and complete duty schedule.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => loadMyDuties(true)}
          loading={refreshing}
        >
          <RefreshCw size={14} />
          Refresh
        </Button>
      </div>

      {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

      {/* Today's Duty Section */}
      <section className="myduty-section">
        <div className="myduty-section-header">
          <h2 className="myduty-section-title">Today&apos;s Duty</h2>
          <span className="myduty-count-pill">{todayDuties.length} assigned</span>
        </div>

        {loading && todayDuties.length === 0 ? (
          <div className="card">
            <Loader fullPage text="Loading today's duty..." />
          </div>
        ) : todayDuties.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={ClipboardList}
              title="No duty assigned for today."
              description="You have no duties scheduled for today. Check All My Duties below for upcoming or past assignments."
            />
          </div>
        ) : (
          <div className="myduty-today-list">
            {todayDuties.map((duty) => {
              const team = Array.isArray(duty.teamMembers) ? duty.teamMembers : [];
              const otherCount = team.filter((m) => !m.currentUser).length;

              return (
                <div key={duty.assignmentId} className="myduty-today-card">
                  <div className="myduty-today-header">
                    <div>
                      {duty.shiftName && (
                        <span className="myduty-kicker">{duty.shiftName}</span>
                      )}
                      <h3 className="myduty-card-title">{duty.dutyName}</h3>
                    </div>
                    <div className="myduty-head-actions">
                      <StatusBadge
                        status={duty.status || 'ACTIVE'}
                        variant={getStatusVariant(duty.status)}
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedAssignmentId(duty.assignmentId)}
                      >
                        <Eye size={14} />
                        View Details
                      </Button>
                    </div>
                  </div>

                  <div className="myduty-meta-grid">
                    <div className="myduty-meta-item">
                      <MapPin size={14} />
                      <span><strong>Location:</strong> {duty.location || '—'}</span>
                    </div>
                    <div className="myduty-meta-item">
                      <Calendar size={14} />
                      <span><strong>Date:</strong> {formatDate(duty.dutyDate)}</span>
                    </div>
                    <div className="myduty-meta-item">
                      <Clock size={14} />
                      <span>
                        <strong>Time:</strong> {formatTime(duty.startTime)} – {formatTime(duty.endTime)}
                      </span>
                    </div>
                    <div className="myduty-meta-item">
                      <Shield size={14} />
                      <span><strong>Department:</strong> {duty.departmentName || '—'}</span>
                    </div>
                    <div className="myduty-meta-item">
                      <Building2 size={14} />
                      <span><strong>Office:</strong> {duty.officeName || '—'}</span>
                    </div>
                  </div>

                  {/* Team Members Details */}
                  <div className="myduty-team-block">
                    <div className="myduty-team-block-header">
                      <Users size={15} />
                      <span>Team Members ({team.length})</span>
                    </div>

                    <div className="table-wrapper">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Full Name</th>
                            <th>Mobile Number</th>
                            <th>Role</th>
                            <th>Rank</th>
                          </tr>
                        </thead>
                        <tbody>
                          {team.map((member) => (
                            <tr key={member.userId}>
                              <td>
                                <span style={{ fontWeight: 600, color: 'var(--navy-900)' }}>
                                  {member.fullName}
                                </span>
                                {member.currentUser && (
                                  <span className="myduty-you-badge">You</span>
                                )}
                              </td>
                              <td>
                                <span className="myduty-phone-cell">
                                  <Phone size={12} /> {member.mobileNo || '—'}
                                </span>
                              </td>
                              <td>{member.roleName || 'Officer'}</td>
                              <td>{member.rankName || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {otherCount === 0 && (
                      <div className="myduty-no-others">
                        No other team members assigned.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* All My Duties Section */}
      <section className="myduty-section">
        <div className="myduty-section-header">
          <h2 className="myduty-section-title">All My Duties</h2>
          <span className="myduty-count-pill">{duties.length} records</span>
        </div>

        {/* Search & Filters */}
        <div className="myduty-toolbar">
          <div className="ui-search-input-wrap myduty-search-wrap">
            <Search size={16} className="ui-search-icon" />
            <input
              type="text"
              className="form-control ui-search-input"
              placeholder="Search duties by duty name or location..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search my duties"
            />
          </div>

          <Select
            name="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Duties' },
              { value: 'TODAY', label: 'Today' },
              { value: 'UPCOMING', label: 'Upcoming' },
              { value: 'COMPLETED', label: 'Completed' },
            ]}
            placeholder=""
            aria-label="Filter by duty status"
          />

          <input
            type="date"
            className="form-control"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
          />

          <Select
            name="departmentId"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            placeholder="All Departments"
            options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
            aria-label="Filter by department"
          />

          <Select
            name="officeId"
            value={officeId}
            onChange={(e) => setOfficeId(e.target.value)}
            placeholder="All Offices"
            options={offices.map((o) => ({ value: String(o.id), label: o.name }))}
            aria-label="Filter by office"
          />

          <Button variant="secondary" size="sm" onClick={handleResetFilters}>
            <RotateCcw size={14} />
            Reset
          </Button>
        </div>

        {/* All Duties Table */}
        <div className="card" style={{ overflow: 'hidden' }}>
          {loading ? (
            <Loader fullPage text="Loading your duty history..." />
          ) : duties.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No duties found"
              description="No duty assignments match your selected filters."
              action={
                <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Duty Name</th>
                    <th>Location</th>
                    <th>Date</th>
                    <th>Start Time</th>
                    <th>End Time</th>
                    <th>Department</th>
                    <th>Office</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {duties.map((duty) => (
                    <tr key={duty.assignmentId}>
                      <td style={{ fontWeight: 600, color: 'var(--navy-900)' }}>
                        {duty.dutyName}
                      </td>
                      <td>{duty.location || '—'}</td>
                      <td>{formatDate(duty.dutyDate)}</td>
                      <td>{formatTime(duty.startTime)}</td>
                      <td>{formatTime(duty.endTime)}</td>
                      <td>{duty.departmentName || '—'}</td>
                      <td>{duty.officeName || '—'}</td>
                      <td>
                        <StatusBadge
                          status={duty.status || 'UPCOMING'}
                          variant={getStatusVariant(duty.status)}
                        />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedAssignmentId(duty.assignmentId)}
                        >
                          <Eye size={14} />
                          View Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <MyDutyDetailsModal
        isOpen={Boolean(selectedAssignmentId)}
        onClose={() => setSelectedAssignmentId(null)}
        assignmentId={selectedAssignmentId}
      />
    </div>
  );
}
