import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import dutyService from '../../services/dutyService';
import { DUTY_TYPES, RANKS } from '../../utils/constants';
import { toTimeInputValue } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Input, Modal, Select } from '../../components/common';

const DUTY_STATUS_OPTIONS = ['ACTIVE', 'SCHEDULED', 'COMPLETED', 'CANCELLED'];

const EMPTY_FORM = {
  title: '',
  dutyType: 'UNFIXED',
  departmentId: '',
  unit: '',
  officeId: '',
  zone: '',
  location: '',
  dutyDate: '',
  startTime: '',
  endTime: '',
  shiftId: '',
  requiredOfficers: 1,
  requiredRank: '',
  description: '',
  status: 'ACTIVE',
};

export default function DutyFormModal({
  isOpen,
  onClose,
  editingDuty,
  departments,
  offices,
  shifts,
  zones,
  units,
  onSaved,
}) {
  const isEdit = Boolean(editingDuty?.dutyId);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingDuty) {
      setForm({
        title: editingDuty.title || '',
        dutyType: editingDuty.dutyType || 'UNFIXED',
        departmentId: editingDuty.departmentId ? String(editingDuty.departmentId) : '',
        unit: editingDuty.unit || '',
        officeId: editingDuty.officeId ? String(editingDuty.officeId) : '',
        zone: editingDuty.zone || '',
        location: editingDuty.location || '',
        dutyDate: editingDuty.dutyDate || '',
        startTime: toTimeInputValue(editingDuty.startTime) || '',
        endTime: toTimeInputValue(editingDuty.endTime) || '',
        shiftId: editingDuty.shiftId ? String(editingDuty.shiftId) : '',
        requiredOfficers: editingDuty.requiredOfficers ?? 1,
        requiredRank: editingDuty.requiredRank || '',
        description: editingDuty.description || '',
        status: editingDuty.status || 'ACTIVE',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [isOpen, editingDuty]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      // Auto-fill startTime/endTime from selected shift if currently empty
      if (name === 'shiftId' && value) {
        const matchedShift = shifts.find((s) => String(s.shiftId) === String(value));
        if (matchedShift) {
          if (!prev.startTime) next.startTime = toTimeInputValue(matchedShift.startTime) || '';
          if (!prev.endTime) next.endTime = toTimeInputValue(matchedShift.endTime) || '';
        }
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim()) {
      setError('Duty Name is required.');
      return;
    }
    if (!form.dutyType) {
      setError('Duty Type is required.');
      return;
    }
    if (!form.shiftId) {
      setError('Shift is required.');
      return;
    }
    if (form.startTime && form.endTime && form.startTime.trim() === form.endTime.trim()) {
      setError('Start Time and End Time cannot be the same.');
      return;
    }
    const reqCount = Number(form.requiredOfficers);
    if (Number.isNaN(reqCount) || reqCount < 1) {
      setError('Required Number of Officers must be at least 1.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      dutyType: form.dutyType,
      departmentId: form.departmentId ? Number(form.departmentId) : null,
      unit: form.unit.trim() || null,
      officeId: form.officeId ? Number(form.officeId) : null,
      zone: form.zone.trim() || null,
      location: form.location.trim() || null,
      dutyDate: form.dutyDate || null,
      startTime: form.startTime.trim() || null,
      endTime: form.endTime.trim() || null,
      shiftId: Number(form.shiftId),
      requiredOfficers: reqCount,
      requiredRank: form.requiredRank || null,
      description: form.description.trim() || null,
      status: form.status || 'ACTIVE',
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await dutyService.updateManagedDuty(editingDuty.dutyId, payload);
      } else {
        await dutyService.createManagedDuty(payload);
      }
      onSaved(isEdit ? 'Duty updated successfully.' : 'Duty created successfully.');
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save duty.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Duty — ${editingDuty?.title || ''}` : 'Create New Duty'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="duty-form-modal" loading={submitting}>
            <Save size={15} />
            {isEdit ? 'Update Duty' : 'Create Duty'}
          </Button>
        </>
      }
    >
      <form id="duty-form-modal" onSubmit={handleSubmit}>
        {error && <Alert type="error" message={error} onClose={() => setError('')} />}

        <div className="duty-form-section">
          <h4 className="duty-form-section-title">Basic Duty Information</h4>
          <div className="duty-form-grid-2">
            <Input
              label="Duty Name"
              name="title"
              placeholder="e.g. Collector Office Guard"
              value={form.title}
              onChange={handleChange}
              required
            />
            <Select
              label="Duty Type"
              name="dutyType"
              value={form.dutyType}
              onChange={handleChange}
              options={[...new Set([...DUTY_TYPES, 'UNFIXED'])]}
              required
              placeholder="Select duty type"
            />
            <Select
              label="Department"
              name="departmentId"
              value={form.departmentId}
              onChange={handleChange}
              options={departments.map((d) => ({ value: d.deptId, label: d.deptName }))}
              placeholder="Select department"
            />
            <Select
              label="Office"
              name="officeId"
              value={form.officeId}
              onChange={handleChange}
              options={offices.map((o) => ({ value: o.officeId, label: o.officeName }))}
              placeholder="Select office"
            />
            <Select
              label="Unit"
              name="unit"
              value={form.unit}
              onChange={handleChange}
              options={units}
              placeholder="Select unit (optional)"
            />
            <Select
              label="Zone"
              name="zone"
              value={form.zone}
              onChange={handleChange}
              options={zones}
              placeholder="Select zone (optional)"
            />
            <Input
              label="Duty Location"
              name="location"
              placeholder="Specific post / gate / building"
              value={form.location}
              onChange={handleChange}
            />
            <Select
              label="Duty Status"
              name="status"
              value={form.status}
              onChange={handleChange}
              options={DUTY_STATUS_OPTIONS}
              placeholder=""
            />
          </div>
        </div>

        <div className="duty-form-section">
          <h4 className="duty-form-section-title">Schedule & Manpower Requirements</h4>
          <div className="duty-form-grid-3">
            <Input
              label="Duty Date"
              type="date"
              name="dutyDate"
              value={form.dutyDate}
              onChange={handleChange}
            />
            <Select
              label="Shift"
              name="shiftId"
              value={form.shiftId}
              onChange={handleChange}
              options={shifts.map((s) => ({
                value: s.shiftId,
                label: `${s.shiftName} (${s.startTime || ''} - ${s.endTime || ''})`,
              }))}
              required
              placeholder="Select shift"
            />
            <Input
              label="Required Officers"
              type="number"
              name="requiredOfficers"
              min={1}
              value={form.requiredOfficers}
              onChange={handleChange}
              required
            />
            <Input
              label="Start Time"
              type="time"
              name="startTime"
              value={form.startTime}
              onChange={handleChange}
            />
            <Input
              label="End Time"
              type="time"
              name="endTime"
              value={form.endTime}
              onChange={handleChange}
            />
            <Select
              label="Required Rank"
              name="requiredRank"
              value={form.requiredRank}
              onChange={handleChange}
              options={RANKS}
              placeholder="Any rank"
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="duty-description" className="form-label">
            Duty Description
          </label>
          <textarea
            id="duty-description"
            name="description"
            rows={3}
            className="form-control"
            placeholder="Special instructions, reporting point, or notes..."
            value={form.description}
            onChange={handleChange}
          />
        </div>
      </form>
    </Modal>
  );
}
