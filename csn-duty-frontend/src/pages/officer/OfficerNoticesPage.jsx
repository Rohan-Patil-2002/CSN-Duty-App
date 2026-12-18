import { useCallback, useEffect, useState } from 'react';
import { Bell, Calendar, Clock, Eye, RefreshCw, Search } from 'lucide-react';
import noticeService from '../../services/noticeService';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate } from '../../utils/formatters';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, EmptyState, Loader, StatusBadge } from '../../components/common';
import NoticeViewModal from '../admin/NoticeViewModal';
import './OfficerNoticesPage.css';

function isRecentlyPublished(publishDateStr, createdAtStr) {
  const ref = publishDateStr || createdAtStr;
  if (!ref) return false;
  const publishedMs = new Date(ref).getTime();
  if (Number.isNaN(publishedMs)) return false;
  const diffHours = (Date.now() - publishedMs) / (1000 * 60 * 60);
  return diffHours >= 0 && diffHours <= 48;
}

export default function OfficerNoticesPage() {
  const { user } = useAuth();

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [selectedNotice, setSelectedNotice] = useState(null);

  const loadNotices = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const data = await noticeService.getPublishedNotices({
          zone: user?.zone || 'ALL',
          search: debouncedSearch.trim(),
        });
        setNotices(data);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load published notices.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user?.zone, debouncedSearch]
  );

  useEffect(() => {
    loadNotices(false);
  }, [loadNotices]);

  // Refresh when tab/window regains focus or notices are updated
  useEffect(() => {
    const onFocus = () => loadNotices(true);
    const onNoticesUpdated = () => loadNotices(true);
    window.addEventListener('focus', onFocus);
    window.addEventListener('csn:notices-updated', onNoticesUpdated);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('csn:notices-updated', onNoticesUpdated);
    };
  }, [loadNotices]);

  return (
    <div className="officer-notices-page">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Official Notices</h1>
          <p className="page-subtitle">
            View published circulars, duty instructions, and announcements from Command HQ.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => loadNotices(true)}
          loading={refreshing}
        >
          <RefreshCw size={14} />
          Refresh
        </Button>
      </div>

      {/* Search Bar */}
      <div className="officer-notices-toolbar">
        <div className="ui-search-input-wrap" style={{ flex: 1 }}>
          <Search size={16} className="ui-search-icon" />
          <input
            type="text"
            className="form-control ui-search-input"
            placeholder="Search notices by title or keyword..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search published notices"
          />
        </div>
      </div>

      {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

      {loading ? (
        <div className="card">
          <Loader fullPage text="Loading published notices..." />
        </div>
      ) : notices.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bell}
            title="No published notices"
            description={
              searchInput.trim()
                ? 'No published notices match your search.'
                : 'There are no active notices published for your zone right now.'
            }
          />
        </div>
      ) : (
        <div className="officer-notices-grid">
          {notices.map((notice) => {
            const title = notice.title || notice.subject || 'Notice';
            const priority = (notice.priority || 'NORMAL').toUpperCase();
            const isNew = isRecentlyPublished(notice.publishDate, notice.createdAt);

            return (
              <article key={notice.id} className="officer-notice-card">
                <div className="officer-notice-card-head">
                  <span className="officer-notice-kicker">NOTICE</span>
                  <div className="officer-notice-badges">
                    {isNew && <span className="officer-new-badge">NEW</span>}
                    {(priority === 'HIGH' || priority === 'URGENT') && (
                      <StatusBadge status={priority} variant="danger" />
                    )}
                  </div>
                </div>

                <h2 className="officer-notice-title">{title}</h2>

                <p className="officer-notice-excerpt">{notice.description}</p>

                <div className="officer-notice-dates">
                  <span>
                    <Calendar size={13} />
                    Notice Date: <strong>{formatDate(notice.noticeDate || notice.createdAt)}</strong>
                  </span>
                  <span>
                    <Clock size={13} />
                    Published: <strong>{formatDate(notice.publishDate || notice.createdAt)}</strong>
                  </span>
                </div>

                <div className="officer-notice-card-footer">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedNotice(notice)}
                  >
                    <Eye size={14} />
                    View Details
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <NoticeViewModal
        isOpen={Boolean(selectedNotice)}
        onClose={() => setSelectedNotice(null)}
        notice={selectedNotice}
        isOfficerView
      />
    </div>
  );
}
