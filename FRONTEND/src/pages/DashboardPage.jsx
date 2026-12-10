import React, { useState, useMemo, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSearch, useNavigate } from '@tanstack/react-router';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Link2,
  BarChart3,
  QrCode,
  Copy,
  Check,
  Trash2,
  Search,
  ExternalLink,
  ChevronRight,
  ArrowUpDown,
  X,
  Pencil,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getUserUrlsPaginated, deleteUrl, updateUrl } from '../api/user.api';
import AnalyticsModal from '../components/AnalyticsModal';
import QrCodeModal from '../components/QrCodeModal';
import ModalDialog from '../components/ModalDialog';
import UrlForm from '../components/UrlForm';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';
const SLUG_REGEX = /^[a-zA-Z0-9_-]{2,40}$/;

const getHostname = (rawUrl) => {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
};

const formatDate = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
};

/* ─── Edit Link Modal ─── */
const EditLinkModal = ({ item, isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const [fullUrl, setFullUrl] = useState('');
  const [shortSlug, setShortSlug] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && item) {
      setFullUrl(item.full_url || '');
      setShortSlug(item.short_url || '');
      setError('');
    }
  }, [isOpen, item]);

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateUrl(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userUrlsPaginated'] });
      toast.success('Link updated');
      onClose();
    },
    onError: (err) => {
      setError(err?.message || 'Could not update link.');
    },
  });

  if (!item) return null;

  const hostLabel = BACKEND_URL.replace(/^https?:\/\//, '');

  const handleSubmit = (e) => {
    e.preventDefault();
    const rawUrl = fullUrl.trim();
    const rawSlug = shortSlug.trim();

    if (!rawUrl) {
      setError('Destination URL is required.');
      return;
    }

    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    try {
      new URL(normalizedUrl);
    } catch {
      setError('Enter a valid destination URL.');
      return;
    }

    if (!SLUG_REGEX.test(rawSlug)) {
      setError('Slug must be 2–40 characters (letters, numbers, hyphens, underscores).');
      return;
    }

    setError('');
    updateMutation.mutate({
      id: item._id,
      payload: {
        full_url: normalizedUrl,
        short_url: rawSlug,
      },
    });
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={() => !updateMutation.isPending && onClose()}
      labelledBy="edit-link-title"
      maxWidth="440px"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
        <h1 id="edit-link-title" className="text-[15px] font-semibold text-[var(--text)]">
          Edit link
        </h1>
        <button
          type="button"
          onClick={onClose}
          disabled={updateMutation.isPending}
          aria-label="Close edit dialog"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
        >
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-[var(--error-border)] bg-[var(--error-soft)] px-3 py-2 text-[13px] text-[var(--error)]"
          >
            <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="edit-full-url" className="text-[13px] font-medium text-[var(--text-dim)]">
            Destination URL
          </label>
          <input
            id="edit-full-url"
            type="url"
            value={fullUrl}
            onChange={(e) => setFullUrl(e.target.value)}
            required
            autoFocus
            spellCheck={false}
            className="field-input"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="edit-short-slug" className="text-[13px] font-medium text-[var(--text-dim)]">
              Short slug
            </label>
            <span className="text-[11px] text-[var(--text-muted)]">Letters, numbers, - and _</span>
          </div>
          <div className="flex items-center overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--well)] focus-within:border-[var(--border-focus)]">
            <span className="mono shrink-0 border-r border-[var(--border)] bg-white/[0.02] px-3 py-2 text-[12px] text-[var(--text-muted)]">
              {hostLabel}/
            </span>
            <input
              id="edit-short-slug"
              type="text"
              value={shortSlug}
              onChange={(e) => setShortSlug(e.target.value)}
              required
              spellCheck={false}
              className="mono w-full bg-transparent px-3 py-2 text-[13px] text-[var(--text)] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={onClose}
            className="btn-secondary text-[13px]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="btn-primary text-[13px]"
          >
            {updateMutation.isPending ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
};

/* ─── Analytics Overview Leaderboard ─── */
const AnalyticsOverview = ({ urls, totalAccountClicks, onInspect }) => {
  if (urls.length === 0) {
    return (
      <div className="paper-card px-6 py-14 text-center">
        <p className="text-[14px] font-medium text-[var(--text)]">No analytics yet</p>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Shorten a link above to start tracking clicks.
        </p>
      </div>
    );
  }

  const maxClicks = Math.max(...urls.map((u) => u.clicks || 0), 1);
  const denominator = totalAccountClicks || urls.reduce((sum, u) => sum + (u.clicks || 0), 0);

  return (
    <div className="paper-card divide-y divide-[var(--border)] overflow-hidden">
      {urls.map((item) => {
        const clicks = item.clicks || 0;
        const barPct = Math.max((clicks / maxClicks) * 100, clicks > 0 ? 3 : 0);
        const sharePct = denominator > 0 ? Math.round((clicks / denominator) * 100) : 0;

        return (
          <button
            key={item._id}
            type="button"
            onClick={() => onInspect(item)}
            className="group flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-[var(--surface-hover)]/45"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mono text-[13px] font-semibold text-[var(--accent)]">
                  /{item.short_url}
                </span>
                <span className="rounded-md border border-[var(--border)] bg-[var(--well)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                  {getHostname(item.full_url)}
                </span>
              </div>
              <p className="mt-1 truncate text-[12px] text-[var(--text-dim)]" title={item.full_url}>
                {item.full_url}
              </p>

              <div className="mt-2.5 flex items-center gap-2.5">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                    style={{ width: `${barPct}%` }}
                  />
                </div>
                <span className="mono text-[11px] text-[var(--text-muted)]">{sharePct}%</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="text-right">
                <p className="tabular text-lg font-semibold text-[var(--text)]">
                  {clicks.toLocaleString()}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {clicks === 1 ? 'click' : 'clicks'}
                </p>
              </div>
              <ChevronRight
                size={16}
                className="text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--text)]"
                aria-hidden="true"
              />
            </div>
          </button>
        );
      })}
    </div>
  );
};

/* ─── Links List ─── */
const LinksList = ({
  urls,
  totalAccountLinks,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  filter,
  setFilter,
  sortBy,
  setSortBy,
  onOpenAnalytics,
  onOpenQr,
  onEdit,
}) => {
  const queryClient = useQueryClient();
  const [copiedId, setCopiedId] = useState(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const deleteMutation = useMutation({
    mutationFn: deleteUrl,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userUrlsPaginated'] });
      setDeletingId(null);
      setConfirmDeleteItem(null);
      toast.success('Link deleted');
    },
    onError: (err) => {
      setDeletingId(null);
      toast.error(err?.message || 'Failed to delete link');
    },
  });

  const copy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const confirmDelete = () => {
    if (!confirmDeleteItem) return;
    setDeletingId(confirmDeleteItem._id);
    deleteMutation.mutate(confirmDeleteItem._id);
  };

  if (totalAccountLinks === 0) {
    return (
      <div className="paper-card px-6 py-14 text-center">
        <p className="text-[14px] font-medium text-[var(--text)]">No links yet</p>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Paste a URL above to create your first short link.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="paper-card overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-2 border-b border-[var(--border)] bg-[var(--bg-elevated)] p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <label htmlFor="links-filter-input" className="visually-hidden">
              Search links
            </label>
            <input
              id="links-filter-input"
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search all links by slug or URL…"
              className="field-input py-1.5 pl-9 pr-8 text-[13px]"
            />
            {filter && (
              <button
                type="button"
                onClick={() => setFilter('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'newest' ? 'clicks' : 'newest'))}
            className="btn-secondary justify-center py-1.5 px-3 text-[12px] sm:shrink-0"
          >
            <ArrowUpDown size={13} aria-hidden="true" />
            <span>{sortBy === 'newest' ? 'Newest' : 'Most clicks'}</span>
          </button>
        </div>

        {/* Rows */}
        {urls.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[14px] font-medium text-[var(--text)]">No matching links</p>
            <p className="mt-1 text-[12px] text-[var(--text-muted)]">
              Nothing matched "{filter}".
            </p>
            <button type="button" onClick={() => setFilter('')} className="btn-ghost mt-2 text-[12px]">
              Clear search
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {urls.map((item) => {
              const shortFull = `${BACKEND_URL}/${item.short_url}`;
              const isCopied = copiedId === item._id;
              const isDeleting = deletingId === item._id;
              const clicks = item.clicks || 0;
              const createdLabel = formatDate(item.createdAt);

              return (
                <div
                  key={item._id}
                  className={`flex flex-col justify-between gap-3 px-4 py-3.5 transition hover:bg-[var(--surface-hover)]/45 sm:flex-row sm:items-center sm:px-5 ${
                    isDeleting ? 'opacity-45' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={shortFull}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mono inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        <span>/{item.short_url}</span>
                        <ExternalLink size={11} aria-hidden="true" />
                      </a>
                      <span className="rounded-md border border-[var(--border)] bg-[var(--well)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                        {getHostname(item.full_url)}
                      </span>
                      {createdLabel && (
                        <span className="text-[11px] text-[var(--text-muted)]">· {createdLabel}</span>
                      )}
                    </div>

                    <p className="mt-1 truncate text-[12px] text-[var(--text-dim)]" title={item.full_url}>
                      {item.full_url}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <button
                      type="button"
                      onClick={() => onOpenAnalytics(item)}
                      className="tabular rounded-md border border-[var(--teal-border)] bg-[var(--teal-soft)] px-2.5 py-1 text-[12px] font-medium text-[var(--teal)] transition hover:brightness-110"
                      title="View click analytics"
                    >
                      {clicks.toLocaleString()} {clicks === 1 ? 'click' : 'clicks'}
                    </button>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onOpenAnalytics(item)}
                        className="btn-ghost"
                        title="Analytics"
                        aria-label={`Analytics for /${item.short_url}`}
                      >
                        <BarChart3 size={14} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenQr(shortFull)}
                        className="btn-ghost"
                        title="QR code"
                        aria-label={`QR code for /${item.short_url}`}
                      >
                        <QrCode size={14} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="btn-ghost"
                        title="Edit link"
                        aria-label={`Edit /${item.short_url}`}
                      >
                        <Pencil size={14} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => copy(shortFull, item._id)}
                        className={`btn-ghost ${isCopied ? 'text-[var(--ok)]' : ''}`}
                        title="Copy link"
                        aria-label={`Copy /${item.short_url}`}
                      >
                        {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteItem(item)}
                        disabled={isDeleting}
                        className="btn-ghost hover:bg-[var(--error-soft)] hover:text-[var(--error)]"
                        title="Delete link"
                        aria-label={`Delete /${item.short_url}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Load More */}
      {hasNextPage && (
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="btn-secondary text-[13px]"
          >
            {isFetchingNextPage ? (
              <>
                <span className="spinner" aria-hidden="true" />
                <span>Loading…</span>
              </>
            ) : (
              'Load more'
            )}
          </button>
        </div>
      )}

      {/* Delete Confirmation */}
      <ModalDialog
        isOpen={!!confirmDeleteItem}
        onClose={() => !deletingId && setConfirmDeleteItem(null)}
        labelledBy="delete-link-title"
        maxWidth="400px"
      >
        <div className="p-6">
          <h1 id="delete-link-title" className="text-[16px] font-semibold text-[var(--text)]">
            Delete short link?
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-dim)]">
            <span className="mono font-medium text-[var(--text)]">/{confirmDeleteItem?.short_url}</span> will stop redirecting and its click history will be removed.
          </p>

          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              disabled={!!deletingId}
              onClick={() => setConfirmDeleteItem(null)}
              className="btn-secondary text-[13px]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!!deletingId}
              onClick={confirmDelete}
              className="btn-danger text-[13px]"
            >
              {deletingId ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </>
  );
};

/* ══════════════════════════════════════════
   MAIN DASHBOARD PAGE
══════════════════════════════════════════ */
const DashboardPage = () => {
  const { user } = useSelector((s) => s.auth);
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const activeTab = search?.tab === 'analytics' ? 'analytics' : 'links';

  const [filter, setFilter] = useState('');
  const [debouncedFilter, setDebouncedFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [analyticsUrl, setAnalyticsUrl] = useState(null);
  const [qrUrl, setQrUrl] = useState(null);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilter(filter.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [filter]);

  const effectiveSearch = activeTab === 'links' ? debouncedFilter : '';
  const effectiveSort = activeTab === 'analytics' ? 'clicks' : sortBy;

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['userUrlsPaginated', effectiveSearch, effectiveSort],
      queryFn: ({ pageParam = 1 }) =>
        getUserUrlsPaginated(pageParam, 10, effectiveSearch, effectiveSort),
      initialPageParam: 1,
      getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    });

  const allUrls = useMemo(() => data?.pages.flatMap((p) => p.urls) || [], [data]);
  const firstPage = data?.pages[0];
  const totalAccountLinks = firstPage?.totalLinks ?? firstPage?.total ?? 0;
  const totalAccountClicks =
    firstPage?.totalClicks ?? allUrls.reduce((s, u) => s + (u.clicks || 0), 0);
  const topLink =
    firstPage?.topLink ??
    [...allUrls].sort((a, b) => (b.clicks || 0) - (a.clicks || 0))[0] ??
    null;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] || null;

  const setTab = (tab) => {
    navigate({
      to: '/dashboard',
      search: tab === 'analytics' ? { tab: 'analytics' } : {},
      replace: true,
    });
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
          {firstName ? `${greeting}, ${firstName}` : 'Links'}
        </h1>
        <p className="mt-1 text-[13px] text-[var(--text-dim)]">
          Manage your short links, QR codes, and click stats.
        </p>
      </div>

      {/* Unified Summary Bar */}
      {totalAccountLinks > 0 && (
        <div className="paper-card mb-6 grid grid-cols-1 divide-y divide-[var(--border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Links
            </p>
            <p className="tabular mt-0.5 text-xl font-semibold text-[var(--text)]">
              {totalAccountLinks.toLocaleString()}
            </p>
          </div>

          <div className="px-5 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Total clicks
            </p>
            <p className="tabular mt-0.5 text-xl font-semibold text-[var(--accent)]">
              {totalAccountClicks.toLocaleString()}
            </p>
          </div>

          <div className="px-5 py-3.5 min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Top link
            </p>
            {topLink ? (
              <button
                type="button"
                onClick={() => setAnalyticsUrl(topLink)}
                className="mono mt-1 block max-w-full truncate text-[14px] font-semibold text-[var(--teal)] hover:underline"
              >
                /{topLink.short_url}
              </button>
            ) : (
              <p className="mt-1 text-[15px] font-medium text-[var(--text-muted)]">—</p>
            )}
          </div>
        </div>
      )}

      {/* Composer */}
      <div className="paper-card mb-7 p-4 sm:p-5">
        <UrlForm compact />
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Dashboard views"
        className="mb-4 flex overflow-x-auto border-b border-[var(--border)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'links'}
          onClick={() => setTab('links')}
          className="snap-tab"
        >
          <Link2 size={14} aria-hidden="true" />
          <span>Your links</span>
          {totalAccountLinks > 0 && (
            <span className="mono rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-dim)]">
              {totalAccountLinks}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'analytics'}
          onClick={() => setTab('analytics')}
          className="snap-tab"
        >
          <BarChart3 size={14} aria-hidden="true" />
          <span>Analytics</span>
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="paper-card flex items-center justify-center gap-2.5 py-14 text-[13px] text-[var(--text-muted)]">
          <span className="spinner" aria-hidden="true" />
          <span>Loading links…</span>
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--error-border)] bg-[var(--error-soft)] px-4 py-3 text-[13px] text-[var(--error)]"
        >
          Failed to load links. Refresh the page or try again.
        </div>
      ) : activeTab === 'links' ? (
        <LinksList
          urls={allUrls}
          totalAccountLinks={totalAccountLinks}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          filter={filter}
          setFilter={setFilter}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onOpenAnalytics={(item) => setAnalyticsUrl(item)}
          onOpenQr={(shortFull) => setQrUrl(shortFull)}
          onEdit={(item) => setEditingItem(item)}
        />
      ) : (
        <AnalyticsOverview
          urls={allUrls}
          totalAccountClicks={totalAccountClicks}
          onInspect={(item) => setAnalyticsUrl(item)}
        />
      )}

      <AnalyticsModal
        isOpen={!!analyticsUrl}
        onClose={() => setAnalyticsUrl(null)}
        url={analyticsUrl}
      />

      <QrCodeModal
        isOpen={!!qrUrl}
        onClose={() => setQrUrl(null)}
        url={qrUrl}
      />

      <EditLinkModal
        isOpen={!!editingItem}
        onClose={() => setEditingItem(null)}
        item={editingItem}
      />
    </div>
  );
};

export default DashboardPage;
