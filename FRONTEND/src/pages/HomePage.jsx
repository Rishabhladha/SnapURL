import React, { useState, useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { useSelector } from 'react-redux';
import {
  Copy,
  Check,
  QrCode,
  ExternalLink,
  ArrowRight,
  SlidersHorizontal,
  BarChart3,
  Link2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import UrlForm from '../components/UrlForm';
import QrCodeModal from '../components/QrCodeModal';

const STORAGE_KEY = 'snapurl_recent_links';

const readRecentLinks = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const HIGHLIGHTS = [
  {
    icon: SlidersHorizontal,
    title: 'Custom short slugs',
    desc: 'Pick readable aliases instead of random codes, and edit destinations later without losing stats.',
    color: 'var(--accent)',
  },
  {
    icon: BarChart3,
    title: 'Click & geo analytics',
    desc: 'Track 30-day click trends, countries, cities, browsers, and operating systems per link.',
    color: 'var(--teal)',
  },
  {
    icon: QrCode,
    title: 'Instant QR codes',
    desc: 'Generate and download crisp PNG QR codes for any short link right from the dashboard.',
    color: 'var(--ok)',
  },
];

const HomePage = () => {
  const { isAuthenticated } = useSelector((s) => s.auth);
  const [recentLinks, setRecentLinks] = useState([]);
  const [copiedUrl, setCopiedUrl] = useState(null);
  const [qrUrl, setQrUrl] = useState(null);

  useEffect(() => {
    setRecentLinks(readRecentLinks());
  }, []);

  const handleCreated = (entry) => {
    setRecentLinks((prev) => {
      const next = [entry, ...prev.filter((item) => item.shortUrl !== entry.shortUrl)].slice(0, 5);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const clearRecent = () => {
    setRecentLinks([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const copyLink = (shortUrl) => {
    navigator.clipboard.writeText(shortUrl);
    setCopiedUrl(shortUrl);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedUrl(null), 1600);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
      {/* ── Hero + Shortener Card ── */}
      <section className="mx-auto max-w-2xl">
        <div className="mb-7">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-[42px] sm:leading-[1.12]">
            Shorten links, track every click.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-dim)] sm:text-[16px]">
            Turn long URLs into clean short links with custom slugs, QR codes, and real-time analytics.
          </p>
        </div>

        <div className="paper-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-3">
            <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-dim)]">
              <Link2 size={14} className="text-[var(--accent)]" aria-hidden="true" />
              <span>Create a short link</span>
            </div>
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-dim)] transition hover:text-[var(--accent)]"
              >
                <span>Open dashboard</span>
                <ArrowRight size={12} aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to="/auth"
                hash="register"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline"
              >
                <span>Free account</span>
                <ArrowRight size={12} aria-hidden="true" />
              </Link>
            )}
          </div>

          <div className="p-5 sm:p-6">
            <UrlForm autoFocus onCreated={handleCreated} />
          </div>
        </div>
      </section>

      {/* ── Recent Links (when present) ── */}
      {recentLinks.length > 0 && (
        <section aria-label="Recently shortened links" className="mx-auto mt-9 max-w-2xl">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <h2 className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Recent on this browser
            </h2>
            <button
              type="button"
              onClick={clearRecent}
              className="text-[12px] text-[var(--text-muted)] transition hover:text-[var(--text)]"
            >
              Clear
            </button>
          </div>

          <div className="paper-card divide-y divide-[var(--border)] overflow-hidden">
            {recentLinks.map((item) => {
              const isCopied = copiedUrl === item.shortUrl;
              return (
                <div
                  key={item.shortUrl}
                  className="flex flex-col justify-between gap-2.5 px-4 py-3 transition hover:bg-[var(--surface-hover)]/45 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <a
                      href={item.shortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mono inline-flex max-w-full items-center gap-1.5 truncate text-[13px] font-medium text-[var(--accent)] hover:underline"
                    >
                      <span className="truncate">{item.shortUrl.replace(/^https?:\/\//, '')}</span>
                      <ExternalLink size={11} className="shrink-0" aria-hidden="true" />
                    </a>
                    <p className="truncate text-[12px] text-[var(--text-muted)]" title={item.fullUrl}>
                      {item.fullUrl}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQrUrl(item.shortUrl)}
                      className="btn-ghost"
                      title="Show QR code"
                      aria-label={`QR code for ${item.shortUrl}`}
                    >
                      <QrCode size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyLink(item.shortUrl)}
                      className={`btn-ghost ${isCopied ? 'text-[var(--ok)]' : ''}`}
                    >
                      {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Product Capabilities Grid ── */}
      <section aria-label="Features" className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="paper-card flex flex-col gap-3 p-5 transition hover:border-[var(--border-strong)]"
            >
              <div
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--well)]"
                style={{ color: item.color }}
              >
                <Icon size={17} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--text)]">{item.title}</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-dim)]">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>

      <QrCodeModal isOpen={!!qrUrl} onClose={() => setQrUrl(null)} url={qrUrl} />
    </div>
  );
};

export default HomePage;
