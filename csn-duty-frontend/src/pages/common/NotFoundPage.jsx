import { useNavigate } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { Button } from '../../components/common';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div className="card" style={{ maxWidth: '460px', width: '100%', padding: '32px', textAlign: 'center' }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            backgroundColor: 'var(--navy-100)',
            color: 'var(--navy-900)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
          }}
        >
          <FileQuestion size={28} />
        </div>
        <h1 className="page-title" style={{ marginBottom: '8px' }}>
          Page Not Found (404)
        </h1>
        <p className="page-subtitle" style={{ marginBottom: '24px' }}>
          The requested page does not exist or has been moved.
        </p>
        <Button onClick={() => navigate('/', { replace: true })}>Go to Home</Button>
      </div>
    </div>
  );
}
