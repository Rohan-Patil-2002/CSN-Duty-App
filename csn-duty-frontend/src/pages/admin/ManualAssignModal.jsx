import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Search, UserCheck, X } from 'lucide-react';
import dutyService from '../../services/dutyService';
import { useDebounce } from '../../hooks/useDebounce';
import { DUTY_TYPES, RANKS } from '../../utils/constants';
import { formatDate, getTodayISO, toTimeInputValue } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Input, Modal, Select, StatusBadge } from '../../components/common';

export default function ManualAssignModal({
  isOpen,
  onClose,
  duties,
  departments,
  offices,
  shifts,
  zones,
  units,
  onAssigned,
}) {
  const [dutyInfo, setDutyInfo] = useState({
    dutyId: '',
    dutyTitle: '',
    dutyType: 'UNFIXED',
    startDate: getTodayISO(),
    endDate: getTodayISO(),
    startTime: '',
    endTime: '',
    shiftId: '',
    officeId: '',
    departmentId: '',
    unit: '',
    zone: '',
    location: '',
    description: '',
  });

  // Officer search & filters
  const [officerSearch, setOfficerSearch] = useState('');
  const debouncedSearch = useDebounce(officerSearch, 300);
  const [officerFilters, setOfficerFilters] = useState({
    rank: '',
    departmentId: '',
    officeId: '',
    zone: '',
  });

  const [officers, setOfficers] = useState([]);
  const [loadingOfficers, setLoadingOfficers] = useState(false);
  const [selectedOfficers, setSelectedOfficers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSelectedOfficers([]);
    setOfficerSearch('');
    setOfficerFilters({ rank: '', departmentId: '', officeId: '', zone: '' });
    setDutyInfo({
      dutyId: '',
      dutyTitle: '',
      dutyType: 'UNFIXED',
      startDate: getTodayISO(),
      endDate: getTodayISO(),
      startTime: '',
      endTime: '',
      shiftId: shifts[0]?.shiftId ? String(shifts[0].shiftId) : '',
      officeId: offices[0]?.officeId ? String(offices[0].officeId) : '',
      departmentId: '',
      unit: '',
      zone: '',
      location: '',
      description: '',
    });
  }, [isOpen, shifts, offices]);

  // Populate duty info when selecting an existing duty
  const handleDutySelect = (e) => {
    const val = e.target.value;
    if (!val) {
      setDutyInfo((prev) => ({ ...prev, dutyId: '', dutyTitle: '' }));
      return;
    }
    const found = duties.find((d) => String(d.dutyId) === String(val));
    if (found) {
      setDutyInfo((prev) => ({
        ...prev,
        dutyId: String(found.dutyId),
        dutyTitle: found.title || '',
        dutyType: found.dutyType || prev.dutyType,
        shiftId: found.shift?.shiftId ? String(found.shift.shiftId) : (found.shiftId ? String(found.shiftId) : prev.shiftId),
        officeId: found.office?.officeId ? String(found.office.officeId) : (found.officeId ? String(found.officeId) : prev.officeId),
        departmentId: found.department?.deptId ? String(found.department.deptId) : (found.departmentId ? String(found.departmentId) : prev.departmentId),
        unit: found.unit || prev.unit,
        zone: found.zone || prev.zone,
        location: found.location || prev.location,
        startTime: toTimeInputValue(found.startTime || found.shift?.startTime) || prev.startTime,
        endTime: toTimeInputValue(found.endTime || found.shift?.endTime) || prev.endTime,
        startDate: found.dutyDate || prev.startDate,
        endDate: found.dutyDate || prev.endDate,
        description: found.description || prev.description,
      }));
    }
  };

  const loadEligibleOfficers = useCallback(async () => {
    if (!isOpen) return;
    setLoadingOfficers(true);
    try {
      const data = await dutyService.getEligibleOfficers({
        search: debouncedSearch.trim(),
        rank: officerFilters.rank,
        departmentId: officerFilters.departmentId,
        officeId: officerFilters.officeId,
        zone: officerFilters.zone,
        dutyId: dutyInfo.dutyId || undefined,
        shiftId: dutyInfo.shiftId || undefined,
        startDate: dutyInfo.startDate || undefined,
        endDate: dutyInfo.endDate || dutyInfo.startDate || undefined,
        startTime: dutyInfo.startTime || undefined,
        endTime: dutyInfo.endTime || undefined,
      });
      const list = Array.isArray(data) ? data : [];
      setOfficers(list);
      // Prune any previously selected officers who now have a conflict on the updated date/shift
      setSelectedOfficers((prev) =>
        prev.filter((sel) => {
          const match = list.find((o) => o.userId === sel.userId);
          return match && !match.hasConflict;
        })
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load eligible officers.'));
    } finally {
      setLoadingOfficers(false);
    }
  }, [
    isOpen,
    debouncedSearch,
    officerFilters,
    dutyInfo.dutyId,
    dutyInfo.shiftId,
    dutyInfo.startDate,
    dutyInfo.endDate,
    dutyInfo.startTime,
    dutyInfo.endTime,
  ]);

  useEffect(() => {
    loadEligibleOfficers();
  }, [loadEligibleOfficers]);

  const toggleOfficer = (officer) => {
    if (officer.hasConflict) return;
    setSelectedOfficers((prev) => {
      const exists = prev.some((o) => o.userId === officer.userId);
      if (exists) {
        return prev.filter((o) => o.userId !== officer.userId);
      }
      return [...prev, officer];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!dutyInfo.dutyId && !dutyInfo.dutyTitle.trim()) {
      setError('Please select an existing duty or enter a Duty Name.');
      return;
    }
    if (!dutyInfo.startDate) {
      setError('Duty Date is required.');
      return;
    }
    if (dutyInfo.endDate && dutyInfo.endDate < dutyInfo.startDate) {
      setError('End Date cannot be earlier than Start Date.');
      return;
    }
    if (!dutyInfo.shiftId) {
      setError('Shift is required.');
      return;
    }
    if (!dutyInfo.officeId) {
      setError('Office / Location is required.');
      return;
    }
    if (dutyInfo.startTime && dutyInfo.endTime && dutyInfo.startTime === dutyInfo.endTime) {
      setError('Start Time and End Time cannot be identical.');
      return;
    }
    if (selectedOfficers.length === 0) {
      setError('Please select at least one eligible officer.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await dutyService.executeManualAssign({
        dutyId: dutyInfo.dutyId ? Number(dutyInfo.dutyId) : null,
        dutyTitle: dutyInfo.dutyTitle.trim() || null,
        dutyType: dutyInfo.dutyType,
        departmentId: dutyInfo.departmentId ? Number(dutyInfo.departmentId) : null,
        unit: dutyInfo.unit || null,
        officeId: Number(dutyInfo.officeId),
        zone: dutyInfo.zone || null,
        location: dutyInfo.location || null,
        shiftId: Number(dutyInfo.shiftId),
        startDate: dutyInfo.startDate,
        endDate: dutyInfo.endDate || dutyInfo.startDate,
        startTime: dutyInfo.startTime || null,
        endTime: dutyInfo.endTime || null,
        description: dutyInfo.description || null,
        userIds: selectedOfficers.map((o) => o.userId),
      });
      onAssigned(res?.message || 'Manual duty assigned successfully.');
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to assign duty.'));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedShiftObj = shifts.find((s) => String(s.shiftId) === String(dutyInfo.shiftId));
  const selectedOfficeObj = offices.find((o) => String(o.officeId) === String(dutyInfo.officeId));
  const displayDutyName =
    dutyInfo.dutyTitle ||
    duties.find((d) => String(d.dutyId) === String(dutyInfo.dutyId))?.title ||
    '—';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Manual Duty Assignment"
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="manual-assign-form" loading={submitting}>
            <UserCheck size={15} />
            Assign Duty ({selectedOfficers.length})
          </Button>
        </>
      }
    >
      <form id="manual-assign-form" onSubmit={handleSubmit}>
        {error && <Alert type="error" message={error} onClose={() => setError('')} />}

        {/* Section 1: Duty Information */}
        <div className="duty-form-section">
          <h4 className="duty-form-section-title">1. Duty Information</h4>
          <div className="duty-form-grid-3">
            <Select
              label="Select Existing Duty"
              name="dutyId"
              value={dutyInfo.dutyId}
              onChange={handleDutySelect}
              options={duties.map((d) => ({
                value: d.dutyId,
                label: `${d.title} (${d.dutyType || 'UNFIXED'})`,
              }))}
              placeholder="-- Or create new below --"
            />
            <Input
              label="Duty Name / Title"
              name="dutyTitle"
              placeholder="Enter duty name"
              value={dutyInfo.dutyTitle}
              onChange={(e) => setDutyInfo((p) => ({ ...p, dutyTitle: e.target.value }))}
              required={!dutyInfo.dutyId}
            />
            <Select
              label="Duty Type"
              name="dutyType"
              value={dutyInfo.dutyType}
              onChange={(e) => setDutyInfo((p) => ({ ...p, dutyType: e.target.value }))}
              options={[...new Set([...DUTY_TYPES, 'UNFIXED'])]}
              placeholder=""
            />
            <Input
              label="Duty Start Date"
              type="date"
              name="startDate"
              value={dutyInfo.startDate}
              onChange={(e) =>
                setDutyInfo((p) => ({
                  ...p,
                  startDate: e.target.value,
                  endDate: p.endDate < e.target.value ? e.target.value : p.endDate,
                }))
              }
              required
            />
            <Input
              label="Duty End Date"
              type="date"
              name="endDate"
              value={dutyInfo.endDate}
              onChange={(e) => setDutyInfo((p) => ({ ...p, endDate: e.target.value }))}
            />
            <Select
              label="Shift"
              name="shiftId"
              value={dutyInfo.shiftId}
              onChange={(e) => {
                const s = shifts.find((x) => String(x.shiftId) === String(e.target.value));
                setDutyInfo((p) => ({
                  ...p,
                  shiftId: e.target.value,
                  startTime: toTimeInputValue(s?.startTime) || p.startTime,
                  endTime: toTimeInputValue(s?.endTime) || p.endTime,
                }));
              }}
              options={shifts.map((s) => ({
                value: s.shiftId,
                label: `${s.shiftName} (${s.startTime} - ${s.endTime})`,
              }))}
              required
              placeholder="Select shift"
            />
            <Input
              label="Start Time"
              type="time"
              name="startTime"
              value={dutyInfo.startTime}
              onChange={(e) => setDutyInfo((p) => ({ ...p, startTime: e.target.value }))}
            />
            <Input
              label="End Time"
              type="time"
              name="endTime"
              value={dutyInfo.endTime}
              onChange={(e) => setDutyInfo((p) => ({ ...p, endTime: e.target.value }))}
            />
            <Select
              label="Duty Office"
              name="officeId"
              value={dutyInfo.officeId}
              onChange={(e) => setDutyInfo((p) => ({ ...p, officeId: e.target.value }))}
              options={offices.map((o) => ({ value: o.officeId, label: o.officeName }))}
              required
              placeholder="Select office"
            />
            <Select
              label="Department"
              name="departmentId"
              value={dutyInfo.departmentId}
              onChange={(e) => setDutyInfo((p) => ({ ...p, departmentId: e.target.value }))}
              options={departments.map((d) => ({ value: d.deptId, label: d.deptName }))}
              placeholder="Select department"
            />
            <Select
              label="Unit"
              name="unit"
              value={dutyInfo.unit}
              onChange={(e) => setDutyInfo((p) => ({ ...p, unit: e.target.value }))}
              options={units}
              placeholder="Select unit"
            />
            <Select
              label="Zone"
              name="zone"
              value={dutyInfo.zone}
              onChange={(e) => setDutyInfo((p) => ({ ...p, zone: e.target.value }))}
              options={zones}
              placeholder="Select zone"
            />
          </div>
          <div className="duty-form-grid-2" style={{ marginTop: 10 }}>
            <Input
              label="Duty Location"
              name="location"
              placeholder="Specific post / gate"
              value={dutyInfo.location}
              onChange={(e) => setDutyInfo((p) => ({ ...p, location: e.target.value }))}
            />
            <Input
              label="Duty Description"
              name="description"
              placeholder="Notes or instructions"
              value={dutyInfo.description}
              onChange={(e) => setDutyInfo((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
        </div>

        {/* Section 2: Officer Selection */}
        <div className="duty-form-section">
          <h4 className="duty-form-section-title">
            2. Officer Selection ({officers.length} officers shown)
          </h4>
          <div className="duty-form-grid-3" style={{ marginBottom: 10 }}>
            <div className="form-group">
              <label className="form-label">Search Name / Batch No.</label>
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  className="form-control"
                  style={{ paddingLeft: 32 }}
                  placeholder="Name or Batch No..."
                  value={officerSearch}
                  onChange={(e) => setOfficerSearch(e.target.value)}
                />
              </div>
            </div>
            <Select
              label="Filter by Rank"
              name="rank"
              value={officerFilters.rank}
              onChange={(e) => setOfficerFilters((p) => ({ ...p, rank: e.target.value }))}
              options={RANKS}
              placeholder="All Ranks"
            />
            <Select
              label="Filter by Department"
              name="departmentId"
              value={officerFilters.departmentId}
              onChange={(e) => setOfficerFilters((p) => ({ ...p, departmentId: e.target.value }))}
              options={departments.map((d) => ({ value: d.deptId, label: d.deptName }))}
              placeholder="All Departments"
            />
            <Select
              label="Filter by Office"
              name="officeId"
              value={officerFilters.officeId}
              onChange={(e) => setOfficerFilters((p) => ({ ...p, officeId: e.target.value }))}
              options={offices.map((o) => ({ value: o.officeId, label: o.officeName }))}
              placeholder="All Offices"
            />
            <Select
              label="Filter by Zone"
              name="zone"
              value={officerFilters.zone}
              onChange={(e) => setOfficerFilters((p) => ({ ...p, zone: e.target.value }))}
              options={zones}
              placeholder="All Zones"
            />
          </div>

          <div className="officer-picker-list">
            {loadingOfficers ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                Checking officer availability & schedule conflicts...
              </div>
            ) : officers.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                No officers match the current filters.
              </div>
            ) : (
              officers.map((officer) => {
                const isSelected = selectedOfficers.some((s) => s.userId === officer.userId);
                return (
                  <div
                    key={officer.userId}
                    className={`officer-picker-item ${isSelected ? 'selected' : ''} ${officer.hasConflict ? 'disabled' : ''}`}
                    onClick={() => toggleOfficer(officer)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={officer.hasConflict}
                        onChange={() => {}}
                        style={{ width: 16, height: 16, cursor: officer.hasConflict ? 'not-allowed' : 'pointer' }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--navy-900)' }}>
                          {officer.fullName}{' '}
                          <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                            • Batch #{officer.badgeNo || '—'} ({officer.rankName || '—'})
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          Mobile: {officer.mobileNo || '—'} • Dept: {officer.departmentName || '—'} • Zone: {officer.zone || '—'}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                          Current: {officer.currentAssignmentSummary || 'Unassigned'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                      <StatusBadge
                        status={officer.fixed ? 'FIXED' : 'UNFIXED'}
                        variant={officer.fixed ? 'info' : 'neutral'}
                      />
                      {officer.hasConflict ? (
                        <span style={{ fontSize: 11, color: 'var(--danger-700)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <AlertTriangle size={12} />
                          {officer.conflictReason}
                        </span>
                      ) : (
                        <span style={{ fontSize: 11, color: 'var(--success-700)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle2 size={12} />
                          Eligible
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Section 3: Selected Officers */}
        <div className="duty-form-section">
          <h4 className="duty-form-section-title">
            3. Selected Officers ({selectedOfficers.length})
          </h4>
          <div className="selected-officers-pills">
            {selectedOfficers.length === 0 ? (
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                No officers selected yet. Click eligible officers above to add them.
              </span>
            ) : (
              selectedOfficers.map((o) => (
                <span key={o.userId} className="selected-officer-pill">
                  {o.fullName} ({o.badgeNo || o.rankName})
                  <button
                    type="button"
                    aria-label={`Remove ${o.fullName}`}
                    onClick={() => toggleOfficer(o)}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Section 4: Assignment Summary */}
        <div>
          <h4 className="duty-form-section-title">4. Assignment Summary</h4>
          <div className="assignment-summary-card">
            <div>
              <div className="summary-kv-label">Selected Duty</div>
              <div className="summary-kv-val">{displayDutyName}</div>
            </div>
            <div>
              <div className="summary-kv-label">Duty Date</div>
              <div className="summary-kv-val">
                {dutyInfo.startDate ? formatDate(dutyInfo.startDate) : '—'}
                {dutyInfo.endDate && dutyInfo.endDate !== dutyInfo.startDate
                  ? ` to ${formatDate(dutyInfo.endDate)}`
                  : ''}
              </div>
            </div>
            <div>
              <div className="summary-kv-label">Shift</div>
              <div className="summary-kv-val">{selectedShiftObj?.shiftName || '—'}</div>
            </div>
            <div>
              <div className="summary-kv-label">Location / Office</div>
              <div className="summary-kv-val">
                {selectedOfficeObj?.officeName || '—'}
                {dutyInfo.location ? ` (${dutyInfo.location})` : ''}
              </div>
            </div>
            <div>
              <div className="summary-kv-label">Number of Officers</div>
              <div className="summary-kv-val">{selectedOfficers.length} Officer(s)</div>
            </div>
            <div>
              <div className="summary-kv-label">Selected Officers</div>
              <div className="summary-kv-val" style={{ fontSize: 12 }}>
                {selectedOfficers.length > 0
                  ? selectedOfficers.map((o) => o.fullName).join(', ')
                  : 'None'}
              </div>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
