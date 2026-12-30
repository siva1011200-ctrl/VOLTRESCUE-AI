import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Bot,
  CheckCircle2,
  History,
  Home,
  Info,
  LayoutDashboard,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings as SettingsIcon,
  TriangleAlert,
  Wrench,
  X,
  Zap,
  Bike,
  Workflow,
} from 'lucide-react';
import { getInitials, useVoltRescue } from '../context/VoltRescueContext';
import { RouteId } from '../types';

const NAV_ITEMS: { id: RouteId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'command-center', label: 'Command Center', icon: LayoutDashboard },
  { id: 'fault-intelligence', label: 'Fault Intelligence', icon: TriangleAlert },
  { id: 'station-network', label: 'Station Network', icon: Network },
  { id: 'ai-agents', label: 'AI Agent Control', icon: Bot },
  { id: 'technicians', label: 'Technicians', icon: Wrench },
  { id: 'driver-impact', label: 'Driver Impact', icon: Bike },
  { id: 'analytics', label: 'Analytics', icon: Activity },
  { id: 'incident-history', label: 'Incident History', icon: History },
  { id: 'recovery-workflow', label: 'Recovery Workflow', icon: Workflow },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export const ToastBanner: React.FC = () => {
  const { toast, dismissToast } = useVoltRescue();
  if (!toast) return null;

  const borderCls =
    toast.tone === 'success'
      ? 'border-[#14B8A6]/70'
      : toast.tone === 'warning'
        ? 'border-[#F59E0B]/70'
        : 'border-[#00E5FF]/60';
  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'warning' ? TriangleAlert : Info;
  const iconCls =
    toast.tone === 'success'
      ? 'text-[#14B8A6]'
      : toast.tone === 'warning'
        ? 'text-[#F59E0B]'
        : 'text-[#00E5FF]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-lg bg-[#21293A] border ${borderCls} px-4 py-3 shadow-2xl flex items-center gap-3`}
    >
      <Icon className={`w-5 h-5 shrink-0 ${iconCls}`} />
      <p className="text-sm text-[#E6E9F5] leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="ml-1 text-[#BAC9CC] hover:text-[#E6E9F5] cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const DashboardLayout: React.FC<{
  children: React.ReactNode;
  searchPlaceholder?: string;
  localSearchValue?: string;
  onLocalSearchChange?: (val: string) => void;
  statusNote?: string;
}> = ({
  children,
  searchPlaceholder = 'Search stations, incidents, techs...',
  localSearchValue,
  onLocalSearchChange,
  statusNote,
}) => {
  const {
    route,
    navigate,
    globalSearch,
    setGlobalSearch,
    sidebarCollapsed,
    toggleSidebar,
    settings,
    settingsDirty,
    activityFeed,
    stations,
    incidents,
    technicians,
  } = useVoltRescue();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const searchVal = localSearchValue !== undefined ? localSearchValue : globalSearch;
  const handleSearch = (v: string) => {
    if (onLocalSearchChange) {
      onLocalSearchChange(v);
    } else {
      setGlobalSearch(v);
    }
  };

  const quickResults = useMemo(() => {
    const q = searchVal.trim().toLowerCase();
    if (!q || onLocalSearchChange) return null;
    const matchedStations = stations
      .filter((s) => `${s.id} ${s.name} ${s.location}`.toLowerCase().includes(q))
      .slice(0, 3);
    const matchedIncidents = incidents
      .filter((i) => `${i.id} ${i.station} ${i.category}`.toLowerCase().includes(q))
      .slice(0, 3);
    const matchedTechs = technicians
      .filter((t) => `${t.name} ${t.role} ${t.assignment}`.toLowerCase().includes(q))
      .slice(0, 2);
    if (!matchedStations.length && !matchedIncidents.length && !matchedTechs.length) return [];
    return [
      ...matchedStations.map((s) => ({
        key: `st-${s.id}`,
        title: `${s.id} · ${s.name}`,
        sub: `${s.statusLabel} · ${s.zone}`,
        action: () => navigate('station-network', { stationId: s.id }),
      })),
      ...matchedIncidents.map((i) => ({
        key: `inc-${i.id}`,
        title: `${i.id} · ${i.category}`,
        sub: `${i.station} · ${i.status}`,
        action: () => navigate('incident-history'),
      })),
      ...matchedTechs.map((t) => ({
        key: `tech-${t.id}`,
        title: `${t.name}`,
        sub: `${t.role} · ${t.statusLabel}`,
        action: () => navigate('technicians'),
      })),
    ];
  }, [searchVal, onLocalSearchChange, stations, incidents, technicians, navigate]);

  const initials = getInitials(settings.name);
  const shortRole = settings.role.length > 18 ? 'NOC Lead' : settings.role;

  return (
    <div className="flex min-h-screen bg-[#050811] text-[#DFE2F0]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col min-h-screen sticky top-0 h-screen bg-[#0F131D] border-r border-[#2B374A] shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center border-b border-[#2B374A]">
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="flex items-center gap-2.5 overflow-hidden cursor-pointer text-left"
          >
            <span className="w-8 h-8 rounded-lg bg-[#00E5FF] text-[#00363D] flex items-center justify-center shrink-0">
              <Zap className="w-4.5 h-4.5 fill-current" />
            </span>
            {!sidebarCollapsed && (
              <span className="font-display font-extrabold text-[17px] tracking-tight text-[#E6E9F5] whitespace-nowrap">
                VOLTRESCUE <span className="text-[#00E5FF]">AI</span>
              </span>
            )}
          </button>
        </div>

        <nav aria-label="Dashboard Navigation" className="flex-1 p-2 flex flex-col gap-1 overflow-y-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = route === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                title={sidebarCollapsed ? label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#21293A] border border-[#00E5FF]/40 text-[#C3F5FF]'
                    : 'border border-transparent text-[#BAC9CC] hover:bg-[#19202E] hover:text-[#E6E9F5]'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-[#00E5FF]' : ''}`} />
                {!sidebarCollapsed && <span className="truncate">{label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-2 border-t border-[#2B374A]">
          <button
            type="button"
            onClick={toggleSidebar}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-[#BAC9CC] hover:bg-[#19202E] hover:text-[#E6E9F5] transition-colors cursor-pointer ${
              sidebarCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-5 h-5 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="w-5 h-5 shrink-0" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <div
            className="fixed inset-0 bg-[#0A0E17]/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] min-h-screen bg-[#0F131D] border-r border-[#2B374A] flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#2B374A]">
              <button
                type="button"
                onClick={() => {
                  navigate('overview');
                  setMobileOpen(false);
                }}
                className="flex items-center gap-2.5"
              >
                <span className="w-8 h-8 rounded-lg bg-[#00E5FF] text-[#00363D] flex items-center justify-center">
                  <Zap className="w-4.5 h-4.5 fill-current" />
                </span>
                <span className="font-display font-extrabold text-base text-[#E6E9F5]">
                  VOLTRESCUE <span className="text-[#00E5FF]">AI</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#BAC9CC] hover:bg-[#19202E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-2 flex flex-col gap-1 overflow-y-auto">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = route === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      navigate(id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-left ${
                      active
                        ? 'bg-[#21293A] border border-[#00E5FF]/40 text-[#C3F5FF]'
                        : 'text-[#BAC9CC] hover:bg-[#19202E] hover:text-[#E6E9F5]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#0F131D]/90 backdrop-blur-md border-b border-[#2B374A] px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md relative">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#19202E] border border-[#2B374A] text-[#E6E9F5] shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex items-center w-full">
              <Search className="w-4 h-4 absolute left-3 text-[#7D8C96] pointer-events-none" />
              <input
                type="search"
                value={searchVal}
                onChange={(e) => handleSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg bg-[#070A12] border border-[#2B374A] pl-9 pr-3 py-2 text-sm text-[#E6E9F5] placeholder:text-[#7D8C96] focus:border-[#00E5FF] focus:outline-none transition-colors"
              />
            </div>

            {searchFocused && quickResults !== null && (
              <div className="absolute left-0 right-0 top-12 z-50 rounded-lg bg-[#19202E] border border-[#2B374A] shadow-2xl overflow-hidden">
                {quickResults.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-[#7D8C96]">No matching stations, incidents, or technicians.</p>
                ) : (
                  <div className="divide-y divide-[#2B374A]">
                    {quickResults.map((res) => (
                      <button
                        key={res.key}
                        type="button"
                        onMouseDown={() => {
                          res.action();
                          handleSearch('');
                          setSearchFocused(false);
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-[#21293A] transition-colors cursor-pointer"
                      >
                        <p className="text-sm font-semibold text-[#E6E9F5]">{res.title}</p>
                        <p className="text-xs font-mono text-[#BAC9CC]">{res.sub}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 md:gap-4 shrink-0">
            <span className="hidden sm:inline-flex items-center text-xs font-mono text-[#14B8A6] whitespace-nowrap">
              {settingsDirty && route === 'settings'
                ? 'Unsaved changes'
                : statusNote || 'Simulated fleet · 98.4% health'}
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#21293A] border border-[#2B374A] text-[#E6E9F5] hover:border-[#00E5FF]/60 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#93000A] text-[#FFDAD6] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {Math.min(activityFeed.length, 9)}
                </span>
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#19202E] border border-[#2B374A] p-4 shadow-2xl z-50 flex flex-col gap-3">
                    <div className="flex items-center justify-between border-b border-[#2B374A] pb-2">
                      <span className="text-sm font-semibold text-[#E6E9F5]">
                        Alerts ({activityFeed.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-semibold text-[#BAC9CC] hover:text-[#00E5FF] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                      {activityFeed.slice(0, 5).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('station-network', { stationId: item.stationId });
                          }}
                          className="text-left rounded-lg bg-[#141925] border border-[#2B374A] p-2.5 hover:border-[#00E5FF]/50 transition-colors cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-[#E6E9F5]">{item.title}</p>
                          <p className="text-xs text-[#BAC9CC] mt-0.5 line-clamp-2">{item.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('settings')}
              className="flex items-center gap-2.5 pl-3 border-l border-[#2B374A] cursor-pointer text-left"
            >
              <div className="w-8 h-8 rounded-full bg-[#0566D9] text-[#E6ECFF] flex items-center justify-center text-xs font-semibold shrink-0">
                {initials}
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-xs font-semibold text-[#E6E9F5] whitespace-nowrap">{settings.name}</p>
                <p className="text-[11px] text-[#BAC9CC] whitespace-nowrap">{shortRole}</p>
              </div>
            </button>
          </div>
        </header>

        <main
          className={`flex-1 flex flex-col gap-6 ${
            settings.density === 'Compact NOC' ? 'p-4' : 'p-4 md:p-6'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
};
