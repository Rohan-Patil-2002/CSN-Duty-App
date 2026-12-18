import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import authService from '../../services/authService';
import masterDataService from '../../services/masterDataService';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/errorHandler';
import { APP_NAME, GENDERS, RANKS } from '../../utils/constants';
import { Alert, Button, Input, Select } from '../../components/common';
import PoliceEmblem from '../../components/PoliceEmblem';
import './auth.css';

const INITIAL_FORM = {
  firstName: '',
  middleName: '',
  lastName: '',
  badgeNo: '',
  rankName: '',
  unit: '',
  deptId: '',
  zone: '',
  gender: '',
  mobileNo: '',
  email: '',
  password: '',
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(INITIAL_FORM);
  const [departments, setDepartments] = useState([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDepartments() {
      try {
        const list = await masterDataService.getAllDepartments();
        if (active && Array.isArray(list)) {
          setDepartments(
            list.map((d) => ({ value: d.deptId, label: d.deptName }))
          );
        }
      } catch (err) {
        if (active) {
          setError(extractErrorMessage(err, 'Unable to load departments.'));
        }
      } finally {
        if (active) setLoadingDepts(false);
      }
    }
    loadDepartments();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.firstName.trim() || !form.lastName.trim() || !form.mobileNo.trim() || !form.password) {
      setError('First name, last name, mobile number, and password are required.');
      return;
    }

    if (!form.deptId) {
      setError('Please select a department.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        deptId: Number(form.deptId),
      };
      const res = await authService.register(payload);
      const msg = res?.message || '';
      if (msg.toLowerCase().startsWith('error:')) {
        setError(msg);
        return;
      }
      toast.success(msg || 'Registered successfully. You may now sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-header">
          <div className="auth-emblem-wrap">
            <PoliceEmblem className="w-full h-full" />
          </div>
          <h1 className="auth-title">{APP_NAME} — Officer Registration</h1>
          <p className="auth-subtitle">Create a new police officer account</p>
        </div>

        <div className="auth-body">
          <Alert type="error" message={error} />

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-grid">
              <Input
                label="First Name"
                name="firstName"
                value={form.firstName}
                onChange={handleChange}
                required
              />
              <Input
                label="Middle Name"
                name="middleName"
                value={form.middleName}
                onChange={handleChange}
              />
              <Input
                label="Last Name"
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                required
              />
              <Input
                label="Badge Number"
                name="badgeNo"
                value={form.badgeNo}
                onChange={handleChange}
              />
              <Select
                label="Rank"
                name="rankName"
                value={form.rankName}
                onChange={handleChange}
                options={RANKS}
                placeholder="Select rank"
              />
              <Select
                label="Department"
                name="deptId"
                value={form.deptId}
                onChange={handleChange}
                options={departments}
                placeholder={loadingDepts ? 'Loading departments...' : 'Select department'}
                disabled={loadingDepts}
                required
              />
              <Input
                label="Unit"
                name="unit"
                value={form.unit}
                onChange={handleChange}
              />
              <Input
                label="Zone"
                name="zone"
                value={form.zone}
                onChange={handleChange}
              />
              <Select
                label="Gender"
                name="gender"
                value={form.gender}
                onChange={handleChange}
                options={GENDERS}
                placeholder="Select gender"
              />
              <Input
                label="Mobile Number"
                name="mobileNo"
                type="tel"
                value={form.mobileNo}
                onChange={handleChange}
                required
              />
              <Input
                label="Email Address"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
              />
              <Input
                label="Password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <Button type="submit" loading={submitting} style={{ width: '100%', marginTop: '6px' }}>
              <UserPlus size={16} />
              Register Officer
            </Button>
          </form>

          <div className="auth-footer">
            Already registered?{' '}
            <Link to="/login" className="auth-link">
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
