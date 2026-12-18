import { Construction } from 'lucide-react';
import { EmptyState } from '../../components/common';

export default function PhasePlaceholderPage({ title, phase }) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">Scheduled for implementation in {phase}</p>
        </div>
      </div>

      <div className="card">
        <EmptyState
          icon={Construction}
          title={`${title} (${phase})`}
          description="Routing, layout, and role protection are active. This module will be implemented in the next phase."
        />
      </div>
    </div>
  );
}
