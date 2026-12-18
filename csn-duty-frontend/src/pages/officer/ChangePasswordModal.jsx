import { useEffect, useState } from 'react';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Input, Modal } from '../../components/common';

export default function ChangePasswordModal({
  isOpen,
  onClose,
  onChangePassword,
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!currentPassword) {
      setError('Current password is required.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('New password must include at least one letter and one number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await onChangePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Change Password"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="officer-change-password-form" loading={submitting}>
            Update Password
          </Button>
        </>
      }
    >
      <form id="officer-change-password-form" onSubmit={handleSubmit} className="profile-modal-form">
        {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

        <Input
          label="Current Password"
          name="currentPassword"
          type="password"
          placeholder="Enter your current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />

        <Input
          label="New Password"
          name="newPassword"
          type="password"
          placeholder="Minimum 8 chars with letters & numbers"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />

        <Input
          label="Confirm New Password"
          name="confirmPassword"
          type="password"
          placeholder="Re-enter your new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
      </form>
    </Modal>
  );
}
