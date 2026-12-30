import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  BellRing,
  CheckCircle2,
  Eye,
  Lock,
  Navigation,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { useVoltRescue } from '../context/VoltRescueContext';
import {
  DriverImpactSceneController,
  mountDriverImpactScene,
} from '../three/scenes/driverImpactScene';
import { AffectedRider, RiderStatus } from '../types';

const STATUS_FILTERS: { value: 'all' | RiderStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'Pack Reserved', label: 'Pack Reserved' },
  { value: 'Notified', label: 'Notified' },
  { value: 'En Route', label: 'En Route' },
  { value: 'Needs Reserve', label: 'Needs Reserve' },
];

const ALT_STATIONS = [
  { value: 'ST-305 · Civic Plaza', dist: '+0.9 km', eta: '+3 min' },
  { value: 'ST-118 · Midtown', dist: '+1.4 km', eta: '+4 min' },
  { value: 'ST-610 · University Gate', dist: '+1.8 km', eta: '+5 min' },
  { value: 'ST-224 · North Depot', dist: '+0.7 km', eta: '+2 min' },
];

const CHANNELS = [
  'Push + In-App Navigation',
  'Push + SMS Fallback',
  'Priority Voice + Push',
];

function statusClasses(status: RiderStatus) {
  if (status === 'Pack Reserved') return 'bg-[#064E3B]/70 text-[#A7F3D0] border-[#10B981]/30';
  if (status === 'En Route') return 'bg-[#00363D]/70 text-[#C3F5FF] border-[#00E5FF]/35';
  if (status === 'Notified') return 'bg-[#1E3A8A]/50 text-[#BFDBFE] border-[#3B82F6]/35';
  return 'bg-[#78350F]/60 text-[#FDE68A] border-[#F59E0B]/35';
}

export const DriverImpact: React.FC = () => {
  const {
    riders,
    protectionLog,
    reserveRiderPack,
    reserveAllPendingRiders,
    updateRiderAlternative,
    sendRiderAlert,
  } = useVoltRescue();

  const [statusFilter, setStatusFilter] = useState<'all' | RiderStatus>('all');
  const [hubFilter, setHubFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(riders[0]?.id ?? '');
  const [channel, setChannel] = useState(CHANNELS[0]);
  const [detailRider, setDetailRider] = useState<AffectedRider | null>(null);

  const selectedRider = useMemo(
    () => riders.find((r) => r.id === selectedId) ?? riders[0],
    [riders, selectedId]
  );

  const driverSceneRef = useRef<DriverImpactSceneController | null>(null);

  useEffect(() => {
    if (selectedRider) {
      driverSceneRef.current?.setSelectedRoute(selectedRider.id, selectedRider.alternative);
    }
  }, [selectedRider]);

  const reservedCount = useMemo(
    () => riders.filter((r) => r.status === 'Pack Reserved').length,
    [riders]
  );

  const pendingCount = useMemo(
    () => riders.filter((r) => r.status === 'Needs Reserve').length,
    [riders]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return riders.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (hubFilter !== 'all' && r.faultedHub !== hubFilter) return false;
      if (q) {
        const hay = `${r.id} ${r.faultedHub} ${r.faultedName} ${r.alternative} ${r.scooterModel} ${r.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [riders, statusFilter, hubFilter, search]);

  return (
    <DashboardLayout
      searchPlaceholder="Search rider ID, hub, scooter model..."
      localSearchValue={search}
      onLocalSearchChange={setSearch}
      statusNote={`${reservedCount}/${riders.length} packs locked`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            Rider Protection Console
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#E6E9F5] tracking-tight mt-1">
            Driver Impact
          </h1>
          <p className="text-sm text-[#BAC9CC] mt-1">
            Proactively reroute EV riders away from faulted hubs and guarantee reserved battery packs nearby.
          </p>
        </div>

        <button
          type="button"
          onClick={reserveAllPendingRiders}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00E5FF] hover:bg-[#3CEBFF] px-4 py-2.5 text-sm font-semibold text-[#00363D] transition-colors cursor-pointer shrink-0"
        >
          <Lock className="w-4 h-4" />
          Reserve All Pending{pendingCount > 0 ? ` (${pendingCount})` : ''}
        </button>
      </div>

      {/* Interactive 3D Reroute Visualization */}
      <ThreeCanvas
        className="w-full h-[260px] sm:h-[300px]"
        ariaLabel="3D rider reroute visualization showing arcs from the faulted hub to healthy fallback stations"
        fallbackTitle="3D Reroute Network"
        onMount={(el) => {
          const ctrl = mountDriverImpactScene(el);
          driverSceneRef.current = ctrl;
          if (selectedRider) {
            ctrl.setSelectedRoute(selectedRider.id, selectedRider.alternative);
          }
          return () => {
            driverSceneRef.current = null;
            ctrl.dispose();
          };
        }}
      >
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#050811]/88 border border-[#14B8A6]/40 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#9AFFEE]">
            3D Reroute Corridors · Simulated
          </span>
        </div>
        {selectedRider && (
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-[#050811]/88 border border-[#24344D] px-2.5 py-1 text-[10px] font-mono text-[#C3F5FF]">
            Active Arc: {selectedRider.faultedHub} → {selectedRider.alternative} ({selectedRider.etaDelta})
          </div>
        )}
      </ThreeCanvas>

      {/* KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Affected Riders</span>
          <span className="font-display text-3xl font-bold text-[#E6E9F5] tabular-nums">
            {riders.length}
          </span>
          <span className="text-xs font-mono text-[#7D8C96]">Active reroute cohort</span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Packs Reserved</span>
          <span className="font-display text-3xl font-bold text-[#A7F3D0] tabular-nums">
            {reservedCount} / {riders.length}
          </span>
          <span className="text-xs font-mono text-[#14B8A6]">Locked at fallback bays</span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Avg Reroute Delta</span>
          <span className="font-display text-3xl font-bold text-[#00E5FF] tabular-nums">
            +1.1 km
          </span>
          <span className="text-xs font-mono text-[#BAC9CC]">~3.4 min added ETA</span>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-[#BAC9CC]">Stranded Riders</span>
          <span className="font-display text-3xl font-bold text-[#10B981] tabular-nums">0</span>
          <span className="text-xs font-mono text-[#14B8A6]">Zero-strand SLA intact</span>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="rounded-xl bg-[#141925] border border-[#2B374A] p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === opt.value
                  ? 'bg-[#00E5FF] text-[#00363D]'
                  : 'bg-[#19202E] border border-[#2B374A] text-[#BAC9CC] hover:text-[#E6E9F5]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="hub-filter" className="text-xs text-[#BAC9CC] whitespace-nowrap">
            Impacted Hub
          </label>
          <select
            id="hub-filter"
            value={hubFilter}
            onChange={(e) => setHubFilter(e.target.value)}
            className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-1.5 text-xs text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
          >
            <option value="all">All Faulted Hubs</option>
            <option value="ST-402">ST-402 · Downtown Hub</option>
            <option value="ST-209">ST-209 · Midtown West</option>
            <option value="ST-514">ST-514 · Harbor South</option>
          </select>
        </div>
      </section>

      {/* Main Split View */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Queue Table */}
        <div className="lg:col-span-8 rounded-xl bg-[#19202E] border border-[#2B374A] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#2B374A] flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#E6E9F5]">
                Affected Riders Queue
              </h2>
              <p className="text-xs text-[#BAC9CC] mt-0.5">
                Click any row to inspect push preview and override fallback station.
              </p>
            </div>
            <span className="font-mono text-xs text-[#7D8C96] tabular-nums">
              {filtered.length} shown
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[#E6E9F5]">No riders match your filters</p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setHubFilter('all');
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
                    <th className="py-3 px-4">Rider</th>
                    <th className="py-3 px-4">SoC / Range</th>
                    <th className="py-3 px-4">Faulted Hub</th>
                    <th className="py-3 px-4">Alternative Hub</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B374A] text-sm">
                  {filtered.map((rider) => {
                    const isSelected = selectedRider?.id === rider.id;
                    return (
                      <tr
                        key={rider.id}
                        onClick={() => setSelectedId(rider.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#21293A]/90' : 'hover:bg-[#21293A]/40'
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <p className="font-mono font-semibold text-[#E6E9F5]">#{rider.id}</p>
                          <p className="text-[11px] text-[#7D8C96]">{rider.scooterModel}</p>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <p className={`font-semibold ${rider.soc <= 15 ? 'text-[#FFB4AB]' : 'text-[#FDE68A]'}`}>
                            {rider.soc}%
                          </p>
                          <p className="text-[11px] text-[#7D8C96]">{rider.rangeKm}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-mono text-xs text-[#E6E9F5]">{rider.faultedHub}</p>
                          <p className="text-[11px] text-[#7D8C96]">{rider.faultedName}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-medium text-[#C3F5FF]">{rider.alternative}</p>
                          <p className="text-[11px] font-mono text-[#7D8C96] tabular-nums">
                            {rider.delta} · {rider.etaDelta}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${statusClasses(
                              rider.status
                            )}`}
                          >
                            {rider.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {rider.status === 'Needs Reserve' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  reserveRiderPack(rider.id);
                                }}
                                className="px-2.5 py-1 rounded bg-[#00E5FF] text-[#00363D] text-[11px] font-semibold cursor-pointer"
                              >
                                Reserve
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailRider(rider);
                              }}
                              aria-label={`Inspect rider ${rider.id}`}
                              className="p-1.5 rounded bg-[#141925] border border-[#2B374A] text-[#BAC9CC] hover:text-[#00E5FF] hover:border-[#00E5FF]/50 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Preview Console & Protection Feed */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {selectedRider && (
            <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#E6E9F5] flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#00E5FF]" />
                  Rider App Push Preview
                </h2>
                <span className="font-mono text-xs text-[#C3F5FF]">#{selectedRider.id}</span>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="alt-station-select" className="text-xs text-[#BAC9CC]">
                  Alternative Station
                </label>
                <select
                  id="alt-station-select"
                  value={selectedRider.alternative}
                  onChange={(e) => {
                    const found = ALT_STATIONS.find((a) => a.value === e.target.value);
                    if (found) {
                      updateRiderAlternative(selectedRider.id, found.value, found.dist, found.eta);
                    }
                  }}
                  className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-xs text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                >
                  {ALT_STATIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.value} ({a.dist} · {a.eta})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="channel-select" className="text-xs text-[#BAC9CC]">
                  Notification Channel
                </label>
                <select
                  id="channel-select"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-xs text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                >
                  {CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>

              {/* Phone notification mock */}
              <div className="rounded-2xl bg-[#070A12] border border-[#2B374A] p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between text-[10px] font-mono text-[#7D8C96]">
                  <span>VOLTRESCUE RIDER</span>
                  <span>NOW</span>
                </div>
                <div className="rounded-xl bg-[#141925] border border-[#00E5FF]/35 p-3.5 flex flex-col gap-1.5">
                  <p className="text-xs font-bold text-[#C3F5FF] flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-[#00E5FF]" />
                    Station Reroute · Guaranteed Pack
                  </p>
                  <p className="text-xs text-[#DFE2F0] leading-relaxed">
                    {selectedRider.faultedHub} is temporarily servicing a fault. Navigate to{' '}
                    <span className="font-semibold text-[#E6E9F5]">{selectedRider.alternative}</span>{' '}
                    ({selectedRider.delta}, {selectedRider.etaDelta}) —{' '}
                    {selectedRider.packs} charged pack{selectedRider.packs > 1 ? 's' : ''} held for 15 min.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => sendRiderAlert(selectedRider.id, channel)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#00E5FF] hover:bg-[#3CEBFF] px-3 py-2.5 text-xs font-semibold text-[#00363D] cursor-pointer"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  Send Demo Reroute Alert
                </button>
                <button
                  type="button"
                  onClick={() => reserveRiderPack(selectedRider.id)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#21293A] border border-[#2B374A] hover:border-[#14B8A6]/60 px-3 py-2.5 text-xs font-semibold text-[#E6E9F5] cursor-pointer"
                >
                  <BatteryCharging className="w-3.5 h-3.5 text-[#14B8A6]" />
                  Reserve Pack at Alternative Hub
                </button>
              </div>
            </div>
          )}

          {/* Protection Log */}
          <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-3">
            <h2 className="font-display text-sm font-bold text-[#E6E9F5] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#14B8A6]" />
              Recent Protection Activity
            </h2>
            <div className="flex flex-col divide-y divide-[#2B374A]">
              {protectionLog.slice(0, 6).map((item) => (
                <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-xs text-[#DFE2F0] leading-snug">{item.text}</p>
                  <p className="text-[11px] font-mono text-[#7D8C96] mt-1">{item.time}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Rider Detail Modal */}
      {detailRider && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0E17]/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Rider Telemetry Details"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#19202E] border border-[#2B374A] p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#E6E9F5]">
                  Rider #{detailRider.id}
                </h3>
                <p className="text-xs text-[#BAC9CC] mt-0.5">{detailRider.scooterModel}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailRider(null)}
                aria-label="Close rider detail"
                className="p-1.5 rounded-lg text-[#BAC9CC] hover:bg-[#21293A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3">
                <span className="font-mono text-[10px] uppercase text-[#7D8C96]">State of Charge</span>
                <p className="text-base font-bold text-[#E6E9F5] tabular-nums mt-0.5">
                  {detailRider.soc}% ({detailRider.rangeKm})
                </p>
              </div>
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3">
                <span className="font-mono text-[10px] uppercase text-[#7D8C96]">Assigned Bay</span>
                <p className="text-base font-bold text-[#C3F5FF] mt-0.5">{detailRider.bay}</p>
              </div>
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3">
                <span className="font-mono text-[10px] uppercase text-[#7D8C96]">Impacted Hub</span>
                <p className="text-sm font-semibold text-[#E6E9F5] mt-0.5">
                  {detailRider.faultedHub} · {detailRider.faultedName}
                </p>
              </div>
              <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3">
                <span className="font-mono text-[10px] uppercase text-[#7D8C96]">Last Ping</span>
                <p className="text-sm font-semibold text-[#14B8A6] mt-0.5">{detailRider.lastPing}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDetailRider(null)}
                className="px-4 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-xs font-semibold text-[#E6E9F5] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  sendRiderAlert(detailRider.id, channel);
                  setDetailRider(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00E5FF] text-xs font-semibold text-[#00363D] cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Dispatch Reroute Alert
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
