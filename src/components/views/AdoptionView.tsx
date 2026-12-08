import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Layers,
  MoreHorizontal,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  AdoptionSnapshot,
  DiscoverVendorCategory,
  DiscoverVendorLead,
  TirupatiLocality,
} from '../../types/crm';
import { formatShortDate, TIRUPATI_LOCALITIES } from '../../services/crmUtils';

const VENDOR_CATEGORIES: DiscoverVendorCategory[] = [
  'Plumbing & Electrical',
  'Water & Milk Delivery',
  'Home Services & Repair',
  'Pest Control & Cleaning',
  'Local Grocery & Essentials',
  'Local Services & Maintenance',
];

const VENDOR_STAGES: DiscoverVendorLead['stage'][] = [
  'Identified',
  'Contacted',
  'Verified Partner',
  'Active Listing',
];

export const AdoptionView: React.FC = () => {
  const {
    state,
    openBuilding,
    updateAdoptionSnapshot,
    logActivity,
    addDiscoverVendor,
    updateDiscoverVendorStage,
    launchAiManagerWithCommand,
    setActiveSection,
  } = useCrm();

  const [viewMode, setViewMode] = useState<'adoption' | 'discover'>('adoption');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'zero' | 'attention'>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Discover Vendor Form
  const [vName, setVName] = useState('');
  const [vCategory, setVCategory] = useState<DiscoverVendorCategory>('Plumbing & Electrical');
  const [vLocality, setVLocality] = useState<TirupatiLocality>('Tiruchanur');
  const [vPhone, setVPhone] = useState('');
  const [vModel, setVModel] = useState<DiscoverVendorLead['monetisationModel']>('Free Launch Pilot');
  const [vArpu, setVArpu] = useState<number>(499);
  const [vNotes, setVNotes] = useState('');

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const enrichedRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.adoptionSnapshots
      .map((snap) => {
        const building = state.buildings.find((b) => b.id === snap.buildingId);
        if (!building) return null;
        const onboarding = state.onboardingRecords.find(
          (o) => o.buildingId === snap.buildingId
        );
        const launchOwner = onboarding
          ? state.teamMembers.find((m) => m.id === onboarding.launchOwnerId)
          : undefined;
        const champion = onboarding?.championContactId
          ? state.contacts.find((c) => c.id === onboarding.championContactId)
          : undefined;
        return { snap, building, onboarding, launchOwner, champion };
      })
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
      .filter(({ snap, building }) => {
        if (filterMode === 'zero' && snap.residentsJoined !== 0) return false;
        if (filterMode === 'attention' && !snap.isDormant && snap.residentsJoined > 0) {
          return false;
        }
        if (q) {
          const hay = `${building.name} ${building.locality}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [
    state.adoptionSnapshots,
    state.buildings,
    state.onboardingRecords,
    state.teamMembers,
    state.contacts,
    filterMode,
    searchQuery,
  ]);

  const summary = useMemo(() => {
    const all = state.adoptionSnapshots;
    const totalExpected = all.reduce(
      (acc, a) => acc + a.expectedResidentDenominator,
      0
    );
    const totalJoined = all.reduce((acc, a) => acc + a.residentsJoined, 0);
    const weeklyActiveTotal = all.reduce((acc, a) => acc + a.weeklyActiveResidents, 0);
    const zeroCount = all.filter((a) => a.residentsJoined === 0).length;
    const dormantCount = all.filter((a) => a.isDormant && a.residentsJoined > 0).length;
    return {
      onboardedCount: all.length,
      totalExpected,
      totalJoined,
      joinPct: totalExpected > 0 ? Math.round((totalJoined / totalExpected) * 100) : 0,
      weeklyActiveTotal,
      zeroCount,
      needHelpCount: zeroCount + dormantCount,
    };
  }, [state.adoptionSnapshots]);

  const handleLogLaunchSupport = (buildingId: string, buildingName: string) => {
    logActivity({
      buildingId,
      type: 'Setup initiated',
      outcome: `Resident launch support sent for ${buildingName}`,
      notes: 'Shared bilingual QR notice poster & champion WhatsApp launch checklist.',
    });
  };

  const handleSimulateResidentGrowth = (snap: AdoptionSnapshot) => {
    const nextJoined = Math.min(
      snap.expectedResidentDenominator,
      snap.residentsJoined + 6
    );
    updateAdoptionSnapshot(snap.buildingId, {
      residentsJoined: nextJoined,
      firstMeaningfulActionCount: Math.max(
        snap.firstMeaningfulActionCount,
        Math.round(nextJoined * 0.7)
      ),
      sevenDayActivatedCount: Math.max(
        snap.sevenDayActivatedCount,
        Math.round(nextJoined * 0.65)
      ),
      returningResidentsCount: Math.max(
        snap.returningResidentsCount,
        Math.round(nextJoined * 0.5)
      ),
      weeklyActiveResidents: Math.max(
        snap.weeklyActiveResidents,
        Math.round(nextJoined * 0.6)
      ),
      inviteMode:
        snap.inviteMode === 'Not Started' ? 'Champion WhatsApp Group' : snap.inviteMode,
      isDormant: false,
      dataFreshness: 'Complete',
      adoptionProblems:
        nextJoined >= snap.expectedResidentDenominator * 0.4
          ? ['Healthy weekly usage']
          : ['Ramp-up in progress'],
    });
  };

  const discoverVendors = state.discoverVendors || [];
  const residentUnlockPct = Math.min(100, Math.round((summary.totalJoined / 2000) * 100));
  const apartmentGoalPct = Math.min(100, Math.round((summary.onboardedCount / 100) * 100));

  const handleAddVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    addDiscoverVendor({
      businessName: vName.trim(),
      category: vCategory,
      clusterLocality: vLocality,
      phone: vPhone.trim() || '+91 98480 00000',
      stage: 'Identified',
      monetisationModel: vModel,
      estimatedMonthlyArpuInr: Number(vArpu) || 0,
      notes: vNotes.trim() || undefined,
    });
    setVName('');
    setVPhone('');
    setVNotes('');
  };

  return (
    <div className="space-y-4">
      {/* Top Mode Switch + Header */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-200">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              {viewMode === 'adoption'
                ? 'Apartment Adoption & Product Integration'
                : 'Discover Local Marketplace & Monetisation'}
            </h2>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              {viewMode === 'adoption'
                ? 'Core Ivakus apartment app is FREE FOREVER (₹0 fee) — track resident sign-ins, activation bottlenecks, and QR onboarding'
                : 'Unlock Discover at 100 apartments (~2,000 core residents) and scale Tirupati users to 5,000–10,000 via local vendors & groups'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('adoption')}
                className={`h-7 px-3 rounded font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                  viewMode === 'adoption'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Apartment Adoption</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('discover')}
                className={`h-7 px-3 rounded font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                  viewMode === 'discover'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Discover Growth ({discoverVendors.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('adoption_kit')}
              className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5 text-burgundy-700" />
              <span>Launch &amp; QR Kits</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200">
          <div className="p-3.5">
            <div className="text-[11px] text-zinc-500">Onboarded</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-zinc-900 mt-0.5">
              {summary.onboardedCount}
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] text-zinc-500">Residents Joined</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-zinc-900 mt-0.5">
              {summary.totalJoined}{' '}
              <span className="text-xs font-normal text-zinc-500">
                / {summary.totalExpected} ({summary.joinPct}%)
              </span>
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] text-zinc-500">Weekly Active Residents</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
              {summary.weeklyActiveTotal}
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] text-zinc-500">Need Launch Help</div>
            <div
              className={`text-xl font-semibold font-mono tabular-nums mt-0.5 ${
                summary.needHelpCount > 0 ? 'text-amber-700' : 'text-zinc-900'
              }`}
            >
              {summary.needHelpCount}
              {summary.zeroCount > 0 && (
                <span className="text-xs font-normal text-zinc-500 ml-1.5">
                  ({summary.zeroCount} at 0)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'discover' ? (
        <div className="space-y-4">
          {/* Monetisation Truth Banner */}
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-950">
            <div>
              <strong>Business Model Lock:</strong> The core Ivakus apartment management app (Money Ledger, UPI proof, Official Notices, Documents Vault) stays{' '}
              <strong>100% Free Forever (₹0 subscription)</strong>. Discover drives user-level &amp; local vendor monetisation once core Tirupati density reaches 100 apartments (~2,000 residents).
            </div>
            <button
              type="button"
              onClick={() =>
                launchAiManagerWithCommand(
                  'Identify apartments with low resident activation and propose how to prepare Discover vendors around our highest-density Tirupati clusters'
                )
              }
              className="h-8 px-3 rounded bg-white border border-emerald-300 hover:bg-emerald-100/50 text-emerald-900 text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Discover Strategy</span>
            </button>
          </div>

          {/* Discover Scale Path Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-2">
              <div className="text-[11px] text-zinc-500 flex items-center justify-between">
                <span>Gate 1 · 100 Apartments</span>
                <span className="font-mono font-semibold text-burgundy-700">{apartmentGoalPct}%</span>
              </div>
              <div className="text-lg font-semibold font-mono tabular-nums text-zinc-900">
                {summary.onboardedCount} / 100 apartments
              </div>
              <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                <div className="h-full bg-burgundy-700" style={{ width: `${Math.max(4, apartmentGoalPct)}%` }} />
              </div>
              <div className="text-[11px] text-zinc-500">
                Core apartment base in Tirupati (15–75 flat standalone segment)
              </div>
            </div>

            <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-2">
              <div className="text-[11px] text-zinc-500 flex items-center justify-between">
                <span>Gate 2 · 2,000 Resident Unlock</span>
                <span className="font-mono font-semibold text-emerald-700">{residentUnlockPct}%</span>
              </div>
              <div className="text-lg font-semibold font-mono tabular-nums text-zinc-900">
                {summary.totalJoined} / 2,000 residents
              </div>
              <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600" style={{ width: `${Math.max(3, residentUnlockPct)}%` }} />
              </div>
              <div className="text-[11px] text-zinc-500">
                Minimum active resident base to launch Discover listings
              </div>
            </div>

            <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-2">
              <div className="text-[11px] text-zinc-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-sky-700" />
                <span>Tirupati Scale Target (5k–10k Users)</span>
              </div>
              <div className="text-lg font-semibold font-mono tabular-nums text-zinc-900">
                2,000 apt + 3k–8k Discover
              </div>
              <div className="text-[11px] text-zinc-600 leading-relaxed">
                Non-apartment Tirupati residents, local groups &amp; verified service buyers join Discover alongside core apartment users.
              </div>
            </div>
          </div>

          {/* Add Local Vendor Form */}
          <form onSubmit={handleAddVendor} className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3">
            <div className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-burgundy-700" />
              <span>Add Local Vendor / Discover Partner Lead</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              <input
                type="text"
                required
                value={vName}
                onChange={(e) => setVName(e.target.value)}
                placeholder="Business Name (e.g. Balaji Plumbing)"
                className="h-8 px-2.5 text-xs border border-zinc-200 rounded lg:col-span-2"
              />
              <select
                value={vCategory}
                onChange={(e) => setVCategory(e.target.value as DiscoverVendorCategory)}
                className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
              >
                {VENDOR_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={vLocality}
                onChange={(e) => setVLocality(e.target.value as TirupatiLocality)}
                className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
              >
                {TIRUPATI_LOCALITIES.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={vPhone}
                onChange={(e) => setVPhone(e.target.value)}
                placeholder="Phone (+91 ...)"
                className="h-8 px-2.5 text-xs font-mono border border-zinc-200 rounded"
              />
              <button
                type="submit"
                className="h-8 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Vendor</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={vModel}
                onChange={(e) => setVModel(e.target.value as DiscoverVendorLead['monetisationModel'])}
                className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
              >
                <option value="Free Launch Pilot">Monetisation: Free Launch Pilot</option>
                <option value="Featured Listing Fee">Monetisation: Featured Listing Fee</option>
                <option value="Per-Booking Lead Fee">Monetisation: Per-Booking Lead Fee</option>
              </select>
              <input
                type="number"
                min={0}
                step={50}
                value={vArpu}
                onChange={(e) => setVArpu(Number(e.target.value) || 0)}
                placeholder="Est. Monthly Revenue (₹)"
                className="h-8 px-2.5 text-xs font-mono border border-zinc-200 rounded"
              />
              <input
                type="text"
                value={vNotes}
                onChange={(e) => setVNotes(e.target.value)}
                placeholder="Service coverage notes (e.g. serves Tiruchanur + MR Palli)"
                className="h-8 px-2.5 text-xs border border-zinc-200 rounded"
              />
            </div>
          </form>

          {/* Local Vendor Acquisition Pipeline Table */}
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50/70 flex items-center justify-between">
              <div className="text-xs font-semibold text-zinc-900">
                Tirupati Discover Vendor Pipeline ({discoverVendors.length})
              </div>
              <div className="text-[11px] font-mono text-zinc-600">
                Est. Monthly Pipeline: ₹
                {discoverVendors.reduce((sum, v) => sum + (v.estimatedMonthlyArpuInr || 0), 0).toLocaleString('en-IN')}
                /mo
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-white text-[11px] text-zinc-500">
                    <th className="py-2.5 px-3 font-medium">Vendor &amp; Category</th>
                    <th className="py-2.5 px-3 font-medium">Cluster Locality</th>
                    <th className="py-2.5 px-3 font-medium">Monetisation Track</th>
                    <th className="py-2.5 px-3 font-medium text-right">Est. ₹/mo</th>
                    <th className="py-2.5 px-3 font-medium">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {discoverVendors.map((vendor) => (
                    <tr key={vendor.id} className="hover:bg-zinc-50/60">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-zinc-900">{vendor.businessName}</div>
                        <div className="text-[11px] text-zinc-500">
                          {vendor.category} · <span className="font-mono">{vendor.phone}</span>
                        </div>
                        {vendor.notes && <div className="text-[11px] text-zinc-400 mt-0.5">{vendor.notes}</div>}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-800 whitespace-nowrap">
                        {vendor.clusterLocality}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-700 whitespace-nowrap">
                        {vendor.monetisationModel}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-zinc-900">
                        ₹{vendor.estimatedMonthlyArpuInr}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <select
                          value={vendor.stage}
                          onChange={(e) =>
                            updateDiscoverVendorStage(
                              vendor.id,
                              e.target.value as DiscoverVendorLead['stage']
                            )
                          }
                          className="h-7 px-2 text-[11px] border border-zinc-200 rounded bg-white text-zinc-800"
                          aria-label={`Stage for ${vendor.businessName}`}
                        >
                          {VENDOR_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search building or area..."
            className="w-full h-9 sm:h-8 pl-8 pr-3 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
          />
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-1.5 w-full sm:w-auto">
          {(
            [
              { id: 'all', label: `All (${state.adoptionSnapshots.length})` },
              { id: 'zero', label: `0 Joined (${summary.zeroCount})` },
              { id: 'attention', label: `Needs Help (${summary.needHelpCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`h-9 sm:h-8 px-2 sm:px-3 rounded-md text-xs font-medium border whitespace-nowrap truncate transition-colors ${
                filterMode === tab.id
                  ? 'bg-burgundy-700 text-white border-burgundy-700'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Adoption Building Cards */}
      {enrichedRecords.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center space-y-2">
          <p className="text-xs text-zinc-500">No onboarded buildings match this filter.</p>
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setSearchQuery('');
            }}
            className="h-8 px-3 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700"
          >
            Show All
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {enrichedRecords.map(({ snap, building, onboarding, launchOwner, champion }) => {
            const pct =
              snap.expectedResidentDenominator > 0
                ? Math.round(
                    (snap.residentsJoined / snap.expectedResidentDenominator) * 100
                  )
                : 0;
            const isZero = snap.residentsJoined === 0;
            const isMenuOpen = openMenuId === snap.id;

            return (
              <div
                key={snap.id}
                className="bg-white border border-zinc-200 rounded-lg p-3.5 sm:p-4 space-y-3 hover:border-zinc-300 transition-colors"
              >
                {/* Row 1: Building + Status */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => openBuilding(building.id, 'adoption')}
                      className="text-sm font-semibold text-zinc-900 hover:text-burgundy-700 text-left inline-flex items-center gap-1"
                    >
                      <span className="truncate">{building.name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    </button>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      {building.locality} · {building.estimatedFlats} flats · Last update{' '}
                      <span className="font-mono">{formatShortDate(snap.lastSyncAt)}</span>
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                      isZero
                        ? 'text-amber-700'
                        : snap.isDormant
                          ? 'text-rose-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {isZero ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Needs Launch</span>
                      </>
                    ) : snap.isDormant ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Low Activity</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Active</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Row 2: Resident Sign-in Bar + 3 Clean Counts */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-600">Residents Joined</span>
                    <span className="font-mono font-semibold tabular-nums text-zinc-900">
                      {snap.residentsJoined} / {snap.expectedResidentDenominator} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isZero
                          ? 'bg-amber-500'
                          : snap.isDormant
                            ? 'bg-rose-500'
                            : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.max(isZero ? 0 : 4, pct)}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-zinc-600 pt-0.5">
                    <span>
                      Weekly Active:{' '}
                      <strong className="font-mono tabular-nums text-zinc-900">
                        {snap.weeklyActiveResidents}
                      </strong>
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span>
                      Notices (30d):{' '}
                      <strong className="font-mono tabular-nums text-zinc-900">
                        {snap.notices30d}
                      </strong>
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span>
                      Ledger (30d):{' '}
                      <strong className="font-mono tabular-nums text-zinc-900">
                        {snap.ledgerEntries30d}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Row 3: People + Invite Method */}
                <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-600">
                  <div className="truncate">
                    Champion:{' '}
                    <span className="font-medium text-zinc-800">
                      {champion?.fullName || 'Not set'}
                    </span>
                    <span className="text-zinc-300 mx-1">·</span>
                    <span>{launchOwner?.name.split(' ')[0] || 'Team'}</span>
                  </div>
                  <select
                    value={snap.inviteMode}
                    onChange={(e) =>
                      updateAdoptionSnapshot(snap.buildingId, {
                        inviteMode: e.target.value as AdoptionSnapshot['inviteMode'],
                      })
                    }
                    className="h-8 sm:h-7 px-2 text-[11px] border border-zinc-200 rounded-md bg-zinc-50 text-zinc-700"
                    aria-label="Invite method"
                  >
                    <option value="Not Started">Invite: Not Started</option>
                    <option value="Champion WhatsApp Group">WhatsApp Group</option>
                    <option value="Printed Notice Board QR">Notice Board QR</option>
                    <option value="Individual Invite Link">Invite Links</option>
                  </select>
                </div>

                {/* Row 4: Clean Actions */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="text-[11px] text-zinc-500 truncate flex-1">
                    {onboarding?.selectedWorkflow || 'Ledger'} ·{' '}
                    {snap.supportRequired || snap.adoptionProblems[0] || 'Tracking usage'}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {champion?.phone && (
                      <a
                        href={`tel:${champion.phone}`}
                        className="w-9 h-9 sm:w-8 sm:h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 inline-flex items-center justify-center shrink-0"
                        title={`Call ${champion.fullName}`}
                        aria-label={`Call ${champion.fullName}`}
                      >
                        <Phone className="w-3.5 h-3.5 text-burgundy-700" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => handleLogLaunchSupport(building.id, building.name)}
                      className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5 text-burgundy-700" />
                      <span>Send Help</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openBuilding(building.id, 'adoption')}
                      className="h-9 sm:h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium whitespace-nowrap"
                    >
                      Open
                    </button>

                    <div className="relative" ref={isMenuOpen ? menuRef : undefined}>
                      <button
                        type="button"
                        onClick={() => setOpenMenuId(isMenuOpen ? null : snap.id)}
                        className="w-9 h-9 sm:w-8 sm:h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 inline-flex items-center justify-center"
                        aria-label="More options"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {isMenuOpen && (
                        <div className="absolute right-0 bottom-10 z-30 w-52 bg-white border border-zinc-200 rounded-lg shadow-lg py-1 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              handleSimulateResidentGrowth(snap);
                            }}
                            className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-burgundy-700" />
                            <span>Record +6 Joined Residents</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setActiveSection('adoption_kit');
                            }}
                            className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 border-t border-zinc-100"
                          >
                            <QrCode className="w-3.5 h-3.5 text-zinc-500" />
                            <span>Open Launch &amp; QR Kit</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
};
