import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { AGENT_SCENARIOS } from '../data/mockData';
import {
  AIAgentsSceneController,
  mountAIAgentsScene,
} from '../three/scenes/aiAgentsScene';

interface LogEntry {
  time: string;
  type: 'decision' | 'safety';
  text: string;
}

function buildInitialLogs(scenarioKey: string): LogEntry[] {
  const sc = AGENT_SCENARIOS[scenarioKey];
  return [
    { time: '08:48:10', type: 'decision', text: `Agent 01: ${sc.agents[0].desc}` },
    { time: '08:48:14', type: 'decision', text: `Agent 02: ${sc.agents[1].desc}` },
    { time: '08:48:19', type: 'safety', text: `Agent 03 [${sc.agents[2].guardrail}]: ${sc.agents[2].desc}` },
  ];
}

export const AIAgentControlRoom: React.FC = () => {
  const [scenarioKey, setScenarioKey] = useState('st402');
  const [currentStep, setCurrentStep] = useState(3);
  const [selectedAgentId, setSelectedAgentId] = useState(3);
  const [isPlaying, setIsPlaying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [logFilter, setLogFilter] = useState<'all' | 'decision' | 'safety'>('all');
  const [logSearch, setLogSearch] = useState('');
  const [logs, setLogs] = useState<LogEntry[]>(() => buildInitialLogs('st402'));
  const agentSceneRef = useRef<AIAgentsSceneController | null>(null);

  useEffect(() => {
    agentSceneRef.current?.syncState(currentStep, selectedAgentId, verified);
  }, [currentStep, selectedAgentId, verified]);

  const scenario = AGENT_SCENARIOS[scenarioKey];
  const inspectedAgent =
    scenario.agents.find((a) => a.id === selectedAgentId) || scenario.agents[0];

  const advanceStep = () => {
    setCurrentStep((prev) => {
      if (prev < 6) {
        const next = prev + 1;
        const ag = scenario.agents[next - 1];
        const ts = new Date().toTimeString().slice(0, 8);
        setSelectedAgentId(next);
        setLogs((old) => [
          ...old,
          { time: ts, type: 'decision', text: `Agent 0${next}: ${ag.desc}` },
          { time: ts, type: 'safety', text: `Agent 0${next}: Guardrail [${ag.guardrail}] verified.` },
        ]);
        return next;
      }
      setIsPlaying(false);
      setVerified(true);
      return 6;
    });
  };

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(advanceStep, 1400);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, scenarioKey]);

  const handleScenarioChange = (key: string) => {
    setIsPlaying(false);
    setVerified(false);
    setScenarioKey(key);
    setCurrentStep(3);
    setSelectedAgentId(3);
    setLogs(buildInitialLogs(key));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setVerified(false);
    setCurrentStep(1);
    setSelectedAgentId(1);
    setLogs([
      { time: '08:48:10', type: 'decision', text: `Agent 01: ${scenario.agents[0].desc}` },
    ]);
  };

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((entry) => {
      const typeOk = logFilter === 'all' || entry.type === logFilter;
      const queryOk = !q || entry.text.toLowerCase().includes(q);
      return typeOk && queryOk;
    });
  }, [logs, logFilter, logSearch]);

  const stateLabel = verified
    ? 'Verified · Loop complete'
    : isPlaying
      ? `Simulating step 0${currentStep} of 06`
      : `Step 0${currentStep} of 06`;

  return (
    <DashboardLayout
      searchPlaceholder="Search agent logs, incident IDs..."
      localSearchValue={logSearch}
      onLocalSearchChange={setLogSearch}
      statusNote={stateLabel}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#E6E9F5]">
            AI Agent Control Room
          </h1>
          <p className="text-sm text-[#BAC9CC] mt-1">
            Connected six-agent autonomous recovery pipeline and reasoning inspector.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={scenarioKey}
            onChange={(e) => handleScenarioChange(e.target.value)}
            aria-label="Select fault recovery scenario"
            className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-xs font-semibold text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
          >
            {Object.values(AGENT_SCENARIOS).map((sc) => (
              <option key={sc.key} value={sc.key}>
                {sc.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              if (verified) handleReset();
              setIsPlaying(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00E5FF] text-[#00363D] hover:bg-[#C3F5FF] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Start Simulation</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              advanceStep();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-[#E6E9F5] hover:border-[#00E5FF]/60 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <SkipForward className="w-3.5 h-3.5 text-[#00E5FF]" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-[#E6E9F5] hover:border-[#00E5FF]/60 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Pause</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-[#BAC9CC] hover:text-[#E6E9F5] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Holographic 3D Six-Agent Constellation */}
      <ThreeCanvas
        className="w-full h-[300px] sm:h-[360px] shadow-[0_0_48px_rgba(0,229,255,0.08)]"
        ariaLabel="3D holographic constellation of six interconnected AI agents"
        fallbackTitle="3D Six-Agent Constellation"
        onMount={(el) => {
          const ctrl = mountAIAgentsScene(el, (id) => setSelectedAgentId(id));
          agentSceneRef.current = ctrl;
          ctrl.syncState(currentStep, selectedAgentId, verified);
          return () => {
            ctrl.dispose();
            agentSceneRef.current = null;
          };
        }}
      >
        <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg bg-[#050811]/90 border border-[#24344D] px-3 py-1.5 text-[11px] font-mono text-[#00E5FF]">
          Neural Mesh · Click any 3D agent node to inspect
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-lg bg-[#050811]/90 border border-[#24344D] px-3 py-1 text-[11px] font-mono text-[#14B8A6]">
          {stateLabel}
        </div>
      </ThreeCanvas>

      {/* Connected Stepper Strip */}
      <section className="rounded-xl bg-[#0D1628] border border-[#24344D] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {scenario.agents.map((ag, idx) => {
            const done = ag.id < currentStep || (ag.id === 6 && verified);
            const running = ag.id === currentStep && !done;
            return (
              <React.Fragment key={ag.id}>
                <button
                  type="button"
                  onClick={() => setSelectedAgentId(ag.id)}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-[#21293A] cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[11px] font-semibold ${
                      done
                        ? 'bg-[#14B8A6] text-[#00363D]'
                        : running
                          ? 'bg-[#00E5FF] text-[#00363D] ring-2 ring-[#00E5FF]/40'
                          : 'bg-[#21293A] text-[#BAC9CC] border border-[#2B374A]'
                    }`}
                  >
                    {ag.id}
                  </span>
                  <span
                    className={`text-xs font-semibold hidden sm:inline ${
                      running ? 'text-[#00E5FF]' : done ? 'text-[#14B8A6]' : 'text-[#BAC9CC]'
                    }`}
                  >
                    {ag.name.split(' ')[0]}
                  </span>
                </button>
                {idx < scenario.agents.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 text-[#7D8C96]" />
                )}
              </React.Fragment>
            );
          })}
        </div>
        <span className="font-mono text-xs text-[#00E5FF]">{stateLabel}</span>
      </section>

      {/* 6 Agent Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
        {scenario.agents.map((ag) => {
          const done = ag.id < currentStep || (ag.id === 6 && verified);
          const running = ag.id === currentStep && !done;
          const isSelected = ag.id === selectedAgentId;
          const stateText = done
            ? 'Completed'
            : running
              ? 'Running'
              : ag.id === currentStep + 1
                ? 'Queued'
                : 'Standby';
          const barWidth = done ? '100%' : running ? '66%' : ag.id === currentStep + 1 ? '25%' : '0%';
          const barColor = done ? 'bg-[#14B8A6]' : running ? 'bg-[#00E5FF]' : 'bg-[#3B82F6]';
          const stateTextColor = done
            ? 'text-[#A7F3D0]'
            : running
              ? 'text-[#FDE68A]'
              : 'text-[#BAC9CC]';

          return (
            <button
              key={ag.id}
              type="button"
              onClick={() => setSelectedAgentId(ag.id)}
              className={`text-left rounded-xl bg-[#19202E] border p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#00E5FF] ring-1 ring-[#00E5FF]/40'
                  : done
                    ? 'border-[#14B8A6]/60'
                    : running
                      ? 'border-[#00E5FF]/50'
                      : 'border-[#2B374A] hover:border-[#3d4d66]'
              }`}
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div>
                  <span className={`font-mono text-xs ${done || running ? 'text-[#00E5FF]' : 'text-[#7D8C96]'}`}>
                    {ag.code}
                  </span>
                  <h2 className="font-display font-bold text-lg text-[#E6E9F5] mt-0.5">{ag.name}</h2>
                </div>
                <span className={`text-xs font-semibold shrink-0 ${stateTextColor}`}>{stateText}</span>
              </div>

              <p className="text-sm text-[#BAC9CC] leading-relaxed">{ag.desc}</p>

              <div className="w-full h-1.5 rounded-full bg-[#21293A] overflow-hidden">
                <div className={`h-full ${barColor} transition-all duration-300`} style={{ width: barWidth }} />
              </div>
            </button>
          );
        })}
      </section>

      {/* Inspector + Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 border-b border-[#2B374A] pb-3">
            <div>
              <span className="font-mono text-xs text-[#00E5FF]">{inspectedAgent.code} · Inspector</span>
              <h2 className="font-display font-bold text-xl text-[#E6E9F5] mt-0.5">
                {inspectedAgent.name}
              </h2>
            </div>
            <span className="font-mono text-xs text-[#14B8A6] tabular-nums">{inspectedAgent.conf}</span>
          </div>

          <p className="text-sm leading-relaxed text-[#E6E9F5]">{inspectedAgent.reasoning}</p>

          <div className="rounded-lg bg-[#141925] border border-[#2B374A] divide-y divide-[#2B374A] text-xs">
            <div className="px-3 py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#BAC9CC]">Inputs Evaluated</span>
              <span className="font-mono text-[#E6E9F5] text-right">{inspectedAgent.inputs}</span>
            </div>
            <div className="px-3 py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#BAC9CC]">Safety Guardrail</span>
              <span className="font-mono text-[#14B8A6] text-right">{inspectedAgent.guardrail}</span>
            </div>
            <div className="px-3 py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#BAC9CC]">Next Handoff</span>
              <span className="font-mono text-[#00E5FF] text-right">{inspectedAgent.handoff}</span>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-xl bg-[#19202E] border border-[#2B374A] p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B374A] pb-3">
            <div>
              <h2 className="font-display font-bold text-lg text-[#E6E9F5]">Execution &amp; Decision Log</h2>
              <p className="text-xs text-[#BAC9CC]">Click any agent card to inspect its reasoning</p>
            </div>
            <div className="flex items-center gap-1" role="group" aria-label="Filter log entries">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'decision', label: 'Decisions' },
                  { id: 'safety', label: 'Guardrails' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLogFilter(f.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    logFilter === f.id
                      ? 'bg-[#00E5FF] text-[#00363D]'
                      : 'bg-[#141925] border border-[#2B374A] text-[#BAC9CC] hover:text-[#E6E9F5]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-[#070A12] border border-[#2B374A] p-4 font-mono text-xs text-[#BAC9CC] flex flex-col gap-2 max-h-64 overflow-y-auto tabular-nums">
            {filteredLogs.length === 0 ? (
              <p className="text-[#7D8C96]">No matching log entries.</p>
            ) : (
              filteredLogs.slice(-12).map((entry, idx) => (
                <div key={`${entry.time}-${idx}`} className="leading-relaxed">
                  <span className={entry.type === 'safety' ? 'text-[#14B8A6]' : 'text-[#00E5FF]'}>
                    [{entry.time}]
                  </span>{' '}
                  {entry.text}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};
