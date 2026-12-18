import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { Alert, Button, Input, Modal, Select } from '../../components/common';
import { RANKS } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/errorHandler';

const EMPTY_FORM = {
  firstName: '',
  middleName: '',
  lastName: '',
  mobileNo: '',
  badgeNo: '',
  email: '',
  rankName: '',
  unit: '',
  deptId: '',
  officeId: '',
  zone: '',
  roleId: '',
  fixed: 'false',
  fixedDutyId: '',
};

export default function OfficerFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialOfficer = null,
  departments = [],
  offices = [],
  roles = [],
  duties = [],
  shifts = [],
}) {
  const isEdit = Boolean(initialOfficer?.userId);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setApiError('');

    if (initialOfficer) {
      const isFixed = Boolean(initialOfficer.fixedDuty?.dutyId);
      setForm({
        firstName: initialOfficer.firstName || '',
        middleName: initialOfficer.middleName || '',
        lastName: initialOfficer.lastName || '',
        mobileNo: initialOfficer.mobileNo || '',
        badgeNo: initialOfficer.badgeNo || '',
        email: initialOfficer.email || '',
        rankName: initialOfficer.rankName || '',
        unit: initialOfficer.unit || '',
        deptId: initialOfficer.department?.deptId ? String(initialOfficer.department.deptId) : '',
        officeId: initialOfficer.office?.officeId ? String(initialOfficer.office.officeId) : '',
        zone: initialOfficer.zone || '',
        roleId: initialOfficer.role?.roleId ? String(initialOfficer.role.roleId) : '',
        fixed: isFixed ? 'true' : 'false',
        fixedDutyId: initialOfficer.fixedDuty?.dutyId ? String(initialOfficer.fixedDuty.dutyId) : '',
      });
      setSelectedShiftId(
        initialOfficer.fixedDuty?.shift?.shiftId
          ? String(initialOfficer.fixedDuty.shift.shiftId)
          : ''
      );
    } else {
      const defaultOfficerRole = roles.find((r) => String(r.roleName).toLowerCase() === 'officer');
      setForm({
        ...EMPTY_FORM,
        roleId: defaultOfficerRole ? String(defaultOfficerRole.roleId) : '',
      });
      setSelectedShiftId('');
    }
  }, [isOpen, initialOfficer, roles]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'fixed' && value === 'false') {
      setSelectedShiftId('');
    }
    if (name === 'fixedDutyId' && value) {
      const matchedDuty = duties.find((d) => String(d.dutyId) === value);
      if (matchedDuty?.shift?.shiftId) {
        setSelectedShiftId(String(matchedDuty.shift.shiftId));
      }
    }
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'fixed' && value === 'false') {
        next.fixedDutyId = '';
      }
      return next;
    });
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const filteredDuties = selectedShiftId
    ? duties.filter((d) => String(d.shift?.shiftId || '') === selectedShiftId)
    : duties;

  const validate = () => {
    const nextErrors = {};
    if (!form.firstName.trim()) nextErrors.firstName = 'First name is required.';
    if (!form.lastName.trim()) nextErrors.lastName = 'Last name is required.';
    if (!form.mobileNo.trim()) {
      nextErrors.mobileNo = 'Mobile number is required.';
    } else if (!/^[0-9]{10,15}$/.test(form.mobileNo.trim())) {
      nextErrors.mobileNo = 'Mobile number must be 10 to 15 digits.';
    }
    if (form.fixed === 'true' && !form.fixedDutyId) {
      nextErrors.fixedDutyId = 'Please select a fixed duty assignment.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;

    const payload = {
      firstName: form.firstName.trim(),
      middleName: form.middleName.trim() || null,
      lastName: form.lastName.trim(),
      mobileNo: form.mobileNo.trim(),
      badgeNo: form.badgeNo.trim() || null,
      email: form.email.trim() || null,
      rankName: form.rankName || null,
      unit: form.unit.trim() || null,
      deptId: form.deptId ? Number(form.deptId) : null,
      officeId: form.officeId ? Number(form.officeId) : null,
      zone: form.zone.trim() || null,
      roleId: form.roleId ? Number(form.roleId) : null,
      fixed: form.fixed === 'true',
      fixedDutyId: form.fixed === 'true' && form.fixedDutyId ? Number(form.fixedDutyId) : null,
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setApiError(extractErrorMessage(err, 'Failed to save officer details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Officer Details' : 'Add New Officer'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="officer-crud-form" loading={submitting}>
            <Save size={15} />
            {isEdit ? 'Update Officer' : 'Save Officer'}
          </Button>
        </>
      }
    >
      <Alert type="error" message={apiError} />

      <form id="officer-crud-form" onSubmit={handleFormSubmit} noValidate>
        <div className="officer-form-section">
          <h3 className="officer-form-section-title">Personal Information</h3>
          <div className="officer-form-grid">
            <Input
              label="First Name"
              name="firstName"
              value={form.firstName}
              onChange={handleChange}
              error={errors.firstName}
              required
            />
            <Input
              label="Middle Name"
              name="middleName"
              value={form.middleName}
              onChange={handleChange}
            />
            <Input
              label="Last Name"
              name="lastName"
              value={form.lastName}
              onChange={handleChange}
              error={errors.lastName}
              required
            />
            <Input
              label="Mobile Number"
              name="mobileNo"
              type="tel"
              value={form.mobileNo}
              onChange={handleChange}
              error={errors.mobileNo}
              required
            />
            <Input
              label="Batch / Badge Number"
              name="badgeNo"
              value={form.badgeNo}
              onChange={handleChange}
            />
            <Input
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="officer-form-section">
          <h3 className="officer-form-section-title">Professional Information</h3>
          <div className="officer-form-grid">
            <Select
              label="Rank"
              name="rankName"
              value={form.rankName}
              onChange={handleChange}
              options={RANKS}
              placeholder="Select rank"
            />
            <Input
              label="Unit"
              name="unit"
              value={form.unit}
              onChange={handleChange}
            />
            <Select
              label="Department"
              name="deptId"
              value={form.deptId}
              onChange={handleChange}
              options={departments.map((d) => ({ value: String(d.deptId), label: d.deptName }))}
              placeholder="Select department"
            />
            <Select
              label="Office"
              name="officeId"
              value={form.officeId}
              onChange={handleChange}
              options={offices.map((o) => ({ value: String(o.officeId), label: o.officeName }))}
              placeholder="Select office"
            />
            <Input
              label="Zone"
              name="zone"
              value={form.zone}
              onChange={handleChange}
            />
            <Select
              label="Role"
              name="roleId"
              value={form.roleId}
              onChange={handleChange}
              options={roles.map((r) => ({ value: String(r.roleId), label: r.roleName }))}
              placeholder="Select role"
            />
          </div>
        </div>

        <div className="officer-form-section" style={{ marginBottom: 0 }}>
          <h3 className="officer-form-section-title">Duty Information</h3>
          <div className="officer-form-grid">
            <Select
              label="Fixed / Unfixed Status"
              name="fixed"
              value={form.fixed}
              onChange={handleChange}
              options={[
                { value: 'false', label: 'Unfixed (Rotation)' },
                { value: 'true', label: 'Fixed Duty' },
              ]}
              placeholder=""
            />
            <Select
              label="Shift (Filter Duties)"
              name="shiftId"
              value={selectedShiftId}
              onChange={(e) => setSelectedShiftId(e.target.value)}
              disabled={form.fixed !== 'true'}
              options={shifts.map((s) => ({
                value: String(s.shiftId),
                label: `${s.shiftName} (${s.startTime || ''} - ${s.endTime || ''})`,
              }))}
              placeholder="All shifts"
            />
            <div style={{ gridColumn: '1 / -1' }}>
              <Select
                label="Assigned Fixed Duty"
                name="fixedDutyId"
                value={form.fixedDutyId}
                onChange={handleChange}
                disabled={form.fixed !== 'true'}
                error={errors.fixedDutyId}
                required={form.fixed === 'true'}
                options={filteredDuties.map((d) => ({
                  value: String(d.dutyId),
                  label: `${d.title}${d.location ? ` — ${d.location}` : ''}${d.shift?.shiftName ? ` (${d.shift.shiftName})` : ''}`,
                }))}
                placeholder={form.fixed === 'true' ? 'Select fixed duty' : 'Not applicable (Unfixed)'}
              />
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
