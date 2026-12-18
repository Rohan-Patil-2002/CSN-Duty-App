import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/common';

export default function UnauthorizedPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();

  const handleGoHome = () => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }
    navigate(isAdmin ? '/admin/dashboard' : '/officer/dashboard', { replace: true });
  };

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
            backgroundColor: 'var(--danger-100)',
            color: 'var(--danger-700)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
          }}
        >
          <ShieldAlert size={28} />
        </div>
        <h1 className="page-title" style={{ marginBottom: '8px' }}>
          Access Denied (403)
        </h1>
        <p className="page-subtitle" style={{ marginBottom: '24px' }}>
          You do not have permission to access this portal or resource.
        </p>
        <Button onClick={handleGoHome}>Return to Authorized Portal</Button>
      </div>
    </div>
  );
}
