import { useEffect, useState } from 'react';
import { extractErrorMessage } from '../../utils/errorHandler';
import { Alert, Button, Input, Modal } from '../../components/common';

const MOBILE_REGEX = /^(?:\+91[\s-]?)?[6-9]\d{9}$/;
const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export default function ProfileEditModal({
  isOpen,
  onClose,
  profile,
  onSave,
}) {
  const [mobileNo, setMobileNo] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setMobileNo(profile?.mobileNo || '');
    setEmail(profile?.email || '');
  }, [isOpen, profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedMobile = mobileNo.trim();
    const trimmedEmail = email.trim();

    if (!MOBILE_REGEX.test(trimmedMobile)) {
      setError('Enter a valid 10-digit Indian mobile number (optional +91 prefix).');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({ mobileNo: trimmedMobile, email: trimmedEmail });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update contact details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Contact Details"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="officer-profile-edit-form" loading={submitting}>
            Save Changes
          </Button>
        </>
      }
    >
      <form id="officer-profile-edit-form" onSubmit={handleSubmit} className="profile-modal-form">
        {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

        <div className="profile-readonly-note">
          Only your <strong>Mobile Number</strong> and <strong>Email Address</strong> can be updated here. Official details (Name, Batch No, Rank, Department, Office) are managed by Admin.
        </div>

        <Input
          label="Mobile Number"
          name="mobileNo"
          placeholder="10-digit mobile number (or +91...)"
          value={mobileNo}
          onChange={(e) => setMobileNo(e.target.value)}
          required
        />

        <Input
          label="Email Address"
          name="email"
          type="email"
          placeholder="Enter your official or personal email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </form>
    </Modal>
  );
}
