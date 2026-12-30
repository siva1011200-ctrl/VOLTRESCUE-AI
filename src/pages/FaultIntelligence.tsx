import React, { useEffect, useRef, useState } from 'react';
import { Brain, Image as ImageIcon, Layers, ShieldCheck, Wrench } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { useVoltRescue } from '../context/VoltRescueContext';
import { FAULT_CABINET_IMAGE } from '../data/mockData';
import {
  FaultLabSceneController,
  mountFaultLabScene,
} from '../three/scenes/faultLabScene';
import { IncidentSeverity } from '../types';

const DIAGNOSTIC_TEMPLATES: Record<
  string,
  { title: string; conf: string; cause: string; steps: { text: string; state: string }[]; tech: string }
> = {
  'Bay Lock Actuator': {
    title: 'Solenoid Latch Jam & Relay Oxidation',
    conf: '94.2%',
    cause:
      'OCPP-2.0.1 trace 0x4E combined with 48.2 V rail dip indicates mechanical resistance on Bay 07 latch solenoid rather than BMS cell failure.',
    steps: [
      { text: '1. Isolate Bay 07 HVDC contactor before mechanical actuation', state: 'Verified Safe' },
      { text: '2. Execute 3x low-voltage pulse release sequence via OCPP', state: 'Ready' },
      { text: '3. Lock slot from rider reservation if latch resistance persists', state: 'Standby' },
    ],
    tech: 'Field Tech Maya Lin (1.8 km away) with Latch Kit #LK-04.',
  },
  'Thermal Inverter': {
    title: 'Inverter Plenum Thermal Drift',
    conf: '92.8%',
    cause:
      'Internal cabinet temperature delta climbed +9.4°C above ambient due to restricted intake airflow and PWM fan RPM sag on Bays 09–12.',
    steps: [
      { text: '1. Derate fast-charging rail from 3.2 kW to 1.6 kW safely', state: 'Verified Safe' },
      { text: '2. Command auxiliary plenum blower to 100% duty cycle', state: 'Ready' },
      { text: '3. Schedule intake filter swap if core exceeds 44°C for 15 min', state: 'Standby' },
    ],
    tech: 'Power Systems Tech Marcus Cole with Thermal Fan #TF-09.',
  },
  'OCPP Heartbeat Loss': {
    title: 'Cellular Gateway WebSocket Drop',
    conf: '97.4%',
    cause:
      'Primary LTE carrier packet loss exceeded 18% causing missed 30-second heartbeat ACKs while local battery charging remains healthy.',
    steps: [
      { text: '1. Fail over station modem from Carrier A to secondary eSIM', state: 'Verified Safe' },
      { text: '2. Trigger encrypted MQTT + OCPP 2.0.1 session soft-reconnect', state: 'Ready' },
      { text: '3. Verify 5 consecutive 30s heartbeat frames before clearing alert', state: 'Standby' },
    ],
    tech: 'Remote AI Agent 03 first; escalate to Mateo Silva if offline > 10m.',
  },
  'DC Bus Voltage Drop': {
    title: 'Phase-B Rectifier Undervoltage Sag',
    conf: '91.6%',
    cause:
      '38V phase imbalance across the 480V AC feed caused DC bus rail droop; capacitor bank degradation suspected on Rectifier Module B.',
    steps: [
      { text: '1. Open Rectifier Module B breaker and keep ready packs online', state: 'Verified Safe' },
      { text: '2. Shift active charging load to balanced Phase-A / Phase-C bank', state: 'Ready' },
      { text: '3. Dispatch HV-3 specialist with LOTO checklist for module swap', state: 'Standby' },
    ],
    tech: 'High-Voltage Specialist Devon Brooks with Rectifier Module #RM-12.',
  },
};

export const FaultIntelligence: React.FC = () => {
  const { reportFault, dispatchTechnician, technicians } = useVoltRescue();
  const [stationId, setStationId] = useState('ST-402-NYC');
  const [location, setLocation] = useState('Downtown Hub · Bay 07');
  const [category, setCategory] = useState('Bay Lock Actuator');
  const [severity, setSeverity] = useState<IncidentSeverity>('Critical');
  const [description, setDescription] = useState(
    'Bay 07 solenoid latch failed to release after battery swap handshake. OCPP error 0x4E logged.'
  );
  const [previewSrc, setPreviewSrc] = useState(FAULT_CABINET_IMAGE);
  const [previewName, setPreviewName] = useState('bay07_diagnostic_capture.jpg');
  const [imgFailed, setImgFailed] = useState(false);

  const [diagnosis, setDiagnosis] = useState({
    ...DIAGNOSTIC_TEMPLATES['Bay Lock Actuator'],
    station: 'ST-402-NYC',
  });
  const [exploded, setExploded] = useState(false);
  const labRef = useRef<FaultLabSceneController | null>(null);

  useEffect(() => {
    labRef.current?.setCategory(category);
  }, [category]);

  useEffect(() => {
    labRef.current?.setExploded(exploded);
  }, [exploded]);

  const handleRunDiagnosis = (e: React.FormEvent) => {
    e.preventDefault();
    const tpl = DIAGNOSTIC_TEMPLATES[category] || DIAGNOSTIC_TEMPLATES['Bay Lock Actuator'];
    setDiagnosis({
      ...tpl,
      title: `${tpl.title} (${stationId})`,
      station: stationId,
    });
    reportFault({ stationId, category, severity, description });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewName(file.name);
    setImgFailed(false);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDispatch = () => {
    const tech = technicians.find((t) => t.id === 'T-01') || technicians[0];
    dispatchTechnician(tech.id, `${stationId.replace('-NYC', '')} · ${category}`, description.slice(0, 72));
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#E6E9F5]">Fault Intelligence</h1>
          <p className="text-sm text-[#BAC9CC] mt-1">
            Interactive 3D diagnostic laboratory with laser subsystem scanning and safe remote recovery steps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExploded((v) => !v)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
            exploded
              ? 'bg-[#00E5FF] border-[#00E5FF] text-[#00363D]'
              : 'bg-[#0D172A] border-[#24344D] text-[#C3F5FF] hover:border-[#00E5FF]/60'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>{exploded ? 'Assemble Cabinet' : 'Exploded 3D View'}</span>
        </button>
      </div>

      {/* 3D Diagnostic Laboratory Stage */}
      <ThreeCanvas
        className="w-full h-[270px] sm:h-[320px] shadow-[0_0_40px_rgba(0,229,255,0.08)]"
        ariaLabel="3D AI Diagnostic Laboratory highlighting the faulted cabinet subsystem"
        fallbackTitle="3D Diagnostic Cabinet Cutaway"
        onMount={(el) => {
          const ctrl = mountFaultLabScene(el);
          labRef.current = ctrl;
          ctrl.setCategory(category);
          ctrl.setExploded(exploded);
          return () => {
            ctrl.dispose();
            labRef.current = null;
          };
        }}
      >
        <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg bg-[#050811]/90 border border-[#24344D] px-3 py-1.5 text-[11px] font-mono text-[#00E5FF]">
          Laser Scan Active · Target: {category}
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-lg bg-[#050811]/90 border border-[#24344D] px-3 py-1 text-[11px] font-mono text-[#9AB0C4]">
          Drag to orbit · Simulated telemetry
        </div>
      </ThreeCanvas>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form */}
        <section className="lg:col-span-5 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 md:p-6 flex flex-col gap-5">
          <h2 className="font-display font-bold text-lg text-[#E6E9F5]">Report Station Fault</h2>
          <form onSubmit={handleRunDiagnosis} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#E6E9F5]">Station ID</span>
                <input
                  type="text"
                  value={stationId}
                  onChange={(e) => setStationId(e.target.value)}
                  className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 font-mono text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#E6E9F5]">Location</span>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#E6E9F5]">Fault Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                >
                  <option value="Bay Lock Actuator">Bay Lock Actuator</option>
                  <option value="Thermal Inverter">Thermal Inverter</option>
                  <option value="OCPP Heartbeat Loss">OCPP Heartbeat Loss</option>
                  <option value="DC Bus Voltage Drop">DC Bus Voltage Drop</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#E6E9F5]">Severity</span>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                  className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#E6E9F5]">Fault Description</span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#E6E9F5]">Cabinet Inspection Photo</span>
              <label className="rounded-lg bg-[#141925] border border-dashed border-[#2B374A] hover:border-[#00E5FF]/60 p-3 flex items-center gap-3 cursor-pointer transition-colors">
                {!imgFailed ? (
                  <img
                    src={previewSrc}
                    alt="EV swap cabinet diagnostic LED"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-20 h-16 object-cover rounded-md shrink-0"
                  />
                ) : (
                  <div className="w-20 h-16 rounded-md bg-[#21293A] flex items-center justify-center shrink-0">
                    <ImageIcon className="w-6 h-6 text-[#00E5FF]" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#E6E9F5] truncate">{previewName}</p>
                  <p className="text-xs text-[#BAC9CC]">Amber fault LED detected on slot 7 rail</p>
                  <span className="text-[11px] font-mono text-[#00E5FF] mt-0.5 inline-block">
                    Click to attach image
                  </span>
                </div>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#00E5FF] text-[#00363D] hover:bg-[#C3F5FF] text-sm font-semibold transition-colors cursor-pointer"
            >
              <Brain className="w-4 h-4" />
              <span>Run AI Diagnosis</span>
            </button>
          </form>
        </section>

        {/* Right: Diagnosis Panel */}
        <section className="lg:col-span-7 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 md:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2B374A] pb-4">
            <div>
              <p className="font-mono text-xs text-[#00E5FF]">AI Diagnosis Engine · {diagnosis.station}</p>
              <h2 className="font-display font-bold text-2xl text-[#E6E9F5] mt-1">{diagnosis.title}</h2>
            </div>
            <span className="font-mono text-sm font-semibold text-[#A7F3D0] tabular-nums">
              Confidence: {diagnosis.conf}
            </span>
          </div>

          <div className="rounded-lg bg-[#141925] border border-[#2B374A] p-4 flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#BAC9CC]">Likely Root Cause</span>
            <p className="text-sm leading-relaxed text-[#E6E9F5]">{diagnosis.cause}</p>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-sm font-semibold text-[#E6E9F5]">Safe Troubleshooting Steps</h3>
            <ol className="flex flex-col gap-2">
              {diagnosis.steps.map((step) => {
                const stateCls =
                  step.state === 'Verified Safe'
                    ? 'text-[#A7F3D0]'
                    : step.state === 'Ready'
                      ? 'text-[#FDE68A]'
                      : 'text-[#BAC9CC]';
                return (
                  <li
                    key={step.text}
                    className="rounded-lg bg-[#141925] border border-[#2B374A] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <span className="text-sm text-[#E6E9F5]">{step.text}</span>
                    <span className={`inline-flex items-center gap-1 text-xs font-mono shrink-0 ${stateCls}`}>
                      {step.state === 'Verified Safe' && <ShieldCheck className="w-3.5 h-3.5" />}
                      {step.state}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="rounded-lg bg-[#21293A] border border-[#00E5FF]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-[#C3F5FF]">Recommended Action</span>
              <p className="text-sm text-[#BAC9CC] mt-0.5">{diagnosis.tech}</p>
            </div>
            <button
              type="button"
              onClick={handleDispatch}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#00E5FF] text-[#00363D] hover:bg-[#C3F5FF] text-sm font-semibold cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Wrench className="w-4 h-4" />
              <span>Dispatch Technician</span>
            </button>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};
