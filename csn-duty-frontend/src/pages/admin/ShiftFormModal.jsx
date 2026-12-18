import { useEffect, useMemo, useState } from 'react';
import { Clock, Moon } from 'lucide-react';
import { extractErrorMessage } from '../../utils/errorHandler';
import { toTimeInputValue } from '../../utils/formatters';
import { Alert, Button, Input, Modal, Select } from '../../components/common';

function to12HourString(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr, 10);
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${mStr.slice(0, 2).padStart(2, '0')} ${suffix}`;
}

function computeDurationInfo(startHHmm, endHHmm) {
  if (!startHHmm || !endHHmm) return null;
  const [sH, sM] = startHHmm.split(':').map(Number);
  const [eH, eM] = endHHmm.split(':').map(Number);
  if ([sH, sM, eH, eM].some(Number.isNaN)) return null;
  const startMins = sH * 60 + sM;
  const endMins = eH * 60 + eM;
  const overnight = endMins <= startMins;
  let diff = endMins - startMins;
  if (diff <= 0) diff += 1440;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  const label = mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
  return { label, overnight, minutes: diff };
}

export default function ShiftFormModal({
  isOpen,
  onClose,
  onSave,
  editingShift = null,
}) {
  const isEdit = Boolean(editingShift?.shiftId);

  const [form, setForm] = useState({
    shiftName: '',
    startTime: '',
    endTime: '',
    description: '',
    status: 'ACTIVE',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingShift) {
      setForm({
        shiftName: editingShift.shiftName || '',
        startTime: toTimeInputValue(editingShift.startTime),
        endTime: toTimeInputValue(editingShift.endTime),
        description: editingShift.description || '',
        status: (editingShift.status || 'ACTIVE').toUpperCase(),
      });
    } else {
      setForm({
        shiftName: '',
        startTime: '06:00',
        endTime: '14:00',
        description: '',
        status: 'ACTIVE',
      });
    }
  }, [isOpen, editingShift]);

  const durationInfo = useMemo(
    () => computeDurationInfo(form.startTime, form.endTime),
    [form.startTime, form.endTime]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = form.shiftName.trim();
    if (!trimmedName) {
      setError('Shift Name is required.');
      return;
    }
    if (!form.startTime || !form.endTime) {
      setError('Start Time and End Time are required.');
      return;
    }

    const payload = {
      shiftName: trimmedName,
      startTime: to12HourString(form.startTime),
      endTime: to12HourString(form.endTime),
      description: form.description.trim(),
      status: form.status || 'ACTIVE',
      shiftType: durationInfo?.overnight ? 'NIGHT' : 'DAY',
    };

    setSubmitting(true);
    try {
      await onSave(payload);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save shift.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Shift' : 'Create Shift'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="shift-form" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Create Shift'}
          </Button>
        </>
      }
    >
      <form id="shift-form" onSubmit={handleSubmit} className="shift-form">
        {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

        <Input
          label="Shift Name"
          name="shiftName"
          placeholder="e.g., Morning Shift, General Shift, Night Shift"
          value={form.shiftName}
          onChange={(e) => setForm((prev) => ({ ...prev, shiftName: e.target.value }))}
          maxLength={60}
          required
        />

        <div className="shift-form-time-grid">
          <Input
            label="Start Time"
            name="startTime"
            type="time"
            value={form.startTime}
            onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
            required
          />
          <Input
            label="End Time"
            name="endTime"
            type="time"
            value={form.endTime}
            onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
            required
          />
        </div>

        {durationInfo && (
          <div className={`shift-duration-preview ${durationInfo.overnight ? 'overnight' : ''}`}>
            {durationInfo.overnight ? <Moon size={15} /> : <Clock size={15} />}
            <span>
              Calculated Duration: <strong>{durationInfo.label}</strong>
              {durationInfo.overnight && ' (Overnight shift — crosses midnight)'}
            </span>
          </div>
        )}

        <Select
          label="Status"
          name="status"
          value={form.status}
          onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
          options={[
            { value: 'ACTIVE', label: 'Active' },
            { value: 'INACTIVE', label: 'Inactive' },
          ]}
          placeholder=""
        />

        <div className="form-group">
          <label htmlFor="shift-description" className="form-label">
            Description (Optional)
          </label>
          <textarea
            id="shift-description"
            rows={3}
            maxLength={255}
            className="form-control"
            placeholder="Brief notes about this shift schedule..."
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
          />
        </div>
      </form>
    </Modal>
  );
}
