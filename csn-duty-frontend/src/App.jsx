import { useEffect } from 'react';
import { BrowserRouter, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ShiftProvider } from './context/ShiftContext';
import { ToastProvider, useToast } from './context/ToastContext';
import AppRoutes from './routes/AppRoutes';

function GlobalAuthEventListener() {
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    const onUnauthorized = () => {
      toast.error('Session expired or unauthorized. Please sign in again.');
      navigate('/login', { replace: true });
    };
    const onForbidden = () => {
      toast.error('You do not have permission to perform that action.');
      navigate('/unauthorized', { replace: true });
    };

    window.addEventListener('csn:unauthorized', onUnauthorized);
    window.addEventListener('csn:forbidden', onForbidden);
    return () => {
      window.removeEventListener('csn:unauthorized', onUnauthorized);
      window.removeEventListener('csn:forbidden', onForbidden);
    };
  }, [navigate, toast]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <ShiftProvider>
            <GlobalAuthEventListener />
            <AppRoutes />
          </ShiftProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
