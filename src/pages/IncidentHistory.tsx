import React, { useMemo, useState } from 'react';
import { Bot, CheckCircle2, Clock, Eye, ShieldCheck, X } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { useVoltRescue } from '../context/VoltRescueContext';
import { mountIncidentTimelineScene } from '../three/scenes/incidentTimelineScene';
import { IncidentRecord, IncidentSeverity, IncidentStatus } from '../types';

const SEVERITIES: { value: 'all' | IncidentSeverity; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'Critical', label: 'Critical' },
  { value: 'High', label: 'High' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Low', label: 'Low' },
];

function severityBadge(sev: IncidentSeverity) {
  if (sev === 'Critical') return 'bg-[#93000A]/70 text-[#FFDAD6] border-[#FFB4AB]/30';
  if (sev === 'High') return 'bg-[#78350F]/70 text-[#FDE68A] border-[#F59E0B]/35';
  if (sev === 'Medium') return 'bg-[#1E3A8A]/55 text-[#BFDBFE] border-[#3B82F6]/35';
  return 'bg-[#21293A] text-[#BAC9CC] border-[#2B374A]';
}

function statusBadge(status: IncidentStatus) {
  if (status === 'Verified') return 'bg-[#064E3B]/70 text-[#A7F3D0] border-[#10B981]/30';
  if (status === 'In Progress') return 'bg-[#00363D]/70 text-[#C3F5FF] border-[#00E5FF]/35';
  return 'bg-[#78350F]/60 text-[#FDE68A] border-[#F59E0B]/35';
}

export const IncidentHistory: React.FC = () => {
  const { incidents, verifyIncident } = useVoltRescue();
  const [severityFilter, setSeverityFilter] = useState<'all' | IncidentSeverity>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | IncidentStatus>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'severity' | 'duration'>('newest');
  const [search, setSearch] = useState('');
  const [activeIncidentId, setActiveIncidentId] = useState<string | null>(null);

  const activeIncident: IncidentRecord | null = useMemo(
    () => (activeIncidentId ? incidents.find((i) => i.id === activeIncidentId) ?? null : null),
    [incidents, activeIncidentId]
  );

  const verifiedCount = useMemo(
    () => incidents.filter((i) => i.status === 'Verified').length,
    [incidents]
  );
  const aiCount = useMemo(() => incidents.filter((i) => i.isAi).length, [incidents]);
  const avgDuration = useMemo(() => {
    if (!incidents.length) return '0.0 min';
    const total = incidents.reduce((sum, i) => sum + i.durationMin, 0);
    return `${(total / incidents.length).toFixed(1)} min`;
  }, [incidents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents
      .filter((i) => {
        if (severityFilter !== 'all' && i.severity !== severityFilter) return false;
        if (statusFilter !== 'all' && i.status !== statusFilter) return false;
        if (q) {
          const hay = `${i.id} ${i.station} ${i.category} ${i.tech} ${i.severity} ${i.status}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'severity') return b.sevRank - a.sevRank || a.order - b.order;
        if (sortBy === 'duration') return b.durationMin - a.durationMin;
        return a.order - b.order;
      });
  }, [incidents, severityFilter, statusFilter, sortBy, search]);

  return (
    <DashboardLayout
      searchPlaceholder="Search incident ID, station, root cause..."
      localSearchValue={search}
      onLocalSearchChange={setSearch}
      statusNote={`${verifiedCount}/${incidents.length} verified`}
    >
      {/* Header */}
      <div>
        <p className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
          Audit Ledger
        </p>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-[#E6E9F5] tracking-tight mt-1">
          Incident History
        </h1>
        <p className="text-sm text-[#BAC9CC] mt-1">
          Review resolved faults, inspect autonomous recovery timelines, and verify active recoveries.
        </p>
      </div>

      {/* Interactive 3D Incident Investigation Timeline */}
      <ThreeCanvas
        className="w-full h-[260px] sm:h-[300px]"
        ariaLabel="Interactive 3D incident investigation timeline where severity crystals can be clicked to open resolution details"
        fallbackTitle="3D Incident Timeline"
        onMount={(el) => {
          const ctrl = mountIncidentTimelineScene(el, incidents, (id) => {
            setActiveIncidentId(id);
          });
          return () => ctrl.dispose();
        }}
      >
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#050811]/88 border border-[#3B82F6]/45 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#BFDBFE]">
            3D Incident Timeline · Click Any Crystal · Simulated
          </span>
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-md bg-[#050811]/85 border border-[#24344D] px-2.5 py-1 text-[10px] font-mono text-[#BAC9CC]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#FF5A6E]" />
            Critical
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
            High
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
            Medium
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#64748B]" />
            Low
          </span>
        </div>
      </ThreeCanvas>

      {/* KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Logged Incidents</span>
          <span className="font-display text-3xl font-bold text-[#E6E9F5] tabular-nums">
            {incidents.length}
          </span>
          <span className="text-xs font-mono text-[#7D8C96]">Current audit window</span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Verified Recoveries</span>
          <span className="font-display text-3xl font-bold text-[#A7F3D0] tabular-nums">
            {verifiedCount} / {incidents.length}
          </span>
          <span className="text-xs font-mono text-[#14B8A6]">Closed with telemetry pass</span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">AI Auto-Resolved</span>
          <span className="font-display text-3xl font-bold text-[#00E5FF] tabular-nums">
            {aiCount}
          </span>
          <span className="text-xs font-mono text-[#BAC9CC] inline-flex items-center gap-1">
            <Bot className="w-3.5 h-3.5 text-[#00E5FF]" />
            Autonomous recovery
          </span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Avg Resolution Time</span>
          <span className="font-display text-3xl font-bold text-[#C3F5FF] tabular-nums">
            {avgDuration}
          </span>
          <span className="text-xs font-mono text-[#7D8C96] inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            End-to-end SLA
          </span>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="rounded-xl bg-[#141925] border border-[#2B374A] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {SEVERITIES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSeverityFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                severityFilter === opt.value
                  ? 'bg-[#00E5FF] text-[#00363D]'
                  : 'bg-[#19202E] border border-[#2B374A] text-[#BAC9CC] hover:text-[#E6E9F5]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="status-filter" className="text-xs text-[#BAC9CC]">
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | IncidentStatus)}
              className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-1.5 text-xs text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Verified">Verified</option>
              <option value="In Progress">In Progress</option>
              <option value="Monitoring">Monitoring</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-filter" className="text-xs text-[#BAC9CC]">
              Sort
            </label>
            <select
              id="sort-filter"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'severity' | 'duration')}
              className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-1.5 text-xs text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="severity">Highest Severity</option>
              <option value="duration">Longest Duration</option>
            </select>
          </div>
        </div>
      </section>

      {/* Audit Ledger Table */}
      <section className="rounded-xl bg-[#19202E] border border-[#2B374A] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2B374A] flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#E6E9F5]">
            Incident Audit Ledger
          </h2>
          <span className="font-mono text-xs text-[#7D8C96] tabular-nums">
            {filtered.length} records
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#E6E9F5]">No incidents match your filters</p>
            <button
              type="button"
              onClick={() => {
                setSeverityFilter('all');
                setStatusFilter('all');
                setSearch('');
              }}
              className="mt-3 px-4 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-xs font-semibold text-[#00E5FF] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#2B374A] bg-[#141925] text-[11px] font-mono uppercase tracking-wider text-[#7D8C96]">
                  <th className="py-3 px-4">Incident ID</th>
                  <th className="py-3 px-4">Station</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Resolver</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B374A] text-sm">
                {filtered.map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => setActiveIncidentId(inc.id)}
                    className="hover:bg-[#21293A]/50 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-semibold text-[#E6E9F5]">{inc.id}</p>
                      <p className="text-[11px] text-[#7D8C96]">{inc.time}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#DFE2F0]">
                      {inc.station}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#BAC9CC]">{inc.category}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border ${severityBadge(
                          inc.severity
                        )}`}
                      >
                        {inc.severity}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#DFE2F0]">
                      <span className="inline-flex items-center gap-1.5">
                        {inc.isAi && <Bot className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />}
                        {inc.tech}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#BAC9CC] tabular-nums whitespace-nowrap">
                      {inc.duration}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${statusBadge(
                          inc.status
                        )}`}
                      >
                        {inc.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveIncidentId(inc.id);
                        }}
                        aria-label={`Inspect ${inc.id}`}
                        className="p-1.5 rounded bg-[#141925] border border-[#2B374A] text-[#BAC9CC] hover:text-[#00E5FF] hover:border-[#00E5FF]/50 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Resolution Detail Modal */}
      {activeIncident && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0E17]/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Incident Resolution Details"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#19202E] border border-[#2B374A] p-6 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-[#00E5FF]">{activeIncident.id}</p>
                <h3 className="font-display text-lg font-bold text-[#E6E9F5] mt-0.5">
                  {activeIncident.category}
                </h3>
                <p className="text-xs text-[#BAC9CC] mt-0.5">{activeIncident.station}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveIncidentId(null)}
                aria-label="Close incident detail"
                className="p-1.5 rounded-lg text-[#BAC9CC] hover:bg-[#21293A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3">
                <span className="font-mono text-[10px] uppercase text-[#7D8C96]">Severity</span>
                <p className="font-semibold text-[#E6E9F5] mt-0.5">{activeIncident.severity}</p>
              </div>
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3">
                <span className="font-mono text-[10px] uppercase text-[#7D8C96]">Duration</span>
                <p className="font-mono font-semibold text-[#E6E9F5] mt-0.5 tabular-nums">
                  {activeIncident.duration}
                </p>
              </div>
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3 col-span-2 sm:col-span-1">
                <span className="font-mono text-[10px] uppercase text-[#7D8C96]">Confidence</span>
                <p className="font-mono font-semibold text-[#00E5FF] mt-0.5 tabular-nums">
                  {activeIncident.confidence}
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-4">
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-[#7D8C96] mb-1.5">
                Root Cause & Resolution Summary
              </h4>
              <p className="text-sm text-[#DFE2F0] leading-relaxed">{activeIncident.summary}</p>
            </div>

            <div>
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-[#7D8C96] mb-2.5 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#14B8A6]" />
                Recovery Verification Timeline
              </h4>
              <ol className="flex flex-col gap-2 border-l border-[#2B374A] pl-4 ml-1">
                {activeIncident.timeline.map((step, i) => (
                  <li key={`${activeIncident.id}-t-${i}`} className="relative text-xs text-[#DFE2F0]">
                    <span className="absolute -left-[21px] top-1 w-2 h-2 rounded-full bg-[#00E5FF]" />
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2B374A]">
              <button
                type="button"
                onClick={() => setActiveIncidentId(null)}
                className="px-4 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-xs font-semibold text-[#E6E9F5] cursor-pointer"
              >
                Close
              </button>
              {activeIncident.status !== 'Verified' && (
                <button
                  type="button"
                  onClick={() => {
                    verifyIncident(activeIncident.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00E5FF] hover:bg-[#3CEBFF] text-xs font-semibold text-[#00363D] cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verify & Close Incident
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
