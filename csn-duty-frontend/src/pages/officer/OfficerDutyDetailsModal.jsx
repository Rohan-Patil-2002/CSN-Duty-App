import { useEffect, useState } from 'react';
import { Building2, Calendar, Clock, MapPin, Shield, Users } from 'lucide-react';
import officerDashboardService from '../../services/officerDashboardService';
import { formatDate, formatTime } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Loader, Modal, StatusBadge } from '../../components/common';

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

export default function OfficerDutyDetailsModal({ isOpen, onClose, duty }) {
  const [team, setTeam] = useState([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [teamError, setTeamError] = useState('');

  useEffect(() => {
    if (!isOpen || !duty?.dutyId) return undefined;
    let active = true;
    setLoadingTeam(true);
    setTeamError('');
    officerDashboardService
      .getDutyTeam(duty.dutyId, duty.dutyDate)
      .then((list) => {
        if (active) setTeam(list);
      })
      .catch((err) => {
        if (active) setTeamError(extractErrorMessage(err, 'Unable to load duty team members.'));
      })
      .finally(() => {
        if (active) setLoadingTeam(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, duty?.dutyId, duty?.dutyDate]);

  if (!duty) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Duty Details"
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="off-modal-wrap">
        <div className="off-modal-head">
          <div>
            <h3 className="off-modal-title">{duty.dutyTitle}</h3>
            <div className="off-modal-sub">
              {duty.shiftName ? `${duty.shiftName} • ` : ''}
              {duty.dutyType || 'Duty'}
            </div>
          </div>
          <StatusBadge
            status={duty.dutyStatus || 'UPCOMING'}
            variant={getDutyStatusVariant(duty.dutyStatus)}
          />
        </div>

        <div className="off-modal-grid">
          <div className="off-modal-kv">
            <span className="off-modal-kv-label">
              <MapPin size={13} /> Location
            </span>
            <strong>{duty.location || '—'}</strong>
          </div>
          <div className="off-modal-kv">
            <span className="off-modal-kv-label">
              <Calendar size={13} /> Duty Date
            </span>
            <strong>{formatDate(duty.dutyDate)}</strong>
          </div>
          <div className="off-modal-kv">
            <span className="off-modal-kv-label">
              <Clock size={13} /> Timings
            </span>
            <strong>
              {formatTime(duty.startTime)} – {formatTime(duty.endTime)}
            </strong>
          </div>
          <div className="off-modal-kv">
            <span className="off-modal-kv-label">
              <Shield size={13} /> Department / Unit
            </span>
            <strong>
              {[duty.departmentName, duty.unit].filter(Boolean).join(' • ') || '—'}
            </strong>
          </div>
          {duty.officeName && (
            <div className="off-modal-kv">
              <span className="off-modal-kv-label">
                <Building2 size={13} /> Office
              </span>
              <strong>{duty.officeName}</strong>
            </div>
          )}
          <div className="off-modal-kv">
            <span className="off-modal-kv-label">
              <Clock size={13} /> Reporting Time
            </span>
            <strong>{formatTime(duty.reportingTime || duty.startTime)}</strong>
          </div>
        </div>

        {duty.description && (
          <div className="off-modal-desc">
            <span className="off-modal-kv-label">Instructions / Description</span>
            <p>{duty.description}</p>
          </div>
        )}

        <div className="off-modal-team-section">
          <h4 className="off-modal-team-heading">
            <Users size={15} />
            Assigned Team Members ({team.length})
          </h4>
          {teamError && <Alert variant="error" message={teamError} />}
          {loadingTeam ? (
            <Loader text="Loading assigned team..." />
          ) : team.length === 0 ? (
            <div className="off-modal-team-empty">No other team members assigned to this duty.</div>
          ) : (
            <div className="off-modal-team-list">
              {team.map((member) => (
                <div key={member.userId} className="off-modal-team-row">
                  <div>
                    <div className="off-team-name">
                      {member.fullName}
                      {member.currentUser && <span className="off-you-badge">You</span>}
                    </div>
                    <div className="off-team-meta">
                      {member.rankName || '—'} • Batch: {member.badgeNo || '—'}
                      {member.departmentName ? ` • ${member.departmentName}` : ''}
                      {member.unit ? ` (${member.unit})` : ''}
                    </div>
                  </div>
                  <div className="off-team-office">{member.officeName || '—'}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
