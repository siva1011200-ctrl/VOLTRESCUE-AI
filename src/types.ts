export type RouteId =
  | 'overview'
  | 'command-center'
  | 'fault-intelligence'
  | 'station-network'
  | 'ai-agents'
  | 'technicians'
  | 'driver-impact'
  | 'analytics'
  | 'incident-history'
  | 'recovery-workflow'
  | 'settings';

export type StationStatus = 'operational' | 'faulty' | 'maintenance' | 'offline';

export interface NearbyAlternative {
  id: string;
  dist: string;
  eta: string;
}

export interface Station {
  id: string;
  name: string;
  zone: string;
  location: string;
  status: StationStatus;
  statusLabel: string;
  availableBatteries: number;
  totalCapacity: number;
  chargingBays: string;
  power: string;
  comms: string;
  updated: string;
  incident: string;
  incidentSummary: string;
  tech: string;
  x: number;
  y: number;
  nearby: NearbyAlternative[];
}

export interface ActivityEvent {
  id: string;
  time: string;
  type: 'fault' | 'tech' | 'maint' | 'recovery';
  title: string;
  desc: string;
  stationId: string;
}

export type TechStatus = 'available' | 'en_route' | 'on_site';

export interface Technician {
  id: string;
  name: string;
  role: string;
  zone: string;
  avatar: string;
  initials: string;
  status: TechStatus;
  statusLabel: string;
  skills: string[];
  assignment: string;
  etaOrProgress: string;
  progress: number;
  location: string;
  kit: string;
  sla: string;
}

export type RiderStatus = 'Pack Reserved' | 'Notified' | 'En Route' | 'Needs Reserve';

export interface AffectedRider {
  id: string;
  soc: number;
  rangeKm: string;
  faultedHub: string;
  faultedName: string;
  alternative: string;
  delta: string;
  etaDelta: string;
  packs: number;
  bay: string;
  status: RiderStatus;
  scooterModel: string;
  lastPing: string;
}

export interface ProtectionLogItem {
  id: string;
  time: string;
  text: string;
  type: 'success' | 'info' | 'warning';
}

export type IncidentSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type IncidentStatus = 'Verified' | 'In Progress' | 'Monitoring';

export interface IncidentRecord {
  id: string;
  time: string;
  order: number;
  station: string;
  category: string;
  severity: IncidentSeverity;
  sevRank: number;
  tech: string;
  isAi: boolean;
  durationMin: number;
  duration: string;
  status: IncidentStatus;
  confidence: string;
  summary: string;
  timeline: string[];
}

export interface OperatorSettings {
  name: string;
  role: string;
  email: string;
  region: string;
  autoExec: boolean;
  autoReroute: boolean;
  autoPack: boolean;
  confidence: number;
  radius: string;
  channel: string;
  sla: string;
  ocpp: string;
  density: 'Comfortable' | 'Compact NOC';
  retention: string;
}

export interface AgentStepInfo {
  id: number;
  code: string;
  name: string;
  conf: string;
  desc: string;
  reasoning: string;
  inputs: string;
  guardrail: string;
  handoff: string;
}

export interface AgentScenario {
  key: string;
  label: string;
  agents: AgentStepInfo[];
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warning';
}
