import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Download,
  Edit3,
  Eye,
  Filter,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  AlertCircle,
} from 'lucide-react';
import dutyService from '../../services/dutyService';
import masterDataService from '../../services/masterDataService';
import officerService from '../../services/officerService';
import { useShifts } from '../../context/ShiftContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { DUTY_TYPES } from '../../utils/constants';
import { formatDate, formatFullName, formatTime } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Select,
  StatusBadge,
} from '../../components/common';
import DutyFormModal from './DutyFormModal';
import DutyViewModal from './DutyViewModal';
import ManualAssignModal from './ManualAssignModal';
import DutyExportModal from './DutyExportModal';
import './DutyManagementPage.css';

const INITIAL_FILTERS = {
  departmentId: '',
  dutyType: '',
  officeId: '',
  unit: '',
  zone: '',
  shiftId: '',
  dutyStatus: '',
  assignmentStatus: '',
  officerId: '',
  startDate: '',
  endDate: '',
};

const DUTY_STATUS_LIST = ['ACTIVE', 'SCHEDULED', 'COMPLETED', 'CANCELLED'];

export default function DutyManagementPage() {
  const toast = useToast();

  // Table & pagination state (server-side)
  const [dutiesPage, setDutiesPage] = useState([]);
  const [allDutiesList, setAllDutiesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState({
    totalDuties: 0,
    assignedDuties: 0,
    unassignedDuties: 0,
    partialDuties: 0,
    totalOfficersAssigned: 0,
    upcomingDuties: 0,
  });

  // Search & Advanced Filters
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);

  // Dropdown metadata
  const [departments, setDepartments] = useState([]);
  const [offices, setOffices] = useState([]);
  const { shifts, activeShifts } = useShifts();
  const [zones, setZones] = useState([]);
  const [units, setUnits] = useState([]);
  const [officersList, setOfficersList] = useState([]);

  // Expandable rows
  const [expandedDutyIds, setExpandedDutyIds] = useState({});

  // Assign Duty dropdown
  const [assignMenuOpen, setAssignMenuOpen] = useState(false);
  const assignMenuRef = useRef(null);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingDuty, setEditingDuty] = useState(null);
  const [viewingDuty, setViewingDuty] = useState(null);
  const [manualAssignOpen, setManualAssignOpen] = useState(false);
  const [autoAssigning, setAutoAssigning] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [deletingDuty, setDeletingDuty] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Close Assign Duty dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (assignMenuRef.current && !assignMenuRef.current.contains(e.target)) {
        setAssignMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load metadata once
  const loadMetadata = useCallback(async () => {
    try {
      const [deptRes, officeRes, zonesUnitsRes, allDutiesRes, officersRes] = await Promise.all([
        masterDataService.getAllDepartments(),
        masterDataService.getAllOffices(),
        dutyService.getDutyZonesAndUnits(),
        dutyService.getAllDuties(),
        officerService.getAdminOfficers({ page: 0, size: 500 }),
      ]);
      setDepartments(Array.isArray(deptRes) ? deptRes : []);
      setOffices(Array.isArray(officeRes) ? officeRes : []);
      setZones(Array.isArray(zonesUnitsRes?.zones) ? zonesUnitsRes.zones : []);
      setUnits(Array.isArray(zonesUnitsRes?.units) ? zonesUnitsRes.units : []);
      setAllDutiesList(Array.isArray(allDutiesRes) ? allDutiesRes : []);
      setOfficersList(Array.isArray(officersRes?.content) ? officersRes.content : []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load duty metadata.'));
    }
  }, [toast]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  const fetchDuties = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dutyService.getManagedDuties({
        search: debouncedSearch.trim(),
        departmentId: appliedFilters.departmentId || undefined,
        dutyType: appliedFilters.dutyType || undefined,
        officeId: appliedFilters.officeId || undefined,
        unit: appliedFilters.unit || undefined,
        zone: appliedFilters.zone || undefined,
        shiftId: appliedFilters.shiftId || undefined,
        dutyStatus: appliedFilters.dutyStatus || undefined,
        assignmentStatus: appliedFilters.assignmentStatus || undefined,
        officerId: appliedFilters.officerId || undefined,
        startDate: appliedFilters.startDate || undefined,
        endDate: appliedFilters.endDate || undefined,
        page,
        size,
        sortBy: 'dutyId',
        sortDirection: 'desc',
      });
      setDutiesPage(Array.isArray(data?.content) ? data.content : []);
      setTotalElements(data?.totalElements ?? 0);
      setTotalPages(Math.max(1, data?.totalPages ?? 1));
      if (data?.stats) {
        setStats(data.stats);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load duties.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, appliedFilters, page, size]);

  const prevSearchRef = useRef(debouncedSearch);
  useEffect(() => {
    if (prevSearchRef.current !== debouncedSearch) {
      prevSearchRef.current = debouncedSearch;
      if (page !== 0) {
        setPage(0);
        return;
      }
    }
    fetchDuties();
  }, [fetchDuties, debouncedSearch, page]);

  const handleApplyFilters = () => {
    setAppliedFilters({ ...draftFilters });
    setPage(0);
  };

  const handleResetFilters = () => {
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setSearchInput('');
    setPage(0);
  };

  const toggleExpand = (dutyId) => {
    setExpandedDutyIds((prev) => ({ ...prev, [dutyId]: !prev[dutyId] }));
  };

  const handleDeleteDuty = async () => {
    if (!deletingDuty) return;
    setDeleting(true);
    try {
      await dutyService.deleteDuty(deletingDuty.dutyId);
      toast.success(`Duty "${deletingDuty.title}" deleted successfully.`);
      setDeletingDuty(null);
      await Promise.all([fetchDuties(), loadMetadata()]);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete duty.'));
      setDeletingDuty(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleRefreshAfterMutation = async (message) => {
    if (message) toast.success(message);
    await Promise.all([fetchDuties(), loadMetadata()]);
    if (viewingDuty) {
      try {
        const updated = await dutyService.getDutyById(viewingDuty.dutyId);
        setViewingDuty(updated);
      } catch {
        setViewingDuty(null);
      }
    }
  };

  const handleDirectAutoAssign = async () => {
    if (autoAssigning) return;
    setAssignMenuOpen(false);
    setError('');
    setAutoAssigning(true);
    try {
      const res = await dutyService.autoAssignDuty();
      const count = res?.assignedCount ?? 0;
      const msg = res?.message || `Automatic duty assignment completed (${count} officer(s) assigned).`;
      if (count > 0) {
        toast.success(msg);
      } else {
        toast.info(msg);
      }
      await Promise.all([fetchDuties(), loadMetadata()]);
    } catch (err) {
      const errMsg = extractErrorMessage(err, 'Automatic duty assignment failed.');
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setAutoAssigning(false);
    }
  };

  // Active filter indicators
  const activeChips = [];
  if (appliedFilters.departmentId) {
    const d = departments.find((x) => String(x.deptId) === String(appliedFilters.departmentId));
    activeChips.push({ key: 'departmentId', label: `Dept: ${d?.deptName || appliedFilters.departmentId}` });
  }
  if (appliedFilters.dutyType) activeChips.push({ key: 'dutyType', label: `Type: ${appliedFilters.dutyType}` });
  if (appliedFilters.officeId) {
    const o = offices.find((x) => String(x.officeId) === String(appliedFilters.officeId));
    activeChips.push({ key: 'officeId', label: `Office: ${o?.officeName || appliedFilters.officeId}` });
  }
  if (appliedFilters.unit) activeChips.push({ key: 'unit', label: `Unit: ${appliedFilters.unit}` });
  if (appliedFilters.zone) activeChips.push({ key: 'zone', label: `Zone: ${appliedFilters.zone}` });
  if (appliedFilters.shiftId) {
    const s = shifts.find((x) => String(x.shiftId) === String(appliedFilters.shiftId));
    activeChips.push({ key: 'shiftId', label: `Shift: ${s?.shiftName || appliedFilters.shiftId}` });
  }
  if (appliedFilters.dutyStatus) activeChips.push({ key: 'dutyStatus', label: `Duty Status: ${appliedFilters.dutyStatus}` });
  if (appliedFilters.assignmentStatus) activeChips.push({ key: 'assignmentStatus', label: `Assignment: ${appliedFilters.assignmentStatus}` });
  if (appliedFilters.officerId) {
    const off = officersList.find((x) => String(x.userId) === String(appliedFilters.officerId));
    activeChips.push({ key: 'officerId', label: `Officer: ${off ? formatFullName(off) : appliedFilters.officerId}` });
  }
  if (appliedFilters.startDate || appliedFilters.endDate) {
    activeChips.push({
      key: 'dateRange',
      label: `Dates: ${appliedFilters.startDate || '...'} to ${appliedFilters.endDate || '...'}`,
    });
  }

  const clearSingleChip = (key) => {
    if (key === 'dateRange') {
      const next = { ...appliedFilters, startDate: '', endDate: '' };
      setAppliedFilters(next);
      setDraftFilters(next);
    } else {
      const next = { ...appliedFilters, [key]: '' };
      setAppliedFilters(next);
      setDraftFilters(next);
    }
    setPage(0);
  };

  return (
    <div className="duty-page">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Duty Management</h1>
          <p className="page-subtitle">
            Create, assign, schedule, and manage police officer duties.
          </p>
        </div>

        <div className="duty-header-actions">
          <Button variant="secondary" onClick={() => setExportOpen(true)}>
            <Download size={16} />
            Download CSV
          </Button>

          <Button
            variant="secondary"
            onClick={() => {
              setEditingDuty(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} />
            Create Duty
          </Button>

          <Button
            variant="secondary"
            onClick={handleDirectAutoAssign}
            loading={autoAssigning}
            disabled={autoAssigning}
          >
            <Sparkles size={16} />
            {autoAssigning ? 'Auto Assigning...' : 'Auto Assign'}
          </Button>

          <div className="duty-assign-dropdown" ref={assignMenuRef}>
            <Button
              variant="primary"
              onClick={() => setAssignMenuOpen((prev) => !prev)}
              aria-expanded={assignMenuOpen}
            >
              <UserPlus size={16} />
              Assign Duty
              <ChevronDown size={15} />
            </Button>

            {assignMenuOpen && (
              <div className="duty-assign-menu" role="menu">
                <button
                  type="button"
                  className="duty-assign-menu-item"
                  onClick={() => {
                    setAssignMenuOpen(false);
                    setManualAssignOpen(true);
                  }}
                >
                  <UserCheck size={18} style={{ color: 'var(--navy-900)', marginTop: 2 }} />
                  <div>
                    <div className="duty-assign-menu-title">1. Manual Assignment</div>
                    <div className="duty-assign-menu-sub">
                      Select specific officers with conflict &amp; fixed-duty checks.
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  className="duty-assign-menu-item"
                  disabled={autoAssigning}
                  onClick={handleDirectAutoAssign}
                >
                  <Sparkles size={18} style={{ color: 'var(--navy-900)', marginTop: 2 }} />
                  <div>
                    <div className="duty-assign-menu-title">2. Automatic Assignment</div>
                    <div className="duty-assign-menu-sub">
                      One-click automatic scheduling across configured duties.
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5 KPI Summary Cards */}
      <div className="duty-stats-grid">
        <div className="duty-stat-card total">
          <div>
            <div className="duty-stat-label">Total Duties</div>
            <div className="duty-stat-value">{stats.totalDuties}</div>
          </div>
          <div className="duty-stat-icon">
            <ClipboardList size={20} />
          </div>
        </div>

        <div className="duty-stat-card assigned">
          <div>
            <div className="duty-stat-label">Assigned Duties</div>
            <div className="duty-stat-value">{stats.assignedDuties}</div>
          </div>
          <div className="duty-stat-icon" style={{ backgroundColor: 'var(--success-100)', color: 'var(--success-700)' }}>
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="duty-stat-card unassigned">
          <div>
            <div className="duty-stat-label">Unassigned Duties</div>
            <div className="duty-stat-value">{stats.unassignedDuties}</div>
          </div>
          <div className="duty-stat-icon" style={{ backgroundColor: 'var(--warning-100)', color: 'var(--warning-700)' }}>
            <AlertCircle size={20} />
          </div>
        </div>

        <div className="duty-stat-card officers">
          <div>
            <div className="duty-stat-label">Total Officers Assigned</div>
            <div className="duty-stat-value">{stats.totalOfficersAssigned}</div>
          </div>
          <div className="duty-stat-icon" style={{ backgroundColor: 'var(--info-100)', color: 'var(--info-700)' }}>
            <Users size={20} />
          </div>
        </div>

        <div className="duty-stat-card upcoming">
          <div>
            <div className="duty-stat-label">Upcoming Duties</div>
            <div className="duty-stat-value">{stats.upcomingDuties}</div>
          </div>
          <div className="duty-stat-icon">
            <CalendarClock size={20} />
          </div>
        </div>
      </div>

      {/* Search & Advanced Filters */}
      <div className="duty-toolbar">
        <div className="duty-search-row">
          <div style={{ position: 'relative', flex: '1 1 300px' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: 36 }}
              placeholder="Search by duty name, type, office, department, zone, officer name, or batch number..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <Button
            variant="secondary"
            onClick={() => setFiltersOpen((prev) => !prev)}
          >
            <Filter size={15} />
            Advanced Filters
            {activeChips.length > 0 && ` (${activeChips.length})`}
            {filtersOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </Button>

          {(activeChips.length > 0 || searchInput) && (
            <Button variant="secondary" onClick={handleResetFilters}>
              <RotateCcw size={14} />
              Reset
            </Button>
          )}
        </div>

        {filtersOpen && (
          <div className="duty-filter-panel">
            <div className="duty-filter-grid">
              <Select
                label="Department"
                value={draftFilters.departmentId}
                onChange={(e) => setDraftFilters((p) => ({ ...p, departmentId: e.target.value }))}
                options={departments.map((d) => ({ value: d.deptId, label: d.deptName }))}
                placeholder="All Departments"
              />
              <Select
                label="Duty Type"
                value={draftFilters.dutyType}
                onChange={(e) => setDraftFilters((p) => ({ ...p, dutyType: e.target.value }))}
                options={[...new Set([...DUTY_TYPES, 'UNFIXED'])]}
                placeholder="All Duty Types"
              />
              <Select
                label="Office"
                value={draftFilters.officeId}
                onChange={(e) => setDraftFilters((p) => ({ ...p, officeId: e.target.value }))}
                options={offices.map((o) => ({ value: o.officeId, label: o.officeName }))}
                placeholder="All Offices"
              />
              <Select
                label="Unit"
                value={draftFilters.unit}
                onChange={(e) => setDraftFilters((p) => ({ ...p, unit: e.target.value }))}
                options={units}
                placeholder="All Units"
              />
              <Select
                label="Zone"
                value={draftFilters.zone}
                onChange={(e) => setDraftFilters((p) => ({ ...p, zone: e.target.value }))}
                options={zones}
                placeholder="All Zones"
              />
              <Select
                label="Shift"
                value={draftFilters.shiftId}
                onChange={(e) => setDraftFilters((p) => ({ ...p, shiftId: e.target.value }))}
                options={shifts.map((s) => ({ value: s.shiftId, label: s.shiftName }))}
                placeholder="All Shifts"
              />
              <Select
                label="Duty Status"
                value={draftFilters.dutyStatus}
                onChange={(e) => setDraftFilters((p) => ({ ...p, dutyStatus: e.target.value }))}
                options={DUTY_STATUS_LIST}
                placeholder="All Duty Statuses"
              />
              <Select
                label="Assignment Status"
                value={draftFilters.assignmentStatus}
                onChange={(e) => setDraftFilters((p) => ({ ...p, assignmentStatus: e.target.value }))}
                options={['ASSIGNED', 'PARTIAL', 'UNASSIGNED']}
                placeholder="All Assignment Statuses"
              />
              <Select
                label="Officer"
                value={draftFilters.officerId}
                onChange={(e) => setDraftFilters((p) => ({ ...p, officerId: e.target.value }))}
                options={officersList.map((o) => ({
                  value: o.userId,
                  label: `${formatFullName(o)} (${o.badgeNo || '—'})`,
                }))}
                placeholder="All Officers"
              />
              <Input
                label="From Date"
                type="date"
                value={draftFilters.startDate}
                onChange={(e) => setDraftFilters((p) => ({ ...p, startDate: e.target.value }))}
              />
              <Input
                label="To Date"
                type="date"
                value={draftFilters.endDate}
                onChange={(e) => setDraftFilters((p) => ({ ...p, endDate: e.target.value }))}
              />
            </div>

            <div className="duty-filter-actions">
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Combine multiple filters for targeted scheduling views.
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <Button variant="secondary" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
                <Button variant="primary" onClick={handleApplyFilters}>
                  Apply Filters
                </Button>
              </div>
            </div>
          </div>
        )}

        {activeChips.length > 0 && (
          <div className="duty-active-chips">
            {activeChips.map((chip) => (
              <span key={chip.key} className="duty-chip">
                {chip.label}
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, color: 'inherit', padding: 0 }}
                  onClick={() => clearSingleChip(chip.key)}
                  aria-label={`Remove ${chip.label}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}

      {/* Duty Management Table */}
      <div className="data-table-wrapper">
        {loading ? (
          <div style={{ padding: 18 }}>
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-row" />
            ))}
          </div>
        ) : dutiesPage.length === 0 ? (
          <EmptyState
            title="No Duties Found"
            description="No duties match your current search or filter criteria."
          />
        ) : (
          <div className="data-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Sr. No.</th>
                  <th>Duty Name</th>
                  <th>Duty Type</th>
                  <th>Department</th>
                  <th>Office</th>
                  <th>Zone</th>
                  <th>Duty Date</th>
                  <th>Shift</th>
                  <th>Start Time</th>
                  <th>End Time</th>
                  <th>Required Officers</th>
                  <th>Assigned Officers</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {dutiesPage.map((duty, idx) => {
                  const isExpanded = Boolean(expandedDutyIds[duty.dutyId]);
                  const srNo = page * size + idx + 1;
                  const statusVariant =
                    duty.assignmentStatus === 'ASSIGNED'
                      ? 'success'
                      : duty.assignmentStatus === 'PARTIAL'
                        ? 'warning'
                        : 'danger';

                  return (
                    <Fragment key={duty.dutyId}>
                      <tr>
                        <td>{srNo}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => toggleExpand(duty.dutyId)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              cursor: 'pointer',
                              fontWeight: 600,
                              color: 'var(--navy-900)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              textAlign: 'left',
                            }}
                          >
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            {duty.title}
                          </button>
                        </td>
                        <td>
                          <StatusBadge
                            status={duty.dutyType || 'UNFIXED'}
                            variant={duty.dutyType === 'FIXED' ? 'info' : 'neutral'}
                          />
                        </td>
                        <td>{duty.departmentName || '—'}</td>
                        <td>{duty.officeName || '—'}</td>
                        <td>{duty.zone || '—'}</td>
                        <td>{duty.dutyDate ? formatDate(duty.dutyDate) : 'Recurring'}</td>
                        <td>{duty.shiftName || '—'}</td>
                        <td>{formatTime(duty.startTime)}</td>
                        <td>{formatTime(duty.endTime)}</td>
                        <td>{duty.requiredOfficers ?? 1}</td>
                        <td>
                          <strong>{duty.assignedCount ?? 0}</strong>
                        </td>
                        <td>
                          <StatusBadge status={duty.assignmentStatus} variant={statusVariant} />
                        </td>
                        <td>
                          <div className="officers-actions-cell">
                            <button
                              type="button"
                              className="officers-icon-action"
                              title="View Details"
                              onClick={() => setViewingDuty(duty)}
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              type="button"
                              className="officers-icon-action"
                              title="Edit Duty"
                              onClick={() => {
                                setEditingDuty(duty);
                                setFormOpen(true);
                              }}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="officers-icon-action danger"
                              title="Delete Duty"
                              onClick={() => setDeletingDuty(duty)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="duty-expanded-row">
                          <td colSpan={14}>
                            <div className="duty-expanded-box">
                              <div className="duty-expanded-header">
                                <strong style={{ fontSize: 13, color: 'var(--navy-900)' }}>
                                  Assigned Officers ({duty.assignments?.length || 0})
                                </strong>
                                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                  {duty.location ? `Location: ${duty.location}` : ''}
                                  {duty.unit ? ` • Unit: ${duty.unit}` : ''}
                                </span>
                              </div>

                              {!duty.assignments || duty.assignments.length === 0 ? (
                                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '6px 0' }}>
                                  No officers currently assigned to this duty.
                                </div>
                              ) : (
                                <table className="duty-subtable">
                                  <thead>
                                    <tr>
                                      <th>Officer Name</th>
                                      <th>Batch Number</th>
                                      <th>Rank</th>
                                      <th>Department</th>
                                      <th>Mobile Number</th>
                                      <th>Shift</th>
                                      <th>Duty Date</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {duty.assignments.map((a) => (
                                      <tr key={a.assignmentId}>
                                        <td style={{ fontWeight: 600 }}>{a.officerName || '—'}</td>
                                        <td>{a.badgeNo || '—'}</td>
                                        <td>{a.rankName || '—'}</td>
                                        <td>{a.departmentName || '—'}</td>
                                        <td>{a.mobileNo || '—'}</td>
                                        <td>{a.shiftName || '—'}</td>
                                        <td>{a.dutyDate ? formatDate(a.dutyDate) : '—'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalElements > 0 && (
          <div className="data-table-pagination">
            <span>
              Showing {page * size + 1}–{Math.min((page + 1) * size, totalElements)} of {totalElements} duties
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <select
                className="form-control"
                style={{ width: 'auto', padding: '4px 8px', fontSize: 12.5 }}
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value));
                  setPage(0);
                }}
              >
                {[10, 25, 50].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt} / page
                  </option>
                ))}
              </select>

              <Button
                variant="secondary"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft size={14} />
                Prev
              </Button>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                Page {page + 1} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <DutyFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        editingDuty={editingDuty}
        departments={departments}
        offices={offices}
        shifts={
          editingDuty?.shiftId &&
          !activeShifts.some((s) => String(s.shiftId) === String(editingDuty.shiftId))
            ? [
                ...activeShifts,
                ...shifts.filter((s) => String(s.shiftId) === String(editingDuty.shiftId)),
              ]
            : activeShifts
        }
        zones={zones}
        units={units}
        onSaved={handleRefreshAfterMutation}
      />

      <DutyViewModal
        isOpen={Boolean(viewingDuty)}
        onClose={() => setViewingDuty(null)}
        duty={viewingDuty}
        onAssignmentRemoved={() => handleRefreshAfterMutation('Officer unassigned successfully.')}
      />

      <ManualAssignModal
        isOpen={manualAssignOpen}
        onClose={() => setManualAssignOpen(false)}
        duties={allDutiesList}
        departments={departments}
        offices={offices}
        shifts={activeShifts}
        zones={zones}
        units={units}
        onAssigned={handleRefreshAfterMutation}
      />

      <DutyExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        departments={departments}
        offices={offices}
        zones={zones}
        shifts={shifts}
        onExported={(msg) => toast.success(msg)}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingDuty)}
        onClose={() => setDeletingDuty(null)}
        onConfirm={handleDeleteDuty}
        title="Delete Duty"
        message={
          deletingDuty
            ? `Are you sure you want to delete this duty?\n\nDuty Name: ${deletingDuty.title}\nDuty Date: ${
                deletingDuty.dutyDate ? formatDate(deletingDuty.dutyDate) : 'Recurring / Flexible'
              }\nAssigned Officers: ${deletingDuty.assignedCount ?? 0}`
            : ''
        }
        confirmText="Delete Duty"
        cancelText="Cancel"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
