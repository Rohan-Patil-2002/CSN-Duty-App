import { useState } from 'react';
import { UserMinus } from 'lucide-react';
import dutyService from '../../services/dutyService';
import { formatDate, formatTime } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Modal, StatusBadge } from '../../components/common';

export default function DutyViewModal({ isOpen, onClose, duty, onAssignmentRemoved }) {
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState('');

  if (!duty) return null;

  const handleUnassign = async (assignmentId) => {
    setError('');
    setRemovingId(assignmentId);
    try {
      await dutyService.removeAssignment(assignmentId);
      onAssignmentRemoved?.();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to remove assignment.'));
    } finally {
      setRemovingId(null);
    }
  };

  const assignments = duty.assignments || [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Duty Details — ${duty.title}`}
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {error && <Alert type="error" message={error} onClose={() => setError('')} />}

      <div className="officer-profile-grid" style={{ marginBottom: 18 }}>
        <div className="officer-profile-field">
          <div className="officer-profile-label">Duty Type</div>
          <div className="officer-profile-val">{duty.dutyType || '—'}</div>
        </div>
        <div className="officer-profile-field">
          <div className="officer-profile-label">Assignment Status</div>
          <div className="officer-profile-val">
            <StatusBadge
              status={duty.assignmentStatus}
              variant={
                duty.assignmentStatus === 'ASSIGNED'
                  ? 'success'
                  : duty.assignmentStatus === 'PARTIAL'
                    ? 'warning'
                    : 'danger'
              }
            />
          </div>
        </div>
        <div className="officer-profile-field">
          <div className="officer-profile-label">Department</div>
          <div className="officer-profile-val">{duty.departmentName || '—'}</div>
        </div>
        <div className="officer-profile-field">
          <div className="officer-profile-label">Office & Location</div>
          <div className="officer-profile-val">
            {[duty.officeName, duty.location].filter(Boolean).join(' • ') || '—'}
          </div>
        </div>
        <div className="officer-profile-field">
          <div className="officer-profile-label">Zone / Unit</div>
          <div className="officer-profile-val">
            {[duty.zone, duty.unit].filter(Boolean).join(' / ') || '—'}
          </div>
        </div>
        <div className="officer-profile-field">
          <div className="officer-profile-label">Schedule</div>
          <div className="officer-profile-val">
            {duty.dutyDate ? formatDate(duty.dutyDate) : 'Recurring / Flexible'} •{' '}
            {duty.shiftName || '—'} ({formatTime(duty.startTime)} – {formatTime(duty.endTime)})
          </div>
        </div>
        <div className="officer-profile-field">
          <div className="officer-profile-label">Manpower</div>
          <div className="officer-profile-val">
            {duty.assignedCount} / {duty.requiredOfficers} Assigned
            {duty.requiredRank ? ` (Rank: ${duty.requiredRank})` : ''}
          </div>
        </div>
        <div className="officer-profile-field">
          <div className="officer-profile-label">Description</div>
          <div className="officer-profile-val" style={{ fontWeight: 500 }}>
            {duty.description || '—'}
          </div>
        </div>
      </div>

      <h4 className="duty-form-section-title">
        Assigned Officers ({assignments.length})
      </h4>

      {assignments.length === 0 ? (
        <div style={{ padding: '18px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
          No officers are currently assigned to this duty.
        </div>
      ) : (
        <div className="data-table-scroll" style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
          <table className="duty-subtable">
            <thead>
              <tr>
                <th>Officer Name</th>
                <th>Batch No.</th>
                <th>Rank</th>
                <th>Department</th>
                <th>Mobile</th>
                <th>Shift</th>
                <th>Duty Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => (
                <tr key={a.assignmentId}>
                  <td style={{ fontWeight: 600 }}>{a.officerName || '—'}</td>
                  <td>{a.badgeNo || '—'}</td>
                  <td>{a.rankName || '—'}</td>
                  <td>{a.departmentName || '—'}</td>
                  <td>{a.mobileNo || '—'}</td>
                  <td>{a.shiftName || '—'}</td>
                  <td>{a.dutyDate ? formatDate(a.dutyDate) : '—'}</td>
                  <td>
                    <button
                      type="button"
                      className="officers-icon-action danger"
                      title="Unassign Officer"
                      disabled={removingId === a.assignmentId}
                      onClick={() => handleUnassign(a.assignmentId)}
                    >
                      <UserMinus size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
