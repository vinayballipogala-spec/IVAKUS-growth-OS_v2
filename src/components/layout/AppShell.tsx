import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Building2,
  Kanban,
  Clock,
  Users,
  BarChart3,
  HeartPulse,
  Megaphone,
  Search,
  Bell,
  Plus,
  Menu,
  X,
  RotateCcw,
  ChevronRight,
  AlertTriangle,
  Calendar,
  MapPin,
  FolderOpen,
  QrCode,
  Camera,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { NavSection } from '../../types/crm';
import {
  getMemberOperationalRoles,
  isAssetPendingApproval,
  isOverdue,
  isToday,
  formatShortDate,
} from '../../services/crmUtils';
import { StageBadge } from '../ui/Badges';

interface AppShellProps {
  children: React.ReactNode;
  onOpenCsvImport?: () => void;
}

const PRIMARY_NAV: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'my_work', label: 'My Work', icon: CheckSquare },
  { id: 'field_demo', label: 'Field & Demo Ops', icon: Calendar },
  { id: 'buildings', label: 'Buildings', icon: Building2 },
  { id: 'opportunities', label: 'Pipeline', icon: Kanban },
  { id: 'sales_kit', label: 'Sales Content Kit', icon: FolderOpen },
  { id: 'activities', label: 'Activities', icon: Clock },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
];

const SECONDARY_NAV: {
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string }>;
  adminOnly?: boolean;
}[] = [
  { id: 'adoption', label: 'Apartment Adoption', icon: HeartPulse },
  { id: 'adoption_kit', label: 'Launch & Adoption Kit', icon: QrCode },
  { id: 'marketing', label: 'Marketing Studio (Admin)', icon: Megaphone, adminOnly: true },
];

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    state,
    currentUser,
    setCurrentUserId,
    activeSection,
    setActiveSection,
    selectedBuildingId,
    openBuilding,
    navigateToBuildingsWithFilter,
    setIsAddBuildingOpen,
    setIsGateScannerOpen,
    setAiManagerOpen,
    setApprovalCentreOpen,
    resetDemoData,
  } = useCrm();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const isAdmin = currentUser.role === 'Founder' || currentUser.role === 'Technical Lead';

  useEffect(() => {
    if (!isAdmin && activeSection === 'marketing') {
      setActiveSection('sales_kit');
    }
  }, [isAdmin, activeSection, setActiveSection]);

  const selectedBuilding = useMemo(
    () => state.buildings.find((b) => b.id === selectedBuildingId),
    [state.buildings, selectedBuildingId]
  );

  // Notifications computed from real operational state
  const notifications = useMemo(() => {
    const overdueTasks = state.tasks.filter(
      (t) => t.status === 'Open' && isOverdue(t.dueDate)
    );
    const todayDemos = state.demos.filter(
      (d) => d.status === 'Scheduled' && isToday(d.scheduledAt)
    );
    const zeroResidentVerified = state.adoptionSnapshots.filter(
      (a) => a.residentsJoined === 0
    );
    const pendingMarketing = isAdmin
      ? state.marketingAssets.filter((m) => isAssetPendingApproval(m.status))
      : [];
    const duplicateFlags = state.buildings.filter((b) => Boolean(b.duplicateFlaggedWithId));

    return {
      overdueTasks,
      todayDemos,
      zeroResidentVerified,
      pendingMarketing,
      duplicateFlags,
      totalCount:
        overdueTasks.length +
        todayDemos.length +
        zeroResidentVerified.length +
        pendingMarketing.length +
        duplicateFlags.length,
    };
  }, [state, isAdmin]);

  // Global search across buildings, contacts, and pipeline
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { buildings: [], contacts: [] };

    const buildings = state.buildings
      .filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.locality.toLowerCase().includes(q) ||
          b.publicRef.toLowerCase().includes(q) ||
          b.address.toLowerCase().includes(q) ||
          b.aliases.some((a) => a.toLowerCase().includes(q))
      )
      .slice(0, 6);

    const contacts = state.contacts
      .filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return { buildings, contacts };
  }, [searchQuery, state.buildings, state.contacts]);

  const pageMeta = useMemo(() => {
    const allNav = [...PRIMARY_NAV, ...SECONDARY_NAV];
    const current = allNav.find((n) => n.id === activeSection);
    return current?.label || 'Overview';
  }, [activeSection]);

  const handleNavClick = (id: NavSection) => {
    if (id === 'buildings') {
      navigateToBuildingsWithFilter({});
    } else {
      setActiveSection(id);
    }
    setMobileMenuOpen(false);
  };

  const myOpenTasksCount = useMemo(
    () =>
      state.tasks.filter(
        (t) =>
          t.status === 'Open' &&
          (currentUser.role === 'Founder' || t.assignedOwnerId === currentUser.id)
      ).length,
    [state.tasks, currentUser]
  );

  const activePoolCount = useMemo(
    () =>
      (state.discoveryPool || []).filter(
        (p) => p.status === 'Unscouted' || p.status === 'Assigned'
      ).length,
    [state.discoveryPool]
  );

  const pendingApprovalsCount = useMemo(
    () => (state.approvalQueue || []).filter((a) => a.status === 'Pending').length,
    [state.approvalQueue]
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-zinc-200 select-none">
      {/* Brand Lockup */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-200 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded bg-burgundy-700 flex items-center justify-center text-white font-semibold text-sm tracking-tight shrink-0">
            I
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-zinc-900 tracking-tight truncate">
              Ivakus Growth OS
            </div>
            <div className="text-[11px] text-zinc-500 flex items-center gap-1 truncate">
              <MapPin className="w-2.5 h-2.5 shrink-0" />
              <span>Tirupati Operations</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1 text-zinc-500 hover:text-zinc-900"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Navigation */}
      <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
        <div>
          <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Acquisition & Pipeline
          </div>
          <nav className="space-y-0.5">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-burgundy-50 text-burgundy-800'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-burgundy-700' : 'text-zinc-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'my_work' && myOpenTasksCount > 0 && (
                    <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                      {myOpenTasksCount}
                    </span>
                  )}
                  {item.id === 'field_demo' && (state.scoutSubmissions || []).length > 0 && (
                    <span
                      className="text-[11px] font-mono tabular-nums text-burgundy-700"
                      title="Scout captures & booked demos"
                    >
                      {(state.scoutSubmissions || []).length}
                    </span>
                  )}
                  {item.id === 'buildings' && activePoolCount > 0 && (
                    <span
                      className="text-[11px] font-mono tabular-nums text-burgundy-700"
                      title={`${activePoolCount} unscouted buildings in Discovery Pool`}
                    >
                      +{activePoolCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Separated Secondary Operations */}
        <div className="pt-3 border-t border-zinc-200">
          <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Post-Onboarding & Growth
          </div>
          <nav className="space-y-0.5">
            {SECONDARY_NAV.filter((item) => !item.adminOnly || isAdmin).map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-burgundy-50 text-burgundy-800'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-burgundy-700' : 'text-zinc-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer Demo Disclaimer */}
      <div className="p-3 border-t border-zinc-200 text-[11px] text-zinc-500 bg-zinc-50/70">
        <div className="font-medium text-zinc-700">Demonstration Dataset</div>
        <div className="mt-0.5 text-zinc-500 leading-relaxed">
          Tirupati Phase 1 · Core app free forever · Local persistence
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] text-zinc-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-[240px] shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-900/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-[260px] max-w-[82vw] h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-zinc-200 px-4 lg:px-6 flex items-center justify-between gap-3 shrink-0">
          {/* Left: Mobile Trigger + Title / Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-zinc-600 hover:text-zinc-900 rounded-md hover:bg-zinc-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 min-w-0 text-sm">
              {activeSection === 'buildings' && selectedBuilding ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigateToBuildingsWithFilter({})}
                    className="text-zinc-500 hover:text-zinc-900 font-medium whitespace-nowrap shrink-0"
                  >
                    Buildings
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <h1 className="font-semibold text-zinc-900 truncate">
                    {selectedBuilding.name}
                  </h1>
                  <span className="hidden sm:inline font-mono text-[11px] text-zinc-400 shrink-0">
                    {selectedBuilding.publicRef}
                  </span>
                </>
              ) : (
                <h1 className="font-semibold text-zinc-900 truncate">{pageMeta}</h1>
              )}
            </div>
          </div>

          {/* Center/Right: Global Search + Notifications + User + Primary CTA */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Global Search */}
            <div ref={searchRef} className="relative hidden md:block w-64 lg:w-72">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                onFocus={() => setSearchFocused(true)}
                placeholder="Search buildings, contacts, phone..."
                className="w-full h-8 pl-8 pr-7 text-xs bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:bg-white focus:border-burgundy-700 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 mt-1.5 w-96 bg-white border border-zinc-200 rounded-lg shadow-lg z-40 overflow-hidden">
                  <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
                    {searchResults.buildings.length === 0 &&
                    searchResults.contacts.length === 0 ? (
                      <div className="p-4 text-xs text-zinc-500 text-center">
                        No buildings or contacts match &ldquo;{searchQuery}&rdquo;
                      </div>
                    ) : (
                      <>
                        {searchResults.buildings.length > 0 && (
                          <div className="p-1.5">
                            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                              Buildings ({searchResults.buildings.length})
                            </div>
                            {searchResults.buildings.map((b) => {
                              const opp = state.opportunities.find(
                                (o) => o.buildingId === b.id && o.disposition === 'OPEN'
                              ) || state.opportunities.find((o) => o.buildingId === b.id);
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() => {
                                    openBuilding(b.id);
                                    setSearchFocused(false);
                                    setSearchQuery('');
                                  }}
                                  className="w-full text-left px-2 py-1.5 rounded hover:bg-zinc-50 flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-medium text-zinc-900 truncate">
                                      {b.name}
                                    </div>
                                    <div className="text-[11px] text-zinc-500 truncate">
                                      {b.locality} · {b.estimatedFlats} flats · {b.publicRef}
                                    </div>
                                  </div>
                                  {opp && <StageBadge stage={opp.stage} compact />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {searchResults.contacts.length > 0 && (
                          <div className="p-1.5">
                            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                              Contacts ({searchResults.contacts.length})
                            </div>
                            {searchResults.contacts.map((c) => {
                              const links = state.buildingContacts.filter(
                                (bc) => bc.contactId === c.id
                              );
                              const firstBuilding = state.buildings.find(
                                (b) => b.id === links[0]?.buildingId
                              );
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => {
                                    if (firstBuilding) {
                                      openBuilding(firstBuilding.id, 'contacts');
                                    }
                                    setSearchFocused(false);
                                    setSearchQuery('');
                                  }}
                                  className="w-full text-left px-2 py-1.5 rounded hover:bg-zinc-50 flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-medium text-zinc-900 truncate">
                                      {c.fullName}
                                    </div>
                                    <div className="text-[11px] text-zinc-500 font-mono truncate">
                                      {c.phone}
                                      {firstBuilding ? ` · ${firstBuilding.name}` : ''}
                                      {links.length > 1 ? ` (+${links.length - 1})` : ''}
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative h-8 w-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center justify-center text-zinc-600"
                aria-label="Operational alerts"
              >
                <Bell className="w-4 h-4" />
                {notifications.totalCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-burgundy-700 text-white text-[10px] font-mono font-medium flex items-center justify-center">
                    {notifications.totalCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 sm:w-96 bg-white border border-zinc-200 rounded-lg shadow-lg z-40 overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-zinc-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-900">
                      Attention Required ({notifications.totalCount})
                    </span>
                    <span className="text-[11px] text-zinc-400 font-mono">05 Dec 2026</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
                    {notifications.overdueTasks.map((t) => {
                      const b = state.buildings.find((x) => x.id === t.buildingId);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            if (b) openBuilding(b.id);
                            setNotifOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-zinc-50 flex items-start gap-2.5"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-zinc-900 truncate">
                              Overdue: {t.title}
                            </div>
                            <div className="text-[11px] text-zinc-500">
                              {b?.name} · Due {formatShortDate(t.dueDate)}
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    {notifications.todayDemos.map((d) => {
                      const b = state.buildings.find((x) => x.id === d.buildingId);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            if (b) openBuilding(b.id, 'opportunity');
                            setNotifOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-zinc-50 flex items-start gap-2.5"
                        >
                          <Calendar className="w-3.5 h-3.5 text-burgundy-700 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-zinc-900 truncate">
                              Today&apos;s Demo: {b?.name}
                            </div>
                            <div className="text-[11px] text-zinc-500">{d.location}</div>
                          </div>
                        </button>
                      );
                    })}

                    {notifications.zeroResidentVerified.map((a) => {
                      const b = state.buildings.find((x) => x.id === a.buildingId);
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            setActiveSection('adoption');
                            setNotifOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-zinc-50 flex items-start gap-2.5"
                        >
                          <HeartPulse className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-zinc-900 truncate">
                              0 residents joined: {b?.name}
                            </div>
                            <div className="text-[11px] text-zinc-500">
                              Onboarded building needs adoption launch kit
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    {notifications.duplicateFlags.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          openBuilding(b.id);
                          setNotifOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-zinc-50 flex items-start gap-2.5"
                      >
                        <Building2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-zinc-900 truncate">
                            Duplicate review: {b.name}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            Flagged in {b.locality} · Merge without losing history
                          </div>
                        </div>
                      </button>
                    ))}

                    {notifications.pendingMarketing.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setActiveSection('marketing');
                          setNotifOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-zinc-50 flex items-start gap-2.5"
                      >
                        <Megaphone className="w-3.5 h-3.5 text-zinc-600 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-zinc-900 truncate">
                            Approval pending: {m.code}
                          </div>
                          <div className="text-[11px] text-zinc-500 truncate">{m.title}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Switcher */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="h-8 px-2 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center gap-2 text-xs whitespace-nowrap shrink-0"
              >
                <span className="w-5 h-5 rounded-full bg-zinc-900 text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                  {currentUser.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </span>
                <span className="hidden sm:inline font-medium text-zinc-800">
                  {currentUser.name}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-1.5 w-64 bg-white border border-zinc-200 rounded-lg shadow-lg z-40 overflow-hidden">
                  <div className="px-3 py-2.5 border-b border-zinc-200">
                    <div className="text-xs font-semibold text-zinc-900">
                      {currentUser.name}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {currentUser.title} · {currentUser.role}
                    </div>
                  </div>
                  <div className="p-1.5">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      Switch Active Operator
                    </div>
                    {state.teamMembers.map((member) => {
                      const opsRoles = getMemberOperationalRoles(member);
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => {
                            setCurrentUserId(member.id);
                            setProfileOpen(false);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded text-xs flex items-center justify-between gap-2 ${
                            member.id === currentUser.id
                              ? 'bg-burgundy-50 text-burgundy-800 font-medium'
                              : 'text-zinc-700 hover:bg-zinc-50'
                          }`}
                        >
                          <span className="truncate">{member.name}</span>
                          <span className="text-[10px] text-zinc-500 truncate max-w-[120px] text-right">
                            {opsRoles.slice(0, 2).join(', ')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="border-t border-zinc-200 p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoData();
                        setProfileOpen(false);
                      }}
                      className="w-full text-left px-2 py-1.5 rounded text-xs text-zinc-600 hover:bg-zinc-50 flex items-center gap-2"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Tirupati Demo Data</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Unified Approval Centre */}
            <button
              type="button"
              onClick={() => setApprovalCentreOpen(true)}
              className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              title="Open Growth OS Approval Centre"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden xl:inline">Approvals</span>
              <span className="font-mono text-[11px] font-semibold text-zinc-900">
                {pendingApprovalsCount}
              </span>
            </button>

            {/* Central AI Growth Manager */}
            <button
              type="button"
              onClick={() => setAiManagerOpen(true)}
              className="h-8 px-2.5 rounded-md border border-burgundy-200 bg-burgundy-50 hover:bg-burgundy-100/70 text-burgundy-800 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              title="Open Central AI Growth Manager"
            >
              <Sparkles className="w-3.5 h-3.5 text-burgundy-700" />
              <span className="hidden sm:inline">AI Manager</span>
            </button>

            {/* 1-Tap Gate Photo Scanner */}
            <button
              type="button"
              onClick={() => setIsGateScannerOpen(true)}
              className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              title="Snap apartment nameboard or gate notice to auto-extract building details"
            >
              <Camera className="w-3.5 h-3.5 text-burgundy-700" />
              <span className="hidden sm:inline">Snap Gate</span>
            </button>

            {/* Contextual Primary CTA */}
            <button
              type="button"
              onClick={() => setIsAddBuildingOpen(true)}
              className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Building</span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-3 sm:p-4 lg:p-6 pb-20 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Compact Field Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-zinc-200 px-1 py-1.5 grid grid-cols-5 items-center">
        {[
          { id: 'overview' as NavSection, label: 'Overview', icon: LayoutDashboard },
          { id: 'my_work' as NavSection, label: 'My Work', icon: CheckSquare },
          { id: 'buildings' as NavSection, label: 'Buildings', icon: Building2 },
          { id: 'opportunities' as NavSection, label: 'Pipeline', icon: Kanban },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center gap-0.5 px-1 py-1 rounded text-[10px] font-medium whitespace-nowrap ${
                active ? 'text-burgundy-700' : 'text-zinc-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setIsAddBuildingOpen(true)}
          className="flex flex-col items-center gap-0.5 px-1 py-1 rounded text-[10px] font-medium text-burgundy-700 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Building</span>
        </button>
      </div>
    </div>
  );
};
