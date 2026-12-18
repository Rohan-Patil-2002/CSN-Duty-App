import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import './common.css';

const ICONS = {
  error: AlertCircle,
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
};

export default function Alert({ type = 'info', message, children, onClose, className = '' }) {
  if (!message && !children) return null;
  const Icon = ICONS[type] || Info;

  return (
    <div className={`ui-alert ui-alert-${type} ${className}`.trim()} role="alert">
      <Icon size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
      <div style={{ flex: 1 }}>{children || message}</div>
      {onClose && (
        <button
          type="button"
          className="ui-modal-close"
          onClick={onClose}
          aria-label="Dismiss alert"
          style={{ marginLeft: 'auto', flexShrink: 0 }}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
