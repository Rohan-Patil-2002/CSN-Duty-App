import { Calendar, Clock, MapPin, User } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import { Button, Modal, StatusBadge } from '../../components/common';

function getStatusVariant(status) {
  switch ((status || '').toUpperCase()) {
    case 'PUBLISHED':
      return 'success';
    case 'DRAFT':
      return 'warning';
    case 'ARCHIVED':
      return 'neutral';
    default:
      return 'info';
  }
}

export default function NoticeViewModal({ isOpen, onClose, notice, isOfficerView = false }) {
  if (!notice) return null;

  const title = notice.title || notice.subject || 'Notice';
  const status = (notice.status || 'PUBLISHED').toUpperCase();
  const priority = (notice.priority || 'NORMAL').toUpperCase();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Notice Details"
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="notice-view-wrap">
        <div className="notice-view-top">
          <div className="notice-view-badges">
            {!isOfficerView && (
              <StatusBadge status={status} variant={getStatusVariant(status)} />
            )}
            <StatusBadge
              status={priority}
              variant={priority === 'URGENT' || priority === 'HIGH' ? 'danger' : 'info'}
            />
          </div>
          <h3 className="notice-view-title">{title}</h3>
          <div className="notice-view-meta">
            <span>
              <Calendar size={13} /> Notice Date: <strong>{formatDate(notice.noticeDate || notice.createdAt)}</strong>
            </span>
            <span>
              <Clock size={13} /> Published: <strong>{formatDate(notice.publishDate || notice.createdAt)}</strong>
            </span>
            {notice.targetZone && (
              <span>
                <MapPin size={13} /> Zone: <strong>{notice.targetZone}</strong>
              </span>
            )}
            {!isOfficerView && notice.createdBy && (
              <span>
                <User size={13} /> Created By: <strong>{notice.createdBy}</strong>
              </span>
            )}
          </div>
        </div>

        <div className="notice-view-content">
          {notice.description}
        </div>
      </div>
    </Modal>
  );
}
