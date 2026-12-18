import { Button, Modal, StatusBadge } from '../../components/common';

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

export default function AdminActivityModal({ isOpen, onClose, activity }) {
  if (!activity) return null;

  const badge = getSessionStatusBadge(activity.sessionStatus);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Admin Session Activity Details"
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="activity-modal-wrap">
        <div className="activity-modal-header">
          <div>
            <h3 className="activity-modal-name">{activity.adminName || '-'}</h3>
            <div className="activity-modal-sub">
              Admin ID: <strong>#{activity.adminId ?? '-'}</strong> • Username/Email:{' '}
              <strong>{activity.username || '-'}</strong>
            </div>
          </div>
          <StatusBadge status={badge.label} variant={badge.variant} />
        </div>

        <div className="activity-modal-grid">
          <div className="activity-kv">
            <span className="activity-kv-label">Login Date</span>
            <strong className="activity-kv-val">{activity.loginDate || '-'}</strong>
          </div>
          <div className="activity-kv">
            <span className="activity-kv-label">Login Time</span>
            <strong className="activity-kv-val">{activity.loginTime || '-'}</strong>
          </div>
          <div className="activity-kv">
            <span className="activity-kv-label">Logout Date</span>
            <strong className="activity-kv-val">{activity.logoutDate || '-'}</strong>
          </div>
          <div className="activity-kv">
            <span className="activity-kv-label">Logout Time</span>
            <strong className="activity-kv-val">{activity.logoutTime || '-'}</strong>
          </div>
          <div className="activity-kv">
            <span className="activity-kv-label">Session Duration</span>
            <strong className="activity-kv-val">{activity.sessionDuration || '-'}</strong>
          </div>
          <div className="activity-kv">
            <span className="activity-kv-label">IP Address</span>
            <strong className="activity-kv-val">{activity.ipAddress || '-'}</strong>
          </div>
          <div className="activity-kv">
            <span className="activity-kv-label">Device Information</span>
            <strong className="activity-kv-val">{activity.device || '-'}</strong>
          </div>
          <div className="activity-kv">
            <span className="activity-kv-label">Browser Information</span>
            <strong className="activity-kv-val">{activity.browser || '-'}</strong>
          </div>
        </div>

        <div className="activity-ua-box">
          <span className="activity-kv-label">Raw User Agent</span>
          <p>{activity.userAgent || '-'}</p>
        </div>
      </div>
    </Modal>
  );
}
