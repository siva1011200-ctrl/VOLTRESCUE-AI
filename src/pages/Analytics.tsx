import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpDown, Bot, Clock, TrendingDown } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import {
  AnalyticsSceneController,
  mountAnalyticsScene,
} from '../three/scenes/analyticsScene';

type RangeKey = '7d' | '30d' | '90d';

interface SeriesPoint {
  label: string;
  ai: number;
  field: number;
  mttr: number;
}

const RANGE_DATA: Record<
  RangeKey,
  {
    downtime: string;
    downtimeDelta: string;
    mttr: string;
    success: string;
    aiShare: string;
    faultTotal: number;
    faults: { label: string; pct: number; color: string }[];
    series: SeriesPoint[];
  }
> = {
  '7d': {
    downtime: '4.1 hrs',
    downtimeDelta: '-18% vs prior 7d',
    mttr: '12.9 min',
    success: '98.4%',
    aiShare: '68.0%',
    faultTotal: 32,
    faults: [
      { label: 'Latch & Mechanical Jam', pct: 41, color: '#00E5FF' },
      { label: 'Thermal & BMS Spike', pct: 26, color: '#F59E0B' },
      { label: 'Comms & OCPP Drop', pct: 22, color: '#3B82F6' },
      { label: 'Grid Voltage Fault', pct: 11, color: '#14B8A6' },
    ],
    series: [
      { label: 'Mon', ai: 4, field: 2, mttr: 14.2 },
      { label: 'Tue', ai: 3, field: 1, mttr: 12.1 },
      { label: 'Wed', ai: 5, field: 2, mttr: 13.5 },
      { label: 'Thu', ai: 4, field: 2, mttr: 11.8 },
      { label: 'Fri', ai: 6, field: 3, mttr: 13.9 },
      { label: 'Sat', ai: 3, field: 1, mttr: 11.4 },
      { label: 'Sun', ai: 2, field: 1, mttr: 12.6 },
    ],
  },
  '30d': {
    downtime: '18.4 hrs',
    downtimeDelta: '-41% vs prior 30d',
    mttr: '14.2 min',
    success: '97.8%',
    aiShare: '64.5%',
    faultTotal: 124,
    faults: [
      { label: 'Latch & Mechanical Jam', pct: 38, color: '#00E5FF' },
      { label: 'Thermal & BMS Spike', pct: 29, color: '#F59E0B' },
      { label: 'Comms & OCPP Drop', pct: 21, color: '#3B82F6' },
      { label: 'Grid Voltage Fault', pct: 12, color: '#14B8A6' },
    ],
    series: [
      { label: 'W1', ai: 18, field: 11, mttr: 16.4 },
      { label: 'W2', ai: 21, field: 10, mttr: 14.9 },
      { label: 'W3', ai: 24, field: 9, mttr: 13.7 },
      { label: 'W4', ai: 19, field: 8, mttr: 12.8 },
      { label: 'W5', ai: 22, field: 7, mttr: 12.1 },
    ],
  },
  '90d': {
    downtime: '62.0 hrs',
    downtimeDelta: '-52% vs prior 90d',
    mttr: '15.6 min',
    success: '96.9%',
    aiShare: '61.2%',
    faultTotal: 368,
    faults: [
      { label: 'Latch & Mechanical Jam', pct: 35, color: '#00E5FF' },
      { label: 'Thermal & BMS Spike', pct: 31, color: '#F59E0B' },
      { label: 'Comms & OCPP Drop', pct: 20, color: '#3B82F6' },
      { label: 'Grid Voltage Fault', pct: 14, color: '#14B8A6' },
    ],
    series: [
      { label: 'Oct', ai: 72, field: 48, mttr: 18.2 },
      { label: 'Nov', ai: 84, field: 42, mttr: 15.1 },
      { label: 'Dec', ai: 91, field: 31, mttr: 13.4 },
    ],
  },
};

const TECH_BENCHMARKS = [
  { name: 'Maya Lin', resolved: 42, sla: '99%', mttrMin: 11.4, zone: 'Zone Central' },
  { name: 'Marcus Cole', resolved: 38, sla: '97%', mttrMin: 13.8, zone: 'Zone East' },
  { name: 'Priya Nair', resolved: 31, sla: '98%', mttrMin: 12.6, zone: 'Zone North' },
  { name: 'Devon Brooks', resolved: 27, sla: '96%', mttrMin: 14.9, zone: 'Zone South' },
];

const REGIONS = [
  { name: 'Downtown Core', hubs: 18, uptime: '99.7%', mttr: '11.8 min', aiShare: '69%', status: 'Optimal' },
  { name: 'Midtown & Tech Park', hubs: 14, uptime: '99.5%', mttr: '13.4 min', aiShare: '65%', status: 'Optimal' },
  { name: 'Harbor & South', hubs: 10, uptime: '98.9%', mttr: '16.2 min', aiShare: '58%', status: 'Watch' },
  { name: 'University Corridor', hubs: 6, uptime: '99.8%', mttr: '12.1 min', aiShare: '71%', status: 'Optimal' },
];

export const Analytics: React.FC = () => {
  const [range, setRange] = useState<RangeKey>('30d');
  const [regionFilter, setRegionFilter] = useState('all');
  const [sortByFastest, setSortByFastest] = useState(true);
  const [search, setSearch] = useState('');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const data = RANGE_DATA[range];
  const analyticsSceneRef = useRef<AnalyticsSceneController | null>(null);

  useEffect(() => {
    analyticsSceneRef.current?.setSeries(data.series);
  }, [data.series]);

  const sortedTechs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...TECH_BENCHMARKS]
      .filter((t) => !q || `${t.name} ${t.zone}`.toLowerCase().includes(q))
      .sort((a, b) => (sortByFastest ? a.mttrMin - b.mttrMin : b.resolved - a.resolved));
  }, [sortByFastest, search]);

  const filteredRegions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return REGIONS.filter((r) => {
      if (regionFilter !== 'all' && r.name !== regionFilter) return false;
      if (q && !`${r.name} ${r.status}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [regionFilter, search]);

  // SVG Chart dimensions
  const width = 640;
  const height = 240;
  const pad = { top: 24, right: 44, bottom: 32, left: 40 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxTotal = Math.max(...data.series.map((s) => s.ai + s.field)) * 1.15;
  const maxMttr = Math.max(...data.series.map((s) => s.mttr)) + 2;
  const minMttr = Math.min(...data.series.map((s) => s.mttr)) - 2;
  const slotW = innerW / data.series.length;
  const barW = Math.min(48, slotW * 0.56);

  const linePath = data.series
    .map((pt, i) => {
      const x = pad.left + slotW * i + slotW / 2;
      const y = pad.top + innerH - ((pt.mttr - minMttr) / (maxMttr - minMttr)) * innerH;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <DashboardLayout
      searchPlaceholder="Filter technicians or regions..."
      localSearchValue={search}
      onLocalSearchChange={setSearch}
      statusNote={`Window: Last ${range}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            Reliability & SLA Telemetry
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#E6E9F5] tracking-tight mt-1">
            Network Analytics
          </h1>
          <p className="text-sm text-[#BAC9CC] mt-1">
            Track autonomous recovery efficiency, downtime reduction, and technician SLA benchmarks.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#141925] border border-[#2B374A] p-1 self-start">
          {(['7d', '30d', '90d'] as RangeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                range === key
                  ? 'bg-[#00E5FF] text-[#00363D]'
                  : 'text-[#BAC9CC] hover:text-[#E6E9F5]'
              }`}
            >
              {key.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive 3D Dimensional Telemetry Bars */}
      <ThreeCanvas
        className="w-full h-[280px] sm:h-[320px]"
        ariaLabel="3D dimensional stacked bar chart comparing AI autonomous fixes, field dispatches, and MTTR trend"
        fallbackTitle="3D Dimensional Analytics"
        onMount={(el) => {
          const ctrl = mountAnalyticsScene(el, data.series);
          analyticsSceneRef.current = ctrl;
          return () => {
            analyticsSceneRef.current = null;
            ctrl.dispose();
          };
        }}
      >
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#050811]/88 border border-[#00E5FF]/35 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#C3F5FF]">
            3D Telemetry Matrix · Last {range.toUpperCase()} · Simulated
          </span>
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-md bg-[#050811]/85 border border-[#24344D] px-2.5 py-1 text-[10px] font-mono text-[#BAC9CC]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#00E5FF]" />
            AI Auto
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#3B82F6]" />
            Field Tech
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#14B8A6]" />
            MTTR Ribbon
          </span>
        </div>
      </ThreeCanvas>

      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Total Downtime</span>
          <span className="font-display text-3xl font-bold text-[#E6E9F5] tabular-nums">
            {data.downtime}
          </span>
          <span className="text-xs font-mono text-[#10B981] inline-flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5" />
            {data.downtimeDelta}
          </span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Mean Time to Recover</span>
          <span className="font-display text-3xl font-bold text-[#00E5FF] tabular-nums">
            {data.mttr}
          </span>
          <span className="text-xs font-mono text-[#7D8C96] inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Target SLA ≤ 18.0 min
          </span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Recovery Success</span>
          <span className="font-display text-3xl font-bold text-[#A7F3D0] tabular-nums">
            {data.success}
          </span>
          <span className="text-xs font-mono text-[#14B8A6]">{data.faultTotal} total incidents</span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">AI Autonomous Share</span>
          <span className="font-display text-3xl font-bold text-[#C3F5FF] tabular-nums">
            {data.aiShare}
          </span>
          <span className="text-xs font-mono text-[#BAC9CC] inline-flex items-center gap-1">
            <Bot className="w-3.5 h-3.5 text-[#00E5FF]" />
            Zero truck-roll fixes
          </span>
        </div>
      </section>

      {/* Main Chart + Fault Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#E6E9F5]">
                Resolution Mix & MTTR Trend
              </h2>
              <p className="text-xs text-[#BAC9CC]">
                AI auto-resolved vs. field technician dispatches overlaid with recovery duration.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-[#BAC9CC]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#00E5FF]" />
                AI Auto
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#3B82F6]" />
                Field Tech
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#14B8A6]" />
                MTTR (m)
              </span>
            </div>
          </div>

          <div className="relative w-full overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto min-w-[440px]">
              {/* Horizontal gridlines */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const y = pad.top + innerH * frac;
                return (
                  <g key={frac}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={width - pad.right}
                      y2={y}
                      stroke="#2B374A"
                      strokeDasharray={frac === 1 ? undefined : '4 4'}
                    />
                    <text
                      x={pad.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#7D8C96] text-[10px] font-mono"
                    >
                      {Math.round(maxTotal * (1 - frac))}
                    </text>
                  </g>
                );
              })}

              {/* Stacked Bars */}
              {data.series.map((pt, i) => {
                const cx = pad.left + slotW * i + slotW / 2;
                const x = cx - barW / 2;
                const aiH = (pt.ai / maxTotal) * innerH;
                const fieldH = (pt.field / maxTotal) * innerH;
                const aiY = pad.top + innerH - aiH;
                const fieldY = aiY - fieldH;
                const active = hoverIdx === i;

                return (
                  <g
                    key={pt.label}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={cx - slotW / 2}
                      y={pad.top}
                      width={slotW}
                      height={innerH}
                      fill={active ? 'rgba(0,229,255,0.06)' : 'transparent'}
                    />
                    <rect
                      x={x}
                      y={aiY}
                      width={barW}
                      height={aiH}
                      rx={3}
                      fill="#00E5FF"
                      opacity={active ? 1 : 0.85}
                    />
                    <rect
                      x={x}
                      y={fieldY}
                      width={barW}
                      height={fieldH}
                      rx={3}
                      fill="#3B82F6"
                      opacity={active ? 1 : 0.85}
                    />
                    <text
                      x={cx}
                      y={height - 10}
                      textAnchor="middle"
                      className="fill-[#BAC9CC] text-[11px] font-mono"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}

              {/* MTTR Overlay Line */}
              <path d={linePath} fill="none" stroke="#14B8A6" strokeWidth={2.5} strokeLinejoin="round" />
              {data.series.map((pt, i) => {
                const cx = pad.left + slotW * i + slotW / 2;
                const cy = pad.top + innerH - ((pt.mttr - minMttr) / (maxMttr - minMttr)) * innerH;
                return (
                  <circle
                    key={`dot-${pt.label}`}
                    cx={cx}
                    cy={cy}
                    r={hoverIdx === i ? 5.5 : 3.5}
                    fill="#0A0E17"
                    stroke="#14B8A6"
                    strokeWidth={2}
                  />
                );
              })}

              {/* Right Axis MTTR Label */}
              <text
                x={width - pad.right + 8}
                y={pad.top + 4}
                className="fill-[#14B8A6] text-[10px] font-mono"
              >
                {maxMttr.toFixed(0)}m
              </text>
              <text
                x={width - pad.right + 8}
                y={pad.top + innerH + 4}
                className="fill-[#14B8A6] text-[10px] font-mono"
              >
                {minMttr.toFixed(0)}m
              </text>
            </svg>

            {hoverIdx !== null && (
              <div className="mt-2 rounded-lg bg-[#141925] border border-[#2B374A] px-3 py-2 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                <span className="text-[#E6E9F5] font-semibold">
                  {data.series[hoverIdx].label}
                </span>
                <span className="text-[#00E5FF]">AI Auto: {data.series[hoverIdx].ai}</span>
                <span className="text-[#3B82F6]">Field Tech: {data.series[hoverIdx].field}</span>
                <span className="text-[#14B8A6]">MTTR: {data.series[hoverIdx].mttr} min</span>
              </div>
            )}
          </div>
        </div>

        {/* Fault Distribution */}
        <div className="lg:col-span-4 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#E6E9F5]">
              Fault Distribution
            </h2>
            <p className="text-xs text-[#BAC9CC]">
              Primary anomaly classes across {data.faultTotal} logged events.
            </p>
          </div>
          <div className="flex flex-col gap-4 mt-1">
            {data.faults.map((f) => (
              <div key={f.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#DFE2F0] font-medium">{f.label}</span>
                  <span className="font-mono text-[#E6E9F5] tabular-nums">{f.pct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#070A12] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${f.pct}%`, backgroundColor: f.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benchmarks & Regions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Technician Benchmarks */}
        <div className="lg:col-span-5 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#E6E9F5]">
              Technician Benchmarks
            </h2>
            <button
              type="button"
              onClick={() => setSortByFastest((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#21293A] border border-[#2B374A] text-[11px] font-semibold text-[#C3F5FF] hover:border-[#00E5FF]/60 cursor-pointer"
            >
              <ArrowUpDown className="w-3 h-3" />
              {sortByFastest ? 'Fastest MTTR' : 'Most Resolved'}
            </button>
          </div>
          <div className="flex flex-col divide-y divide-[#2B374A]">
            {sortedTechs.map((t) => (
              <div key={t.name} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#E6E9F5]">{t.name}</p>
                  <p className="text-[11px] font-mono text-[#7D8C96]">
                    {t.zone} · SLA {t.sla}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-sm font-bold text-[#00E5FF] font-mono">{t.mttrMin}m</p>
                  <p className="text-[11px] text-[#BAC9CC]">{t.resolved} resolved</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Regional Performance */}
        <div className="lg:col-span-7 rounded-xl bg-[#19202E] border border-[#2B374A] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#2B374A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-[#E6E9F5]">
              Regional Performance
            </h2>
            <select
              aria-label="Filter region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-1.5 text-xs text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
            >
              <option value="all">All Regions</option>
              {REGIONS.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#2B374A] bg-[#141925] text-[11px] font-mono uppercase tracking-wider text-[#7D8C96]">
                  <th className="py-3 px-4">Region</th>
                  <th className="py-3 px-4">Hubs</th>
                  <th className="py-3 px-4">Uptime</th>
                  <th className="py-3 px-4">MTTR</th>
                  <th className="py-3 px-4">AI Share</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B374A] text-sm">
                {filteredRegions.map((r) => (
                  <tr key={r.name} className="hover:bg-[#21293A]/40">
                    <td className="py-3 px-4 font-semibold text-[#E6E9F5]">{r.name}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#BAC9CC] tabular-nums">
                      {r.hubs}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#A7F3D0] tabular-nums">
                      {r.uptime}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#DFE2F0] tabular-nums">
                      {r.mttr}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#00E5FF] tabular-nums">
                      {r.aiShare}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          r.status === 'Optimal'
                            ? 'bg-[#064E3B]/70 text-[#A7F3D0] border-[#10B981]/30'
                            : 'bg-[#78350F]/60 text-[#FDE68A] border-[#F59E0B]/35'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </DashboardLayout>
  );
};
