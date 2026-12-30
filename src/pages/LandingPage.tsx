import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bike,
  Box,
  Brain,
  Flame,
  Network,
  Pause,
  Play,
  Radar,
  Rocket,
  ShieldCheck,
  Workflow,
  Wrench,
  Zap,
} from 'lucide-react';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { useVoltRescue } from '../context/VoltRescueContext';
import {
  LandingCameraPreset,
  LandingSceneController,
  mountLandingScene,
} from '../three/scenes/landingScene';

const CAMERA_PRESETS: { id: LandingCameraPreset; label: string }[] = [
  { id: 'hero', label: 'Hero Stage' },
  { id: 'closeup', label: 'Scooter Close-Up' },
  { id: 'side', label: 'Side Profile' },
  { id: 'overhead', label: 'Overhead Grid' },
];

const WORKFLOW_STAGES = [
  {
    icon: Radar,
    color: 'text-[#00E5FF]',
    title: '1. Detect',
    desc: 'Flags missed 30s heartbeats, thermal spikes, and bay lock timeouts in real time.',
  },
  {
    icon: Brain,
    color: 'text-[#3B82F6]',
    title: '2. Diagnose',
    desc: 'Correlates OCPP-2.0.1 error codes and voltage curves with confidence scoring.',
  },
  {
    icon: Wrench,
    color: 'text-[#14B8A6]',
    title: '3. Coordinate',
    desc: 'Routes the nearest certified technician with exact part manifest and ETA.',
  },
  {
    icon: Bike,
    color: 'text-[#00E5FF]',
    title: '4. Recover',
    desc: 'Executes safe remote power cycles while rerouting nearby riders to open bays.',
  },
  {
    icon: ShieldCheck,
    color: 'text-[#10B981]',
    title: '5. Verify',
    desc: 'Confirms SOC charging stability and bay latch health before reopening.',
  },
];

export const LandingPage: React.FC = () => {
  const { navigate } = useVoltRescue();
  const sceneRef = useRef<LandingSceneController | null>(null);
  const [preset, setPreset] = useState<LandingCameraPreset>('hero');
  const [autoRotate, setAutoRotate] = useState(true);
  const [thermal, setThermal] = useState(false);

  useEffect(() => {
    sceneRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    sceneRef.current?.setThermal(thermal);
  }, [thermal]);

  const handlePreset = (id: LandingCameraPreset) => {
    setPreset(id);
    sceneRef.current?.setPreset(id);
  };

  return (
    <div className="min-h-screen bg-[#050811] text-[#DFE2F0] flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[#050811]/92 border-b border-[#24344D]">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="font-display font-extrabold text-lg tracking-tight text-[#E6E9F5] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
          >
            <span className="w-8 h-8 rounded-lg bg-[#00E5FF] text-[#00363D] flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(0,229,255,0.45)]">
              <Zap className="w-4 h-4 fill-current" />
            </span>
            <span>
              VoltRescue <span className="text-[#00E5FF]">AI</span>
            </span>
          </button>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium text-[#BAC9CC]">
            <button
              type="button"
              onClick={() => navigate('recovery-workflow')}
              className="hover:text-[#C3F5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              3D Workflow
            </button>
            <button
              type="button"
              onClick={() => navigate('station-network')}
              className="hover:text-[#C3F5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Station Network
            </button>
            <button
              type="button"
              onClick={() => navigate('ai-agents')}
              className="hover:text-[#C3F5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              AI Agents
            </button>
            <button
              type="button"
              onClick={() => navigate('analytics')}
              className="hover:text-[#C3F5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Analytics
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate('command-center')}
              className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#00363D] hover:bg-[#C3F5FF] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_24px_rgba(0,229,255,0.3)]"
            >
              Open Console
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split with genuine interactive 3D EV showroom */}
        <section className="relative overflow-hidden border-b border-[#24344D] bg-[radial-gradient(circle_at_72%_40%,rgba(0,229,255,0.10),#050811_58%)]">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Stationary Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5 flex flex-col justify-between gap-6"
            >
              <div className="flex flex-col gap-5">
                <p className="font-mono text-xs text-[#00E5FF] tracking-wide">
                  Detect · Diagnose · Coordinate · Recover · Verify
                </p>

                <h1 className="font-display font-extrabold text-[36px] sm:text-[48px] lg:text-[54px] leading-[1.06] tracking-[-0.025em] text-[#E6E9F5] text-balance">
                  The future of EV station recovery
                </h1>

                <p className="text-base leading-relaxed text-[#BAC9CC] max-w-xl">
                  An intelligent 3D EV operations platform that detects station failures, diagnoses problems, coordinates technicians, protects drivers, and verifies every recovery in real time.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('command-center')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#00E5FF] text-[#00363D] hover:bg-[#C3F5FF] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-[0_0_24px_rgba(0,229,255,0.28)]"
                  >
                    <Rocket className="w-4 h-4" />
                    <span>Explore Command Center</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('recovery-workflow')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0D172A] border border-[#24344D] text-[#E6E9F5] hover:border-[#00E5FF]/60 hover:text-[#C3F5FF] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Workflow className="w-4 h-4 text-[#00E5FF]" />
                    <span>3D Recovery Workflow</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#24344D]">
                <div>
                  <p className="font-display font-bold text-2xl text-[#C3F5FF] tabular-nums">90s</p>
                  <p className="text-xs text-[#BAC9CC] mt-0.5">Heartbeat triage</p>
                </div>
                <div>
                  <p className="font-display font-bold text-2xl text-[#14B8A6] tabular-nums">6 Agents</p>
                  <p className="text-xs text-[#BAC9CC] mt-0.5">Autonomous loop</p>
                </div>
                <div>
                  <p className="font-display font-bold text-2xl text-[#ADC6FF] tabular-nums">14.2 min</p>
                  <p className="text-xs text-[#BAC9CC] mt-0.5">Mean recovery</p>
                </div>
              </div>
            </motion.div>

            {/* Right: Genuine Interactive 3D Electric Scooter & Stationary Swap Station */}
            <div className="lg:col-span-7 flex">
              <div className="w-full rounded-2xl bg-[#0A1120] border border-[#24344D] p-3.5 flex flex-col justify-between gap-3 shadow-[0_0_60px_rgba(0,229,255,0.08)]">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                  <div className="flex items-center gap-2 text-[#BAC9CC] font-mono">
                    <Box className="w-4 h-4 text-[#00E5FF]" />
                    <span>Interactive 3D Showroom · Bay-04</span>
                  </div>
                  <span className="font-mono text-[#A7F3D0] whitespace-nowrap">
                    Drag to orbit · Scroll to zoom
                  </span>
                </div>

                <ThreeCanvas
                  className="w-full min-h-[340px] sm:min-h-[410px] flex-1"
                  ariaLabel="Interactive 3D electric scooter rotating beside a stationary EV battery swapping station"
                  fallbackTitle="3D EV Battery Swapping Showcase"
                  onMount={(el) => {
                    const ctrl = mountLandingScene(el);
                    sceneRef.current = ctrl;
                    return () => {
                      ctrl.dispose();
                      sceneRef.current = null;
                    };
                  }}
                >
                  {/* Fixed stationary telemetry readout overlay (never rotates) */}
                  <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg bg-[#050811]/88 border border-[#24344D] px-3 py-1.5 flex items-center gap-2.5 text-[11px] font-mono">
                    <span className="text-[#00E5FF]">48.2 V</span>
                    <span className="text-[#24344D]">|</span>
                    <span className="text-[#14B8A6]">{thermal ? 'THERMAL SCAN' : '96% SOC'}</span>
                    <span className="text-[#24344D]">|</span>
                    <span className="text-[#BAC9CC]">Simulated 3D</span>
                  </div>
                </ThreeCanvas>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Camera Presets">
                    {CAMERA_PRESETS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handlePreset(item.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          preset === item.id
                            ? 'bg-[#00E5FF] text-[#00363D]'
                            : 'bg-[#121D33] border border-[#24344D] text-[#BAC9CC] hover:text-[#C3F5FF]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setThermal((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        thermal
                          ? 'bg-[#78350F]/60 border-[#F59E0B] text-[#FDE68A]'
                          : 'bg-[#121D33] border-[#24344D] text-[#BAC9CC] hover:text-[#E6E9F5]'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>Thermal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoRotate((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#121D33] border border-[#24344D] hover:border-[#00E5FF]/50 text-xs font-semibold text-[#C3F5FF] cursor-pointer"
                    >
                      {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                      <span>{autoRotate ? 'Pause Spin' : 'Spin Scooter'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Network Telemetry Snapshot */}
        <section className="border-b border-[#24344D] bg-[#080E1B]">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-10">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h2 className="font-display font-bold text-xl text-[#E6E9F5]">Network Telemetry Snapshot</h2>
              <span className="font-mono text-xs text-[#7D8C96]">Simulated fleet metrics</span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
              <article className="rounded-xl bg-[#0D1628] border border-[#24344D] p-5 flex flex-col justify-between gap-2 hover:border-[#00E5FF]/40 transition-colors">
                <span className="text-xs font-semibold text-[#BAC9CC]">Connected Stations</span>
                <p className="font-display font-bold text-3xl text-[#E6E9F5] tabular-nums">412</p>
                <span className="font-mono text-xs text-[#14B8A6] tabular-nums">394 operational · 95.6%</span>
              </article>
              <article className="rounded-xl bg-[#0D1628] border border-[#24344D] p-5 flex flex-col justify-between gap-2 hover:border-[#00E5FF]/40 transition-colors">
                <span className="text-xs font-semibold text-[#BAC9CC]">Autonomous Recovery Rate</span>
                <p className="font-display font-bold text-3xl text-[#C3F5FF] tabular-nums">78.4%</p>
                <span className="font-mono text-xs text-[#BAC9CC]">Resolved without truck roll</span>
              </article>
              <article className="rounded-xl bg-[#0D1628] border border-[#24344D] p-5 flex flex-col justify-between gap-2 hover:border-[#00E5FF]/40 transition-colors">
                <span className="text-xs font-semibold text-[#BAC9CC]">Mean Recovery Time</span>
                <p className="font-display font-bold text-3xl text-[#E6E9F5] tabular-nums">14.2m</p>
                <span className="font-mono text-xs text-[#14B8A6] tabular-nums">-38% vs manual OCPP triage</span>
              </article>
              <article className="rounded-xl bg-[#0D1628] border border-[#24344D] p-5 flex flex-col justify-between gap-2 hover:border-[#00E5FF]/40 transition-colors">
                <span className="text-xs font-semibold text-[#BAC9CC]">Drivers Protected</span>
                <p className="font-display font-bold text-3xl text-[#ADC6FF] tabular-nums">1,840</p>
                <span className="font-mono text-xs text-[#BAC9CC]">Rerouted before arrival</span>
              </article>
            </div>
          </div>
        </section>

        {/* 5-Stage Recovery Workflow */}
        <section id="workflow" className="max-w-7xl mx-auto px-4 md:px-6 py-14 border-b border-[#24344D]">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#E6E9F5] mb-2">
                Closed-Loop Fault Recovery
              </h2>
              <p className="text-base text-[#BAC9CC]">
                Every station anomaly moves through five deterministic stages from initial OCPP heartbeat loss to verified bay restoration.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('recovery-workflow')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#00E5FF] hover:text-[#C3F5FF] cursor-pointer"
            >
              <span>Launch 3D Workflow Stage</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-stretch">
            {WORKFLOW_STAGES.map(({ icon: Icon, color, title, desc }) => (
              <article
                key={title}
                className="rounded-xl bg-[#0D1628] border border-[#24344D] hover:border-[#00E5FF]/40 transition-colors p-5 flex flex-col gap-3"
              >
                <Icon className={`w-6 h-6 ${color}`} />
                <h3 className="font-display font-bold text-base text-[#E6E9F5]">{title}</h3>
                <p className="text-sm text-[#BAC9CC] leading-relaxed">{desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Core Platform Capabilities */}
        <section id="capabilities" className="max-w-7xl mx-auto px-4 md:px-6 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            <article className="rounded-2xl bg-[#0D1628] border border-[#24344D] hover:border-[#00E5FF]/40 transition-colors p-7 flex flex-col justify-between gap-6">
              <div>
                <p className="font-mono text-xs text-[#00E5FF]">3D Command Center</p>
                <h3 className="font-display font-bold text-xl text-[#E6E9F5] mt-1 mb-2">
                  Live Spatial Operations
                </h3>
                <p className="text-sm leading-relaxed text-[#BAC9CC]">
                  Explore an interactive 3D EV network city with clickable station towers, bay telemetry, and glowing reroute arcs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('station-network')}
                className="self-start inline-flex items-center gap-2 text-sm font-semibold text-[#C3F5FF] hover:text-[#00E5FF] cursor-pointer"
              >
                <span>Open 3D Network</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>

            <article className="rounded-2xl bg-[#0D1628] border border-[#24344D] hover:border-[#00E5FF]/40 transition-colors p-7 flex flex-col justify-between gap-6">
              <div>
                <p className="font-mono text-xs text-[#00E5FF]">Multi-Agent Orchestration</p>
                <h3 className="font-display font-bold text-xl text-[#E6E9F5] mt-1 mb-2">
                  Six Holographic AI Agents
                </h3>
                <p className="text-sm leading-relaxed text-[#BAC9CC]">
                  Inspect live reasoning logs, click 3D holographic agent nodes, and run recovery simulations in real time.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('ai-agents')}
                className="self-start inline-flex items-center gap-2 text-sm font-semibold text-[#C3F5FF] hover:text-[#00E5FF] cursor-pointer"
              >
                <span>Launch Agent Room</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>

            <article className="rounded-2xl bg-[#0D1628] border border-[#24344D] hover:border-[#14B8A6]/50 transition-colors p-7 flex flex-col justify-between gap-6">
              <div>
                <p className="font-mono text-xs text-[#14B8A6]">Rider Protection</p>
                <h3 className="font-display font-bold text-xl text-[#E6E9F5] mt-1 mb-2">
                  Zero-Stranding Rerouting
                </h3>
                <p className="text-sm leading-relaxed text-[#BAC9CC]">
                  Visualize live 3D rider reroute arcs and reserve guaranteed battery packs at healthy nearby hubs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('driver-impact')}
                className="self-start inline-flex items-center gap-2 text-sm font-semibold text-[#C3F5FF] hover:text-[#00E5FF] cursor-pointer"
              >
                <span>Inspect Driver Impact</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#24344D] bg-[#04060D]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-display font-bold text-[#E6E9F5]">
              VoltRescue <span className="text-[#00E5FF]">AI</span>
            </span>
            <span className="text-[#7D8C96]">· Detect. Diagnose. Coordinate. Recover. Verify.</span>
          </div>
          <p className="font-mono text-xs text-[#7D8C96]">Simulated 3D EV Battery Swap Operations</p>
        </div>
      </footer>
    </div>
  );
};
