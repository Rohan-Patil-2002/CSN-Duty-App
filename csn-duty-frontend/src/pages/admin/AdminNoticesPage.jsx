import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Bell,
  CheckCircle2,
  Edit3,
  Eye,
  FileEdit,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import noticeService from '../../services/noticeService';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate } from '../../utils/formatters';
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
import NoticeFormModal from './NoticeFormModal';
import NoticeViewModal from './NoticeViewModal';
import './AdminNoticesPage.css';

function getStatusVariant(status) {
  switch ((status || '').toUpperCase()) {
    case 'PUBLISHED':
      return 'success';
    case 'DRAFT':
      return 'warning';
    case 'ARCHIVED':
      return 'neutral';
    default:
      return 'info';
  }
}

export default function AdminNoticesPage() {
  const toast = useToast();

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search, Filters & Sort
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [viewingNotice, setViewingNotice] = useState(null);
  const [deletingNotice, setDeletingNotice] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchNotices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await noticeService.getAdminNotices({
        search: debouncedSearch.trim(),
        status: statusFilter,
        date: dateFilter || undefined,
        sort: sortOrder,
      });
      setNotices(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load notices.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, dateFilter, sortOrder]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  // Listen for quick-announcement updates from AdminLayout topbar bell
  useEffect(() => {
    const onUpdated = () => fetchNotices();
    window.addEventListener('csn:notices-updated', onUpdated);
    return () => window.removeEventListener('csn:notices-updated', onUpdated);
  }, [fetchNotices]);

  const stats = useMemo(() => {
    const total = notices.length;
    const published = notices.filter((n) => (n.status || '').toUpperCase() === 'PUBLISHED').length;
    const draft = notices.filter((n) => (n.status || '').toUpperCase() === 'DRAFT').length;
    const archived = notices.filter((n) => (n.status || '').toUpperCase() === 'ARCHIVED').length;
    return { total, published, draft, archived };
  }, [notices]);

  const handleSaveNotice = async (payload) => {
    if (editingNotice?.id) {
      await noticeService.updateNotice(editingNotice.id, payload);
      toast.success('Notice updated successfully.');
    } else {
      await noticeService.createNotice(payload);
      toast.success(
        payload.status === 'DRAFT'
          ? 'Notice saved as draft.'
          : 'Notice published successfully.'
      );
    }
    setFormOpen(false);
    setEditingNotice(null);
    await fetchNotices();
  };

  const handleDeleteConfirm = async () => {
    if (!deletingNotice?.id) return;
    setDeleting(true);
    try {
      const res = await noticeService.deleteNotice(deletingNotice.id);
      toast.success(res?.message || 'Notice deleted successfully.');
      setDeletingNotice(null);
      await fetchNotices();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete notice.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setStatusFilter('ALL');
    setDateFilter('');
    setSortOrder('newest');
  };

  return (
    <div className="admin-notices-page">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Notice Management</h1>
          <p className="page-subtitle">
            Create, publish, schedule, and manage official notices for police officers.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingNotice(null);
            setFormOpen(true);
          }}
        >
          <Plus size={16} />
          Create Notice
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="notices-stats-grid">
        <div className="notices-stat-card total">
          <div>
            <div className="notices-stat-label">Total Notices</div>
            <div className="notices-stat-value">{stats.total}</div>
          </div>
          <div className="notices-stat-icon total">
            <Bell size={20} />
          </div>
        </div>
        <div className="notices-stat-card published">
          <div>
            <div className="notices-stat-label">Published</div>
            <div className="notices-stat-value">{stats.published}</div>
          </div>
          <div className="notices-stat-icon published">
            <CheckCircle2 size={20} />
          </div>
        </div>
        <div className="notices-stat-card draft">
          <div>
            <div className="notices-stat-label">Drafts</div>
            <div className="notices-stat-value">{stats.draft}</div>
          </div>
          <div className="notices-stat-icon draft">
            <FileEdit size={20} />
          </div>
        </div>
        <div className="notices-stat-card archived">
          <div>
            <div className="notices-stat-label">Archived</div>
            <div className="notices-stat-value">{stats.archived}</div>
          </div>
          <div className="notices-stat-icon archived">
            <Archive size={20} />
          </div>
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="notices-toolbar">
        <div className="ui-search-input-wrap notices-search-wrap">
          <Search size={16} className="ui-search-icon" />
          <input
            type="text"
            className="form-control ui-search-input"
            placeholder="Search by notice title or content..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search notices"
          />
        </div>

        <Select
          name="statusFilter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'ALL', label: 'All Statuses' },
            { value: 'PUBLISHED', label: 'Published' },
            { value: 'DRAFT', label: 'Draft' },
            { value: 'ARCHIVED', label: 'Archived' },
          ]}
          placeholder=""
          aria-label="Filter by publication status"
        />

        <input
          type="date"
          className="form-control"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by notice date"
        />

        <Select
          name="sortOrder"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          options={[
            { value: 'newest', label: 'Newest First' },
            { value: 'oldest', label: 'Oldest First' },
          ]}
          placeholder=""
          aria-label="Sort notices"
        />

        <Button variant="secondary" size="sm" onClick={handleResetFilters}>
          <RotateCcw size={14} />
          Reset
        </Button>
      </div>

      {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

      {/* Notices Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <Loader fullPage text="Loading notices..." />
        ) : notices.length === 0 ? (
          <EmptyState
            title="No notices found"
            description="Create a new notice or adjust your search and filter criteria."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditingNotice(null);
                  setFormOpen(true);
                }}
              >
                <Plus size={14} />
                Create Notice
              </Button>
            }
          />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '68px' }}>Sr. No.</th>
                  <th>Notice Title</th>
                  <th>Notice Description</th>
                  <th>Notice Date</th>
                  <th>Published Date</th>
                  <th>Created By</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {notices.map((notice, idx) => {
                  const title = notice.title || notice.subject || '—';
                  const status = (notice.status || 'PUBLISHED').toUpperCase();
                  return (
                    <tr key={notice.id}>
                      <td>{idx + 1}</td>
                      <td>
                        <div className="notice-title-cell">{title}</div>
                      </td>
                      <td>
                        <div className="notice-desc-preview">{notice.description || '—'}</div>
                      </td>
                      <td>{formatDate(notice.noticeDate || notice.createdAt)}</td>
                      <td>
                        {status === 'DRAFT'
                          ? 'Not Published'
                          : formatDate(notice.publishDate || notice.createdAt)}
                      </td>
                      <td>{notice.createdBy || 'Admin'}</td>
                      <td>
                        <StatusBadge status={status} variant={getStatusVariant(status)} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="notice-actions-cell">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setViewingNotice(notice)}
                          >
                            <Eye size={14} />
                            View
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingNotice(notice);
                              setFormOpen(true);
                            }}
                          >
                            <Edit3 size={14} />
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setDeletingNotice(notice)}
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
      <NoticeFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingNotice(null);
        }}
        onSave={handleSaveNotice}
        editingNotice={editingNotice}
      />

      {/* View Modal */}
      <NoticeViewModal
        isOpen={Boolean(viewingNotice)}
        onClose={() => setViewingNotice(null)}
        notice={viewingNotice}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingNotice)}
        onClose={() => setDeletingNotice(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Notice"
        message={
          deletingNotice
            ? `Are you sure you want to permanently delete "${deletingNotice.title || deletingNotice.subject}"? It will also be removed from the Officer portal.`
            : ''
        }
        confirmText="Delete Notice"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
