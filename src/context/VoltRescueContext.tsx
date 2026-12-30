import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  INITIAL_ACTIVITY,
  INITIAL_INCIDENTS,
  INITIAL_PROTECTION_LOG,
  INITIAL_RIDERS,
  INITIAL_STATIONS,
  INITIAL_TECHS,
  SETTINGS_STORAGE_KEY,
} from '../data/mockData';
import {
  ActivityEvent,
  AffectedRider,
  IncidentRecord,
  IncidentSeverity,
  OperatorSettings,
  ProtectionLogItem,
  RouteId,
  Station,
  Technician,
  ToastMessage,
} from '../types';

const VALID_ROUTES: RouteId[] = [
  'overview',
  'command-center',
  'fault-intelligence',
  'station-network',
  'ai-agents',
  'technicians',
  'driver-impact',
  'analytics',
  'incident-history',
  'recovery-workflow',
  'settings',
];

function getInitialRoute(): RouteId {
  if (typeof window === 'undefined') return 'overview';
  const hash = window.location.hash.replace(/^#\/?/, '').trim() as RouteId;
  return VALID_ROUTES.includes(hash) ? hash : 'overview';
}

function loadSettings(): OperatorSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore storage access restrictions
  }
  return DEFAULT_SETTINGS;
}

interface VoltRescueContextValue {
  route: RouteId;
  navigate: (next: RouteId, opts?: { stationId?: string }) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  selectedStationId: string;
  setSelectedStationId: (id: string) => void;
  stations: Station[];
  activityFeed: ActivityEvent[];
  technicians: Technician[];
  riders: AffectedRider[];
  protectionLog: ProtectionLogItem[];
  incidents: IncidentRecord[];
  settings: OperatorSettings;
  settingsDirty: boolean;
  setSettingsDirty: (dirty: boolean) => void;
  saveSettings: (next: OperatorSettings) => void;
  resetSettings: () => void;
  reportFault: (payload: {
    stationId: string;
    category: string;
    severity: IncidentSeverity;
    description: string;
  }) => void;
  dispatchTechnician: (techId: string, assignment: string, notes?: string) => void;
  verifyIncident: (incidentId: string) => void;
  reserveRiderPack: (riderId: string) => void;
  reserveAllPendingRiders: () => void;
  updateRiderAlternative: (riderId: string, alternative: string, delta: string, etaDelta: string) => void;
  sendRiderAlert: (riderId: string, channel: string) => void;
  toast: ToastMessage | null;
  showToast: (message: string, tone?: 'info' | 'success' | 'warning') => void;
  dismissToast: () => void;
}

const VoltRescueContext = createContext<VoltRescueContextValue | null>(null);

export const VoltRescueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RouteId>(getInitialRoute);
  const [globalSearch, setGlobalSearch] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedStationId, setSelectedStationId] = useState('ST-402');

  const [stations, setStations] = useState<Station[]>(INITIAL_STATIONS);
  const [activityFeed, setActivityFeed] = useState<ActivityEvent[]>(INITIAL_ACTIVITY);
  const [technicians, setTechnicians] = useState<Technician[]>(INITIAL_TECHS);
  const [riders, setRiders] = useState<AffectedRider[]>(INITIAL_RIDERS);
  const [protectionLog, setProtectionLog] = useState<ProtectionLogItem[]>(INITIAL_PROTECTION_LOG);
  const [incidents, setIncidents] = useState<IncidentRecord[]>(INITIAL_INCIDENTS);
  const [settings, setSettings] = useState<OperatorSettings>(loadSettings);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '').trim() as RouteId;
      if (!hash) {
        setRoute('overview');
      } else if (VALID_ROUTES.includes(hash)) {
        setRoute(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'warning' = 'info') => {
      setToast({ id: Date.now(), message, tone });
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((next: RouteId, opts?: { stationId?: string }) => {
    if (opts?.stationId) {
      setSelectedStationId(opts.stationId);
    }
    setRoute(next);
    if (typeof window !== 'undefined') {
      window.location.hash = next === 'overview' ? '' : `#${next}`;
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const toggleSidebar = useCallback(() => setSidebarCollapsed((c) => !c), []);

  const saveSettings = useCallback(
    (next: OperatorSettings) => {
      setSettings(next);
      setSettingsDirty(false);
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      showToast('Configuration saved and applied to NOC profile.', 'success');
    },
    [showToast]
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setSettingsDirty(false);
    try {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    showToast('Settings restored to VoltRescue AI defaults.', 'info');
  }, [showToast]);

  const reportFault = useCallback(
    ({
      stationId,
      category,
      severity,
      description,
    }: {
      stationId: string;
      category: string;
      severity: IncidentSeverity;
      description: string;
    }) => {
      const normalizedId = stationId.split(' ')[0].replace('-NYC', '').toUpperCase();
      const incId = `INC-${Math.floor(9485 + Math.random() * 400)}`;
      const matchedStation = stations.find((s) => s.id === normalizedId);
      const stationLabel = matchedStation
        ? `${matchedStation.id} · ${matchedStation.name}`
        : stationId;

      const sevRank =
        severity === 'Critical' ? 4 : severity === 'High' ? 3 : severity === 'Medium' ? 2 : 1;

      const newIncident: IncidentRecord = {
        id: incId,
        time: 'Just now',
        order: 0,
        station: stationLabel,
        category,
        severity,
        sevRank,
        tech: 'AI Agent 01 (Triaging)',
        isAi: true,
        durationMin: 0.5,
        duration: '0m 30s',
        status: 'In Progress',
        confidence: '95%',
        summary: description || `${category} anomaly logged by NOC operator.`,
        timeline: [
          'Just now · Fault logged via VoltRescue Console',
          'Just now · AI Agent 01 initiated telemetry correlation',
        ],
      };

      setIncidents((prev) => [
        newIncident,
        ...prev.map((item) => ({ ...item, order: item.order + 1 })),
      ]);

      setActivityFeed((prev) => [
        {
          id: `ACT-${Date.now()}`,
          time: 'Just now',
          type: 'fault',
          title: `${severity} Fault Reported · ${normalizedId}`,
          desc: description || `${category} anomaly detected`,
          stationId: matchedStation ? matchedStation.id : 'ST-402',
        },
        ...prev,
      ]);

      if (matchedStation && (severity === 'Critical' || severity === 'High')) {
        setStations((prev) =>
          prev.map((s) =>
            s.id === matchedStation.id
              ? {
                  ...s,
                  status: 'faulty',
                  statusLabel: 'Fault Detected',
                  incident: `${incId} · ${category}`,
                  incidentSummary: description || s.incidentSummary,
                  updated: 'Just now',
                }
              : s
          )
        );
      }

      showToast(`Fault ${incId} logged for ${normalizedId}.`, 'warning');
    },
    [stations, showToast]
  );

  const dispatchTechnician = useCallback(
    (techId: string, assignment: string, notes?: string) => {
      const target = technicians.find((t) => t.id === techId);
      if (!target) return;
      const stId = assignment.split(' ')[0];

      setTechnicians((prev) =>
        prev.map((t) =>
          t.id === techId
            ? {
                ...t,
                status: 'en_route',
                statusLabel: 'En Route',
                assignment,
                etaOrProgress: 'ETA 8m',
                progress: 35,
              }
            : t
        )
      );

      setStations((prev) =>
        prev.map((s) =>
          s.id === stId
            ? {
                ...s,
                tech: `${target.name} · En Route (8m)`,
                updated: 'Just now',
              }
            : s
        )
      );

      setActivityFeed((prev) => [
        {
          id: `ACT-${Date.now()}`,
          time: 'Just now',
          type: 'tech',
          title: `Technician Assigned · ${target.name}`,
          desc: notes
            ? `Dispatched to ${assignment} — ${notes}`
            : `Dispatched to ${assignment} (ETA 8 min)`,
          stationId: stId,
        },
        ...prev,
      ]);

      showToast(`Dispatch confirmed: ${target.name} -> ${assignment}`, 'success');
    },
    [technicians, showToast]
  );

  const verifyIncident = useCallback(
    (incidentId: string) => {
      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === incidentId
            ? {
                ...inc,
                status: 'Verified',
                duration: inc.duration.replace(' (active)', ''),
                timeline: [
                  ...inc.timeline,
                  'Just now · Recovery verified and incident closed by operator',
                ],
              }
            : inc
        )
      );
      showToast(`Incident ${incidentId} marked Verified & Closed.`, 'success');
    },
    [showToast]
  );

  const reserveRiderPack = useCallback(
    (riderId: string) => {
      const rider = riders.find((r) => r.id === riderId);
      if (!rider) return;
      const bay = rider.bay === 'Pending Lock' ? 'Bay #A-04' : rider.bay;
      setRiders((prev) =>
        prev.map((r) => (r.id === riderId ? { ...r, status: 'Pack Reserved', bay } : r))
      );
      setProtectionLog((prev) => [
        {
          id: `PL-${Date.now()}`,
          time: 'Just now',
          text: `Locked ${bay} (${rider.packs} pack${rider.packs > 1 ? 's' : ''}) at ${rider.alternative.split(' · ')[0]} for Rider #${rider.id}.`,
          type: 'success',
        },
        ...prev,
      ]);
      showToast(`Reserved ${rider.packs} pack(s) for Rider #${rider.id}.`, 'success');
    },
    [riders, showToast]
  );

  const reserveAllPendingRiders = useCallback(() => {
    const pending = riders.filter((r) => r.status === 'Needs Reserve');
    if (pending.length === 0) {
      showToast('All pending riders already have reserved battery packs.', 'info');
      return;
    }
    setRiders((prev) =>
      prev.map((r) =>
        r.status === 'Needs Reserve'
          ? {
              ...r,
              status: 'Pack Reserved',
              bay: r.bay === 'Pending Lock' ? 'Bay #C-08' : r.bay,
            }
          : r
      )
    );
    setProtectionLog((prev) => [
      {
        id: `PL-${Date.now()}`,
        time: 'Just now',
        text: `Batch-locked replacement packs for ${pending.length} pending rider(s).`,
        type: 'success',
      },
      ...prev,
    ]);
    showToast(`Reserved packs for ${pending.length} pending rider(s).`, 'success');
  }, [riders, showToast]);

  const updateRiderAlternative = useCallback(
    (riderId: string, alternative: string, delta: string, etaDelta: string) => {
      setRiders((prev) =>
        prev.map((r) => (r.id === riderId ? { ...r, alternative, delta, etaDelta } : r))
      );
    },
    []
  );

  const sendRiderAlert = useCallback(
    (riderId: string, channel: string) => {
      const rider = riders.find((r) => r.id === riderId);
      if (!rider) return;
      setRiders((prev) =>
        prev.map((r) =>
          r.id === riderId && r.status === 'Needs Reserve' ? { ...r, status: 'Notified' } : r
        )
      );
      setProtectionLog((prev) => [
        {
          id: `PL-${Date.now()}`,
          time: 'Just now',
          text: `Sent ${channel} reroute alert to Rider #${rider.id} -> ${rider.alternative}.`,
          type: 'info',
        },
        ...prev,
      ]);
      showToast(`Reroute alert sent to Rider #${rider.id} via ${channel}.`, 'success');
    },
    [riders, showToast]
  );

  return (
    <VoltRescueContext.Provider
      value={{
        route,
        navigate,
        globalSearch,
        setGlobalSearch,
        sidebarCollapsed,
        toggleSidebar,
        selectedStationId,
        setSelectedStationId,
        stations,
        activityFeed,
        technicians,
        riders,
        protectionLog,
        incidents,
        settings,
        settingsDirty,
        setSettingsDirty,
        saveSettings,
        resetSettings,
        reportFault,
        dispatchTechnician,
        verifyIncident,
        reserveRiderPack,
        reserveAllPendingRiders,
        updateRiderAlternative,
        sendRiderAlert,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </VoltRescueContext.Provider>
  );
};

export function useVoltRescue() {
  const ctx = useContext(VoltRescueContext);
  if (!ctx) throw new Error('useVoltRescue must be used inside VoltRescueProvider');
  return ctx;
}

export function getInitials(name: string): string {
  const clean = (name || 'Elena Vance').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase() || 'EV';
}
