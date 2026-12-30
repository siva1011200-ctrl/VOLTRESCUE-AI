import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Brain,
  CheckCircle2,
  Pause,
  Play,
  Radar,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Wrench,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { useVoltRescue } from '../context/VoltRescueContext';
import {
  RecoveryWorkflowSceneController,
  mountRecoveryWorkflowScene,
} from '../three/scenes/recoveryWorkflowScene';

const STAGES = [
  {
    id: 0,
    code: 'PHASE 01',
    title: 'Fault Detection',
    icon: Radar,
    accent: 'text-[#FF5A6E]',
    border: 'border-[#FF5A6E]/60',
    desc: 'OCPP-2.0.1 heartbeat anomaly and Bay 07 hall-effect latch timeout flagged within 1.4 seconds.',
    metric: '1.4s Detection Latency',
  },
  {
    id: 1,
    code: 'PHASE 02',
    title: 'AI Diagnosis',
    icon: Brain,
    accent: 'text-[#F59E0B]',
    border: 'border-[#F59E0B]/60',
    desc: 'Multi-sensor scan correlates solenoid coil impedance spike against steady 29.4°C cell thermals.',
    metric: '96.4% Confidence Score',
  },
  {
    id: 2,
    code: 'PHASE 03',
    title: 'Safe Troubleshooting',
    icon: ShieldCheck,
    accent: 'text-[#3B82F6]',
    border: 'border-[#3B82F6]/60',
    desc: 'HVDC contactor isolated to 0.2V residual before executing safe low-voltage release pulses.',
    metric: 'HVDC Isolation Verified',
  },
  {
    id: 3,
    code: 'PHASE 04',
    title: 'Technician Dispatch',
    icon: Activity,
    accent: 'text-[#00E5FF]',
    border: 'border-[#00E5FF]/60',
    desc: 'Nearest certified specialist routed with Latch Kit #LK-04 while inbound riders redirect to ST-305.',
    metric: '6 min Tech ETA · 0 Stranded',
  },
  {
    id: 4,
    code: 'PHASE 05',
    title: 'Physical & Bay Repair',
    icon: Wrench,
    accent: 'text-[#14B8A6]',
    border: 'border-[#14B8A6]/60',
    desc: 'Bay pack slides clear for actuator swap; thermal busbar diagnostics confirm nominal load resistance.',
    metric: 'Bay #07 Serviced',
  },
  {
    id: 5,
    code: 'PHASE 06',
    title: 'Recovery Verification',
    icon: CheckCircle2,
    accent: 'text-[#10B981]',
    border: 'border-[#10B981]/60',
    desc: 'Protective dome check confirms 5 clean OCPP heartbeats and 3x latch cycles before reopening hub.',
    metric: '99.8% Health Restored',
  },
];

export const RecoveryWorkflow: React.FC = () => {
  const { navigate } = useVoltRescue();
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(true);
  const sceneRef = useRef<RecoveryWorkflowSceneController | null>(null);

  useEffect(() => {
    sceneRef.current?.setStage(stage);
  }, [stage]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStage((prev) => (prev + 1) % STAGES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [playing]);

  const active = STAGES[stage];
  const Icon = active.icon;

  return (
    <DashboardLayout statusNote={`Simulated loop · ${active.code}`}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            Autonomous 3D Pipeline
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#E6E9F5] tracking-tight mt-1">
            Recovery Workflow
          </h1>
          <p className="text-sm text-[#BAC9CC] mt-1">
            End-to-end 3D visualization of fault detection, diagnosis, troubleshooting, dispatch, repair, and verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00E5FF] text-[#00363D] hover:bg-[#C3F5FF] text-xs font-semibold cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{playing ? 'Pause Loop' : 'Play Loop'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStage((prev) => (prev + 1) % STAGES.length);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141D30] border border-[#24344D] hover:border-[#00E5FF]/60 text-xs font-semibold text-[#E6E9F5] cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5 text-[#00E5FF]" />
            <span>Next Phase</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStage(0);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141D30] border border-[#24344D] text-xs font-semibold text-[#BAC9CC] hover:text-[#E6E9F5] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main 3D Showcase Stage */}
      <ThreeCanvas
        className="w-full h-[380px] sm:h-[460px] shadow-[0_0_50px_rgba(0,229,255,0.08)]"
        ariaLabel="Interactive 3D EV station recovery workflow"
        fallbackTitle="3D Recovery Workflow Simulation"
        onMount={(el) => {
          const ctrl = mountRecoveryWorkflowScene(el, stage);
          sceneRef.current = ctrl;
          return () => {
            ctrl.dispose();
            sceneRef.current = null;
          };
        }}
      >
        <div className="absolute top-3 left-3 z-10 rounded-lg bg-[#070D1B]/90 border border-[#24344D] px-3 py-1.5 flex items-center gap-2 text-xs font-mono">
          <Icon className={`w-3.5 h-3.5 ${active.accent}`} />
          <span className="text-[#E6E9F5] font-semibold">{active.code}</span>
          <span className="text-[#7D8C96]">·</span>
          <span className={active.accent}>{active.title}</span>
        </div>

        <div className="absolute bottom-3 inset-x-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#070D1B]/92 border border-[#24344D] px-4 py-2.5">
          <p className="text-xs text-[#DFE2F0] max-w-2xl">{active.desc}</p>
          <span className={`font-mono text-xs font-semibold whitespace-nowrap ${active.accent}`}>
            {active.metric}
          </span>
        </div>
      </ThreeCanvas>

      {/* Interactive 6-Phase Selector */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {STAGES.map((st) => {
          const StIcon = st.icon;
          const isCurrent = st.id === stage;
          const isDone = st.id < stage;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setPlaying(false);
                setStage(st.id);
              }}
              className={`text-left rounded-xl p-5 border transition-colors cursor-pointer flex flex-col gap-2.5 ${
                isCurrent
                  ? `bg-[#0F1A2E] ${st.border} shadow-[0_0_24px_rgba(0,229,255,0.12)]`
                  : isDone
                    ? 'bg-[#0C1424] border-[#14B8A6]/40 hover:border-[#14B8A6]'
                    : 'bg-[#0B1221] border-[#24344D] hover:border-[#00E5FF]/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-[#7D8C96]">{st.code}</span>
                <StIcon className={`w-4.5 h-4.5 ${isCurrent || isDone ? st.accent : 'text-[#7D8C96]'}`} />
              </div>
              <h2 className="font-display font-bold text-base text-[#E6E9F5]">{st.title}</h2>
              <p className="text-xs text-[#BAC9CC] leading-relaxed">{st.desc}</p>
              <span className={`font-mono text-[11px] mt-auto pt-1 ${isCurrent ? st.accent : 'text-[#7D8C96]'}`}>
                {st.metric}
              </span>
            </button>
          );
        })}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0B1221] border border-[#24344D] px-5 py-4">
        <span className="text-xs font-mono text-[#7D8C96]">
          Simulated closed-loop recovery sequence · Drag 3D stage to inspect cabinet &amp; drone
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('ai-agents')}
            className="text-xs font-semibold text-[#C3F5FF] hover:text-[#00E5FF] cursor-pointer"
          >
            Open AI Agent Room
          </button>
          <button
            type="button"
            onClick={() => navigate('fault-intelligence')}
            className="text-xs font-semibold text-[#C3F5FF] hover:text-[#00E5FF] cursor-pointer"
          >
            Open Fault Lab
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
};
