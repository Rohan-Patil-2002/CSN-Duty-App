import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  CalendarCheck,
  Check,
  Clock,
  MapPin,
  RefreshCw,
  Shield,
} from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatTime } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, EmptyState, Loader, StatusBadge } from '../../components/common';
import './OfficerAttendance.css';

function getAttendanceBadge(status) {
  switch ((status || '').toUpperCase()) {
    case 'PRESENT':
      return { label: 'Present', variant: 'success' };
    case 'ABSENT':
      return { label: 'Absent', variant: 'danger' };
    case 'HOLIDAY':
      return { label: 'Holiday / Off', variant: 'neutral' };
    default:
      return { label: 'Not Marked', variant: 'warning' };
  }
}

export default function OfficerAttendance() {
  const toast = useToast();

  const [duties, setDuties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingId, setMarkingId] = useState(null);
  const [error, setError] = useState('');

  const loadTodayAttendance = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const list = await attendanceService.getOfficerTodayAttendance();
      setDuties(list);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load today\'s attendance duties.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTodayAttendance(false);
  }, [loadTodayAttendance]);

  const handleMarkPresent = async (duty) => {
    if (!duty?.assignmentId || !duty.canMarkPresent || markingId) return;
    setMarkingId(duty.assignmentId);
    try {
      const updated = await attendanceService.markPresent(duty.assignmentId);
      setDuties((prev) =>
        prev.map((item) =>
          item.assignmentId === duty.assignmentId ? updated : item
        )
      );
      toast.success(`Attendance marked Present for "${duty.dutyName}".`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to mark attendance.'));
      await loadTodayAttendance(true);
    } finally {
      setMarkingId(null);
    }
  };

  return (
    <div className="officer-attendance-page">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">My Attendance</h1>
          <p className="page-subtitle">
            Mark your daily attendance for duties scheduled today.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => loadTodayAttendance(true)}
          loading={refreshing}
        >
          <RefreshCw size={14} />
          Refresh
        </Button>
      </div>

      {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

      {loading ? (
        <div className="card">
          <Loader fullPage text="Loading today's assigned duties..." />
        </div>
      ) : duties.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={CalendarCheck}
            title="No duty assigned for today."
            description="Attendance can only be marked when you have a duty scheduled for today."
          />
        </div>
      ) : (
        <div className="off-att-list">
          {duties.map((duty) => {
            const badge = getAttendanceBadge(duty.attendanceStatus);
            const isPresent = duty.attendanceStatus === 'PRESENT';
            const isNotMarked = duty.attendanceStatus === 'NOT_MARKED' && duty.canMarkPresent;

            return (
              <div key={duty.assignmentId} className="off-att-card">
                <div className="off-att-card-main">
                  <div className="off-att-card-head">
                    <div>
                      {duty.shiftName && (
                        <span className="off-att-kicker">{duty.shiftName}</span>
                      )}
                      <h2 className="off-att-title">{duty.dutyName}</h2>
                    </div>
                    <StatusBadge status={badge.label} variant={badge.variant} />
                  </div>

                  <div className="off-att-meta-grid">
                    <div className="off-att-meta-item">
                      <MapPin size={14} />
                      <span><strong>Location:</strong> {duty.location || '—'}</span>
                    </div>
                    <div className="off-att-meta-item">
                      <Calendar size={14} />
                      <span><strong>Date:</strong> {formatDate(duty.dutyDate)}</span>
                    </div>
                    <div className="off-att-meta-item">
                      <Clock size={14} />
                      <span>
                        <strong>Time:</strong> {formatTime(duty.startTime)} – {formatTime(duty.endTime)}
                      </span>
                    </div>
                    <div className="off-att-meta-item">
                      <Shield size={14} />
                      <span><strong>Department:</strong> {duty.departmentName || '—'}</span>
                    </div>
                    <div className="off-att-meta-item">
                      <Building2 size={14} />
                      <span><strong>Office:</strong> {duty.officeName || '—'}</span>
                    </div>
                    {duty.checkInTime && (
                      <div className="off-att-meta-item">
                        <Clock size={14} />
                        <span><strong>Marked At:</strong> {formatTime(duty.checkInTime)}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="off-att-action">
                  {isNotMarked ? (
                    <Button
                      variant="primary"
                      onClick={() => handleMarkPresent(duty)}
                      loading={markingId === duty.assignmentId}
                      disabled={Boolean(markingId)}
                    >
                      <Check size={16} />
                      Mark Present
                    </Button>
                  ) : isPresent ? (
                    <Button
                      variant="secondary"
                      disabled
                      className="off-att-present-btn"
                    >
                      <Check size={16} />
                      Present ✓
                    </Button>
                  ) : (
                    <StatusBadge status={badge.label} variant={badge.variant} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
