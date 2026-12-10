import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, X, Eye, EyeOff } from 'lucide-react';
import { sendForgotPasswordOtp, resetPassword } from '../api/user.api';
import ModalDialog from './ModalDialog';

const ForgotPasswordModal = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setOtp('');
      setNewPassword('');
      setShowPassword(false);
      setStatus(null);
    }
  }, [isOpen]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      await sendForgotPasswordOtp(email.trim());
      setStep(2);
      setStatus({ type: 'ok', text: `Verification code sent to ${email.trim()}.` });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.data?.message || err.message || 'Failed to send verification code.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setStatus({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    setLoading(true);
    setStatus(null);
    try {
      await resetPassword(email.trim(), otp.trim(), newPassword);
      setStep(3);
      setStatus({ type: 'ok', text: 'Your password has been updated.' });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.data?.message || err.message || 'Invalid code or expired OTP.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy="forgot-modal-title" maxWidth="400px">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
        <div>
          <h1 id="forgot-modal-title" className="text-[15px] font-semibold text-[var(--text)]">
            {step === 1 ? 'Reset password' : step === 2 ? 'Enter verification code' : 'Password updated'}
          </h1>
          <p className="text-[11px] text-[var(--text-muted)]">Step {step} of 3</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close reset password dialog"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
        >
          <X size={16} />
        </button>
      </div>

      <div className="p-5">
        <p className="mb-4 text-[13px] leading-relaxed text-[var(--text-dim)]">
          {step === 1 && 'Enter your account email and we will send a 6-digit verification code.'}
          {step === 2 && 'Check your inbox for the 6-digit code and enter a new password.'}
          {step === 3 && 'Your password has been changed. You can now sign in.'}
        </p>

        {status && (
          <div
            role={status.type === 'error' ? 'alert' : 'status'}
            className={`mb-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] ${
              status.type === 'ok'
                ? 'border-[var(--ok-border)] bg-[var(--ok-soft)] text-[var(--ok)]'
                : 'border-[var(--error-border)] bg-[var(--error-soft)] text-[var(--error)]'
            }`}
          >
            {status.type === 'ok' ? (
              <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
            )}
            <span>{status.text}</span>
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="forgot-email" className="text-[13px] font-medium text-[var(--text-dim)]">
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
                required
                autoComplete="email"
                className="field-input"
              />
            </div>
            <button type="submit" className="btn-primary w-full justify-center" disabled={loading}>
              {loading ? 'Sending…' : 'Send code'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="forgot-otp" className="text-[13px] font-medium text-[var(--text-dim)]">
                6-digit code
              </label>
              <input
                id="forgot-otp"
                type="text"
                inputMode="numeric"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                autoFocus
                autoComplete="one-time-code"
                required
                className="field-input mono text-center text-lg tracking-[0.3em]"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="forgot-new-password" className="text-[13px] font-medium text-[var(--text-dim)]">
                  New password
                </label>
                <span className="text-[11px] text-[var(--text-muted)]">Min 6 characters</span>
              </div>
              <div className="relative">
                <input
                  id="forgot-new-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="New password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={6}
                  autoComplete="new-password"
                  required
                  className="field-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  {showPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn-primary w-full justify-center" disabled={loading}>
              {loading ? 'Updating…' : 'Reset password'}
            </button>
          </form>
        )}

        {step === 3 && (
          <button type="button" onClick={onClose} className="btn-primary w-full justify-center">
            Back to sign in
          </button>
        )}
      </div>
    </ModalDialog>
  );
};

export default ForgotPasswordModal;
