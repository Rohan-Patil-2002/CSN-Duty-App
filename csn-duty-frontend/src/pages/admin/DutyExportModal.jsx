import { useEffect, useState } from 'react';
import { Calendar, Download } from 'lucide-react';
import dutyService from '../../services/dutyService';
import { DUTY_TYPES } from '../../utils/constants';
import { getTodayISO } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Input, Modal, Select } from '../../components/common';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

function formatDDMMYYYY(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}-${m}-${y}`;
}

export default function DutyExportModal({
  isOpen,
  onClose,
  departments,
  offices,
  zones,
  shifts,
  onExported,
}) {
  const now = new Date();
  const [mode, setMode] = useState('date'); // 'date' | 'month'
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState(getTodayISO());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [filters, setFilters] = useState({
    departmentId: '',
    officeId: '',
    zone: '',
    dutyType: '',
    shiftId: '',
    assignmentStatus: '',
  });

  const [downloading, setDownloading] = useState(false);
  const [checkingSummary, setCheckingSummary] = useState(false);
  const [exportSummary, setExportSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    if (mode === 'date' && (!startDate || !endDate || endDate < startDate)) {
      setExportSummary(null);
      return undefined;
    }
    if (mode === 'month' && (!month || !year || year < 2000)) {
      setExportSummary(null);
      return undefined;
    }

    let cancelled = false;
    setCheckingSummary(true);
    dutyService
      .getExportSummary({
        mode,
        ...(mode === 'date' ? { startDate, endDate } : { month, year }),
        departmentId: filters.departmentId || undefined,
        officeId: filters.officeId || undefined,
        zone: filters.zone || undefined,
        dutyType: filters.dutyType || undefined,
        shiftId: filters.shiftId || undefined,
        assignmentStatus: filters.assignmentStatus || undefined,
      })
      .then((res) => {
        if (!cancelled) setExportSummary(res);
      })
      .catch(() => {
        if (!cancelled) setExportSummary(null);
      })
      .finally(() => {
        if (!cancelled) setCheckingSummary(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, mode, startDate, endDate, month, year, filters]);

  const handleDownload = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'date') {
      if (!startDate || !endDate) {
        setError('Please select both Start Date and End Date.');
        return;
      }
      if (endDate < startDate) {
        setError('End Date cannot be earlier than Start Date.');
        return;
      }
    } else if (!month || !year) {
      setError('Please select Month and Year.');
      return;
    }

    setDownloading(true);
    try {
      const params = {
        mode,
        ...(mode === 'date' ? { startDate, endDate } : { month, year }),
        departmentId: filters.departmentId || undefined,
        officeId: filters.officeId || undefined,
        zone: filters.zone || undefined,
        dutyType: filters.dutyType || undefined,
        shiftId: filters.shiftId || undefined,
        assignmentStatus: filters.assignmentStatus || undefined,
      };

      const response = await dutyService.exportDutiesCsv(params);

      // Resolve filename from Content-Disposition or construct exact naming convention
      let fileName =
        mode === 'month'
          ? `CSN_Duty_Report_${MONTHS.find((m) => m.value === Number(month))?.label || month}_${year}.csv`
          : `CSN_Duty_Report_${formatDDMMYYYY(startDate)}_to_${formatDDMMYYYY(endDate)}.csv`;

      const disposition = response.headers?.['content-disposition'];
      if (disposition) {
        const match = /filename="?([^";]+)"?/i.exec(disposition);
        if (match && match[1]) {
          fileName = match[1];
        }
      }

      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      onExported?.(
        exportSummary?.totalAssignments === 0
          ? `${exportSummary.message} Downloaded empty CSV (${fileName}).`
          : `CSV downloaded: ${fileName}`
      );
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to export duty records.'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Duty Records to CSV"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={downloading}>
            Cancel
          </Button>
          <Button type="submit" form="duty-export-form" loading={downloading}>
            <Download size={15} />
            Download CSV
          </Button>
        </>
      }
    >
      <form id="duty-export-form" onSubmit={handleDownload}>
        {error && <Alert type="error" message={error} onClose={() => setError('')} />}

        {/* Mode Switcher */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <Button
            type="button"
            variant={mode === 'date' ? 'primary' : 'secondary'}
            onClick={() => setMode('date')}
          >
            <Calendar size={15} />
            Date-wise Export
          </Button>
          <Button
            type="button"
            variant={mode === 'month' ? 'primary' : 'secondary'}
            onClick={() => setMode('month')}
          >
            <Calendar size={15} />
            Month-wise Export
          </Button>
        </div>

        <div className="duty-form-section">
          <h4 className="duty-form-section-title">
            {mode === 'date' ? 'Option A: Date Range Selection' : 'Option B: Month & Year Selection'}
          </h4>

          {mode === 'date' ? (
            <div className="duty-form-grid-2">
              <Input
                label="Start Date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
              <Input
                label="End Date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          ) : (
            <div className="duty-form-grid-2">
              <Select
                label="Month"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                options={MONTHS}
                required
                placeholder=""
              />
              <Input
                label="Year"
                type="number"
                min={2020}
                max={2100}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                required
              />
            </div>
          )}
        </div>

        <div className="duty-form-section">
          <h4 className="duty-form-section-title">Optional Filters</h4>
          <div className="duty-form-grid-3">
            <Select
              label="Department"
              value={filters.departmentId}
              onChange={(e) => setFilters((p) => ({ ...p, departmentId: e.target.value }))}
              options={departments.map((d) => ({ value: d.deptId, label: d.deptName }))}
              placeholder="All Departments"
            />
            <Select
              label="Office"
              value={filters.officeId}
              onChange={(e) => setFilters((p) => ({ ...p, officeId: e.target.value }))}
              options={offices.map((o) => ({ value: o.officeId, label: o.officeName }))}
              placeholder="All Offices"
            />
            <Select
              label="Zone"
              value={filters.zone}
              onChange={(e) => setFilters((p) => ({ ...p, zone: e.target.value }))}
              options={zones}
              placeholder="All Zones"
            />
            <Select
              label="Duty Type"
              value={filters.dutyType}
              onChange={(e) => setFilters((p) => ({ ...p, dutyType: e.target.value }))}
              options={[...new Set([...DUTY_TYPES, 'UNFIXED'])]}
              placeholder="All Duty Types"
            />
            <Select
              label="Shift"
              value={filters.shiftId}
              onChange={(e) => setFilters((p) => ({ ...p, shiftId: e.target.value }))}
              options={shifts.map((s) => ({ value: s.shiftId, label: s.shiftName }))}
              placeholder="All Shifts"
            />
            <Select
              label="Assignment Status"
              value={filters.assignmentStatus}
              onChange={(e) => setFilters((p) => ({ ...p, assignmentStatus: e.target.value }))}
              options={['ASSIGNED', 'PARTIAL', 'UNASSIGNED']}
              placeholder="All Statuses"
            />
          </div>
        </div>

        {/* Export Availability Status / Empty State */}
        {checkingSummary ? (
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '6px 0' }}>
            Checking duty assignments for the selected period...
          </div>
        ) : exportSummary ? (
          exportSummary.totalAssignments === 0 ? (
            <Alert
              type="warning"
              message={
                mode === 'month'
                  ? 'No duty assignments found for the selected month.'
                  : 'No duty assignments found for the selected date.'
              }
            />
          ) : (
            <Alert
              type="info"
              message={`${exportSummary.totalAssignments} duty assignment(s) across ${exportSummary.totalDuties} duty record(s) ready to export.`}
            />
          )
        ) : null}
      </form>
    </Modal>
  );
}
