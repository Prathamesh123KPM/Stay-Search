import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  MousePointerClick,
  Users,
  Eye,
  MessageSquare,
  Search,
  RefreshCw,
  Download,
  Smartphone,
  Monitor,
  ExternalLink,
  RotateCcw,
  TrendingUp,
  MapPin,
  ArrowUpDown,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Property } from '../../services/propertyService';
import { PropertyAnalytics, DailyStat } from '../../services/analyticsService';

interface ResortAnalyticsPanelProps {
  properties: Property[];
  analyticsMap: Record<string, PropertyAnalytics>;
  isLoading: boolean;
  onRefresh: () => void;
  onResetPropertyStats: (propertyId: string, title: string) => void;
}

type Timeframe = 'all' | '7d' | 'today';
type SortMetric = 'visitors' | 'clicks' | 'views' | 'inquiries' | 'name';

interface ComputedRow {
  propertyId: string;
  title: string;
  location: string;
  image: string;
  type: string;
  isHidden: boolean;
  visitors: number;
  clicks: number;
  pageViews: number;
  cardClicks: number;
  whatsappClicks: number;
  contactClicks: number;
  mobileViews: number;
  desktopViews: number;
  lastVisitedAt?: string;
  lastClickedAt?: string;
  dailyStats: Record<string, DailyStat>;
}

function getLastNDates(n: number): string[] {
  const dates: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${day}`);
  }
  return dates;
}

function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return 'No activity yet';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (isNaN(diffMs) || diffMs < 0) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function ResortAnalyticsPanel({
  properties,
  analyticsMap,
  isLoading,
  onRefresh,
  onResetPropertyStats,
}: ResortAnalyticsPanelProps) {
  const [timeframe, setTimeframe] = useState<Timeframe>('all');
  const [sortBy, setSortBy] = useState<SortMetric>('visitors');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');

  const last7Dates = useMemo(() => getLastNDates(7), []);
  const todayKey = last7Dates[last7Dates.length - 1];

  const rows: ComputedRow[] = useMemo(() => {
    const seenIds = new Set<string>();
    const list: ComputedRow[] = [];

    const buildRow = (id: string, prop?: Property, stats?: PropertyAnalytics): ComputedRow => {
      const dailyStats = stats?.dailyStats || {};

      let visitors = stats?.uniqueVisitors || 0;
      let clicks = stats?.clicks || 0;
      let pageViews = stats?.pageViews || 0;
      let whatsappClicks = stats?.whatsappClicks || 0;

      if (timeframe === 'today') {
        const t = dailyStats[todayKey];
        visitors = t?.visitors || 0;
        clicks = t?.clicks || 0;
        pageViews = t?.pageViews || 0;
        whatsappClicks = t?.whatsappClicks || 0;
      } else if (timeframe === '7d') {
        visitors = 0;
        clicks = 0;
        pageViews = 0;
        whatsappClicks = 0;
        last7Dates.forEach((dk) => {
          const ds = dailyStats[dk];
          if (ds) {
            visitors += ds.visitors || 0;
            clicks += ds.clicks || 0;
            pageViews += ds.pageViews || 0;
            whatsappClicks += ds.whatsappClicks || 0;
          }
        });
      }

      return {
        propertyId: id,
        title: prop?.title || stats?.propertyTitle || id,
        location: prop?.location || 'Maharashtra',
        image:
          prop?.images?.[0] ||
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=200&auto=format&fit=crop',
        type: prop?.type || 'Resort',
        isHidden: !!prop?.isHidden,
        visitors,
        clicks,
        pageViews,
        cardClicks: stats?.cardClicks || 0,
        whatsappClicks,
        contactClicks: stats?.contactClicks || 0,
        mobileViews: stats?.mobileViews || 0,
        desktopViews: stats?.desktopViews || 0,
        lastVisitedAt: stats?.lastVisitedAt,
        lastClickedAt: stats?.lastClickedAt,
        dailyStats,
      };
    };

    properties.forEach((prop) => {
      const id = prop.id || '';
      if (!id) return;
      seenIds.add(id);
      list.push(buildRow(id, prop, analyticsMap[id]));
    });

    // Include any tracked analytics docs whose property might not be in current list
    Object.keys(analyticsMap).forEach((id) => {
      if (!seenIds.has(id)) {
        list.push(buildRow(id, undefined, analyticsMap[id]));
      }
    });

    return list;
  }, [properties, analyticsMap, timeframe, todayKey, last7Dates]);

  const sortedAndFilteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows
      .filter((r) => {
        if (!q) return true;
        return (
          r.title.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.type.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'visitors') return b.visitors - a.visitors || b.clicks - a.clicks;
        if (sortBy === 'clicks') return b.clicks - a.clicks || b.visitors - a.visitors;
        if (sortBy === 'views') return b.pageViews - a.pageViews;
        if (sortBy === 'inquiries')
          return (
            b.whatsappClicks +
            b.contactClicks -
            (a.whatsappClicks + a.contactClicks)
          );
        return a.title.localeCompare(b.title);
      });
  }, [rows, searchQuery, sortBy]);

  const activeResort: ComputedRow | undefined = useMemo(() => {
    if (selectedPropertyId) {
      const found = rows.find((r) => r.propertyId === selectedPropertyId);
      if (found) return found;
    }
    return sortedAndFilteredRows[0] || rows[0];
  }, [selectedPropertyId, rows, sortedAndFilteredRows]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.visitors += r.visitors;
        acc.clicks += r.clicks;
        acc.pageViews += r.pageViews;
        acc.inquiries += r.whatsappClicks + (timeframe === 'all' ? r.contactClicks : 0);
        return acc;
      },
      { visitors: 0, clicks: 0, pageViews: 0, inquiries: 0 }
    );
  }, [rows, timeframe]);

  const inquiryConversion =
    totals.visitors > 0 ? ((totals.inquiries / totals.visitors) * 100).toFixed(1) : '0.0';

  const handleExportCsv = () => {
    const headers = [
      'Resort ID',
      'Resort Name',
      'Location',
      'Visitors',
      'Total Clicks',
      'Card Clicks',
      'Page Views',
      'WhatsApp Inquiries',
      'Contact Link Clicks',
    ];
    const csvRows = [
      headers.join(','),
      ...sortedAndFilteredRows.map((r) =>
        [
          `"${r.propertyId}"`,
          `"${r.title.replace(/"/g, '""')}"`,
          `"${r.location.replace(/"/g, '""')}"`,
          r.visitors,
          r.clicks,
          r.cardClicks,
          r.pageViews,
          r.whatsappClicks,
          r.contactClicks,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `staysearch-resort-analytics-${todayKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Chart calculations for selected resort
  const activeDailySeries = useMemo(() => {
    if (!activeResort) return [];
    return last7Dates.map((dk) => {
      const ds = activeResort.dailyStats[dk];
      return {
        dateKey: dk,
        label: formatShortDate(dk),
        visitors: ds?.visitors || 0,
        clicks: ds?.clicks || 0,
        pageViews: ds?.pageViews || 0,
      };
    });
  }, [activeResort, last7Dates]);

  const chartMax = Math.max(
    1,
    ...activeDailySeries.map((d) => Math.max(d.visitors, d.clicks, d.pageViews))
  );

  const totalDevices = (activeResort?.mobileViews || 0) + (activeResort?.desktopViews || 0);
  const mobilePct =
    totalDevices > 0 ? Math.round(((activeResort?.mobileViews || 0) / totalDevices) * 100) : 0;
  const desktopPct = totalDevices > 0 ? 100 - mobilePct : 0;

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Top Title & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#222222] flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#FF385C]" />
            Resort Analytics &amp; Traffic
          </h2>
          <p className="text-[#222222]/55 text-xs mt-1">
            Real-time click counts, unique visitors, and inquiry performance for every resort.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Timeframe Selector */}
          <div className="inline-flex bg-gray-100 p-1 rounded-xl border border-gray-200">
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: '7d', label: '7 Days' },
                { id: 'today', label: 'Today' },
              ] as const
            ).map((tf) => (
              <button
                key={tf.id}
                onClick={() => setTimeframe(tf.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  timeframe === tf.id
                    ? 'bg-white text-[#222222] shadow-xs'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-gray-300 text-xs font-bold text-[#222222] flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#FF385C] ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-[#222222] hover:bg-gray-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Platform-wide KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <div className="bg-white border border-gray-200 p-4 sm:p-5 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
              Unique
            </span>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Total Visitors</p>
          <p className="text-2xl sm:text-3xl font-black text-[#222222] mt-0.5">
            {totals.visitors.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white border border-gray-200 p-4 sm:p-5 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#FF385C] flex items-center justify-center">
              <MousePointerClick className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF385C] bg-rose-50 px-2 py-0.5 rounded-full">
              Interactions
            </span>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Total Clicks</p>
          <p className="text-2xl sm:text-3xl font-black text-[#222222] mt-0.5">
            {totals.clicks.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white border border-gray-200 p-4 sm:p-5 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Eye className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
              Traffic
            </span>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Detail Page Views</p>
          <p className="text-2xl sm:text-3xl font-black text-[#222222] mt-0.5">
            {totals.pageViews.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white border border-gray-200 p-4 sm:p-5 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              {inquiryConversion}% Conv
            </span>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">WhatsApp &amp; Leads</p>
          <p className="text-2xl sm:text-3xl font-black text-[#222222] mt-0.5">
            {totals.inquiries.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Specific Resort Inspector */}
      <div
        id="specific-resort-inspector"
        className="bg-gradient-to-br from-white via-white to-rose-50/40 border border-gray-200 rounded-3xl p-4 sm:p-6 shadow-md space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#FF385C] bg-rose-50 px-2.5 py-1 rounded-full border border-rose-100">
              Single Resort Inspector
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#222222] mt-2">
              Inspect Any Specific Resort
            </h3>
          </div>

          <div className="w-full md:w-80">
            <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
              Choose Resort / Stay
            </label>
            <select
              value={activeResort?.propertyId || ''}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#222222] focus:outline-none focus:border-[#FF385C] shadow-xs cursor-pointer"
            >
              {rows
                .slice()
                .sort((a, b) => a.title.localeCompare(b.title))
                .map((r) => (
                  <option key={r.propertyId} value={r.propertyId}>
                    {r.title} ({r.visitors} visitors • {r.clicks} clicks)
                  </option>
                ))}
            </select>
          </div>
        </div>

        {activeResort ? (
          <div className="space-y-6">
            {/* Resort Identity Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50/80 border border-gray-200/80 rounded-2xl p-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={activeResort.image}
                  alt={activeResort.title}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-gray-200 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF385C]">
                      {activeResort.type}
                    </span>
                    {activeResort.isHidden && (
                      <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                        Hidden
                      </span>
                    )}
                  </div>
                  <h4 className="font-extrabold text-base sm:text-lg text-[#222222] truncate">
                    {activeResort.title}
                  </h4>
                  <p className="text-xs text-gray-500 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-[#FF385C] shrink-0" />
                    {activeResort.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/property/${activeResort.propertyId}`}
                  target="_blank"
                  className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-gray-300 text-xs font-bold text-[#222222] flex items-center gap-1.5 shadow-xs transition-all"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#FF385C]" />
                  Open Page
                </Link>
                <button
                  onClick={() => onResetPropertyStats(activeResort.propertyId, activeResort.title)}
                  title="Reset analytics for this resort"
                  className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-bold text-red-600 flex items-center gap-1 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            </div>

            {/* Specific Resort Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-white border border-gray-200 rounded-2xl p-3.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Visitors</p>
                <p className="text-xl sm:text-2xl font-black text-indigo-600 mt-1">
                  {activeResort.visitors}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">Unique people</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl p-3.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Total Clicks</p>
                <p className="text-xl sm:text-2xl font-black text-[#FF385C] mt-1">
                  {activeResort.clicks}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">All interactions</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl p-3.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Page Views</p>
                <p className="text-xl sm:text-2xl font-black text-[#222222] mt-1">
                  {activeResort.pageViews}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">Total opens</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl p-3.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Card Clicks</p>
                <p className="text-xl sm:text-2xl font-black text-amber-600 mt-1">
                  {activeResort.cardClicks}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">From listings</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl p-3.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">WhatsApp</p>
                <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
                  {activeResort.whatsappClicks}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">Booking leads</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl p-3.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Link Clicks</p>
                <p className="text-xl sm:text-2xl font-black text-blue-600 mt-1">
                  {activeResort.contactClicks}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">Call / Web / Map</p>
              </div>
            </div>

            {/* 7-Day Activity Chart + Device Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* 7-Day Bar Chart */}
              <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-[#222222] flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-[#FF385C]" />
                    Last 7 Days Activity
                  </h4>
                  <div className="flex items-center gap-4 text-[10px] font-bold text-gray-500">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 inline-block" /> Visitors
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#FF385C] inline-block" /> Clicks
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-36 pt-4">
                  {activeDailySeries.map((day) => {
                    const vHeight = Math.max(4, Math.round((day.visitors / chartMax) * 100));
                    const cHeight = Math.max(4, Math.round((day.clicks / chartMax) * 100));
                    return (
                      <div key={day.dateKey} className="flex flex-col items-center h-full justify-end group">
                        <div className="flex items-end gap-1 h-24 w-full justify-center">
                          <div
                            title={`${day.label}: ${day.visitors} visitors`}
                            style={{ height: `${day.visitors > 0 ? vHeight : 4}%` }}
                            className={`w-2.5 sm:w-3.5 rounded-t-md transition-all ${
                              day.visitors > 0 ? 'bg-indigo-500' : 'bg-gray-100'
                            }`}
                          />
                          <div
                            title={`${day.label}: ${day.clicks} clicks`}
                            style={{ height: `${day.clicks > 0 ? cHeight : 4}%` }}
                            className={`w-2.5 sm:w-3.5 rounded-t-md transition-all ${
                              day.clicks > 0 ? 'bg-[#FF385C]' : 'bg-gray-100'
                            }`}
                          />
                        </div>
                        <span className="text-[9px] sm:text-[10px] font-bold text-gray-500 mt-2 truncate max-w-full">
                          {day.label}
                        </span>
                        <span className="text-[9px] text-gray-400">
                          {day.visitors}/{day.clicks}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Device & Freshness Card */}
              <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4">
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-[#222222] mb-3">
                    Visitor Devices
                  </h4>
                  {totalDevices > 0 ? (
                    <div className="space-y-3">
                      <div className="w-full h-3 rounded-full bg-gray-100 overflow-hidden flex">
                        <div
                          style={{ width: `${mobilePct}%` }}
                          className="bg-[#FF385C] h-full transition-all"
                        />
                        <div
                          style={{ width: `${desktopPct}%` }}
                          className="bg-indigo-500 h-full transition-all"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-1.5 text-[#222222]">
                          <Smartphone className="w-3.5 h-3.5 text-[#FF385C]" />
                          Mobile: {mobilePct}% ({activeResort.mobileViews})
                        </span>
                        <span className="flex items-center gap-1.5 text-[#222222]">
                          <Monitor className="w-3.5 h-3.5 text-indigo-500" />
                          Desktop: {desktopPct}% ({activeResort.desktopViews})
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">
                      Device breakdown will appear once visitors open this resort page.
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-gray-100 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-medium">Last Visitor:</span>
                    <span className="font-bold text-[#222222]">
                      {formatRelativeTime(activeResort.lastVisitedAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-medium">Last Click:</span>
                    <span className="font-bold text-[#222222]">
                      {formatRelativeTime(activeResort.lastClickedAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500 py-6 text-center">No resorts available to inspect.</p>
        )}
      </div>

      {/* All Resorts Leaderboard */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base sm:text-lg font-extrabold text-[#222222]">
            All Resorts Traffic Breakdown ({sortedAndFilteredRows.length})
          </h3>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
            <div className="relative flex-grow sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter resorts by name or city..."
                className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-xs font-medium text-[#222222] focus:outline-none focus:border-[#FF385C]"
              />
            </div>

            <div className="relative">
              <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMetric)}
                className="w-full sm:w-auto bg-white border border-gray-200 rounded-xl pl-8 pr-4 py-2.5 text-xs font-bold text-[#222222] focus:outline-none focus:border-[#FF385C] cursor-pointer"
              >
                <option value="visitors">Sort: Most Visitors</option>
                <option value="clicks">Sort: Most Clicks</option>
                <option value="views">Sort: Most Page Views</option>
                <option value="inquiries">Sort: Most Inquiries</option>
                <option value="name">Sort: A – Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto rounded-2xl border border-gray-200 shadow-sm bg-white">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-gray-50 text-[10px] uppercase tracking-widest text-gray-500 font-bold border-b border-gray-200">
              <tr>
                <th className="px-4 py-3.5">Resort</th>
                <th className="px-4 py-3.5 text-center">Visitors</th>
                <th className="px-4 py-3.5 text-center">Clicks</th>
                <th className="px-4 py-3.5 text-center">Page Views</th>
                <th className="px-4 py-3.5 text-center">WhatsApp Leads</th>
                <th className="px-4 py-3.5 text-center">Last Activity</th>
                <th className="px-4 py-3.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sortedAndFilteredRows.map((row) => {
                const isSelected = activeResort?.propertyId === row.propertyId;
                return (
                  <tr
                    key={row.propertyId}
                    onClick={() => setSelectedPropertyId(row.propertyId)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-rose-50/50' : 'hover:bg-gray-50/80'
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={row.image}
                          alt={row.title}
                          className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                        <div className="min-w-0 max-w-[230px]">
                          <p className="font-bold text-[#222222] truncate">{row.title}</p>
                          <p className="text-[10px] text-gray-500 truncate">{row.location}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center font-extrabold text-indigo-600 text-sm">
                      {row.visitors}
                    </td>
                    <td className="px-4 py-3.5 text-center font-extrabold text-[#FF385C] text-sm">
                      {row.clicks}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-[#222222]">
                      {row.pageViews}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-emerald-600">
                      {row.whatsappClicks}
                    </td>
                    <td className="px-4 py-3.5 text-center text-gray-500">
                      {formatRelativeTime(row.lastVisitedAt || row.lastClickedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPropertyId(row.propertyId);
                          document
                            .getElementById('specific-resort-inspector')
                            ?.scrollIntoView({ block: 'start' });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 hover:border-[#FF385C] text-[10px] font-bold uppercase tracking-wider text-[#222222] hover:text-[#FF385C] transition-colors cursor-pointer"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {sortedAndFilteredRows.map((row) => {
            const isSelected = activeResort?.propertyId === row.propertyId;
            return (
              <div
                key={row.propertyId}
                onClick={() => {
                  setSelectedPropertyId(row.propertyId);
                  document
                    .getElementById('specific-resort-inspector')
                    ?.scrollIntoView({ block: 'start' });
                }}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-rose-50/40 border-[#FF385C]/40 shadow-sm'
                    : 'bg-white border-gray-200 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src={row.image}
                    alt={row.title}
                    className="w-12 h-12 rounded-xl object-cover border border-gray-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-sm text-[#222222] truncate">{row.title}</h4>
                    <p className="text-[11px] text-gray-500 truncate">{row.location}</p>
                  </div>
                  <span className="text-[10px] font-bold text-[#FF385C] shrink-0">Inspect →</span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center bg-gray-50/80 rounded-xl p-2 border border-gray-100">
                  <div>
                    <p className="text-[9px] font-bold uppercase text-gray-400">Visitors</p>
                    <p className="text-sm font-black text-indigo-600">{row.visitors}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase text-gray-400">Clicks</p>
                    <p className="text-sm font-black text-[#FF385C]">{row.clicks}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase text-gray-400">Views</p>
                    <p className="text-sm font-black text-[#222222]">{row.pageViews}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase text-gray-400">Leads</p>
                    <p className="text-sm font-black text-emerald-600">{row.whatsappClicks}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
