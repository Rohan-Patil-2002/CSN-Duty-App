import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, Shield, Smartphone } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import authService from '../../services/authService';
import { extractErrorMessage } from '../../utils/errorHandler';
import { APP_NAME, APP_SUBTITLE, ROLES } from '../../utils/constants';
import { Alert, Button, Input } from '../../components/common';
import PoliceEmblem from '../../components/PoliceEmblem';
import './auth.css';

const MODES = {
  OFFICER: 'officer',
  OTP: 'otp',
  ADMIN: 'admin',
};

export default function LoginPage() {
  const { loginOfficer, loginAdmin, loginWithOtp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState(MODES.OFFICER);
  const [mobileNo, setMobileNo] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [error, setError] = useState('');

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setError('');
    setOtp('');
    setOtpSent(false);
  };

  const redirectAfterLogin = (loggedInUser) => {
    const roleId = Number(loggedInUser?.role?.roleId);
    const roleName = String(loggedInUser?.role?.roleName || '').trim().toLowerCase();
    const isAdmin = roleId === ROLES.ADMIN_ROLE_ID && roleName === 'admin';
    const defaultPath = isAdmin ? '/admin/dashboard' : '/officer/dashboard';
    const fromPath = location.state?.from?.pathname;

    if (fromPath && ((isAdmin && fromPath.startsWith('/admin')) || (!isAdmin && fromPath.startsWith('/officer')))) {
      navigate(fromPath, { replace: true });
      return;
    }
    navigate(defaultPath, { replace: true });
  };

  const handleSendOtp = async () => {
    setError('');
    if (!mobileNo.trim()) {
      setError('Please enter your registered mobile number first.');
      return;
    }

    setSendingOtp(true);
    try {
      const res = await authService.sendOtp(mobileNo.trim());
      if (res?.message === 'User not found') {
        setError('No officer account found with this mobile number.');
        return;
      }
      setOtpSent(true);
      toast.success(res?.message || 'OTP sent successfully.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to send OTP.'));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!mobileNo.trim()) {
      setError('Mobile number is required.');
      return;
    }

    if (mode !== MODES.OTP && !password) {
      setError('Password is required.');
      return;
    }

    if (mode === MODES.OTP && !otp.trim()) {
      setError('Please enter the OTP.');
      return;
    }

    setSubmitting(true);
    try {
      let userData;
      if (mode === MODES.ADMIN) {
        userData = await loginAdmin(mobileNo.trim(), password, ROLES.ADMIN_ROLE_ID);
      } else if (mode === MODES.OTP) {
        userData = await loginWithOtp(mobileNo.trim(), otp.trim());
      } else {
        userData = await loginOfficer(mobileNo.trim(), password);
      }

      toast.success(`Welcome, ${userData.firstName || 'Officer'}.`);
      redirectAfterLogin(userData);
    } catch (err) {
      setError(extractErrorMessage(err, 'Authentication failed. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-emblem-wrap">
            <PoliceEmblem className="w-full h-full" />
          </div>
          <h1 className="auth-title">{APP_NAME}</h1>
          <p className="auth-subtitle">{APP_SUBTITLE}</p>
        </div>

        <div className="auth-body">
          <div className="auth-tabs" role="tablist" aria-label="Login Mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === MODES.OFFICER}
              className={`auth-tab ${mode === MODES.OFFICER ? 'active' : ''}`}
              onClick={() => handleModeChange(MODES.OFFICER)}
            >
              Officer Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === MODES.OTP}
              className={`auth-tab ${mode === MODES.OTP ? 'active' : ''}`}
              onClick={() => handleModeChange(MODES.OTP)}
            >
              OTP Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === MODES.ADMIN}
              className={`auth-tab ${mode === MODES.ADMIN ? 'active' : ''}`}
              onClick={() => handleModeChange(MODES.ADMIN)}
            >
              Admin Login
            </button>
          </div>

          <Alert type="error" message={error} />

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <Input
              label="Mobile Number"
              name="mobileNo"
              type="tel"
              placeholder="Enter registered mobile number"
              value={mobileNo}
              onChange={(e) => setMobileNo(e.target.value)}
              required
              autoComplete="tel"
            />

            {mode !== MODES.OTP ? (
              <Input
                label="Password"
                name="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleSendOtp}
                    loading={sendingOtp}
                  >
                    <Smartphone size={14} />
                    {otpSent ? 'Resend OTP' : 'Send OTP'}
                  </Button>
                </div>
                <Input
                  label="One-Time Password (OTP)"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter 4-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
              </>
            )}

            <Button type="submit" loading={submitting} style={{ width: '100%', marginTop: '4px' }}>
              {mode === MODES.ADMIN ? <Shield size={16} /> : <KeyRound size={16} />}
              {mode === MODES.ADMIN ? 'Sign In as Admin' : 'Sign In'}
            </Button>
          </form>

          <div className="auth-footer">
            New officer?{' '}
            <Link to="/register" className="auth-link">
              Register Officer Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
