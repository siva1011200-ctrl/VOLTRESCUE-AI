import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  PlusCircle,
  Shield,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { useVoltRescue } from '../context/VoltRescueContext';
import {
  CommandCenterSceneController,
  mountCommandCenterScene,
} from '../three/scenes/commandCenterScene';

const TREND_POINTS = [
  { hour: '00:00', detected: 5, recovered: 3 },
  { hour: '02:00', detected: 7, recovered: 5 },
  { hour: '04:00', detected: 6, recovered: 4 },
  { hour: '06:00', detected: 11, recovered: 9 },
  { hour: '08:00', detected: 9, recovered: 8 },
  { hour: '10:00', detected: 14, recovered: 12 },
  { hour: '12:00', detected: 12, recovered: 11 },
  { hour: '14:00', detected: 15, recovered: 13 },
  { hour: '16:00', detected: 13, recovered: 12 },
  { hour: '18:00', detected: 17, recovered: 15 },
  { hour: '20:00', detected: 16, recovered: 14 },
];

export const CommandCenter: React.FC = () => {
  const { navigate, incidents, activityFeed, stations } = useVoltRescue();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const sceneRef = useRef<CommandCenterSceneController | null>(null);

  const faultyStationsCount = stations.filter((s) => s.status === 'faulty').length;
  const activeIncidentsCount = incidents.filter((i) => i.status !== 'Verified').length;

  useEffect(() => {
    sceneRef.current?.setMetrics(faultyStationsCount, activeIncidentsCount);
  }, [faultyStationsCount, activeIncidentsCount]);

  const width = 620;
  const height = 190;
  const padL = 28;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = 20;

  const coords = TREND_POINTS.map((p, i) => ({
    ...p,
    x: padL + (plotW / (TREND_POINTS.length - 1)) * i,
    yDet: padT + plotH - (p.detected / maxVal) * plotH,
    yRec: padT + plotH - (p.recovered / maxVal) * plotH,
  }));

  const detPath = coords.map((c) => `${c.x},${c.yDet}`).join(' ');
  const recPath = coords.map((c) => `${c.x},${c.yRec}`).join(' ');
  const hovered = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#E6E9F5]">Command Center</h1>
          <p className="text-sm text-[#BAC9CC] mt-1">
            Real-time 3D operational overview across simulated EV battery swap hubs.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('recovery-workflow')}
            className="px-4 py-2.5 rounded-lg bg-[#0D172A] border border-[#24344D] hover:border-[#00E5FF]/60 text-sm font-semibold text-[#C3F5FF] cursor-pointer whitespace-nowrap"
          >
            3D Workflow
          </button>
          <button
            type="button"
            onClick={() => navigate('fault-intelligence')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#00E5FF] text-[#00363D] hover:bg-[#C3F5FF] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Report Fault</span>
          </button>
        </div>
      </div>

      {/* 3D Network Operations Center Core */}
      <ThreeCanvas
        className="w-full h-[290px] sm:h-[340px] shadow-[0_0_48px_rgba(0,229,255,0.08)]"
        ariaLabel="3D Network Operations Center with AI core and zone telemetry towers"
        fallbackTitle="3D Network Operations Core"
        onMount={(el) => {
          const ctrl = mountCommandCenterScene(el);
          sceneRef.current = ctrl;
          ctrl.setMetrics(faultyStationsCount, activeIncidentsCount);
          return () => {
            ctrl.dispose();
            sceneRef.current = null;
          };
        }}
      >
        <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg bg-[#050811]/90 border border-[#24344D] px-3 py-1.5 text-[11px] font-mono text-[#C3F5FF]">
          3D Orbital NOC · {6} Metro Zones Linked · Simulated Data
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-lg bg-[#050811]/90 border border-[#24344D] px-3 py-1 text-[11px] font-mono text-[#9AB0C4]">
          Drag to orbit · Scroll to zoom
        </div>
      </ThreeCanvas>

      {/* 6 KPI Cards */}
      <section aria-label="Key Network Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4 items-stretch">
        <article className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Total Stations</span>
            <Zap className="w-4 h-4 text-[#C3F5FF]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#E6E9F5] tabular-nums">412</p>
          <span className="font-mono text-xs text-[#7D8C96]">6 Metro Zones</span>
        </article>

        <article className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Operational</span>
            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#10B981] tabular-nums">394</p>
          <span className="font-mono text-xs text-[#14B8A6] tabular-nums">95.6% active</span>
        </article>

        <article className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Faulty Stations</span>
            <XCircle className="w-4 h-4 text-[#FFB4AB]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#FFB4AB] tabular-nums">
            {5 + faultyStationsCount}
          </p>
          <span className="font-mono text-xs text-[#FFB4AB]">3 critical · 4 minor</span>
        </article>

        <article className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Active Incidents</span>
            <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#F59E0B] tabular-nums">
            {9 + activeIncidentsCount}
          </p>
          <span className="font-mono text-xs text-[#BAC9CC]">6 AI-triaged</span>
        </article>

        <article className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Avg Recovery</span>
            <Timer className="w-4 h-4 text-[#00E5FF]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#C3F5FF] tabular-nums">14.2m</p>
          <span className="font-mono text-xs text-[#14B8A6] tabular-nums">-3.4m vs target</span>
        </article>

        <article className="rounded-xl bg-[#19202E] border border-[#2B374A] p-4 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#BAC9CC]">Network Health</span>
            <Shield className="w-4 h-4 text-[#14B8A6]" />
          </div>
          <p className="font-display font-bold text-2xl text-[#14B8A6] tabular-nums">98.4%</p>
          <span className="font-mono text-xs text-[#BAC9CC]">SLA target 98.0%</span>
        </article>
      </section>

      {/* Chart + Active Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <article className="lg:col-span-8 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 md:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg text-[#E6E9F5]">
                24h Fault Detection vs. Autonomous Recovery
              </h2>
              <p className="text-xs text-[#BAC9CC] mt-0.5">
                Hover points to inspect hourly incident resolution throughput
              </p>
            </div>
            <span className="font-mono text-xs text-[#00E5FF] tabular-nums">
              {hovered
                ? `${hovered.hour} · ${hovered.detected} detected / ${hovered.recovered} recovered`
                : '78.4% Auto-Resolved'}
            </span>
          </div>

          <div className="w-full rounded-lg bg-[#141925] border border-[#2B374A] p-4">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56" role="img" aria-label="24-hour recovery trend chart">
              {[0, 5, 10, 15, 20].map((v) => {
                const y = padT + plotH - (v / maxVal) * plotH;
                return (
                  <g key={v}>
                    <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#2B374A" strokeDasharray="4 4" />
                    <text x={padL - 8} y={y + 3} textAnchor="end" fill="#7D8C96" fontSize="10" fontFamily="JetBrains Mono, monospace">
                      {v}
                    </text>
                  </g>
                );
              })}

              <polyline fill="none" stroke="#3B82F6" strokeWidth="2.5" points={detPath} />
              <polyline fill="none" stroke="#00E5FF" strokeWidth="3" points={recPath} />

              {coords.map((c, idx) => (
                <g
                  key={c.hour}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={c.x - 18}
                    y={padT}
                    width={36}
                    height={plotH}
                    fill="transparent"
                  />
                  {hoveredIdx === idx && (
                    <line x1={c.x} y1={padT} x2={c.x} y2={padT + plotH} stroke="#00E5FF" strokeOpacity="0.35" />
                  )}
                  <circle cx={c.x} cy={c.yDet} r={hoveredIdx === idx ? 5 : 3} fill="#0F131D" stroke="#3B82F6" strokeWidth="2" />
                  <circle cx={c.x} cy={c.yRec} r={hoveredIdx === idx ? 5 : 3} fill="#0F131D" stroke="#00E5FF" strokeWidth="2" />
                  <text
                    x={c.x}
                    y={height - 6}
                    textAnchor="middle"
                    fill="#7D8C96"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {c.hour}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#BAC9CC]">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-1 rounded bg-[#00E5FF]" />
              AI Verified Recoveries
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-1 rounded bg-[#3B82F6]" />
              Detected Faults
            </span>
          </div>
        </article>

        <article className="lg:col-span-4 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 md:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-lg text-[#E6E9F5]">Active Alerts &amp; Feed</h2>
            <p className="text-xs text-[#BAC9CC] mt-0.5">Latest AI agent and operator actions</p>
          </div>

          <div className="flex flex-col gap-2.5 flex-1">
            {activityFeed.slice(0, 4).map((item) => {
              const labelColor =
                item.type === 'fault'
                  ? 'text-[#FFB4AB]'
                  : item.type === 'maint'
                    ? 'text-[#F59E0B]'
                    : item.type === 'recovery'
                      ? 'text-[#10B981]'
                      : 'text-[#00E5FF]';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate('station-network', { stationId: item.stationId })}
                  className="w-full text-left rounded-lg bg-[#141925] border border-[#2B374A] p-3 hover:border-[#00E5FF]/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#E6E9F5] truncate">{item.title}</p>
                    <span className={`text-[11px] font-mono shrink-0 ${labelColor}`}>{item.time}</span>
                  </div>
                  <p className="text-xs text-[#BAC9CC] mt-1">{item.desc}</p>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => navigate('ai-agents')}
            className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#C3F5FF] hover:text-[#00E5FF] cursor-pointer"
          >
            <span>Open AI Agent Control Room</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </article>
      </section>

      {/* Recent Incidents Table */}
      <section className="rounded-xl bg-[#19202E] border border-[#2B374A] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2B374A] flex items-center justify-between gap-4">
          <h2 className="font-display font-bold text-lg text-[#E6E9F5]">Recent Incidents</h2>
          <button
            type="button"
            onClick={() => navigate('incident-history')}
            className="text-xs font-semibold text-[#C3F5FF] hover:text-[#00E5FF] cursor-pointer whitespace-nowrap"
          >
            View All Incidents
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#141925] border-b border-[#2B374A]">
              <tr className="text-xs font-semibold text-[#BAC9CC]">
                <th className="px-4 py-3">Incident</th>
                <th className="px-4 py-3">Station</th>
                <th className="px-4 py-3">Fault Type</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Elapsed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B374A]">
              {incidents.slice(0, 4).map((inc) => {
                const sevCls =
                  inc.severity === 'Critical'
                    ? 'text-[#FFB4AB]'
                    : inc.severity === 'High'
                      ? 'text-[#FDE68A]'
                      : inc.severity === 'Medium'
                        ? 'text-[#ADC6FF]'
                        : 'text-[#A7F3D0]';
                return (
                  <tr
                    key={inc.id}
                    onClick={() => navigate('incident-history')}
                    className="hover:bg-[#21293A] transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-[#C3F5FF] tabular-nums">{inc.id}</td>
                    <td className="px-4 py-3 text-sm text-[#E6E9F5]">{inc.station}</td>
                    <td className="px-4 py-3 text-sm text-[#BAC9CC]">{inc.category}</td>
                    <td className={`px-4 py-3 text-xs font-semibold ${sevCls}`}>{inc.severity}</td>
                    <td className="px-4 py-3 text-sm text-[#E6E9F5]">{inc.status}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#BAC9CC] text-right tabular-nums">
                      {inc.duration}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardLayout>
  );
};
