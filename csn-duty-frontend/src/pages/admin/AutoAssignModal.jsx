import { useEffect, useState } from 'react';
import { AlertTriangle, Check, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import dutyService from '../../services/dutyService';
import { DUTY_TYPES, RANKS } from '../../utils/constants';
import { formatDate, getTodayISO } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Input, Modal, Select } from '../../components/common';

function toTimeInput(val) {
  if (!val) return '';
  const str = String(val).trim();
  return str.length >= 5 ? str.slice(0, 5) : str;
}

export default function AutoAssignModal({
  isOpen,
  onClose,
  duties,
  departments,
  offices,
  shifts,
  zones,
  units,
  onConfirmed,
}) {
  const [config, setConfig] = useState({
    dutyId: '',
    dutyType: 'UNFIXED',
    startDate: getTodayISO(),
    endDate: getTodayISO(),
    startTime: '',
    endTime: '',
    shiftId: '',
    departmentId: '',
    officeId: '',
    unit: '',
    zone: '',
    requiredOfficers: 2,
    requiredRank: '',
    eligibleDepartmentId: '',
    eligibleOfficeId: '',
    eligibleUnit: '',
    eligibleZone: '',
    fixedStatusFilter: 'UNFIXED',
    onlyAvailable: true,
  });

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [proposedRows, setProposedRows] = useState([]);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setPreview(null);
    setProposedRows([]);
    const firstDuty = duties[0];
    setConfig((prev) => ({
      ...prev,
      dutyId: firstDuty?.dutyId ? String(firstDuty.dutyId) : '',
      dutyType: firstDuty?.dutyType || prev.dutyType,
      shiftId: firstDuty?.shift?.shiftId
        ? String(firstDuty.shift.shiftId)
        : (shifts[0]?.shiftId ? String(shifts[0].shiftId) : ''),
      officeId: firstDuty?.office?.officeId
        ? String(firstDuty.office.officeId)
        : (offices[0]?.officeId ? String(offices[0].officeId) : ''),
      departmentId: firstDuty?.department?.deptId ? String(firstDuty.department.deptId) : '',
      requiredOfficers: firstDuty?.requiredOfficers || prev.requiredOfficers || 1,
      startTime: toTimeInput(firstDuty?.startTime || firstDuty?.shift?.startTime || ''),
      endTime: toTimeInput(firstDuty?.endTime || firstDuty?.shift?.endTime || ''),
      startDate: getTodayISO(),
      endDate: getTodayISO(),
    }));
  }, [isOpen, duties, shifts, offices]);

  const handleDutyChange = (e) => {
    const val = e.target.value;
    const found = duties.find((d) => String(d.dutyId) === String(val));
    setConfig((prev) => ({
      ...prev,
      dutyId: val,
      dutyType: found?.dutyType || prev.dutyType,
      shiftId: found?.shift?.shiftId ? String(found.shift.shiftId) : prev.shiftId,
      officeId: found?.office?.officeId ? String(found.office.officeId) : prev.officeId,
      departmentId: found?.department?.deptId ? String(found.department.deptId) : prev.departmentId,
      unit: found?.unit || '',
      zone: found?.zone || '',
      startTime: toTimeInput(found?.startTime || found?.shift?.startTime || ''),
      endTime: toTimeInput(found?.endTime || found?.shift?.endTime || ''),
      requiredOfficers: found?.requiredOfficers || prev.requiredOfficers,
    }));
  };

  const handleGenerate = async () => {
    setError('');
    if (!config.dutyId) {
      setError('Please select a target Duty.');
      return;
    }
    if (!config.startDate) {
      setError('Start Date is required.');
      return;
    }
    if (config.endDate && config.endDate < config.startDate) {
      setError('End Date cannot be before Start Date.');
      return;
    }
    if (!config.shiftId) {
      setError('Shift is required.');
      return;
    }

    setGenerating(true);
    try {
      const res = await dutyService.previewAutoAssign({
        dutyId: Number(config.dutyId),
        dutyType: config.dutyType,
        startDate: config.startDate,
        endDate: config.endDate || config.startDate,
        startTime: config.startTime || null,
        endTime: config.endTime || null,
        shiftId: Number(config.shiftId),
        departmentId: config.departmentId ? Number(config.departmentId) : null,
        officeId: config.officeId ? Number(config.officeId) : null,
        unit: config.unit || null,
        zone: config.zone || null,
        requiredOfficers: Number(config.requiredOfficers) || 1,
        requiredRanks: config.requiredRank ? [config.requiredRank] : [],
        eligibleDepartmentId: config.eligibleDepartmentId ? Number(config.eligibleDepartmentId) : null,
        eligibleOfficeId: config.eligibleOfficeId ? Number(config.eligibleOfficeId) : null,
        eligibleUnit: config.eligibleUnit || null,
        eligibleZone: config.eligibleZone || null,
        fixedStatusFilter: config.fixedStatusFilter,
        onlyAvailable: config.onlyAvailable,
      });
      setPreview(res);
      setProposedRows(
        (res.proposedAssignments || []).map((item, idx) => ({ ...item, _rowKey: `${item.userId}-${item.dutyDate}-${idx}` }))
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate automatic assignment preview.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleRemoveRow = (rowKey) => {
    setProposedRows((prev) => prev.filter((r) => r._rowKey !== rowKey));
  };

  const handleReplaceOfficer = (rowKey, newUserId) => {
    const pool = preview?.eligiblePool || [];
    const replacement = pool.find((p) => String(p.userId) === String(newUserId));
    if (!replacement) return;

    setProposedRows((prev) =>
      prev.map((row) =>
        row._rowKey === rowKey
          ? {
              ...row,
              userId: replacement.userId,
              officerName: replacement.fullName,
              badgeNo: replacement.badgeNo,
              rankName: replacement.rankName,
              departmentName: replacement.departmentName,
            }
          : row
      )
    );
  };

  const handleConfirmSave = async () => {
    setError('');
    if (proposedRows.length === 0) {
      setError('No proposed assignments to save.');
      return;
    }

    setSaving(true);
    try {
      const payload = proposedRows.map((r) => ({
        userId: r.userId,
        dutyId: r.dutyId || Number(config.dutyId),
        shiftId: r.shiftId || Number(config.shiftId),
        officeId: r.officeId || (config.officeId ? Number(config.officeId) : null),
        dutyDate: r.dutyDate,
      }));
      const res = await dutyService.confirmAutoAssign(payload);
      onConfirmed(res?.message || 'Automatic duty assignments saved successfully.');
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to confirm automatic assignments.'));
    } finally {
      setSaving(false);
    }
  };

  const eligiblePool = preview?.eligiblePool || [];
  const shortages = preview?.shortages || [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Automatic Duty Assignment"
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={generating || saving}>
            Cancel
          </Button>
          {preview && (
            <Button variant="secondary" onClick={handleGenerate} loading={generating} disabled={saving}>
              <RefreshCw size={15} />
              Regenerate
            </Button>
          )}
          <Button onClick={handleGenerate} loading={generating} disabled={saving}>
            <Sparkles size={15} />
            Generate Automatic Assignment
          </Button>
          {proposedRows.length > 0 && (
            <Button variant="primary" onClick={handleConfirmSave} loading={saving} disabled={generating}>
              <Check size={15} />
              Confirm & Save ({proposedRows.length})
            </Button>
          )}
        </>
      }
    >
      {error && <Alert type="error" message={error} onClose={() => setError('')} />}

      <div className="duty-form-section">
        <h4 className="duty-form-section-title">1. Duty Configuration</h4>
        <div className="duty-form-grid-3">
          <Select
            label="Target Duty"
            name="dutyId"
            value={config.dutyId}
            onChange={handleDutyChange}
            options={duties.map((d) => ({
              value: d.dutyId,
              label: `${d.title} (${d.dutyType || 'UNFIXED'})`,
            }))}
            required
            placeholder="Select duty"
          />
          <Select
            label="Duty Type"
            name="dutyType"
            value={config.dutyType}
            onChange={(e) => setConfig((p) => ({ ...p, dutyType: e.target.value }))}
            options={[...new Set([...DUTY_TYPES, 'UNFIXED'])]}
            placeholder=""
          />
          <Select
            label="Shift"
            name="shiftId"
            value={config.shiftId}
            onChange={(e) => setConfig((p) => ({ ...p, shiftId: e.target.value }))}
            options={shifts.map((s) => ({
              value: s.shiftId,
              label: `${s.shiftName} (${s.startTime} - ${s.endTime})`,
            }))}
            required
            placeholder="Select shift"
          />
          <Input
            label="Start Date"
            type="date"
            name="startDate"
            value={config.startDate}
            onChange={(e) =>
              setConfig((p) => ({
                ...p,
                startDate: e.target.value,
                endDate: p.endDate < e.target.value ? e.target.value : p.endDate,
              }))
            }
            required
          />
          <Input
            label="End Date"
            type="date"
            name="endDate"
            value={config.endDate}
            onChange={(e) => setConfig((p) => ({ ...p, endDate: e.target.value }))}
          />
          <Input
            label="Required Officers (per day)"
            type="number"
            min={1}
            value={config.requiredOfficers}
            onChange={(e) => setConfig((p) => ({ ...p, requiredOfficers: e.target.value }))}
            required
          />
          <Input
            label="Start Time Override"
            type="time"
            value={config.startTime}
            onChange={(e) => setConfig((p) => ({ ...p, startTime: e.target.value }))}
          />
          <Input
            label="End Time Override"
            type="time"
            value={config.endTime}
            onChange={(e) => setConfig((p) => ({ ...p, endTime: e.target.value }))}
          />
          <Select
            label="Duty Office"
            value={config.officeId}
            onChange={(e) => setConfig((p) => ({ ...p, officeId: e.target.value }))}
            options={offices.map((o) => ({ value: o.officeId, label: o.officeName }))}
            placeholder="Use duty / officer office"
          />
        </div>
      </div>

      <div className="duty-form-section">
        <h4 className="duty-form-section-title">2. Officer Selection Criteria</h4>
        <div className="duty-form-grid-3">
          <Select
            label="Eligible Department"
            value={config.eligibleDepartmentId}
            onChange={(e) => setConfig((p) => ({ ...p, eligibleDepartmentId: e.target.value }))}
            options={departments.map((d) => ({ value: d.deptId, label: d.deptName }))}
            placeholder="All Departments"
          />
          <Select
            label="Eligible Office"
            value={config.eligibleOfficeId}
            onChange={(e) => setConfig((p) => ({ ...p, eligibleOfficeId: e.target.value }))}
            options={offices.map((o) => ({ value: o.officeId, label: o.officeName }))}
            placeholder="All Offices"
          />
          <Select
            label="Eligible Unit"
            value={config.eligibleUnit}
            onChange={(e) => setConfig((p) => ({ ...p, eligibleUnit: e.target.value }))}
            options={units}
            placeholder="All Units"
          />
          <Select
            label="Eligible Zone"
            value={config.eligibleZone}
            onChange={(e) => setConfig((p) => ({ ...p, eligibleZone: e.target.value }))}
            options={zones}
            placeholder="All Zones"
          />
          <Select
            label="Required Rank"
            value={config.requiredRank}
            onChange={(e) => setConfig((p) => ({ ...p, requiredRank: e.target.value }))}
            options={RANKS}
            placeholder="Any Rank"
          />
          <Select
            label="Fixed / Unfixed Status"
            value={config.fixedStatusFilter}
            onChange={(e) => setConfig((p) => ({ ...p, fixedStatusFilter: e.target.value }))}
            options={[
              { value: 'UNFIXED', label: 'Unfixed Officers Only' },
              { value: 'FIXED', label: 'Fixed Officers Only' },
              { value: 'ALL', label: 'All Officers' },
            ]}
            placeholder=""
          />
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={config.onlyAvailable}
            onChange={(e) => setConfig((p) => ({ ...p, onlyAvailable: e.target.checked }))}
          />
          Strictly select officers marked AVAILABLE / ACTIVE (exclude ON_LEAVE, ABSENT, SUSPENDED)
        </label>
      </div>

      {/* Shortage Warnings */}
      {shortages.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--warning-100)',
            border: '1px solid var(--warning-700)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 14px',
            marginBottom: 14,
            color: '#713f12',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 4 }}>
            <AlertTriangle size={16} />
            Insufficient Eligible Officers Detected
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5 }}>
            {shortages.map((s, idx) => (
              <li key={idx}>{s.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Preview Table */}
      {preview && (
        <div>
          <div className="assignment-summary-card" style={{ marginBottom: 14 }}>
            <div>
              <div className="summary-kv-label">Selected Date(s)</div>
              <div className="summary-kv-val">
                {formatDate(config.startDate)}
                {config.endDate && config.endDate !== config.startDate ? ` – ${formatDate(config.endDate)}` : ''}
              </div>
            </div>
            <div>
              <div className="summary-kv-label">Assigned Officers</div>
              <div className="summary-kv-val">{proposedRows.length}</div>
            </div>
            <div>
              <div className="summary-kv-label">Unfilled Positions</div>
              <div className="summary-kv-val">
                {shortages.reduce((acc, s) => acc + (s.shortage || 0), 0)}
              </div>
            </div>
            <div>
              <div className="summary-kv-label">Status</div>
              <div className="summary-kv-val">
                {proposedRows.length === 0
                  ? 'No Eligible Officers'
                  : shortages.length > 0
                  ? 'Partial Staffing'
                  : 'Ready to Confirm'}
              </div>
            </div>
          </div>
          <h4 className="duty-form-section-title">
            3. Assignment Preview ({proposedRows.length} proposed)
          </h4>
          {proposedRows.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
              No eligible officers were found for the configured criteria and dates.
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
                    <th>Duty</th>
                    <th>Shift</th>
                    <th>Date</th>
                    <th>Replace / Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {proposedRows.map((row) => (
                    <tr key={row._rowKey}>
                      <td style={{ fontWeight: 600 }}>{row.officerName}</td>
                      <td>{row.badgeNo || '—'}</td>
                      <td>{row.rankName || '—'}</td>
                      <td>{row.departmentName || '—'}</td>
                      <td>{row.dutyTitle}</td>
                      <td>{row.shiftName}</td>
                      <td>{formatDate(row.dutyDate)}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <select
                            className="form-control"
                            style={{ padding: '4px 8px', fontSize: 12, maxWidth: 165 }}
                            value={row.userId}
                            onChange={(e) => handleReplaceOfficer(row._rowKey, e.target.value)}
                            aria-label={`Replace officer ${row.officerName}`}
                          >
                            {eligiblePool.map((p) => (
                              <option key={p.userId} value={p.userId}>
                                {p.fullName} ({p.badgeNo || p.rankName})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="officers-icon-action danger"
                            title="Remove from preview"
                            onClick={() => handleRemoveRow(row._rowKey)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
