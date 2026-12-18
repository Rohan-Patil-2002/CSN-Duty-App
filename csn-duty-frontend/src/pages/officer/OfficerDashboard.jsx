import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  MapPin,
  RefreshCw,
  Shield,
  Users,
} from 'lucide-react';
import officerDashboardService from '../../services/officerDashboardService';
import { formatDate, formatTime } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, EmptyState, Loader, StatusBadge } from '../../components/common';
import OfficerDutyDetailsModal from './OfficerDutyDetailsModal';
import './OfficerDashboard.css';

function getDutyStatusVariant(status) {
  switch ((status || '').toUpperCase()) {
    case 'ACTIVE':
      return 'success';
    case 'UPCOMING':
      return 'info';
    default:
      return 'neutral';
  }
}

export default function OfficerDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedDuty, setSelectedDuty] = useState(null);

  const loadDashboard = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const data = await officerDashboardService.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load officer dashboard.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  useEffect(() => {
    const onFocus = () => loadDashboard(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadDashboard]);

  if (loading && !dashboard) {
    return (
      <div className="card">
        <Loader fullPage text="Loading your duty dashboard..." />
      </div>
    );
  }

  const summary = dashboard?.summary || {
    todayDutiesCount: 0,
    upcomingDutiesCount: 0,
    completedDutiesCount: 0,
    teamMembersCount: 0,
  };
  const todayDuties = Array.isArray(dashboard?.todayDuties) ? dashboard.todayDuties : [];
  const upcomingDuties = Array.isArray(dashboard?.upcomingDuties) ? dashboard.upcomingDuties : [];
  const teamMembers = Array.isArray(dashboard?.teamMembers) ? dashboard.teamMembers : [];

  return (
    <div className="officer-dashboard">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">
            Welcome, {dashboard?.officerName || 'Officer'}
          </h1>
          <p className="page-subtitle">
            {dashboard?.rankName || 'Officer'}
            {dashboard?.badgeNo ? ` • Batch No: ${dashboard.badgeNo}` : ''}
            {dashboard?.departmentName ? ` • ${dashboard.departmentName}` : ''}
            {dashboard?.unit ? ` (${dashboard.unit})` : ''}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => loadDashboard(true)}
          loading={refreshing}
        >
          <RefreshCw size={14} />
          Refresh
        </Button>
      </div>

      {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

      {/* Summary Cards */}
      <div className="off-stats-grid">
        <div className="off-stat-card today">
          <div>
            <div className="off-stat-label">Today&apos;s Duties</div>
            <div className="off-stat-value">{summary.todayDutiesCount}</div>
          </div>
          <div className="off-stat-icon today">
            <ClipboardList size={20} />
          </div>
        </div>

        <div className="off-stat-card upcoming">
          <div>
            <div className="off-stat-label">Upcoming Duties</div>
            <div className="off-stat-value">{summary.upcomingDutiesCount}</div>
          </div>
          <div className="off-stat-icon upcoming">
            <CalendarClock size={20} />
          </div>
        </div>

        <div className="off-stat-card completed">
          <div>
            <div className="off-stat-label">Completed Duties</div>
            <div className="off-stat-value">{summary.completedDutiesCount}</div>
          </div>
          <div className="off-stat-icon completed">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="off-stat-card team">
          <div>
            <div className="off-stat-label">Team Members</div>
            <div className="off-stat-value">{summary.teamMembersCount}</div>
          </div>
          <div className="off-stat-icon team">
            <Users size={20} />
          </div>
        </div>
      </div>

      {/* Today's Duty Section */}
      <section className="off-section">
        <div className="off-section-header">
          <h2 className="off-section-title">Today&apos;s Duty</h2>
          <span className="off-section-count">{todayDuties.length} assigned</span>
        </div>

        {todayDuties.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={ClipboardList}
              title="No duty assigned for today."
              description="You have no active or scheduled duties for today. Check upcoming duties below."
            />
          </div>
        ) : (
          <div className="off-today-grid">
            {todayDuties.map((duty) => (
              <div
                key={duty.assignmentId}
                className="off-today-card"
                onClick={() => setSelectedDuty(duty)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedDuty(duty);
                  }
                }}
              >
                <div className="off-today-card-top">
                  <div>
                    <span className="off-duty-kicker">
                      {duty.shiftName || duty.dutyType || 'TODAY DUTY'}
                    </span>
                    <h3 className="off-today-title">{duty.dutyTitle}</h3>
                  </div>
                  <StatusBadge
                    status={duty.dutyStatus || 'UPCOMING'}
                    variant={getDutyStatusVariant(duty.dutyStatus)}
                  />
                </div>

                <div className="off-today-details">
                  <div className="off-detail-item">
                    <MapPin size={15} />
                    <span>
                      <strong>Location:</strong> {duty.location || '—'}
                    </span>
                  </div>
                  <div className="off-detail-item">
                    <Calendar size={15} />
                    <span>
                      <strong>Date:</strong> {formatDate(duty.dutyDate)}
                    </span>
                  </div>
                  <div className="off-detail-item">
                    <Clock size={15} />
                    <span>
                      <strong>Time:</strong> {formatTime(duty.startTime)} – {formatTime(duty.endTime)}
                    </span>
                  </div>
                  {(duty.departmentName || duty.unit) && (
                    <div className="off-detail-item">
                      <Shield size={15} />
                      <span>
                        <strong>Department / Unit:</strong>{' '}
                        {[duty.departmentName, duty.unit].filter(Boolean).join(' • ')}
                      </span>
                    </div>
                  )}
                </div>

                {duty.description && (
                  <p className="off-today-desc">{duty.description}</p>
                )}

                <div className="off-today-footer">
                  <span className="off-team-pill">
                    <Users size={13} /> {duty.teamCount} Team Member{duty.teamCount === 1 ? '' : 's'}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDuty(duty);
                    }}
                  >
                    <Eye size={14} />
                    View Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Team Members & Upcoming Duties Grid */}
      <div className="off-two-col">
        {/* Team Members Section */}
        <section className="card off-panel">
          <div className="off-panel-header">
            <h2 className="off-section-title">
              <Users size={17} /> Today&apos;s Team Members
            </h2>
            <span className="off-section-count">{teamMembers.length}</span>
          </div>

          {teamMembers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No team members assigned"
              description="Team members will appear here when you are assigned to a duty today."
            />
          ) : (
            <div className="off-team-list">
              {teamMembers.map((member) => (
                <div key={member.userId} className="off-team-card">
                  <div className="off-team-main">
                    <div className="off-team-name">
                      {member.fullName}
                      {member.currentUser && <span className="off-you-badge">You</span>}
                    </div>
                    <div className="off-team-meta">
                      <span>{member.rankName || '—'}</span>
                      <span>•</span>
                      <span>Batch: {member.badgeNo || '—'}</span>
                      {(member.departmentName || member.unit) && (
                        <>
                          <span>•</span>
                          <span>
                            {[member.departmentName, member.unit].filter(Boolean).join(' / ')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="off-team-right">
                    <span className="off-team-office">
                      <Building2 size={12} /> {member.officeName || '—'}
                    </span>
                    {member.dutyRole && (
                      <StatusBadge status={member.dutyRole} variant="info" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Duties Section */}
        <section className="card off-panel">
          <div className="off-panel-header">
            <h2 className="off-section-title">
              <CalendarClock size={17} /> Upcoming Duties
            </h2>
            <span className="off-section-count">{upcomingDuties.length}</span>
          </div>

          {upcomingDuties.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No upcoming duties"
              description="You have no future duties scheduled yet."
            />
          ) : (
            <div className="off-upcoming-list">
              {upcomingDuties.map((duty) => (
                <div
                  key={duty.assignmentId}
                  className="off-upcoming-item"
                  onClick={() => setSelectedDuty(duty)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedDuty(duty);
                    }
                  }}
                >
                  <div className="off-upcoming-top">
                    <strong className="off-upcoming-title">{duty.dutyTitle}</strong>
                    <StatusBadge
                      status={duty.dutyStatus || 'UPCOMING'}
                      variant={getDutyStatusVariant(duty.dutyStatus)}
                    />
                  </div>
                  <div className="off-upcoming-meta">
                    <span>
                      <MapPin size={13} /> {duty.location || '—'}
                    </span>
                    <span>
                      <Calendar size={13} /> {formatDate(duty.dutyDate)}
                    </span>
                    <span>
                      <Clock size={13} /> {formatTime(duty.startTime)} – {formatTime(duty.endTime)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Duty Details Modal */}
      <OfficerDutyDetailsModal
        isOpen={Boolean(selectedDuty)}
        onClose={() => setSelectedDuty(null)}
        duty={selectedDuty}
      />
    </div>
  );
}
