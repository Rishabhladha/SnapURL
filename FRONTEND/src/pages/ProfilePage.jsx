import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from '@tanstack/react-router';
import { CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { updateProfile, changePassword, deleteAccount } from '../api/user.api';
import { login, logout } from '../store/slice/authSlice';
import { queryClient } from '../main';

const StatusBanner = ({ status }) => {
  if (!status?.text) return null;
  const isOk = status.type === 'ok';
  return (
    <div
      role={isOk ? 'status' : 'alert'}
      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] ${
        isOk
          ? 'border-[var(--ok-border)] bg-[var(--ok-soft)] text-[var(--ok)]'
          : 'border-[var(--error-border)] bg-[var(--error-soft)] text-[var(--error)]'
      }`}
    >
      {isOk ? (
        <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
      ) : (
        <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
      )}
      <span>{status.text}</span>
    </div>
  );
};

const ProfilePage = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('profile');

  const [name, setName] = useState(user?.name || '');
  const [profileStatus, setProfileStatus] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [securityStatus, setSecurityStatus] = useState(null);
  const [securityLoading, setSecurityLoading] = useState(false);

  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);

  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setProfileStatus({ type: 'error', text: 'Name must be at least 2 characters.' });
      return;
    }
    setProfileLoading(true);
    setProfileStatus(null);
    try {
      const { user: updatedUser } = await updateProfile(name.trim());
      dispatch(login(updatedUser));
      setProfileStatus({ type: 'ok', text: 'Profile updated successfully.' });
      toast.success('Profile saved');
    } catch (err) {
      setProfileStatus({ type: 'error', text: err.message || 'Failed to update profile.' });
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSecuritySubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setSecurityStatus({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (newPassword.length < 6) {
      setSecurityStatus({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    setSecurityLoading(true);
    setSecurityStatus(null);
    try {
      await changePassword(currentPassword, newPassword);
      setSecurityStatus({ type: 'ok', text: 'Password changed successfully.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated');
    } catch (err) {
      setSecurityStatus({ type: 'error', text: err.message || 'Failed to change password.' });
    } finally {
      setSecurityLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await deleteAccount();
      dispatch(logout());
      queryClient.clear();
      toast.success('Account deleted');
      navigate({ to: '/' });
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete account.');
      setDeleteLoading(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile' },
    { id: 'security', label: 'Password' },
    { id: 'danger', label: 'Delete account', danger: true },
  ];

  const initials = (user?.name || user?.email || 'U').charAt(0).toUpperCase();
  const joinDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-20 pt-9 sm:px-6 sm:pt-11">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
          Account Settings
        </h1>
        <p className="mt-1 text-[13px] text-[var(--text-dim)]">
          Update your profile details, password, or account status.
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Account settings sections"
        className="mb-6 flex overflow-x-auto border-b border-[var(--border)]"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            data-danger={tab.danger ? 'true' : undefined}
            onClick={() => setActiveTab(tab.id)}
            className="snap-tab"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Profile */}
      {activeTab === 'profile' && (
        <div className="flex flex-col gap-5">
          <div className="paper-card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[17px] font-bold text-[#0d0f14]">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold text-[var(--text)]">
                {user?.name || 'User'}
              </p>
              <p className="truncate text-[13px] text-[var(--text-dim)]">{user?.email}</p>
              {joinDate && (
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">Joined {joinDate}</p>
              )}
            </div>
          </div>

          <div className="paper-card p-6">
            <h2 className="text-[15px] font-semibold text-[var(--text)]">Display name</h2>
            <form onSubmit={handleProfileSubmit} className="mt-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="profile-name" className="text-[13px] font-medium text-[var(--text-dim)]">
                  Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  required
                  minLength={2}
                  autoComplete="name"
                  className="field-input"
                />
              </div>

              <StatusBanner status={profileStatus} />

              <div>
                <button
                  type="submit"
                  className="btn-primary text-[13px]"
                  disabled={profileLoading}
                >
                  {profileLoading ? (
                    <>
                      <span className="spinner" aria-hidden="true" />
                      <span>Saving…</span>
                    </>
                  ) : (
                    'Save changes'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password */}
      {activeTab === 'security' && (
        <div className="paper-card p-6">
          <h2 className="text-[15px] font-semibold text-[var(--text)]">Change password</h2>
          <form onSubmit={handleSecuritySubmit} className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="current-password" className="text-[13px] font-medium text-[var(--text-dim)]">
                  Current password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPasswords((s) => !s)}
                  className="inline-flex items-center gap-1 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  {showPasswords ? <EyeOff size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
                  <span>{showPasswords ? 'Hide passwords' : 'Show passwords'}</span>
                </button>
              </div>
              <input
                id="current-password"
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="field-input"
              />
            </div>

            <div className="h-px bg-[var(--border)]" />

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="new-password" className="text-[13px] font-medium text-[var(--text-dim)]">
                  New password
                </label>
                <span className="text-[11px] text-[var(--text-muted)]">At least 6 characters</span>
              </div>
              <input
                id="new-password"
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
                className="field-input"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="confirm-password" className="text-[13px] font-medium text-[var(--text-dim)]">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
                className="field-input"
              />
            </div>

            <StatusBanner status={securityStatus} />

            <div>
              <button
                type="submit"
                className="btn-primary text-[13px]"
                disabled={securityLoading}
              >
                {securityLoading ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    <span>Updating…</span>
                  </>
                ) : (
                  'Update password'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Danger Zone */}
      {activeTab === 'danger' && (
        <div className="paper-card overflow-hidden border-[var(--error-border)]">
          <div className="border-b border-[var(--error-border)] bg-[var(--error-soft)] px-5 py-3">
            <h2 className="text-[14px] font-semibold text-[var(--error)]">Delete account</h2>
          </div>

          <div className="p-6">
            <p className="text-[13px] leading-relaxed text-[var(--text-dim)]">
              This permanently removes your account, short links, and click history. This action cannot be undone.
            </p>

            {deleteError && (
              <div className="mt-4">
                <StatusBanner status={{ type: 'error', text: deleteError }} />
              </div>
            )}

            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="mt-5 rounded-lg border border-[var(--error-border)] bg-[var(--surface)] px-4 py-2 text-[13px] font-medium text-[var(--error)] transition hover:bg-[var(--error-soft)]"
              >
                Delete my account
              </button>
            ) : (
              <div className="mt-5 flex flex-col gap-3">
                <p className="text-[12px] text-[var(--text-dim)]">
                  Type <code className="mono rounded bg-[var(--error-soft)] px-1.5 py-0.5 font-medium text-[var(--error)]">DELETE</code> to confirm.
                </p>

                <label htmlFor="delete-confirm-input" className="visually-hidden">
                  Type DELETE to confirm account deletion
                </label>
                <input
                  id="delete-confirm-input"
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoFocus
                  className="field-input mono border-[var(--error-border)]"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={deleteConfirmText !== 'DELETE' || deleteLoading}
                    className="btn-danger text-[13px]"
                  >
                    {deleteLoading ? 'Deleting…' : 'Confirm deletion'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setDeleteConfirmText('');
                      setDeleteError('');
                    }}
                    className="btn-secondary text-[13px]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
