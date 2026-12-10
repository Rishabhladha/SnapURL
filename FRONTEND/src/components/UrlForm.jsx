import React, { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useSelector } from 'react-redux';
import {
  Copy,
  Check,
  QrCode,
  ExternalLink,
  RotateCcw,
  AlertCircle,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createShortUrl } from '../api/shortUrl.api';
import { queryClient } from '../main';
import QrCodeModal from './QrCodeModal';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';
const SLUG_REGEX = /^[a-zA-Z0-9_-]{2,40}$/;

const UrlForm = ({ autoFocus = false, compact = false, onCreated }) => {
  const [url, setUrl] = useState('');
  const [slug, setSlug] = useState('');
  const [submittedUrl, setSubmittedUrl] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const { isAuthenticated } = useSelector((s) => s.auth);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const raw = url.trim();
    if (!raw) {
      setError('Paste a URL to shorten.');
      return;
    }

    let target = raw;
    if (!/^https?:\/\//i.test(target)) {
      target = 'https://' + target;
    }

    try {
      new URL(target);
    } catch {
      setError('Enter a valid URL (for example, https://example.com/page).');
      return;
    }

    const cleanSlug = slug.trim();
    if (cleanSlug && !SLUG_REGEX.test(cleanSlug)) {
      setError('Custom slug must be 2–40 characters using letters, numbers, hyphens, or underscores.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const shortLink = await createShortUrl(target, cleanSlug || undefined);
      setSubmittedUrl(target);
      setResult(shortLink);
      queryClient.invalidateQueries({ queryKey: ['userUrlsPaginated'] });
      queryClient.invalidateQueries({ queryKey: ['userUrls'] });
      setUrl('');
      setSlug('');
      toast.success('Short link created');
      if (onCreated) {
        onCreated({
          shortUrl: shortLink,
          fullUrl: target,
          createdAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      setError(err.message || 'Could not shorten this URL.');
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 1800);
  };

  const reset = () => {
    setResult(null);
    setSubmittedUrl('');
    setError(null);
    setCopied(false);
  };

  const hostLabel = BACKEND_URL.replace(/^https?:\/\//, '');

  return (
    <div className="w-full">
      {!result ? (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <label htmlFor="destination-url-input" className="visually-hidden">
                Destination URL
              </label>
              <input
                id="destination-url-input"
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="https://example.com/long/link-to-shorten"
                autoFocus={autoFocus}
                spellCheck={false}
                className={`field-input ${url ? 'pr-9' : ''}`}
                style={{ padding: compact ? '0.58rem 0.85rem' : '0.72rem 0.95rem', paddingRight: url ? '2.2rem' : undefined }}
              />
              {url && (
                <button
                  type="button"
                  onClick={() => {
                    setUrl('');
                    setError(null);
                  }}
                  aria-label="Clear URL"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] transition hover:text-[var(--text)]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="btn-primary justify-center sm:shrink-0"
              disabled={loading}
              style={{ padding: compact ? '0.58rem 1.05rem' : '0.72rem 1.25rem' }}
            >
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Shortening…</span>
                </>
              ) : (
                'Shorten link'
              )}
            </button>
          </div>

          {isAuthenticated ? (
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--well)] focus-within:border-[var(--border-focus)]">
                <span className="mono shrink-0 border-r border-[var(--border)] bg-white/[0.02] px-3 py-2 text-[12px] text-[var(--text-muted)]">
                  {hostLabel}/
                </span>
                <label htmlFor="custom-slug-input" className="visually-hidden">
                  Custom slug (optional)
                </label>
                <input
                  id="custom-slug-input"
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="optional-slug"
                  spellCheck={false}
                  className="mono w-full bg-transparent px-3 py-2 text-[13px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-[var(--text-muted)]">
              Need custom slugs or click stats?{' '}
              <Link to="/auth" hash="login" className="font-medium text-[var(--accent)] hover:underline">
                Sign in
              </Link>
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-[var(--error-border)] bg-[var(--error-soft)] px-3 py-2 text-[13px] text-[var(--error)]"
            >
              <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </form>
      ) : (
        <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--well)] p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <a
                href={result}
                target="_blank"
                rel="noopener noreferrer"
                className="mono inline-flex max-w-full items-center gap-1.5 truncate text-[15px] font-semibold text-[var(--accent)] hover:underline"
              >
                <span className="truncate">{result.replace(/^https?:\/\//, '')}</span>
                <ExternalLink size={13} className="shrink-0" aria-hidden="true" />
              </a>
              <p className="mt-1 truncate text-[12px] text-[var(--text-muted)]" title={submittedUrl}>
                {submittedUrl}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button type="button" onClick={copy} className="btn-primary py-1.5 px-3 text-[13px]">
                {copied ? (
                  <>
                    <Check size={13} aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="btn-secondary py-1.5 px-3 text-[13px]"
              >
                <QrCode size={13} aria-hidden="true" />
                <span>QR</span>
              </button>

              <button type="button" onClick={reset} className="btn-ghost py-1.5 px-2.5 text-[13px]">
                <RotateCcw size={13} aria-hidden="true" />
                <span>New</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <QrCodeModal url={result} isOpen={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  );
};

export default UrlForm;
