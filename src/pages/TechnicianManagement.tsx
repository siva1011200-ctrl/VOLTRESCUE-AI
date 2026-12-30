import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Navigation,
  ShieldCheck,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { useVoltRescue } from '../context/VoltRescueContext';
import {
  TechDispatchSceneController,
  mountTechDispatchScene,
} from '../three/scenes/techDispatchScene';
import { Technician, TechStatus } from '../types';

const STATUS_OPTIONS: { value: 'all' | TechStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'en_route', label: 'En Route' },
  { value: 'on_site', label: 'On Site' },
];

const ZONES = ['all', 'Zone North', 'Zone East', 'Zone Central', 'Zone South'];

const DISPATCH_TARGETS = [
  { value: 'ST-402 · INC-8841', label: 'ST-402 · Downtown Hub (INC-8841)' },
  { value: 'ST-419 · INC-8845', label: 'ST-419 · Tech Park East (INC-8845)' },
  { value: 'ST-209 · MNT-204', label: 'ST-209 · Midtown West (MNT-204)' },
];

function getStatusAccent(status: TechStatus) {
  if (status === 'available') {
    return {
      text: 'text-[#A7F3D0]',
      bg: 'bg-[#064E3B]/70 border-[#10B981]/30',
      bar: 'bg-[#10B981]',
    };
  }
  if (status === 'en_route') {
    return {
      text: 'text-[#C3F5FF]',
      bg: 'bg-[#00363D]/70 border-[#00E5FF]/35',
      bar: 'bg-[#00E5FF]',
    };
  }
  return {
    text: 'text-[#FDE68A]',
    bg: 'bg-[#78350F]/60 border-[#F59E0B]/35',
    bar: 'bg-[#F59E0B]',
  };
}

export const TechnicianManagement: React.FC = () => {
  const { technicians, dispatchTechnician, navigate } = useVoltRescue();
  const [statusFilter, setStatusFilter] = useState<'all' | TechStatus>('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [brokenAvatars, setBrokenAvatars] = useState<Record<string, boolean>>({});
  const [profileTech, setProfileTech] = useState<Technician | null>(null);
  const [dispatchTech, setDispatchTech] = useState<Technician | null>(null);
  const [targetStation, setTargetStation] = useState(DISPATCH_TARGETS[0].value);
  const [dispatchNotes, setDispatchNotes] = useState('');
  const techSceneRef = useRef<TechDispatchSceneController | null>(null);

  useEffect(() => {
    techSceneRef.current?.syncTechs(technicians);
  }, [technicians]);

  const availableDelta = useMemo(
    () => technicians.filter((t) => t.status === 'available').length - 2,
    [technicians]
  );
  const enRouteDelta = useMemo(
    () => technicians.filter((t) => t.status === 'en_route').length - 2,
    [technicians]
  );
  const onSiteDelta = useMemo(
    () => technicians.filter((t) => t.status === 'on_site').length - 2,
    [technicians]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return technicians.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (zoneFilter !== 'all' && t.zone !== zoneFilter) return false;
      if (q) {
        const hay = `${t.id} ${t.name} ${t.role} ${t.zone} ${t.assignment} ${t.location} ${t.skills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [technicians, statusFilter, zoneFilter, search]);

  const handleDispatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchTech) return;
    dispatchTechnician(dispatchTech.id, targetStation, dispatchNotes.trim() || undefined);
    setDispatchTech(null);
    setDispatchNotes('');
  };

  return (
    <DashboardLayout
      searchPlaceholder="Filter technicians, zones, skills..."
      localSearchValue={search}
      onLocalSearchChange={setSearch}
      statusNote={`${technicians.filter((t) => t.status === 'available').length} active roster ready`}
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            Field Operations
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#E6E9F5] tracking-tight mt-1">
            Technician Management
          </h1>
          <p className="text-sm text-[#BAC9CC] mt-1">
            Coordinate regional field specialists, monitor active repairs, and dispatch rapid response teams.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('station-network')}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#21293A] border border-[#2B374A] hover:border-[#00E5FF]/60 px-4 py-2.5 text-sm font-semibold text-[#E6E9F5] transition-colors cursor-pointer shrink-0"
        >
          <MapPin className="w-4 h-4 text-[#00E5FF]" />
          View Fleet on Map
        </button>
      </div>

      {/* Interactive 3D Field Dispatch Grid */}
      <ThreeCanvas
        className="w-full h-[270px] sm:h-[310px]"
        ariaLabel="3D Field Dispatch Grid visualization showing technician units orbiting and routing to hubs"
        fallbackTitle="3D Field Dispatch Grid"
        onMount={(el) => {
          const ctrl = mountTechDispatchScene(el, technicians);
          techSceneRef.current = ctrl;
          return () => {
            techSceneRef.current = null;
            ctrl.dispose();
          };
        }}
      >
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#050811]/88 border border-[#00E5FF]/35 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#C3F5FF]">
            3D Field Dispatch Grid · Simulated
          </span>
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-md bg-[#050811]/85 border border-[#24344D] px-2.5 py-1 text-[10px] font-mono text-[#BAC9CC]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#00E5FF]" />
            En Route
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
            On Site
          </span>
        </div>
      </ThreeCanvas>

      {/* Fleet KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#BAC9CC]">Total Field Techs</span>
          <span className="font-display text-3xl font-bold text-[#E6E9F5] tabular-nums">18</span>
          <span className="text-xs font-mono text-[#7D8C96]">4 metro coverage zones</span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#BAC9CC]">Available Standby</span>
          <span className="font-display text-3xl font-bold text-[#A7F3D0] tabular-nums">
            {7 + availableDelta}
          </span>
          <span className="text-xs font-mono text-[#14B8A6]">Ready for rapid dispatch</span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#BAC9CC]">En Route</span>
          <span className="font-display text-3xl font-bold text-[#00E5FF] tabular-nums">
            {5 + enRouteDelta}
          </span>
          <span className="text-xs font-mono text-[#BAC9CC]">Avg ETA 8.4 min</span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#BAC9CC]">On Site Repairing</span>
          <span className="font-display text-3xl font-bold text-[#FDE68A] tabular-nums">
            {6 + onSiteDelta}
          </span>
          <span className="text-xs font-mono text-[#BAC9CC]">97.4% first-visit fix</span>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="rounded-xl bg-[#141925] border border-[#2B374A] p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00E5FF] text-[#00363D]'
                    : 'bg-[#19202E] border border-[#2B374A] text-[#BAC9CC] hover:text-[#E6E9F5] hover:border-[#00E5FF]/40'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="zone-filter" className="text-xs text-[#BAC9CC] whitespace-nowrap">
            Zone
          </label>
          <select
            id="zone-filter"
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-1.5 text-xs text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
          >
            {ZONES.map((z) => (
              <option key={z} value={z}>
                {z === 'all' ? 'All Zones' : z}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Technician Roster Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-10 text-center">
          <p className="text-base font-semibold text-[#E6E9F5]">No technicians match current filters</p>
          <p className="text-sm text-[#BAC9CC] mt-1">Adjust status, zone, or search keywords to view field roster.</p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setZoneFilter('all');
              setSearch('');
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-xs font-semibold text-[#00E5FF] hover:border-[#00E5FF] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((tech) => {
            const accent = getStatusAccent(tech.status);
            const hasAvatar = Boolean(tech.avatar) && !brokenAvatars[tech.id];

            return (
              <article
                key={tech.id}
                className="rounded-xl bg-[#19202E] border border-[#2B374A] hover:border-[#00E5FF]/40 transition-colors p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {hasAvatar ? (
                        <img
                          src={tech.avatar}
                          alt={tech.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenAvatars((prev) => ({ ...prev, [tech.id]: true }))
                          }
                          className="w-12 h-12 rounded-full object-cover border border-[#2B374A] shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-[#21293A] border border-[#2B374A] flex items-center justify-center text-sm font-bold text-[#C3F5FF] shrink-0">
                          {tech.initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h2 className="font-display text-base font-bold text-[#E6E9F5] truncate">
                          {tech.name}
                        </h2>
                        <p className="text-xs text-[#BAC9CC] truncate">{tech.role}</p>
                        <p className="text-[11px] font-mono text-[#7D8C96] mt-0.5">
                          {tech.id} · {tech.zone}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${accent.bg} ${accent.text}`}
                    >
                      {tech.statusLabel}
                    </span>
                  </div>

                  {/* Skills line (clean unboxed text) */}
                  <div className="text-xs text-[#BAC9CC] border-y border-[#2B374A] py-2.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#7D8C96] block mb-1">
                      Certified Skills
                    </span>
                    <p className="text-[#DFE2F0] leading-relaxed">{tech.skills.join(' · ')}</p>
                  </div>

                  {/* Assignment / Standby status */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-[#BAC9CC] truncate">
                        {tech.status === 'available' ? tech.location : tech.assignment}
                      </span>
                      <span className="font-mono text-[#E6E9F5] tabular-nums shrink-0">
                        {tech.etaOrProgress}
                      </span>
                    </div>

                    {tech.status !== 'available' ? (
                      <div className="h-1.5 w-full rounded-full bg-[#070A12] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${accent.bar}`}
                          style={{ width: `${tech.progress}%` }}
                        />
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-[11px] text-[#7D8C96] font-mono">
                        <span>SLA Fix Rate: {tech.sla}</span>
                        <span className="text-[#14B8A6]">Standby Ready</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setProfileTech(tech)}
                    className="rounded-lg bg-[#21293A] border border-[#2B374A] hover:border-[#00E5FF]/50 px-3 py-2 text-xs font-semibold text-[#E6E9F5] transition-colors cursor-pointer"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDispatchTech(tech);
                      setTargetStation(DISPATCH_TARGETS[0].value);
                      setDispatchNotes('');
                    }}
                    className="rounded-lg bg-[#00E5FF] hover:bg-[#3CEBFF] px-3 py-2 text-xs font-semibold text-[#00363D] transition-colors cursor-pointer"
                  >
                    Assign / Dispatch
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Profile Modal */}
      {profileTech && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0E17]/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Technician Profile"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#19202E] border border-[#2B374A] p-6 shadow-2xl flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {profileTech.avatar && !brokenAvatars[profileTech.id] ? (
                  <img
                    src={profileTech.avatar}
                    alt={profileTech.name}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border border-[#2B374A]"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[#21293A] border border-[#2B374A] flex items-center justify-center text-base font-bold text-[#C3F5FF]">
                    {profileTech.initials}
                  </div>
                )}
                <div>
                  <h3 className="font-display text-lg font-bold text-[#E6E9F5]">
                    {profileTech.name}
                  </h3>
                  <p className="text-xs text-[#BAC9CC]">{profileTech.role}</p>
                  <p className="text-[11px] font-mono text-[#00E5FF] mt-0.5">
                    {profileTech.id} · {profileTech.zone}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileTech(null)}
                aria-label="Close profile"
                className="p-1.5 rounded-lg text-[#BAC9CC] hover:bg-[#21293A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 text-sm">
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3 flex items-start gap-2.5">
                <Wrench className="w-4 h-4 text-[#00E5FF] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-mono uppercase text-[#7D8C96]">Vehicle Kit</p>
                  <p className="text-[#E6E9F5] mt-0.5">{profileTech.kit}</p>
                </div>
              </div>
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3 flex items-start gap-2.5">
                <Navigation className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-mono uppercase text-[#7D8C96]">Current Assignment</p>
                  <p className="text-[#E6E9F5] mt-0.5">{profileTech.assignment}</p>
                  <p className="text-xs text-[#BAC9CC] mt-0.5">{profileTech.location}</p>
                </div>
              </div>
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-mono uppercase text-[#7D8C96]">30-Day Fix Rate SLA</p>
                  <p className="text-[#E6E9F5] font-mono mt-0.5 tabular-nums">{profileTech.sla}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setProfileTech(null)}
                className="px-4 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-xs font-semibold text-[#E6E9F5] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = profileTech;
                  setProfileTech(null);
                  setDispatchTech(chosen);
                }}
                className="px-4 py-2 rounded-lg bg-[#00E5FF] text-xs font-semibold text-[#00363D] cursor-pointer"
              >
                Dispatch Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dispatch Modal */}
      {dispatchTech && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0E17]/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Assign and Dispatch Technician"
        >
          <form
            onSubmit={handleDispatchSubmit}
            className="w-full max-w-md rounded-2xl bg-[#19202E] border border-[#2B374A] p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#E6E9F5] flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-[#00E5FF]" />
                  Dispatch Technician
                </h3>
                <p className="text-xs text-[#BAC9CC] mt-1">
                  Assigning <span className="text-[#E6E9F5] font-semibold">{dispatchTech.name}</span> ({dispatchTech.zone})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDispatchTech(null)}
                aria-label="Close dispatch modal"
                className="p-1.5 rounded-lg text-[#BAC9CC] hover:bg-[#21293A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="dispatch-station" className="text-xs font-medium text-[#BAC9CC]">
                Target Station & Incident
              </label>
              <select
                id="dispatch-station"
                value={targetStation}
                onChange={(e) => setTargetStation(e.target.value)}
                className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2.5 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
              >
                {DISPATCH_TARGETS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="dispatch-notes" className="text-xs font-medium text-[#BAC9CC]">
                Field Notes / Spare Parts Required
              </label>
              <textarea
                id="dispatch-notes"
                rows={3}
                value={dispatchNotes}
                onChange={(e) => setDispatchNotes(e.target.value)}
                placeholder="e.g. Bring Bay #7 solenoid latch replacement kit..."
                className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] placeholder:text-[#7D8C96] focus:border-[#00E5FF] focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDispatchTech(null)}
                className="px-4 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-xs font-semibold text-[#E6E9F5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00E5FF] hover:bg-[#3CEBFF] text-xs font-semibold text-[#00363D] cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm Dispatch
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};
