import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Crosshair,
  Eye,
  Hand,
  MapPin,
  Navigation,
  Network,
  Search,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { useVoltRescue } from '../context/VoltRescueContext';
import {
  StationNetworkSceneController,
  mountStationNetworkScene,
} from '../three/scenes/stationNetworkScene';
import { StationStatus } from '../types';

function statusMeta(status: StationStatus) {
  switch (status) {
    case 'operational':
      return {
        marker: 'bg-[#064E3B] border-[#10B981] text-[#A7F3D0]',
        dot: 'bg-[#10B981]',
        text: 'text-[#A7F3D0]',
      };
    case 'faulty':
      return {
        marker: 'bg-[#93000A] border-[#FFB4AB] text-[#FFDAD6]',
        dot: 'bg-[#FFB4AB]',
        text: 'text-[#FFB4AB]',
      };
    case 'maintenance':
      return {
        marker: 'bg-[#78350F] border-[#F59E0B] text-[#FDE68A]',
        dot: 'bg-[#F59E0B]',
        text: 'text-[#FDE68A]',
      };
    default:
      return {
        marker: 'bg-[#2B3447] border-[#7D8C96] text-[#BAC9CC]',
        dot: 'bg-[#7D8C96]',
        text: 'text-[#BAC9CC]',
      };
  }
}

export const StationNetwork: React.FC = () => {
  const {
    stations,
    selectedStationId,
    setSelectedStationId,
    activityFeed,
    reportFault,
    navigate,
    showToast,
  } = useVoltRescue();

  const [filter, setFilter] = useState<'all' | StationStatus>('all');
  const [search, setSearch] = useState('');
  const [showNearbyRoutes, setShowNearbyRoutes] = useState(false);
  const netSceneRef = useRef<StationNetworkSceneController | null>(null);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [incidentOpen, setIncidentOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [rfSeverity, setRfSeverity] = useState<'Critical' | 'High' | 'Medium'>('Critical');
  const [rfNotes, setRfNotes] = useState('');

  const selectedStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) || stations[0],
    [stations, selectedStationId]
  );

  const filteredStations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stations.filter((st) => {
      const okStatus = filter === 'all' || st.status === filter;
      const okSearch =
        !q || `${st.id} ${st.name} ${st.location} ${st.zone}`.toLowerCase().includes(q);
      return okStatus && okSearch;
    });
  }, [stations, filter, search]);

  useEffect(() => {
    netSceneRef.current?.syncStations(stations, selectedStation.id, showNearbyRoutes);
  }, [stations, selectedStation.id, showNearbyRoutes]);

  const counts = useMemo(
    () => ({
      all: stations.length,
      operational: stations.filter((s) => s.status === 'operational').length,
      faulty: stations.filter((s) => s.status === 'faulty').length,
      maintenance: stations.filter((s) => s.status === 'maintenance').length,
      offline: stations.filter((s) => s.status === 'offline').length,
    }),
    [stations]
  );

  const viewOnMap = (id: string) => {
    setFilter('all');
    setSelectedStationId(id);
    netSceneRef.current?.focusStation(id);
    showToast(`Focused 3D camera on ${id}`);
  };

  const handleFaultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    reportFault({
      stationId: selectedStation.id,
      category: 'Station Anomaly',
      severity: rfSeverity,
      description: rfNotes.trim() || 'Operator reported station fault',
    });
    setRfNotes('');
    setReportOpen(false);
  };

  const batteryPct = Math.round(
    (selectedStation.availableBatteries / selectedStation.totalCapacity) * 100
  );
  const stMeta = statusMeta(selectedStation.status);

  return (
    <DashboardLayout
      searchPlaceholder="Search stations by ID, name, location..."
      localSearchValue={search}
      onLocalSearchChange={setSearch}
      statusNote="Simulated network · 8 hubs loaded"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#E6E9F5]">Station Network</h1>
          <p className="text-sm text-[#BAC9CC] mt-1">
            Swap hub telemetry map, bay capacity monitoring, and nearby rider rerouting.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#19202E] border border-[#2B374A] text-[#E6E9F5] hover:border-[#00E5FF]/60 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <AlertTriangle className="w-4 h-4 text-[#FFB4AB]" />
            <span>Report Fault</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowNearbyRoutes(true);
              showToast(`Showing nearby alternatives for ${selectedStation.id}`);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00E5FF] text-[#00363D] hover:bg-[#C3F5FF] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Navigation className="w-4 h-4" />
            <span>Find Nearby Stations</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Total Stations</span>
            <Network className="w-4 h-4 text-[#00E5FF]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#E6E9F5] tabular-nums">412</p>
          <p className="font-mono text-xs text-[#7D8C96]">6 Metro Zones</p>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Operational Stations</span>
            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#10B981] tabular-nums">391</p>
          <p className="font-mono text-xs text-[#A7F3D0]">94.9% Online</p>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Faulty Stations</span>
            <XCircle className="w-4 h-4 text-[#FFB4AB]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#FFB4AB] tabular-nums">
            {5 + counts.faulty}
          </p>
          <p className="font-mono text-xs text-[#FFDAD6]">Active AI Recovery</p>
        </div>
        <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Under Maintenance</span>
            <Wrench className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#F59E0B] tabular-nums">11</p>
          <p className="font-mono text-xs text-[#BAC9CC]">3 Offline · Scheduled Service</p>
        </div>
      </section>

      {/* Main Map + Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col gap-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="relative flex items-center w-full xl:max-w-xs">
              <Search className="w-4 h-4 absolute left-3 text-[#7D8C96] pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by ID, name, or district..."
                className="w-full rounded-lg bg-[#070A12] border border-[#2B374A] pl-9 pr-3 py-1.5 text-sm text-[#E6E9F5] placeholder:text-[#7D8C96] focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter stations by status">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'operational', label: `Operational (${counts.operational})` },
                  { id: 'faulty', label: `Fault Detected (${counts.faulty})` },
                  { id: 'maintenance', label: `Maintenance (${counts.maintenance})` },
                  { id: 'offline', label: `Offline (${counts.offline})` },
                ] as const
              ).map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#00E5FF] text-[#00363D]'
                        : 'bg-[#141925] border border-[#2B374A] text-[#BAC9CC] hover:border-[#00E5FF]/50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive 3D Station Network City */}
          <ThreeCanvas
            className="w-full h-[460px] md:h-[520px] shadow-[0_0_48px_rgba(0,229,255,0.08)]"
            ariaLabel="Interactive 3D EV station network map"
            fallbackTitle="3D Station Network City"
            onMount={(el) => {
              const ctrl = mountStationNetworkScene(
                el,
                stations,
                selectedStation.id,
                (id) => setSelectedStationId(id)
              );
              netSceneRef.current = ctrl;
              ctrl.syncStations(stations, selectedStation.id, showNearbyRoutes);
              return () => {
                ctrl.dispose();
                netSceneRef.current = null;
              };
            }}
          >
            <div className="pointer-events-none absolute top-3 left-3 z-20 rounded-md bg-[#050811]/90 border border-[#24344D] px-2.5 py-1 font-mono text-xs text-[#C3F5FF]">
              3D Metro Grid · {filteredStations.length} hubs · Simulated
            </div>

            <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Focus selected station"
                onClick={() => netSceneRef.current?.focusStation(selectedStation.id)}
                className="px-2.5 py-1.5 rounded-lg bg-[#050811]/90 border border-[#24344D] hover:border-[#00E5FF]/60 text-xs font-mono text-[#C3F5FF] cursor-pointer"
              >
                Focus {selectedStation.id}
              </button>
              <button
                type="button"
                aria-label="Reset 3D view"
                onClick={() => netSceneRef.current?.resetView()}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#050811]/90 border border-[#24344D] text-[#00E5FF] hover:border-[#00E5FF]/60 cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
              </button>
            </div>

            <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-md bg-[#050811]/90 border border-[#24344D] px-3 py-1.5 flex flex-wrap items-center gap-3 text-xs text-[#BAC9CC]">
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#10B981]" />Operational</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#FF5A6E]" />Fault</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#F59E0B]" />Maintenance</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#64748B]" />Offline</span>
            </div>
          </ThreeCanvas>

          {/* Quick Station Selector Strip synced with 3D Towers */}
          <div className="flex flex-wrap items-center gap-1.5">
            {filteredStations.map((st) => {
              const isSelected = st.id === selectedStation.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => viewOnMap(st.id)}
                  className={`px-2.5 py-1 rounded-md font-mono text-xs border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#00E5FF] text-[#00363D] border-[#00E5FF] font-bold'
                      : 'bg-[#0B1221] text-[#BAC9CC] border-[#24344D] hover:border-[#00E5FF]/50'
                  }`}
                >
                  {st.id}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#BAC9CC]">
            <span className="inline-flex items-center gap-1.5">
              <Hand className="w-3.5 h-3.5 text-[#00E5FF]" />
              Drag to orbit · Scroll to zoom · Click any 3D station tower to inspect
            </span>
            {showNearbyRoutes && (
              <button
                type="button"
                onClick={() => setShowNearbyRoutes(false)}
                className="font-semibold text-[#00E5FF] hover:underline cursor-pointer"
              >
                Clear 3D Route Arcs
              </button>
            )}
          </div>
        </section>

        {/* Station Detail Inspector */}
        <aside className="lg:col-span-4 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2 border-b border-[#2B374A] pb-4">
            <div className="min-w-0">
              <p className="font-mono text-xs text-[#00E5FF]">
                {selectedStation.id} · <span className="text-[#BAC9CC]">{selectedStation.zone}</span>
              </p>
              <h2 className="font-display font-bold text-xl text-[#E6E9F5] mt-0.5">{selectedStation.name}</h2>
              <p className="text-xs text-[#BAC9CC] mt-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#7D8C96] shrink-0" />
                <span>{selectedStation.location}</span>
              </p>
            </div>
            <span className={`text-xs font-semibold shrink-0 ${stMeta.text}`}>{selectedStation.statusLabel}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3">
              <span className="text-xs text-[#BAC9CC]">Available Batteries</span>
              <p className="font-display font-bold text-xl text-[#E6E9F5] tabular-nums mt-0.5">
                {selectedStation.availableBatteries}{' '}
                <span className="text-xs font-normal text-[#7D8C96]">/ {selectedStation.totalCapacity}</span>
              </p>
              <div className="w-full h-1.5 rounded-full bg-[#2B3447] mt-2 overflow-hidden">
                <div className="h-full rounded-full bg-[#00E5FF]" style={{ width: `${batteryPct}%` }} />
              </div>
            </div>
            <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3">
              <span className="text-xs text-[#BAC9CC]">Charging Bays</span>
              <p className="font-display font-bold text-xl text-[#E6E9F5] tabular-nums mt-0.5">
                {selectedStation.chargingBays}
              </p>
              <p className="font-mono text-[11px] text-[#7D8C96] mt-2">Fast-Charge 3.2 kW</p>
            </div>
          </div>

          <div className="rounded-lg bg-[#141925] border border-[#2B374A] divide-y divide-[#2B374A] text-xs">
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-[#BAC9CC]">Power</span>
              <span className="font-mono text-[#10B981] text-right">{selectedStation.power}</span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-[#BAC9CC]">Communication</span>
              <span className="font-mono text-[#14B8A6] text-right">{selectedStation.comms}</span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-[#BAC9CC]">Last Update</span>
              <span className="font-mono text-[#E6E9F5] tabular-nums text-right">{selectedStation.updated}</span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-[#BAC9CC]">Active Incident</span>
              <span className="font-mono text-[#FFB4AB] text-right">{selectedStation.incident}</span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-[#BAC9CC]">Technician</span>
              <span className="text-[#E6E9F5] text-right">{selectedStation.tech}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setDetailsOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#00E5FF] text-[#00363D] hover:bg-[#C3F5FF] text-xs font-semibold cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Bay Matrix</span>
            </button>
            <button
              type="button"
              onClick={() => setIncidentOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#141925] border border-[#2B374A] text-[#E6E9F5] hover:border-[#00E5FF]/50 text-xs font-semibold cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5 text-[#ADC6FF]" />
              <span>View Incident</span>
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#141925] border border-[#2B374A] text-[#E6E9F5] hover:border-[#FFB4AB]/60 text-xs font-semibold cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#FFB4AB]" />
              <span>Report Fault</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNearbyRoutes(true);
                showToast(`Showing nearby alternatives for ${selectedStation.id}`);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#141925] border border-[#2B374A] text-[#E6E9F5] hover:border-[#00E5FF]/50 text-xs font-semibold cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span>Nearby Hubs</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B374A] pb-3">
            <div>
              <h2 className="font-display font-bold text-lg text-[#E6E9F5]">Nearby Alternative Stations</h2>
              <p className="text-xs text-[#BAC9CC]">
                Operational hubs closest to <span className="font-mono text-[#00E5FF]">{selectedStation.id} · {selectedStation.name}</span>
              </p>
            </div>
            <span className="font-mono text-xs text-[#14B8A6]">Auto-Ranked</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {selectedStation.nearby.map((alt) => {
              const target = stations.find((s) => s.id === alt.id);
              if (!target) return null;
              return (
                <div
                  key={alt.id}
                  className="rounded-lg bg-[#141925] border border-[#2B374A] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-[#00E5FF]">{target.id}</p>
                      <p className="text-sm font-semibold text-[#E6E9F5]">{target.name}</p>
                    </div>
                    <span className="text-xs font-semibold text-[#A7F3D0]">{target.statusLabel}</span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs text-[#BAC9CC]">
                    <span>{alt.dist} · {alt.eta}</span>
                    <span className="text-[#E6E9F5] tabular-nums">
                      {target.availableBatteries}/{target.totalCapacity} Ready
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => viewOnMap(target.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#19202E] border border-[#2B374A] hover:border-[#00E5FF]/60 text-xs font-semibold text-[#E6E9F5] cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#00E5FF]" />
                    <span>View on Map</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-[#2B374A] pb-3">
            <div>
              <h2 className="font-display font-bold text-lg text-[#E6E9F5]">Recent Network Activity</h2>
              <p className="text-xs text-[#BAC9CC]">NOC events &amp; dispatch updates</p>
            </div>
            <span className="font-mono text-xs text-[#7D8C96]">{activityFeed.length} events</span>
          </div>

          <div className="flex flex-col gap-2.5 max-h-72 overflow-y-auto">
            {activityFeed.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="rounded-lg bg-[#141925] border border-[#2B374A] p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#E6E9F5]">{item.title}</p>
                  <p className="text-xs text-[#BAC9CC] mt-0.5">{item.desc}</p>
                  <span className="font-mono text-[11px] text-[#7D8C96]">{item.time}</span>
                </div>
                <button
                  type="button"
                  onClick={() => viewOnMap(item.stationId)}
                  className="shrink-0 text-xs font-semibold text-[#00E5FF] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Focus
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Modal: 16-Bay Matrix */}
      {detailsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#0A0E17]/80 backdrop-blur-sm" onClick={() => setDetailsOpen(false)} />
          <div className="relative z-10 w-full max-w-xl rounded-xl bg-[#19202E] border border-[#2B374A] p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#2B374A] pb-3">
              <div>
                <p className="font-mono text-xs text-[#00E5FF]">{selectedStation.id} · Bay Telemetry</p>
                <h3 className="font-display font-bold text-xl text-[#E6E9F5]">
                  {selectedStation.name} — Bay Matrix
                </h3>
              </div>
              <button type="button" onClick={() => setDetailsOpen(false)} className="text-[#BAC9CC] hover:text-[#E6E9F5] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Array.from({ length: 16 }, (_, idx) => {
                const bayNum = String(idx + 1).padStart(2, '0');
                const isFault = selectedStation.status === 'faulty' && idx + 1 === 7;
                const isReady = !isFault && idx + 1 <= selectedStation.availableBatteries;
                const cls = isFault
                  ? 'bg-[#93000A]/80 border-[#FFB4AB] text-[#FFDAD6]'
                  : isReady
                    ? 'bg-[#064E3B]/60 border-[#10B981]/60 text-[#A7F3D0]'
                    : 'bg-[#141925] border-[#2B374A] text-[#BAC9CC]';
                return (
                  <div key={bayNum} className={`rounded-lg border p-2.5 flex flex-col gap-0.5 ${cls}`}>
                    <span className="font-mono text-xs tabular-nums">BAY {bayNum}</span>
                    <span className="text-[11px] font-semibold">
                      {isFault ? 'Lock Fault' : isReady ? 'Ready' : 'Charging'}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#2B374A]">
              <span className="font-mono text-xs text-[#7D8C96]">16-Bay Cabinet Readout</span>
              <button
                type="button"
                onClick={() => setDetailsOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-[#00E5FF] text-[#00363D] text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: View Incident */}
      {incidentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#0A0E17]/80 backdrop-blur-sm" onClick={() => setIncidentOpen(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-xl bg-[#19202E] border border-[#2B374A] p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#2B374A] pb-3">
              <div>
                <p className="font-mono text-xs text-[#00E5FF]">{selectedStation.incident}</p>
                <h3 className="font-display font-bold text-xl text-[#E6E9F5]">
                  {selectedStation.id} — {selectedStation.name}
                </h3>
              </div>
              <button type="button" onClick={() => setIncidentOpen(false)} className="text-[#BAC9CC] hover:text-[#E6E9F5] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-[#E6E9F5]">{selectedStation.incidentSummary}</p>
            <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-3 flex items-center justify-between text-xs">
              <span className="text-[#BAC9CC]">Assigned Technician</span>
              <span className="font-semibold text-[#E6E9F5]">{selectedStation.tech}</span>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIncidentOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#141925] border border-[#2B374A] text-xs font-semibold text-[#E6E9F5] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setIncidentOpen(false);
                  navigate('fault-intelligence');
                }}
                className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#00363D] text-xs font-semibold cursor-pointer"
              >
                Open Fault Intelligence
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Report Fault */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#0A0E17]/80 backdrop-blur-sm" onClick={() => setReportOpen(false)} />
          <form
            onSubmit={handleFaultSubmit}
            className="relative z-10 w-full max-w-lg rounded-xl bg-[#19202E] border border-[#2B374A] p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#2B374A] pb-3">
              <div>
                <p className="font-mono text-xs text-[#FFB4AB]">Fault Intake</p>
                <h3 className="font-display font-bold text-xl text-[#E6E9F5]">Report Station Fault</h3>
              </div>
              <button type="button" onClick={() => setReportOpen(false)} className="text-[#BAC9CC] hover:text-[#E6E9F5] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#BAC9CC]">Station ID</span>
                <input
                  readOnly
                  value={selectedStation.id}
                  className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 font-mono text-sm text-[#00E5FF]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#BAC9CC]">Severity</span>
                <select
                  value={rfSeverity}
                  onChange={(e) => setRfSeverity(e.target.value as 'Critical' | 'High' | 'Medium')}
                  className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5]"
                >
                  <option value="Critical">Critical — Bay Offline</option>
                  <option value="High">High — Degraded Swap</option>
                  <option value="Medium">Medium — Warning</option>
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#BAC9CC]">Fault Description</span>
              <textarea
                required
                rows={3}
                value={rfNotes}
                onChange={(e) => setRfNotes(e.target.value)}
                placeholder="Describe actuator, thermal, or OCPP communication fault..."
                className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
              />
            </label>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#141925] border border-[#2B374A] text-xs font-semibold text-[#E6E9F5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#00363D] text-xs font-semibold cursor-pointer"
              >
                Submit Fault
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};
