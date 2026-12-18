import { Button, Modal, StatusBadge } from '../../components/common';
import { formatFullName } from '../../utils/formatters';

export default function OfficerViewModal({ isOpen, onClose, officer }) {
  if (!officer) return null;

  const isFixed = Boolean(officer.fixedDuty?.dutyId);
  const shift = officer.fixedDuty?.shift;

  const fields = [
    { label: 'Batch / Badge Number', value: officer.badgeNo || '—' },
    { label: 'Full Name', value: formatFullName(officer) },
    { label: 'Rank', value: officer.rankName || '—' },
    { label: 'Unit', value: officer.unit || '—' },
    { label: 'Department', value: officer.department?.deptName || '—' },
    { label: 'Office', value: officer.office?.officeName || '—' },
    { label: 'Zone', value: officer.zone || '—' },
    { label: 'Mobile Number', value: officer.mobileNo || '—' },
    { label: 'Role', value: officer.role?.roleName || '—' },
    {
      label: 'Duty Status',
      value: (
        <StatusBadge
          status={isFixed ? 'Fixed' : 'Unfixed'}
          variant={isFixed ? 'info' : 'warning'}
        />
      ),
    },
    {
      label: 'Assigned Duty',
      value: officer.fixedDuty
        ? `${officer.fixedDuty.title}${officer.fixedDuty.location ? ` (${officer.fixedDuty.location})` : ''}`
        : 'Rotation / Unfixed',
    },
    {
      label: 'Assigned Shift',
      value: shift
        ? `${shift.shiftName} (${shift.startTime || ''} – ${shift.endTime || ''})`
        : '—',
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Officer Profile — ${formatFullName(officer)}`}
      size="lg"
      footer={<Button onClick={onClose}>Close</Button>}
    >
      <div className="officer-profile-grid">
        {fields.map((f) => (
          <div key={f.label} className="officer-profile-field">
            <div className="officer-profile-label">{f.label}</div>
            <div className="officer-profile-val">{f.value}</div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
