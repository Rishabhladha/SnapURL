import React from 'react';
import { useLocation, useNavigate, Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import LoginForm from '../components/LoginForm';
import RegisterForm from '../components/RegisterForm';

const AuthPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isLogin = location.hash !== 'register';

  const setHash = (newHash) => {
    navigate({ hash: newHash, replace: true });
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-116px)] w-full max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-muted)] transition hover:text-[var(--text)]"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          <span>Back</span>
        </Link>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
          {isLogin ? 'Sign in to SnapURL' : 'Create an account'}
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-dim)]">
          {isLogin
            ? 'Access your links, custom slugs, and analytics.'
            : 'Start managing short links and tracking clicks.'}
        </p>
      </div>

      <div className="paper-card p-6">
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mb-6 flex gap-1 rounded-lg border border-[var(--border)] bg-[var(--well)] p-1"
        >
          {[
            { id: 'login', label: 'Sign in', active: isLogin },
            { id: 'register', label: 'Create account', active: !isLogin },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.active}
              onClick={() => setHash(tab.id)}
              className={`flex-1 rounded-md py-1.5 text-[13px] font-medium transition ${
                tab.active
                  ? 'bg-[var(--surface-hover)] text-[var(--text)] ring-1 ring-white/10'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLogin ? (
          <LoginForm onSwitch={() => setHash('register')} />
        ) : (
          <RegisterForm onSwitch={() => setHash('login')} />
        )}
      </div>
    </div>
  );
};

export default AuthPage;
