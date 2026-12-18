import { Moon } from 'lucide-react';
import { formatTime } from '../../utils/formatters';
import { Button, Modal, StatusBadge } from '../../components/common';

export default function ShiftViewModal({ isOpen, onClose, shift }) {
  if (!shift) return null;

  const status = (shift.status || 'ACTIVE').toUpperCase();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Shift Details"
      size="md"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="shift-view-grid">
        <div className="shift-view-header">
          <div>
            <h3 className="shift-view-name">{shift.shiftName}</h3>
            <div className="shift-view-sub">
              {shift.shiftType ? `${shift.shiftType} Shift` : 'Standard Shift'}
              {shift.overnight && (
                <span className="shift-overnight-tag">
                  <Moon size={12} /> Overnight
                </span>
              )}
            </div>
          </div>
          <StatusBadge
            status={status}
            variant={status === 'ACTIVE' ? 'success' : 'neutral'}
          />
        </div>

        <div className="shift-view-kv-grid">
          <div className="shift-view-kv">
            <span className="shift-view-label">Start Time</span>
            <strong className="shift-view-value">{formatTime(shift.startTime)}</strong>
          </div>
          <div className="shift-view-kv">
            <span className="shift-view-label">End Time</span>
            <strong className="shift-view-value">{formatTime(shift.endTime)}</strong>
          </div>
          <div className="shift-view-kv">
            <span className="shift-view-label">Duration</span>
            <strong className="shift-view-value">{shift.durationLabel || '—'}</strong>
          </div>
          <div className="shift-view-kv">
            <span className="shift-view-label">Shift ID</span>
            <strong className="shift-view-value">#{shift.shiftId}</strong>
          </div>
        </div>

        <div className="shift-view-desc">
          <span className="shift-view-label">Description</span>
          <p>{shift.description || 'No description provided.'}</p>
        </div>
      </div>
    </Modal>
  );
}
