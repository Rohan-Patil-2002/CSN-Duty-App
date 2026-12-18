import { Inbox } from 'lucide-react';
import './common.css';

export default function EmptyState({
  title = 'No records found',
  description = 'There are no items matching your current criteria.',
  icon: Icon = Inbox,
  action = null,
}) {
  return (
    <div className="ui-empty-state">
      <div className="ui-empty-icon">
        <Icon size={22} />
      </div>
      <h3 className="ui-empty-title">{title}</h3>
      <p className="ui-empty-desc">{description}</p>
      {action && <div style={{ marginTop: '14px' }}>{action}</div>}
    </div>
  );
}
