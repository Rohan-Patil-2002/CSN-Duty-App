import { useEffect, useState } from 'react';
import { extractErrorMessage } from '../../utils/errorHandler';
import { getTodayISO } from '../../utils/formatters';
import { Alert, Button, Input, Modal, Select } from '../../components/common';

function toDateTimeLocalValue(isoStr) {
  if (!isoStr) return '';
  // LocalDateTime comes as "YYYY-MM-DDTHH:mm:ss" -> slice to "YYYY-MM-DDTHH:mm"
  return String(isoStr).slice(0, 16);
}

export default function NoticeFormModal({
  isOpen,
  onClose,
  onSave,
  editingNotice = null,
}) {
  const isEdit = Boolean(editingNotice?.id);

  const [form, setForm] = useState({
    title: '',
    description: '',
    noticeDate: getTodayISO(),
    publishDate: '',
    status: 'PUBLISHED',
    priority: 'NORMAL',
    targetZone: 'ALL',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingNotice) {
      setForm({
        title: editingNotice.title || editingNotice.subject || '',
        description: editingNotice.description || '',
        noticeDate: editingNotice.noticeDate || getTodayISO(),
        publishDate: toDateTimeLocalValue(editingNotice.publishDate),
        status: editingNotice.status || 'PUBLISHED',
        priority: editingNotice.priority || 'NORMAL',
        targetZone: editingNotice.targetZone || 'ALL',
      });
    } else {
      setForm({
        title: '',
        description: '',
        noticeDate: getTodayISO(),
        publishDate: '',
        status: 'PUBLISHED',
        priority: 'NORMAL',
        targetZone: 'ALL',
      });
    }
  }, [isOpen, editingNotice]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const title = form.title.trim();
    const description = form.description.trim();

    if (!title) {
      setError('Notice Title is required.');
      return;
    }
    if (title.length > 150) {
      setError('Notice Title must not exceed 150 characters.');
      return;
    }
    if (!description) {
      setError('Notice Description is required.');
      return;
    }

    const payload = {
      title,
      subject: title,
      description,
      noticeDate: form.noticeDate || getTodayISO(),
      publishDate: form.publishDate ? `${form.publishDate}:00`.slice(0, 19) : null,
      status: form.status || 'PUBLISHED',
      priority: form.priority || 'NORMAL',
      targetZone: form.targetZone.trim() || 'ALL',
      noticeType: 'ANNOUNCEMENT',
    };

    setSubmitting(true);
    try {
      await onSave(payload);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save notice.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Notice' : 'Create Notice'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="notice-crud-form" loading={submitting}>
            {isEdit ? 'Save Changes' : form.status === 'DRAFT' ? 'Save Draft' : 'Publish Notice'}
          </Button>
        </>
      }
    >
      <form id="notice-crud-form" onSubmit={handleSubmit} className="notice-form">
        {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

        <div>
          <Input
            label="Notice Title"
            name="title"
            placeholder="Enter clear, concise notice title"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            maxLength={150}
            required
          />
          <div className="notice-char-count">{form.title.length} / 150 characters</div>
        </div>

        <div className="form-group">
          <label htmlFor="notice-content" className="form-label">
            Notice Description / Content <span style={{ color: 'var(--danger-700)' }}>*</span>
          </label>
          <textarea
            id="notice-content"
            rows={6}
            className="form-control"
            placeholder="Write complete notice instructions or circular details..."
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            required
          />
          <div className="notice-char-count">{form.description.length} characters</div>
        </div>

        <div className="notice-form-grid">
          <Input
            label="Notice Date"
            name="noticeDate"
            type="date"
            value={form.noticeDate}
            onChange={(e) => setForm((p) => ({ ...p, noticeDate: e.target.value }))}
          />
          <Input
            label="Publish Date & Time (Optional)"
            name="publishDate"
            type="datetime-local"
            value={form.publishDate}
            onChange={(e) => setForm((p) => ({ ...p, publishDate: e.target.value }))}
          />
          <Select
            label="Publication Status"
            name="status"
            value={form.status}
            onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            options={[
              { value: 'PUBLISHED', label: 'Published' },
              { value: 'DRAFT', label: 'Draft' },
              { value: 'ARCHIVED', label: 'Archived' },
            ]}
            placeholder=""
          />
          <Select
            label="Priority"
            name="priority"
            value={form.priority}
            onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
            options={[
              { value: 'NORMAL', label: 'Normal' },
              { value: 'HIGH', label: 'High' },
              { value: 'URGENT', label: 'Urgent' },
            ]}
            placeholder=""
          />
        </div>

        <Input
          label="Target Zone"
          name="targetZone"
          placeholder="ALL or specific Zone"
          value={form.targetZone}
          onChange={(e) => setForm((p) => ({ ...p, targetZone: e.target.value }))}
        />
      </form>
    </Modal>
  );
}
