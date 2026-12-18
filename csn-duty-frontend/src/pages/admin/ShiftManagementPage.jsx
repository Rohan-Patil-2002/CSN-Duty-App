import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  Moon,
  PauseCircle,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useShifts } from '../../context/ShiftContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatTime } from '../../utils/formatters';
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  Loader,
  Select,
  StatusBadge,
} from '../../components/common';
import ShiftFormModal from './ShiftFormModal';
import ShiftViewModal from './ShiftViewModal';
import './ShiftManagementPage.css';

export default function ShiftManagementPage() {
  const toast = useToast();
  const {
    shifts,
    loadingShifts,
    shiftsError,
    refreshShifts,
    createShift,
    updateShift,
    deleteShift,
  } = useShifts();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [viewingShift, setViewingShift] = useState(null);
  const [deletingShift, setDeletingShift] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const stats = useMemo(() => {
    const total = shifts.length;
    const active = shifts.filter(
      (s) => String(s?.status || 'ACTIVE').toUpperCase() === 'ACTIVE'
    ).length;
    return {
      total,
      active,
      inactive: total - active,
    };
  }, [shifts]);

  const filteredShifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shifts.filter((shift) => {
      const shiftStatus = String(shift?.status || 'ACTIVE').toUpperCase();
      if (statusFilter !== 'ALL' && shiftStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const name = (shift.shiftName || '').toLowerCase();
      const desc = (shift.description || '').toLowerCase();
      return name.includes(q) || desc.includes(q);
    });
  }, [shifts, search, statusFilter]);

  const handleSaveShift = async (payload) => {
    if (editingShift?.shiftId) {
      await updateShift(editingShift.shiftId, payload);
      toast.success(`Shift "${payload.shiftName}" updated successfully.`);
    } else {
      await createShift(payload);
      toast.success(`Shift "${payload.shiftName}" created successfully.`);
    }
    setFormOpen(false);
    setEditingShift(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingShift?.shiftId) return;
    setDeleting(true);
    try {
      const res = await deleteShift(deletingShift.shiftId);
      if (res?.deactivated) {
        toast.info(res.message || `Shift "${deletingShift.shiftName}" was deactivated.`);
      } else {
        toast.success(res?.message || `Shift "${deletingShift.shiftName}" deleted successfully.`);
      }
      setDeletingShift(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete shift.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="shifts-page">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Shift Management</h1>
          <p className="page-subtitle">
            Create, configure, and manage duty shifts across the police department.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingShift(null);
            setFormOpen(true);
          }}
        >
          <Plus size={16} />
          Create Shift
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="shifts-stats-grid">
        <div className="shifts-stat-card total">
          <div>
            <div className="shifts-stat-label">Total Shifts</div>
            <div className="shifts-stat-value">{stats.total}</div>
          </div>
          <div className="shifts-stat-icon total">
            <Clock size={20} />
          </div>
        </div>

        <div className="shifts-stat-card active">
          <div>
            <div className="shifts-stat-label">Active Shifts</div>
            <div className="shifts-stat-value">{stats.active}</div>
          </div>
          <div className="shifts-stat-icon active">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="shifts-stat-card inactive">
          <div>
            <div className="shifts-stat-label">Inactive Shifts</div>
            <div className="shifts-stat-value">{stats.inactive}</div>
          </div>
          <div className="shifts-stat-icon inactive">
            <PauseCircle size={20} />
          </div>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="shifts-toolbar">
        <div className="ui-search-input-wrap" style={{ flex: 1, minWidth: '240px' }}>
          <Search size={16} className="ui-search-icon" />
          <input
            type="text"
            className="form-control ui-search-input"
            placeholder="Search shifts by name or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search shifts"
          />
        </div>

        <div style={{ minWidth: '170px' }}>
          <Select
            name="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'ACTIVE', label: 'Active Only' },
              { value: 'INACTIVE', label: 'Inactive Only' },
            ]}
            placeholder=""
            aria-label="Filter by shift status"
          />
        </div>
      </div>

      {shiftsError && (
        <Alert
          variant="error"
          message={shiftsError}
          onClose={() => refreshShifts()}
        />
      )}

      {/* Shifts Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        {loadingShifts && shifts.length === 0 ? (
          <Loader fullPage text="Loading shifts..." />
        ) : filteredShifts.length === 0 ? (
          <EmptyState
            title="No shifts found"
            description={
              shifts.length === 0
                ? 'Create your first shift to start scheduling duties.'
                : 'No shifts match your current search or status filter.'
            }
            action={
              shifts.length === 0 ? (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingShift(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus size={14} />
                  Create Shift
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('ALL');
                  }}
                >
                  Clear Filters
                </Button>
              )
            }
          />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '70px' }}>Sr. No.</th>
                  <th>Shift Name</th>
                  <th>Start Time</th>
                  <th>End Time</th>
                  <th>Duration</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredShifts.map((shift, index) => {
                  const status = String(shift?.status || 'ACTIVE').toUpperCase();
                  return (
                    <tr key={shift.shiftId}>
                      <td>{index + 1}</td>
                      <td>
                        <div className="shift-name-cell">
                          <span style={{ fontWeight: 600, color: 'var(--navy-900)' }}>
                            {shift.shiftName}
                          </span>
                          {shift.overnight && (
                            <span className="shift-overnight-tag" title="Crosses midnight">
                              <Moon size={11} /> Overnight
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{formatTime(shift.startTime)}</td>
                      <td>{formatTime(shift.endTime)}</td>
                      <td>
                        <span className="shift-duration-pill">
                          {shift.durationLabel || '—'}
                        </span>
                      </td>
                      <td className="shift-desc-cell">
                        {shift.description || '—'}
                      </td>
                      <td>
                        <StatusBadge
                          status={status}
                          variant={status === 'ACTIVE' ? 'success' : 'neutral'}
                        />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="shift-actions-cell">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setViewingShift(shift)}
                            title="View Shift"
                          >
                            <Eye size={14} />
                            View
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingShift(shift);
                              setFormOpen(true);
                            }}
                            title="Edit Shift"
                          >
                            <Edit3 size={14} />
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setDeletingShift(shift)}
                            title="Delete Shift"
                          >
                            <Trash2 size={14} />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <ShiftFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingShift(null);
        }}
        onSave={handleSaveShift}
        editingShift={editingShift}
      />

      {/* View Modal */}
      <ShiftViewModal
        isOpen={Boolean(viewingShift)}
        onClose={() => setViewingShift(null)}
        shift={viewingShift}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingShift)}
        onClose={() => setDeletingShift(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Shift"
        message={
          deletingShift
            ? `Are you sure you want to delete "${deletingShift.shiftName}"? If this shift is already referenced by duties, assignments, or attendance records, it will be deactivated instead to preserve historical data.`
            : ''
        }
        confirmText="Confirm Delete"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
