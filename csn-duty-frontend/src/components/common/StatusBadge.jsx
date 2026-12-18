import './common.css';

const STATUS_MAP = {
  ACTIVE: 'success',
  PRESENT: 'success',
  CHECKED_IN: 'info',
  COMPLETED: 'success',
  ASSIGNED: 'info',
  MANUAL: 'info',
  ON_DUTY: 'info',
  PENDING: 'warning',
  INACTIVE: 'neutral',
  ABSENT: 'danger',
  CANCELLED: 'danger',
};

export default function StatusBadge({ status, variant }) {
  const normalized = String(status || '').toUpperCase();
  const resolvedVariant = variant || STATUS_MAP[normalized] || 'neutral';

  return (
    <span className={`ui-badge ui-badge-${resolvedVariant}`}>
      {status || '—'}
    </span>
  );
}
