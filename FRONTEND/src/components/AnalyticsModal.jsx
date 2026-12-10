import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  ExternalLink,
  AlertCircle,
  BarChart3,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import { getAnalytics } from '../api/user.api';
import ModalDialog from './ModalDialog';

const CHART_COLORS = ['#e5a024', '#2dd4bf', '#34d399', '#60a5fa', '#a78bfa', '#f472b6'];
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

const flag = (cc) => {
  if (!cc || cc === 'Unknown') return '';
  try {
    return String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 0x1f1e6 - 65 + c.charCodeAt(0)));
  } catch {
    return '';
  }
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--text)] shadow-xl">
      <p className="text-[11px] text-[var(--text-muted)]">{label}</p>
      <p className="mono mt-0.5 font-semibold text-[var(--accent)]">
        {payload[0].value.toLocaleString()} clicks
      </p>
    </div>
  );
};

const StatCard = ({ label, value, accent = 'var(--text)' }) => (
  <div className="rounded-lg border border-[var(--border)] bg-[var(--well)] px-4 py-3.5">
    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
      {label}
    </p>
    <p
      className="tabular mt-1 text-2xl font-semibold tracking-tight"
      style={{ color: accent }}
    >
      {typeof value === 'number' ? value.toLocaleString() : value}
    </p>
  </div>
);

const HorizontalBar = ({ items, total }) => {
  if (!items || items.length === 0) {
    return (
      <p className="py-8 text-center text-[13px] text-[var(--text-muted)]">
        No data recorded yet
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => {
        const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
        const barWidth = total > 0 ? Math.max((item.count / total) * 100, 3) : 0;
        return (
          <div key={`${item._id || 'unknown'}-${i}`} className="flex items-center gap-3">
            <span
              className="w-28 shrink-0 truncate text-[12px] font-medium text-[var(--text)]"
              title={item._id || 'Unknown'}
            >
              {item._id || 'Unknown'}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${barWidth}%`,
                  backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                }}
              />
            </div>
            <span className="mono w-16 shrink-0 text-right text-[11px] text-[var(--text-dim)]">
              {item.count} <span className="text-[var(--text-muted)]">({pct}%)</span>
            </span>
          </div>
        );
      })}
    </div>
  );
};

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'geo', label: 'Geography' },
  { id: 'devices', label: 'Devices' },
  { id: 'activity', label: 'Activity' },
];

const AnalyticsModal = ({ isOpen, onClose, url }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen || !url?._id) return;

    let cancelled = false;
    setActiveTab('overview');
    setLoading(true);
    setError(false);

    getAnalytics(url._id)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, url?._id]);

  if (!url) return null;

  const shortFull = `${BACKEND_URL}/${url.short_url}`;
  const topCountries = data?.clicksByCountry || [];
  const total = data?.totalClicks || 0;

  const handleCopy = () => {
    navigator.clipboard.writeText(shortFull);
    setCopied(true);
    toast.success('Link copied');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy="analytics-modal-title" maxWidth="840px">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
            <BarChart3 size={17} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 id="analytics-modal-title" className="text-[16px] font-semibold text-[var(--text)]">
              Link Analytics
            </h1>
            <div className="mt-0.5 flex items-center gap-2">
              <a
                href={shortFull}
                target="_blank"
                rel="noopener noreferrer"
                className="mono inline-flex items-center gap-1 truncate text-[12px] font-medium text-[var(--accent)] hover:underline"
              >
                <span>/{url.short_url}</span>
                <ExternalLink size={11} aria-hidden="true" />
              </a>
              <span className="hidden text-[12px] text-[var(--text-muted)] sm:inline">→</span>
              <span className="hidden max-w-[300px] truncate text-[12px] text-[var(--text-muted)] sm:inline" title={url.full_url}>
                {url.full_url}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={handleCopy} className="btn-secondary py-1.5 px-3 text-[12px]">
            {copied ? (
              <>
                <Check size={13} className="text-[var(--ok)]" aria-hidden="true" />
                <span className="text-[var(--ok)]">Copied</span>
              </>
            ) : (
              <>
                <Copy size={13} aria-hidden="true" />
                <span>Copy link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Analytics sections"
        className="flex overflow-x-auto border-b border-[var(--border)] bg-[var(--surface)] px-5"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`analytics-tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="snap-tab"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5">
        {loading ? (
          <div className="flex h-72 flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
            <span className="spinner h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <span className="text-[13px]">Loading analytics…</span>
          </div>
        ) : error || !data ? (
          <div className="flex h-60 flex-col items-center justify-center gap-2 text-[var(--error)]">
            <AlertCircle size={20} aria-hidden="true" />
            <p className="text-[13px]">Failed to load analytics for this link.</p>
          </div>
        ) : (
          <div role="tabpanel" aria-labelledby={`analytics-tab-${activeTab}`}>
            {activeTab === 'overview' && (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <StatCard label="Total clicks" value={data.totalClicks} accent="var(--accent)" />
                  <StatCard label="Unique visitors" value={data.uniqueVisitors || 0} accent="var(--teal)" />
                  <StatCard label="Countries" value={topCountries.length} />
                  <StatCard
                    label="Top country"
                    value={topCountries[0]?._id ? `${flag(topCountries[0]._id)} ${topCountries[0]._id}`.trim() : '—'}
                  />
                </div>

                {/* Clicks Over Time */}
                <div className="rounded-lg border border-[var(--border)] bg-[var(--well)] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-[13px] font-semibold text-[var(--text)]">
                      Clicks over the last 30 days
                    </h2>
                    <span className="text-[11px] text-[var(--text-muted)]">Daily</span>
                  </div>
                  {data.clicksByDate.length > 0 ? (
                    <div className="h-52 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data.clicksByDate} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="snapDarkClickGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#e5a024" stopOpacity={0.32} />
                              <stop offset="100%" stopColor="#e5a024" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                          <XAxis
                            dataKey="_id"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#6b7280', fontSize: 11 }}
                            tickFormatter={(v) => {
                              const d = new Date(v);
                              return `${d.getDate()}/${d.getMonth() + 1}`;
                            }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#6b7280', fontSize: 11 }}
                            allowDecimals={false}
                          />
                          <Tooltip content={<CustomTooltip />} />
                          <Area
                            type="monotone"
                            dataKey="count"
                            stroke="#e5a024"
                            strokeWidth={2}
                            fill="url(#snapDarkClickGrad)"
                            dot={false}
                            activeDot={{ r: 4, fill: '#e5a024', stroke: '#08090c', strokeWidth: 2 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-[13px] text-[var(--text-muted)]">
                      No clicks recorded in the last 30 days
                    </p>
                  )}
                </div>

                {/* Top Countries */}
                <div className="rounded-lg border border-[var(--border)] bg-[var(--well)] p-4">
                  <h2 className="mb-3 text-[13px] font-semibold text-[var(--text)]">
                    Top countries
                  </h2>
                  <HorizontalBar
                    items={topCountries.map((c) => ({
                      ...c,
                      _id: `${flag(c._id)} ${c._id || 'Unknown'}`.trim(),
                    }))}
                    total={total}
                  />
                </div>
              </div>
            )}

            {activeTab === 'geo' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--well)] p-4">
                  <h2 className="mb-3 text-[13px] font-semibold text-[var(--text)]">Countries</h2>
                  {topCountries.length > 0 ? (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={topCountries}
                            dataKey="count"
                            nameKey="_id"
                            cx="50%"
                            cy="50%"
                            innerRadius={54}
                            outerRadius={86}
                            strokeWidth={2}
                            stroke="#08090c"
                            label={({ _id, percent }) =>
                              `${flag(_id)} ${_id || 'Unknown'} ${(percent * 100).toFixed(0)}%`.trim()
                            }
                            labelLine={{ stroke: '#6b7280', strokeWidth: 1 }}
                          >
                            {topCountries.map((_, i) => (
                              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-16 text-center text-[13px] text-[var(--text-muted)]">No country data yet</p>
                  )}
                </div>

                <div className="rounded-lg border border-[var(--border)] bg-[var(--well)] p-4">
                  <h2 className="mb-3 text-[13px] font-semibold text-[var(--text)]">Cities</h2>
                  <HorizontalBar items={data.clicksByCity} total={total} />
                </div>
              </div>
            )}

            {activeTab === 'devices' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--well)] p-4">
                  <h2 className="mb-3 text-[13px] font-semibold text-[var(--text)]">Browsers</h2>
                  {data.clicksByBrowser.length > 0 ? (
                    <div className="h-60 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.clicksByBrowser} layout="vertical" margin={{ left: 0, right: 14 }}>
                          <XAxis
                            type="number"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#6b7280', fontSize: 11 }}
                            allowDecimals={false}
                          />
                          <YAxis
                            dataKey="_id"
                            type="category"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#a1a7b5', fontSize: 12 }}
                            width={88}
                          />
                          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                          <Bar dataKey="count" fill="#2dd4bf" radius={[0, 4, 4, 0]} barSize={16} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-16 text-center text-[13px] text-[var(--text-muted)]">No browser data yet</p>
                  )}
                </div>

                <div className="rounded-lg border border-[var(--border)] bg-[var(--well)] p-4">
                  <h2 className="mb-3 text-[13px] font-semibold text-[var(--text)]">Operating systems</h2>
                  <HorizontalBar items={data.clicksByOS || []} total={total} />
                </div>
              </div>
            )}

            {activeTab === 'activity' && (
              <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--well)]">
                <div className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
                  <h2 className="text-[12px] font-semibold text-[var(--text)]">Recent clicks (latest 20)</h2>
                </div>
                {(data.recentClicks || []).length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          <th className="px-4 py-2.5 font-medium">Country</th>
                          <th className="px-4 py-2.5 font-medium">City</th>
                          <th className="px-4 py-2.5 font-medium">Browser</th>
                          <th className="px-4 py-2.5 font-medium">OS</th>
                          <th className="px-4 py-2.5 font-medium">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {data.recentClicks.map((click, i) => (
                          <tr key={i} className="transition hover:bg-white/[0.03]">
                            <td className="px-4 py-2.5 text-[12px] text-[var(--text)]">
                              {`${flag(click.country)} ${click.country || 'Unknown'}`.trim()}
                            </td>
                            <td className="px-4 py-2.5 text-[12px] text-[var(--text-dim)]">
                              {click.city || 'Unknown'}
                            </td>
                            <td className="px-4 py-2.5 text-[12px] text-[var(--text-dim)]">
                              {click.browser || 'Unknown'}
                            </td>
                            <td className="px-4 py-2.5 text-[12px] text-[var(--text-dim)]">
                              {click.os || 'Unknown'}
                            </td>
                            <td className="mono px-4 py-2.5 text-[11px] text-[var(--text-muted)]">
                              {new Date(click.timestamp).toLocaleString(undefined, {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="py-12 text-center text-[13px] text-[var(--text-muted)]">
                    No clicks recorded yet
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
};

export default AnalyticsModal;
