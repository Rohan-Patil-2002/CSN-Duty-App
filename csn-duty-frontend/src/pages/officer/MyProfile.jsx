import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Edit3,
  KeyRound,
  Mail,
  Phone,
  Shield,
  User,
} from 'lucide-react';
import officerProfileService from '../../services/officerProfileService';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Loader, StatusBadge } from '../../components/common';
import ProfileEditModal from './ProfileEditModal';
import ChangePasswordModal from './ChangePasswordModal';
import './MyProfile.css';

export default function MyProfile() {
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await officerProfileService.getProfile();
      setProfile(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your profile.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (payload) => {
    const updated = await officerProfileService.updateProfile(payload);
    setProfile(updated);
    setEditModalOpen(false);
    toast.success('Contact details updated successfully.');
  };

  const handleChangePassword = async (payload) => {
    const res = await officerProfileService.changePassword(payload);
    setPasswordModalOpen(false);
    toast.success(res?.message || 'Password changed successfully.');
  };

  if (loading && !profile) {
    return (
      <div className="card">
        <Loader fullPage text="Loading your profile..." />
      </div>
    );
  }

  return (
    <div className="my-profile-page">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">
            View your official service details, update contact information, and manage your password.
          </p>
        </div>

        <div className="profile-header-actions">
          <Button variant="secondary" onClick={() => setPasswordModalOpen(true)}>
            <KeyRound size={15} />
            Change Password
          </Button>
          <Button onClick={() => setEditModalOpen(true)}>
            <Edit3 size={15} />
            Edit Profile
          </Button>
        </div>
      </div>

      {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

      {profile && (
        <>
          {/* Identity Hero Card */}
          <div className="profile-hero-card">
            <div className="profile-avatar-circle">
              <User size={30} />
            </div>
            <div className="profile-hero-info">
              <div className="profile-hero-top">
                <h2 className="profile-hero-name">{profile.fullName}</h2>
                <StatusBadge
                  status={profile.status || 'ACTIVE'}
                  variant={(profile.status || '').toUpperCase() === 'ACTIVE' ? 'success' : 'neutral'}
                />
              </div>
              <div className="profile-hero-meta">
                <span>{profile.rankName || 'Officer'}</span>
                <span>•</span>
                <span>Batch No: <strong>{profile.badgeNo || '—'}</strong></span>
                {profile.departmentName && (
                  <>
                    <span>•</span>
                    <span>{profile.departmentName}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="profile-sections-grid">
            {/* Personal Information */}
            <section className="card profile-section-card">
              <div className="profile-section-head">
                <h3 className="profile-section-title">
                  <User size={16} /> Personal Information
                </h3>
              </div>
              <div className="profile-kv-grid">
                <div className="profile-kv">
                  <span className="profile-kv-label">Full Name</span>
                  <strong className="profile-kv-val">{profile.fullName || '—'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">Batch Number</span>
                  <strong className="profile-kv-val">{profile.badgeNo || '—'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">Rank</span>
                  <strong className="profile-kv-val">{profile.rankName || '—'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">Role</span>
                  <strong className="profile-kv-val">{profile.roleName || 'Officer'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">Gender</span>
                  <strong className="profile-kv-val">{profile.gender || '—'}</strong>
                </div>
              </div>
            </section>

            {/* Contact Information */}
            <section className="card profile-section-card">
              <div className="profile-section-head">
                <h3 className="profile-section-title">
                  <Phone size={16} /> Contact Information
                </h3>
                <Button variant="secondary" size="sm" onClick={() => setEditModalOpen(true)}>
                  <Edit3 size={13} />
                  Edit
                </Button>
              </div>
              <div className="profile-kv-grid">
                <div className="profile-kv">
                  <span className="profile-kv-label">
                    <Phone size={12} /> Mobile Number
                  </span>
                  <strong className="profile-kv-val">{profile.mobileNo || '—'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">
                    <Mail size={12} /> Email Address
                  </span>
                  <strong className="profile-kv-val">{profile.email || '—'}</strong>
                </div>
              </div>
            </section>

            {/* Professional Information */}
            <section className="card profile-section-card">
              <div className="profile-section-head">
                <h3 className="profile-section-title">
                  <Briefcase size={16} /> Professional Information
                </h3>
              </div>
              <div className="profile-kv-grid">
                <div className="profile-kv">
                  <span className="profile-kv-label">Department</span>
                  <strong className="profile-kv-val">{profile.departmentName || '—'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">Unit</span>
                  <strong className="profile-kv-val">{profile.unit || '—'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">Office</span>
                  <strong className="profile-kv-val">{profile.officeName || '—'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">Zone</span>
                  <strong className="profile-kv-val">{profile.zone || '—'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">Assigned Fixed Duty</span>
                  <strong className="profile-kv-val">{profile.fixedDutyTitle || 'Rotation / Unfixed'}</strong>
                </div>
                <div className="profile-kv">
                  <span className="profile-kv-label">Account Status</span>
                  <strong className="profile-kv-val">{profile.status || 'ACTIVE'}</strong>
                </div>
              </div>
            </section>

            {/* Security & Password Section */}
            <section className="card profile-section-card">
              <div className="profile-section-head">
                <h3 className="profile-section-title">
                  <Shield size={16} /> Account Security
                </h3>
              </div>
              <p className="profile-security-text">
                Keep your account secure by using a strong password with at least 8 characters including letters and numbers. Your current password is required to make changes.
              </p>
              <div>
                <Button variant="secondary" onClick={() => setPasswordModalOpen(true)}>
                  <KeyRound size={15} />
                  Change Password
                </Button>
              </div>
            </section>
          </div>
        </>
      )}

      <ProfileEditModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        profile={profile}
        onSave={handleSaveProfile}
      />

      <ChangePasswordModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        onChangePassword={handleChangePassword}
      />
    </div>
  );
}
