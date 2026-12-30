import React, { useEffect, useRef, useState } from 'react';
import { Bell, Bot, RotateCcw, Save, Sliders, User } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { useVoltRescue } from '../context/VoltRescueContext';
import {
  SettingsCoreSceneController,
  mountSettingsCoreScene,
} from '../three/scenes/settingsCoreScene';
import { OperatorSettings } from '../types';

const SECTION_KEYWORDS = {
  profile: 'operator profile name role email region identity account',
  ai: 'autonomous ai guardrails auto execute reroute pack confidence slider radius',
  alerts: 'notifications alerts escalation sla channels pagerduty sms test alert',
  system: 'system display density ocpp heartbeat telemetry retention comfortable compact noc',
};

export const Settings: React.FC = () => {
  const { settings, setSettingsDirty, saveSettings, resetSettings, showToast } = useVoltRescue();
  const [draft, setDraft] = useState<OperatorSettings>(settings);
  const [search, setSearch] = useState('');
  const coreSceneRef = useRef<SettingsCoreSceneController | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    coreSceneRef.current?.syncSettings(
      draft.confidence,
      draft.autoExec,
      draft.autoReroute,
      draft.autoPack
    );
  }, [draft.confidence, draft.autoExec, draft.autoReroute, draft.autoPack]);

  const updateField = <K extends keyof OperatorSettings>(key: K, value: OperatorSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setSettingsDirty(true);
  };

  const q = search.trim().toLowerCase();
  const showProfile = !q || SECTION_KEYWORDS.profile.includes(q) || q.split(' ').some((w) => SECTION_KEYWORDS.profile.includes(w));
  const showAi = !q || SECTION_KEYWORDS.ai.includes(q) || q.split(' ').some((w) => SECTION_KEYWORDS.ai.includes(w));
  const showAlerts = !q || SECTION_KEYWORDS.alerts.includes(q) || q.split(' ').some((w) => SECTION_KEYWORDS.alerts.includes(w));
  const showSystem = !q || SECTION_KEYWORDS.system.includes(q) || q.split(' ').some((w) => SECTION_KEYWORDS.system.includes(w));
  const anyVisible = showProfile || showAi || showAlerts || showSystem;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveSettings(draft);
  };

  return (
    <DashboardLayout
      searchPlaceholder="Search settings, guardrails, SLA..."
      localSearchValue={search}
      onLocalSearchChange={setSearch}
    >
      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
              Operator Console Configuration
            </p>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-[#E6E9F5] tracking-tight mt-1">
              Settings
            </h1>
            <p className="text-sm text-[#BAC9CC] mt-1">
              Manage your NOC operator profile, autonomous AI safety thresholds, and display preferences.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={resetSettings}
              className="inline-flex items-center gap-2 rounded-lg bg-[#21293A] border border-[#2B374A] hover:border-[#00E5FF]/50 px-4 py-2.5 text-sm font-semibold text-[#E6E9F5] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Defaults
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#00E5FF] hover:bg-[#3CEBFF] px-4 py-2.5 text-sm font-semibold text-[#00363D] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </button>
          </div>
        </div>

        {/* Live Holographic AI Guardrail Core */}
        <ThreeCanvas
          className="w-full h-[220px] sm:h-[250px]"
          ariaLabel="Live 3D holographic AI guardrail core reflecting confidence threshold and automation toggles"
          fallbackTitle="3D Guardrail Core"
          onMount={(el) => {
            const ctrl = mountSettingsCoreScene(el);
            coreSceneRef.current = ctrl;
            ctrl.syncSettings(
              draft.confidence,
              draft.autoExec,
              draft.autoReroute,
              draft.autoPack
            );
            return () => {
              coreSceneRef.current = null;
              ctrl.dispose();
            };
          }}
        >
          <div className="pointer-events-none absolute top-3 left-3">
            <span className="rounded-md bg-[#050811]/88 border border-[#00E5FF]/35 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#C3F5FF]">
              AI Guardrail Core · Live Preview
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-md bg-[#050811]/85 border border-[#24344D] px-2.5 py-1 text-[10px] font-mono text-[#BAC9CC]">
            <span className="text-[#00E5FF]">Conf: {draft.confidence}%</span>
            <span className={draft.autoExec ? 'text-[#10B981]' : 'text-[#64748B]'}>
              Auto-Exec: {draft.autoExec ? 'ON' : 'OFF'}
            </span>
            <span className={draft.autoReroute ? 'text-[#10B981]' : 'text-[#64748B]'}>
              Reroute: {draft.autoReroute ? 'ON' : 'OFF'}
            </span>
            <span className={draft.autoPack ? 'text-[#10B981]' : 'text-[#64748B]'}>
              Reserve: {draft.autoPack ? 'ON' : 'OFF'}
            </span>
          </div>
        </ThreeCanvas>

        {!anyVisible ? (
          <div className="rounded-xl bg-[#19202E] border border-[#2B374A] p-10 text-center">
            <p className="text-sm font-semibold text-[#E6E9F5]">No settings match "{search}"</p>
            <button
              type="button"
              onClick={() => setSearch('')}
              className="mt-3 px-4 py-2 rounded-lg bg-[#21293A] border border-[#2B374A] text-xs font-semibold text-[#00E5FF] cursor-pointer"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Operator Profile */}
            {showProfile && (
              <section className="rounded-xl bg-[#19202E] border border-[#2B374A] p-6 flex flex-col gap-4">
                <h2 className="font-display text-base font-bold text-[#E6E9F5] flex items-center gap-2">
                  <User className="w-4.5 h-4.5 text-[#00E5FF]" />
                  Operator Profile
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-name" className="text-xs font-medium text-[#BAC9CC]">
                      Full Name
                    </label>
                    <input
                      id="set-name"
                      type="text"
                      value={draft.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-role" className="text-xs font-medium text-[#BAC9CC]">
                      Role Title
                    </label>
                    <input
                      id="set-role"
                      type="text"
                      value={draft.role}
                      onChange={(e) => updateField('role', e.target.value)}
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-email" className="text-xs font-medium text-[#BAC9CC]">
                      Work Email
                    </label>
                    <input
                      id="set-email"
                      type="email"
                      value={draft.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-region" className="text-xs font-medium text-[#BAC9CC]">
                      Primary Region
                    </label>
                    <select
                      id="set-region"
                      value={draft.region}
                      onChange={(e) => updateField('region', e.target.value)}
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option>Metro Core · Zone A</option>
                      <option>Midtown & Tech Park · Zone B</option>
                      <option>Harbor & South · Zone C</option>
                      <option>Global All-Regions</option>
                    </select>
                  </div>
                </div>
              </section>
            )}

            {/* Autonomous AI & Guardrails */}
            {showAi && (
              <section className="rounded-xl bg-[#19202E] border border-[#2B374A] p-6 flex flex-col gap-4">
                <h2 className="font-display text-base font-bold text-[#E6E9F5] flex items-center gap-2">
                  <Bot className="w-4.5 h-4.5 text-[#00E5FF]" />
                  Autonomous AI & Guardrails
                </h2>

                <div className="flex flex-col gap-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.autoExec}
                      onChange={(e) => updateField('autoExec', e.target.checked)}
                      className="mt-1 accent-[#00E5FF] w-4 h-4"
                    />
                    <span className="text-sm text-[#DFE2F0]">
                      Auto-execute safe remote diagnostics & bay resets
                      <span className="block text-xs text-[#7D8C96]">
                        Allows AI agents to trigger soft OCPP restarts without waiting for manual sign-off.
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.autoReroute}
                      onChange={(e) => updateField('autoReroute', e.target.checked)}
                      className="mt-1 accent-[#00E5FF] w-4 h-4"
                    />
                    <span className="text-sm text-[#DFE2F0]">
                      Auto-reroute approaching riders on Critical faults
                      <span className="block text-xs text-[#7D8C96]">
                        Dispatches push alerts directing low-SoC riders to the nearest healthy hub.
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.autoPack}
                      onChange={(e) => updateField('autoPack', e.target.checked)}
                      className="mt-1 accent-[#00E5FF] w-4 h-4"
                    />
                    <span className="text-sm text-[#DFE2F0]">
                      Auto-reserve replacement packs at fallback hubs
                      <span className="block text-xs text-[#7D8C96]">
                        Locks bay latches for 15 minutes upon reroute dispatch.
                      </span>
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#2B374A]">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="set-conf" className="text-[#BAC9CC]">
                        Min Confidence Threshold
                      </label>
                      <span className="font-mono font-bold text-[#00E5FF] tabular-nums">
                        {draft.confidence}%
                      </span>
                    </div>
                    <input
                      id="set-conf"
                      type="range"
                      min={75}
                      max={99}
                      value={draft.confidence}
                      onChange={(e) => updateField('confidence', Number(e.target.value))}
                      className="w-full accent-[#00E5FF] cursor-pointer"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-radius" className="text-xs text-[#BAC9CC]">
                      Rider Protection Radius
                    </label>
                    <select
                      id="set-radius"
                      value={draft.radius}
                      onChange={(e) => updateField('radius', e.target.value)}
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option>1.5 km</option>
                      <option>2.5 km</option>
                      <option>4.0 km</option>
                    </select>
                  </div>
                </div>
              </section>
            )}

            {/* Notifications & Escalation SLA */}
            {showAlerts && (
              <section className="rounded-xl bg-[#19202E] border border-[#2B374A] p-6 flex flex-col gap-4">
                <h2 className="font-display text-base font-bold text-[#E6E9F5] flex items-center gap-2">
                  <Bell className="w-4.5 h-4.5 text-[#00E5FF]" />
                  Alert Channels & Escalation SLA
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-channel" className="text-xs text-[#BAC9CC]">
                      Primary Escalation Channel
                    </label>
                    <select
                      id="set-channel"
                      value={draft.channel}
                      onChange={(e) => updateField('channel', e.target.value)}
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option>In-App + PagerDuty Webhook</option>
                      <option>Slack NOC + SMS Fallback</option>
                      <option>Email Digest + In-App</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-sla" className="text-xs text-[#BAC9CC]">
                      Unacked Critical Escalation
                    </label>
                    <select
                      id="set-sla"
                      value={draft.sla}
                      onChange={(e) => updateField('sla', e.target.value)}
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option>2 minutes</option>
                      <option>5 minutes</option>
                      <option>10 minutes</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      showToast(`Test alert dispatched via ${draft.channel}.`, 'info')
                    }
                    className="rounded-lg bg-[#21293A] border border-[#2B374A] hover:border-[#00E5FF]/60 px-4 py-2 text-xs font-semibold text-[#C3F5FF] cursor-pointer"
                  >
                    Send Test Alert
                  </button>
                </div>
              </section>
            )}

            {/* OCPP Telemetry & Display */}
            {showSystem && (
              <section className="rounded-xl bg-[#19202E] border border-[#2B374A] p-6 flex flex-col gap-4">
                <h2 className="font-display text-base font-bold text-[#E6E9F5] flex items-center gap-2">
                  <Sliders className="w-4.5 h-4.5 text-[#00E5FF]" />
                  OCPP Telemetry & Display
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-ocpp" className="text-xs text-[#BAC9CC]">
                      OCPP Heartbeat
                    </label>
                    <select
                      id="set-ocpp"
                      value={draft.ocpp}
                      onChange={(e) => updateField('ocpp', e.target.value)}
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option>10 sec</option>
                      <option>30 sec</option>
                      <option>60 sec</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-density" className="text-xs text-[#BAC9CC]">
                      Layout Density
                    </label>
                    <select
                      id="set-density"
                      value={draft.density}
                      onChange={(e) =>
                        updateField('density', e.target.value as 'Comfortable' | 'Compact NOC')
                      }
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option value="Comfortable">Comfortable</option>
                      <option value="Compact NOC">Compact NOC</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="set-retention" className="text-xs text-[#BAC9CC]">
                      Audit Retention
                    </label>
                    <select
                      id="set-retention"
                      value={draft.retention}
                      onChange={(e) => updateField('retention', e.target.value)}
                      className="rounded-lg bg-[#070A12] border border-[#2B374A] px-3 py-2 text-sm text-[#E6E9F5] focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option>90 days</option>
                      <option>180 days</option>
                      <option>365 days</option>
                    </select>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </form>
    </DashboardLayout>
  );
};
