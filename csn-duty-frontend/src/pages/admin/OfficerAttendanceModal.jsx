import { useCallback, useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatTime } from '../../utils/formatters';
import { Alert, Button, Loader, Modal } from '../../components/common';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getStatusMeta(status) {
  switch (status) {
    case 'PRESENT':
      return { className: 'present', label: 'Present', shortLabel: 'P' };
    case 'ABSENT':
      return { className: 'absent', label: 'Absent', shortLabel: 'A' };
    case 'HOLIDAY':
      return { className: 'holiday', label: 'Holiday / Off', shortLabel: 'H' };
    case 'FUTURE':
      return { className: 'future', label: 'Upcoming', shortLabel: '—' };
    default:
      return { className: 'no-record', label: 'No Record', shortLabel: 'NA' };
  }
}

export default function OfficerAttendanceModal({
  isOpen,
  onClose,
  officer,
  month,
  year,
  onMonthYearChange,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const officerId = officer?.userId;

  const loadCalendar = useCallback(async () => {
    if (!isOpen || !officerId) return;
    setLoading(true);
    setError('');
    try {
      const res = await attendanceService.getOfficerMonthlyAttendance(officerId, month, year);
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load officer monthly attendance.'));
    } finally {
      setLoading(false);
    }
  }, [isOpen, officerId, month, year]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const handlePrevMonth = () => {
    if (month === 1) {
      onMonthYearChange?.(12, year - 1);
    } else {
      onMonthYearChange?.(month - 1, year);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      onMonthYearChange?.(1, year + 1);
    } else {
      onMonthYearChange?.(month + 1, year);
    }
  };

  const handleCurrentMonth = () => {
    const now = new Date();
    onMonthYearChange?.(now.getMonth() + 1, now.getFullYear());
  };

  const firstDayJs = new Date(year, month - 1, 1).getDay();
  const leadingEmptyCount = (firstDayJs + 6) % 7; // Monday = 0 ... Sunday = 6
  const days = Array.isArray(data?.days) ? data.days : [];
  const totalCells = leadingEmptyCount + days.length;
  const trailingEmptyCount = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);

  const monthLabel = `${MONTH_NAMES[month - 1] || ''} ${year}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Officer Monthly Attendance"
      size="xl"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="att-modal-body">
        {/* Officer Identity Header */}
        <div className="att-officer-banner">
          <div className="att-officer-info">
            <h3 className="att-officer-name">{data?.fullName || officer?.fullName || '—'}</h3>
            <div className="att-officer-meta">
              <span>Batch No: <strong>{data?.badgeNo || officer?.badgeNo || '—'}</strong></span>
              <span>•</span>
              <span>Rank: <strong>{data?.rankName || officer?.rankName || '—'}</strong></span>
              <span>•</span>
              <span>Department: <strong>{data?.departmentName || officer?.departmentName || '—'}</strong></span>
              {(data?.unit || officer?.unit) && (
                <>
                  <span>•</span>
                  <span>Unit: <strong>{data?.unit || officer?.unit}</strong></span>
                </>
              )}
            </div>
          </div>

          {/* Month Navigation inside Modal */}
          <div className="att-modal-nav">
            <Button variant="secondary" size="sm" onClick={handlePrevMonth} aria-label="Previous month">
              <ChevronLeft size={15} />
              Prev
            </Button>
            <span className="att-modal-month-pill">
              <Calendar size={14} />
              {monthLabel}
            </span>
            <Button variant="secondary" size="sm" onClick={handleNextMonth} aria-label="Next month">
              Next
              <ChevronRight size={15} />
            </Button>
            <Button variant="secondary" size="sm" onClick={handleCurrentMonth}>
              Current Month
            </Button>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="att-modal-stats">
          <div className="att-modal-stat present">
            <span className="att-modal-stat-label">Present Days</span>
            <strong className="att-modal-stat-value">{data?.presentDays ?? officer?.presentDays ?? 0}</strong>
          </div>
          <div className="att-modal-stat absent">
            <span className="att-modal-stat-label">Absent Days</span>
            <strong className="att-modal-stat-value">{data?.absentDays ?? officer?.absentDays ?? 0}</strong>
          </div>
          <div className="att-modal-stat working">
            <span className="att-modal-stat-label">Working Days</span>
            <strong className="att-modal-stat-value">{data?.totalWorkingDays ?? officer?.totalWorkingDays ?? 0}</strong>
          </div>
          <div className="att-modal-stat pct">
            <span className="att-modal-stat-label">Attendance %</span>
            <strong className="att-modal-stat-value">
              {Number(data?.attendancePercentage ?? officer?.attendancePercentage ?? 0).toFixed(2)}%
            </strong>
          </div>
        </div>

        {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

        {loading ? (
          <Loader fullPage text={`Loading ${monthLabel} attendance...`} />
        ) : (
          <>
            {/* Legend */}
            <div className="att-legend" aria-label="Calendar status legend">
              <div className="att-legend-item">
                <span className="att-legend-swatch present" />
                <span>Present</span>
              </div>
              <div className="att-legend-item">
                <span className="att-legend-swatch absent" />
                <span>Absent</span>
              </div>
              <div className="att-legend-item">
                <span className="att-legend-swatch holiday" />
                <span>Holiday / Weekly Off / No Applicable Record</span>
              </div>
              <div className="att-legend-item">
                <span className="att-legend-swatch future" />
                <span>Future Date</span>
              </div>
            </div>

            {/* Monday - Sunday Calendar Grid */}
            <div className="att-calendar-scroll">
              <div className="att-calendar-grid" role="grid" aria-label={`${monthLabel} Attendance Calendar`}>
                {WEEKDAYS.map((dayName) => (
                  <div key={dayName} className="att-cal-weekday" role="columnheader">
                    {dayName}
                  </div>
                ))}

                {Array.from({ length: leadingEmptyCount }).map((_, idx) => (
                  <div key={`lead-${idx}`} className="att-cal-cell empty" aria-hidden="true" />
                ))}

                {days.map((dayObj) => {
                  const meta = getStatusMeta(dayObj.status);
                  return (
                    <div
                      key={dayObj.date}
                      className={`att-cal-cell ${meta.className}`}
                      title={`${dayObj.date}: ${meta.label}${dayObj.checkInTime ? ` (In: ${formatTime(dayObj.checkInTime)})` : ''}`}
                    >
                      <div className="att-cal-cell-top">
                        <span className="att-cal-date-num">{dayObj.dayOfMonth}</span>
                        <span className="att-cal-code">{meta.shortLabel}</span>
                      </div>
                      <div className="att-cal-status-text">{meta.label}</div>
                      {dayObj.checkInTime && (
                        <div className="att-cal-time">
                          {formatTime(dayObj.checkInTime)}
                          {dayObj.checkOutTime ? ` – ${formatTime(dayObj.checkOutTime)}` : ''}
                        </div>
                      )}
                    </div>
                  );
                })}

                {Array.from({ length: trailingEmptyCount }).map((_, idx) => (
                  <div key={`trail-${idx}`} className="att-cal-cell empty" aria-hidden="true" />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
