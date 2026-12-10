import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useSelector, useDispatch } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import {
  ChevronDown,
  User,
  LogOut,
  LayoutGrid,
  Menu,
  X,
} from 'lucide-react';
import { login, logout } from './store/slice/authSlice';
import { logoutUser, getSession } from './api/user.api';
import { queryClient } from './main';

const RootLayout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((s) => s.auth);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;
  const currentSearch = routerState.location.search;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated) return;
    let active = true;
    getSession()
      .then((res) => {
        if (active && res?.authenticated && res?.user) {
          dispatch(login(res.user));
        }
      })
      .catch(() => {
        // stay guest if backend is unreachable
      });
    return () => {
      active = false;
    };
  }, [dispatch, isAuthenticated]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
  }, [currentPath, currentSearch?.tab]);

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      // ignore network error on logout
    }
    dispatch(logout());
    queryClient.removeQueries({ queryKey: ['currentUser'] });
    queryClient.removeQueries({ queryKey: ['userUrlsPaginated'] });
    navigate({ to: '/' });
  };

  const isNavActive = (path, tab) => {
    if (path === '/dashboard' && tab === 'analytics') {
      return currentPath === '/dashboard' && currentSearch?.tab === 'analytics';
    }
    if (path === '/dashboard') {
      return currentPath === '/dashboard' && currentSearch?.tab !== 'analytics';
    }
    return currentPath === path;
  };

  const initials = (user?.name || user?.email || 'U').charAt(0).toUpperCase();
  const displayName = user?.name || user?.email?.split('@')[0] || 'Account';

  return (
    <div className="dark-stage flex min-h-screen flex-col text-[var(--text)]">
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 2200,
          style: {
            background: '#13161e',
            color: '#f3f4f6',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: '10px',
            fontSize: '13px',
            fontFamily: 'var(--font-sans)',
            padding: '10px 14px',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.6)',
          },
        }}
      />

      {/* ── Top Bar ── */}
      <header
        className="sticky top-0 z-40 border-b border-[var(--border)] backdrop-blur-md"
        style={{ background: 'rgba(10, 11, 14, 0.85)' }}
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 rounded-md py-1">
              <img
                src="/logo.png"
                alt="SnapURL"
                className="h-7 w-7 rounded-lg object-cover"
              />
              <span className="text-[16px] font-semibold tracking-tight text-[var(--text)]">
                SnapURL
              </span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              <Link
                to="/"
                aria-current={isNavActive('/') ? 'page' : undefined}
                className="nav-link-item"
              >
                Shorten
              </Link>

              {isAuthenticated && (
                <>
                  <Link
                    to="/dashboard"
                    replace={currentPath === '/dashboard'}
                    aria-current={isNavActive('/dashboard') ? 'page' : undefined}
                    className="nav-link-item"
                  >
                    Links
                  </Link>
                  <Link
                    to="/dashboard"
                    search={{ tab: 'analytics' }}
                    replace={currentPath === '/dashboard'}
                    aria-current={isNavActive('/dashboard', 'analytics') ? 'page' : undefined}
                    className="nav-link-item"
                  >
                    Analytics
                  </Link>
                </>
              )}
            </nav>
          </div>

          {/* Right Auth / Account */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <div ref={dropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen((o) => !o)}
                  aria-expanded={dropdownOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] py-1 pl-1.5 pr-2.5 text-left transition hover:bg-[var(--surface-subtle)]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[11px] font-bold text-[#0d0f14]">
                    {initials}
                  </span>
                  <span className="max-w-[110px] truncate text-[13px] font-medium text-[var(--text)]">
                    {displayName}
                  </span>
                  <ChevronDown
                    size={13}
                    className={`text-[var(--text-muted)] transition-transform duration-150 ${
                      dropdownOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {dropdownOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-[calc(100%+6px)] z-50 w-52 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1.5 shadow-2xl"
                  >
                    <div className="mb-1 border-b border-[var(--border)] px-3 py-2">
                      <p className="truncate text-[13px] font-semibold text-[var(--text)]">
                        {user?.name || 'User'}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {user?.email}
                      </p>
                    </div>

                    <Link
                      to="/dashboard"
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-[var(--text-dim)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] md:hidden"
                    >
                      <LayoutGrid size={14} aria-hidden="true" />
                      <span>Links</span>
                    </Link>

                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-[var(--text-dim)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                    >
                      <User size={14} aria-hidden="true" />
                      <span>Settings</span>
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setDropdownOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-[var(--error)] transition hover:bg-[var(--error-soft)]"
                    >
                      <LogOut size={14} aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link to="/auth" hash="login" className="btn-ghost text-[13px]">
                  Sign in
                </Link>
                <Link to="/auth" hash="register" className="btn-primary py-1.5 px-3.5 text-[13px]">
                  Create account
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-dim)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] md:hidden"
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        {/* Mobile navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              <Link
                to="/"
                aria-current={isNavActive('/') ? 'page' : undefined}
                className="nav-link-item w-full justify-start"
              >
                Shorten
              </Link>

              {isAuthenticated ? (
                <>
                  <Link
                    to="/dashboard"
                    aria-current={isNavActive('/dashboard') ? 'page' : undefined}
                    className="nav-link-item w-full justify-start"
                  >
                    Links
                  </Link>
                  <Link
                    to="/dashboard"
                    search={{ tab: 'analytics' }}
                    aria-current={isNavActive('/dashboard', 'analytics') ? 'page' : undefined}
                    className="nav-link-item w-full justify-start"
                  >
                    Analytics
                  </Link>
                  <Link
                    to="/profile"
                    aria-current={isNavActive('/profile') ? 'page' : undefined}
                    className="nav-link-item w-full justify-start"
                  >
                    Settings
                  </Link>
                </>
              ) : (
                <div className="mt-2 flex gap-2 border-t border-[var(--border)] pt-3">
                  <Link to="/auth" hash="login" className="btn-secondary flex-1 justify-center text-[13px]">
                    Sign in
                  </Link>
                  <Link to="/auth" hash="register" className="btn-primary flex-1 justify-center text-[13px]">
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 text-[12px] text-[var(--text-muted)] sm:px-6">
          <span>SnapURL</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
};

export default RootLayout;
