import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from '@tanstack/react-router';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { registerUser } from '../api/user.api';
import { login } from '../store/slice/authSlice';

const RegisterForm = ({ onSwitch }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      setError('Complete all fields to continue.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await registerUser(name.trim(), password, email.trim());
      dispatch(login(data.user));
      toast.success('Account created');
      navigate({ to: '/dashboard' });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[var(--error-border)] bg-[var(--error-soft)] px-3 py-2 text-[13px] text-[var(--error)]"
        >
          <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="field-group flex flex-col gap-1.5">
        <label htmlFor="register-name" className="text-[13px] font-medium text-[var(--text-dim)]">
          Name
        </label>
        <input
          id="register-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          required
          minLength={2}
          autoComplete="name"
          className="field-input"
        />
        <span className="field-error-msg">
          <AlertCircle size={12} aria-hidden="true" />
          <span>Enter at least 2 characters.</span>
        </span>
      </div>

      <div className="field-group flex flex-col gap-1.5">
        <label htmlFor="register-email" className="text-[13px] font-medium text-[var(--text-dim)]">
          Email
        </label>
        <input
          id="register-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          autoComplete="email"
          className="field-input"
        />
        <span className="field-error-msg">
          <AlertCircle size={12} aria-hidden="true" />
          <span>Enter a valid email address.</span>
        </span>
      </div>

      <div className="field-group flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="register-password" className="text-[13px] font-medium text-[var(--text-dim)]">
            Password
          </label>
          <span className="text-[11px] text-[var(--text-muted)]">At least 6 characters</span>
        </div>
        <div className="relative">
          <input
            id="register-password"
            type={show ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
            minLength={6}
            autoComplete="new-password"
            className="field-input pr-10"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            {show ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
          </button>
        </div>
        <span className="field-error-msg">
          <AlertCircle size={12} aria-hidden="true" />
          <span>Password must be at least 6 characters.</span>
        </span>
      </div>

      <button
        type="submit"
        className="btn-primary mt-1 w-full justify-center py-2.5 text-[14px]"
        disabled={loading}
      >
        {loading ? (
          <>
            <span className="spinner" aria-hidden="true" />
            <span>Creating account…</span>
          </>
        ) : (
          'Create account'
        )}
      </button>

      <p className="pt-1 text-center text-[13px] text-[var(--text-muted)]">
        Already have an account?{' '}
        <button
          type="button"
          onClick={onSwitch}
          className="font-medium text-[var(--accent)] hover:underline"
        >
          Sign in
        </button>
      </p>
    </form>
  );
};

export default RegisterForm;
