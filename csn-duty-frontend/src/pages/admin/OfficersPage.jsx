import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Edit3,
  Eye,
  Filter,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import officerService from '../../services/officerService';
import masterDataService from '../../services/masterDataService';
import dutyService from '../../services/dutyService';
import { useShifts } from '../../context/ShiftContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatFullName } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  Loader,
  Select,
  StatusBadge,
} from '../../components/common';
import OfficerFormModal from './OfficerFormModal';
import OfficerViewModal from './OfficerViewModal';
import './OfficersPage.css';

const INITIAL_FILTERS = {
  departmentId: '',
  dutyId: '',
  officeId: '',
  roleId: '',
  shiftId: '',
  assignmentStatus: 'ALL',
};

export default function OfficersPage() {
  const toast = useToast();

  // Table & pagination state (server-side)
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState({ total: 0, fixed: 0, unfixed: 0 });
  const [sortBy, setSortBy] = useState('userId');
  const [sortDirection, setSortDirection] = useState('asc');

  // Search & Filters
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);

  // Dropdown metadata
  const [departments, setDepartments] = useState([]);
  const [offices, setOffices] = useState([]);
  const [roles, setRoles] = useState([]);
  const [duties, setDuties] = useState([]);
  const { shifts, activeShifts } = useShifts();

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState(null);
  const [viewingOfficer, setViewingOfficer] = useState(null);
  const [deletingOfficer, setDeletingOfficer] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Load metadata once
  useEffect(() => {
    let active = true;
    async function loadMetadata() {
      try {
        const [deptRes, officeRes, roleRes, dutyRes] = await Promise.all([
          masterDataService.getAllDepartments(),
          masterDataService.getAllOffices(),
          masterDataService.getAllRoles(),
          dutyService.getAllDuties(),
        ]);
        if (!active) return;
        setDepartments(Array.isArray(deptRes) ? deptRes : []);
        setOffices(Array.isArray(officeRes) ? officeRes : []);
        setRoles(Array.isArray(roleRes) ? roleRes : []);
        setDuties(Array.isArray(dutyRes) ? dutyRes : []);
      } catch (err) {
        if (active) {
          toast.error(extractErrorMessage(err, 'Failed to load filter dropdown data.'));
        }
      }
    }
    loadMetadata();
    return () => {
      active = false;
    };
  }, [toast]);

  const fetchOfficers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await officerService.getAdminOfficers({
        search: debouncedSearch.trim(),
        departmentId: appliedFilters.departmentId,
        dutyId: appliedFilters.dutyId,
        officeId: appliedFilters.officeId,
        roleId: appliedFilters.roleId,
        shiftId: appliedFilters.shiftId,
        assignmentStatus: appliedFilters.assignmentStatus,
        page,
        size,
        sortBy,
        sortDirection,
      });

      setOfficers(Array.isArray(data?.content) ? data.content : []);
      setTotalElements(data?.totalElements ?? 0);
      setTotalPages(Math.max(1, data?.totalPages ?? 1));
      setStats({
        total: data?.totalOfficers ?? 0,
        fixed: data?.fixedOfficers ?? 0,
        unfixed: data?.unfixedOfficers ?? 0,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load officers.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, appliedFilters, page, size, sortBy, sortDirection]);

  useEffect(() => {
    fetchOfficers();
  }, [fetchOfficers]);

  const handleSort = (field) => {
    setPage(0);
    if (sortBy === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
  };

  const handleApplyFilters = () => {
    setPage(0);
    setAppliedFilters(draftFilters);
  };

  const handleResetFilters = () => {
    setPage(0);
    setSearchInput('');
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
  };

  const activeFilterChips = [];
  if (appliedFilters.departmentId) {
    const d = departments.find((x) => String(x.deptId) === appliedFilters.departmentId);
    activeFilterChips.push(`Department: ${d?.deptName || appliedFilters.departmentId}`);
  }
  if (appliedFilters.dutyId) {
    const dt = duties.find((x) => String(x.dutyId) === appliedFilters.dutyId);
    activeFilterChips.push(`Duty: ${dt?.title || appliedFilters.dutyId}`);
  }
  if (appliedFilters.officeId) {
    const o = offices.find((x) => String(x.officeId) === appliedFilters.officeId);
    activeFilterChips.push(`Office: ${o?.officeName || appliedFilters.officeId}`);
  }
  if (appliedFilters.roleId) {
    const r = roles.find((x) => String(x.roleId) === appliedFilters.roleId);
    activeFilterChips.push(`Role: ${r?.roleName || appliedFilters.roleId}`);
  }
  if (appliedFilters.shiftId) {
    const s = shifts.find((x) => String(x.shiftId) === appliedFilters.shiftId);
    activeFilterChips.push(`Shift: ${s?.shiftName || appliedFilters.shiftId}`);
  }
  if (appliedFilters.assignmentStatus && appliedFilters.assignmentStatus !== 'ALL') {
    activeFilterChips.push(`Status: ${appliedFilters.assignmentStatus}`);
  }

  const handleSaveOfficer = async (payload) => {
    if (editingOfficer?.userId) {
      await officerService.updateAdminOfficer(editingOfficer.userId, payload);
      toast.success('Officer updated successfully.');
    } else {
      await officerService.createAdminOfficer(payload);
      toast.success('Officer added successfully.');
    }
    setFormOpen(false);
    setEditingOfficer(null);
    await fetchOfficers();
  };

  const handleDeleteConfirm = async () => {
    if (!deletingOfficer?.userId) return;
    setDeleting(true);
    try {
      const res = await officerService.deleteAdminOfficer(deletingOfficer.userId);
      toast.success(res?.message || 'Officer deleted successfully.');
      setDeletingOfficer(null);
      await fetchOfficers();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to delete officer.'));
    } finally {
      setDeleting(false);
    }
  };

  const startItem = totalElements === 0 ? 0 : page * size + 1;
  const endItem = Math.min((page + 1) * size, totalElements);

  return (
    <div className="officers-page">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Officer Management</h1>
          <p className="page-subtitle">
            Manage registered police officers and their duty assignments.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingOfficer(null);
            setFormOpen(true);
          }}
        >
          <UserPlus size={16} />
          Add New Officer
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="officers-stats-grid">
        <div className="officers-stat-card total">
          <div>
            <div className="officers-stat-label">Total Officers</div>
            <div className="officers-stat-value">{stats.total}</div>
          </div>
          <div className="officers-stat-icon">
            <Users size={20} />
          </div>
        </div>
        <div className="officers-stat-card fixed">
          <div>
            <div className="officers-stat-label">Fixed Officers</div>
            <div className="officers-stat-value">{stats.fixed}</div>
          </div>
          <div className="officers-stat-icon">
            <ShieldCheck size={20} />
          </div>
        </div>
        <div className="officers-stat-card unfixed">
          <div>
            <div className="officers-stat-label">Unfixed Officers</div>
            <div className="officers-stat-value">{stats.unfixed}</div>
          </div>
          <div className="officers-stat-icon">
            <UserCheck size={20} />
          </div>
        </div>
      </div>

      {/* Search & Advanced Filters */}
      <div className="officers-toolbar">
        <div className="officers-search-row">
          <div className="ui-search-input-wrap">
            <Search size={16} className="ui-search-icon" />
            <input
              type="text"
              className="form-control ui-search-input"
              placeholder="Search by officer name, batch/badge no, mobile no, or rank..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(0);
              }}
              aria-label="Search officers"
            />
          </div>

          <Button
            variant="secondary"
            onClick={() => setFiltersOpen((prev) => !prev)}
          >
            <Filter size={15} />
            Advanced Filters
            {activeFilterChips.length > 0 && ` (${activeFilterChips.length})`}
            {filtersOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </Button>
        </div>

        {activeFilterChips.length > 0 && (
          <div className="officers-active-chips">
            {activeFilterChips.map((chip) => (
              <span key={chip} className="officers-chip">
                {chip}
              </span>
            ))}
          </div>
        )}

        {filtersOpen && (
          <div className="officers-filter-panel">
            <div className="officers-filter-grid">
              <Select
                label="Department"
                value={draftFilters.departmentId}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, departmentId: e.target.value }))
                }
                options={departments.map((d) => ({ value: String(d.deptId), label: d.deptName }))}
                placeholder="All Departments"
              />
              <Select
                label="Duty"
                value={draftFilters.dutyId}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, dutyId: e.target.value }))
                }
                options={duties.map((d) => ({ value: String(d.dutyId), label: d.title }))}
                placeholder="All Duties"
              />
              <Select
                label="Office"
                value={draftFilters.officeId}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, officeId: e.target.value }))
                }
                options={offices.map((o) => ({ value: String(o.officeId), label: o.officeName }))}
                placeholder="All Offices"
              />
              <Select
                label="Role"
                value={draftFilters.roleId}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, roleId: e.target.value }))
                }
                options={roles.map((r) => ({ value: String(r.roleId), label: r.roleName }))}
                placeholder="All Roles"
              />
              <Select
                label="Shift"
                value={draftFilters.shiftId}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, shiftId: e.target.value }))
                }
                options={shifts.map((s) => ({ value: String(s.shiftId), label: s.shiftName }))}
                placeholder="All Shifts"
              />
              <Select
                label="Duty Assignment Status"
                value={draftFilters.assignmentStatus}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, assignmentStatus: e.target.value }))
                }
                options={[
                  { value: 'ALL', label: 'All Officers' },
                  { value: 'FIXED', label: 'Fixed Officers' },
                  { value: 'UNFIXED', label: 'Unfixed Officers' },
                ]}
                placeholder=""
              />
            </div>

            <div className="officers-filter-actions">
              <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                <RotateCcw size={14} />
                Reset Filters
              </Button>
              <Button size="sm" onClick={handleApplyFilters}>
                Apply Filters
              </Button>
            </div>
          </div>
        )}
      </div>

      <Alert type="error" message={error} />

      {/* Officers Data Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <Loader fullPage text="Loading officers..." />
        ) : officers.length === 0 ? (
          <EmptyState
            title="No officers found"
            description="No registered officers match your current search or filter criteria."
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sr. No.</th>
                    <th>
                      <button type="button" className="officers-sort-btn" onClick={() => handleSort('badgeNo')}>
                        Batch No. <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th>
                      <button type="button" className="officers-sort-btn" onClick={() => handleSort('firstName')}>
                        Officer Name <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th>
                      <button type="button" className="officers-sort-btn" onClick={() => handleSort('rankName')}>
                        Rank <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th>Unit</th>
                    <th>Department</th>
                    <th>Office</th>
                    <th>Zone</th>
                    <th>Mobile No.</th>
                    <th>Duty Status</th>
                    <th>Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {officers.map((officer, idx) => {
                    const isFixed = Boolean(officer.fixedDuty?.dutyId);
                    return (
                      <tr key={officer.userId}>
                        <td>{page * size + idx + 1}</td>
                        <td>{officer.badgeNo || '—'}</td>
                        <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                          {formatFullName(officer)}
                        </td>
                        <td>{officer.rankName || '—'}</td>
                        <td>{officer.unit || '—'}</td>
                        <td>{officer.department?.deptName || '—'}</td>
                        <td>{officer.office?.officeName || '—'}</td>
                        <td>{officer.zone || '—'}</td>
                        <td>{officer.mobileNo || '—'}</td>
                        <td>
                          <StatusBadge
                            status={isFixed ? 'Fixed' : 'Unfixed'}
                            variant={isFixed ? 'info' : 'warning'}
                          />
                        </td>
                        <td>{officer.role?.roleName || '—'}</td>
                        <td>
                          <div className="officers-actions-cell">
                            <button
                              type="button"
                              className="officers-icon-action"
                              title="View Officer"
                              aria-label={`View ${formatFullName(officer)}`}
                              onClick={() => setViewingOfficer(officer)}
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              className="officers-icon-action"
                              title="Edit Officer"
                              aria-label={`Edit ${formatFullName(officer)}`}
                              onClick={() => {
                                setEditingOfficer(officer);
                                setFormOpen(true);
                              }}
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              className="officers-icon-action danger"
                              title="Delete Officer"
                              aria-label={`Delete ${formatFullName(officer)}`}
                              onClick={() => setDeletingOfficer(officer)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="ui-pagination">
              <div>
                Showing <strong>{startItem}</strong>–<strong>{endItem}</strong> of{' '}
                <strong>{totalElements}</strong> officers
              </div>
              <div className="ui-pagination-controls">
                <select
                  className="form-control"
                  style={{ width: 'auto', padding: '5px 8px', fontSize: '12.5px' }}
                  value={size}
                  onChange={(e) => {
                    setSize(Number(e.target.value));
                    setPage(0);
                  }}
                  aria-label="Officers per page"
                >
                  {[10, 25, 50].map((s) => (
                    <option key={s} value={s}>
                      {s} / page
                    </option>
                  ))}
                </select>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={15} />
                </Button>
                <span style={{ fontSize: '12.5px', padding: '0 4px' }}>
                  Page {page + 1} of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight size={15} />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <OfficerFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingOfficer(null);
        }}
        onSubmit={handleSaveOfficer}
        initialOfficer={editingOfficer}
        departments={departments}
        offices={offices}
        roles={roles}
        duties={duties}
        shifts={
          editingOfficer?.fixedDuty?.shift &&
          !activeShifts.some((s) => s.shiftId === editingOfficer.fixedDuty.shift.shiftId)
            ? [...activeShifts, editingOfficer.fixedDuty.shift]
            : activeShifts
        }
      />

      <OfficerViewModal
        isOpen={Boolean(viewingOfficer)}
        onClose={() => setViewingOfficer(null)}
        officer={viewingOfficer}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingOfficer)}
        onClose={() => setDeletingOfficer(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Officer"
        message={
          deletingOfficer
            ? `Are you sure you want to delete ${formatFullName(deletingOfficer)}${
                deletingOfficer.badgeNo ? ` (Batch No: ${deletingOfficer.badgeNo})` : ''
              }? Existing duty and attendance history will be preserved.`
            : ''
        }
        confirmText="Delete Officer"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
