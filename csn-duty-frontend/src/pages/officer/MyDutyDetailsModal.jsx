import { useEffect, useState } from 'react';
import { Building2, Calendar, Clock, MapPin, Shield, Users } from 'lucide-react';
import officerDutyService from '../../services/officerDutyService';
import { formatDate, formatTime } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Loader, Modal, StatusBadge } from '../../components/common';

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

export default function MyDutyDetailsModal({ isOpen, onClose, assignmentId }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !assignmentId) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    officerDutyService
      .getAssignmentDetails(assignmentId)
      .then((res) => {
        if (active) setDetails(res);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load duty details.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, assignmentId]);

  const team = Array.isArray(details?.teamMembers) ? details.teamMembers : [];
  const otherCount = team.filter((m) => !m.currentUser).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Duty Assignment Details"
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {loading ? (
        <Loader fullPage text="Loading duty and team details..." />
      ) : error ? (
        <Alert variant="error" message={error} />
      ) : !details ? null : (
        <div className="myduty-modal-wrap">
          <div className="myduty-modal-head">
            <div>
              <h3 className="myduty-modal-title">{details.dutyName}</h3>
              {details.shiftName && (
                <div className="myduty-modal-sub">Shift: {details.shiftName}</div>
              )}
            </div>
            <StatusBadge
              status={details.status || 'UPCOMING'}
              variant={getStatusVariant(details.status)}
            />
          </div>

          <div className="myduty-modal-grid">
            <div className="myduty-kv">
              <span className="myduty-kv-label">
                <MapPin size={13} /> Duty Location
              </span>
              <strong>{details.location || '—'}</strong>
            </div>
            <div className="myduty-kv">
              <span className="myduty-kv-label">
                <Calendar size={13} /> Duty Date
              </span>
              <strong>{formatDate(details.dutyDate)}</strong>
            </div>
            <div className="myduty-kv">
              <span className="myduty-kv-label">
                <Clock size={13} /> Timings
              </span>
              <strong>
                {formatTime(details.startTime)} – {formatTime(details.endTime)}
              </strong>
            </div>
            <div className="myduty-kv">
              <span className="myduty-kv-label">
                <Shield size={13} /> Department
              </span>
              <strong>{details.departmentName || '—'}</strong>
            </div>
            <div className="myduty-kv">
              <span className="myduty-kv-label">
                <Building2 size={13} /> Office
              </span>
              <strong>{details.officeName || '—'}</strong>
            </div>
          </div>

          {details.description && (
            <div className="myduty-desc-box">
              <span className="myduty-kv-label">Description</span>
              <p>{details.description}</p>
            </div>
          )}

          <div className="myduty-team-section">
            <h4 className="myduty-team-heading">
              <Users size={15} />
              Team Information ({team.length})
            </h4>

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
                      <td>{member.mobileNo || '—'}</td>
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
      )}
    </Modal>
  );
}
