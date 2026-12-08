import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Filter,
  Kanban,
  List,
  MoreHorizontal,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  computeQualificationScore,
  computeSlaStatus,
  DISPOSITIONS,
  formatShortDate,
  getDaysInCurrentStage,
  getStageAssetStatus,
  getStageIndex,
  getStageMeta,
  getStageStepSummary,
  isOverdue,
  PIPELINE_STAGES,
  SIMPLIFIED_STEPS_BY_STAGE,
  SimplifiedStepId,
  TIRUPATI_LOCALITIES,
} from '../../services/crmUtils';
import { Opportunity, OpportunityDisposition, OpportunityStage } from '../../types/crm';
import {
  DispositionModal,
  ScheduleDemoModal,
  StageTransitionModal,
} from '../modals/StageTransitionModal';
import { AssetActionModal, AssetModalMode } from '../modals/AssetActionModal';

const STAGE_COLUMN_SUBTITLES: Record<OpportunityStage, string> = {
  PROSPECTING: 'Find contact & get reply',
  COMMITTEE_ENGAGEMENT: 'Explain & demo Ivakus',
  DECISION_ONBOARDING: 'Resolve doubts & set up',
  VERIFIED_ONBOARDED: 'Live with residents',
};

const DISPOSITION_PLAIN_LABELS: Record<OpportunityDisposition, string> = {
  OPEN: 'Active',
  DEFERRED: 'Paused',
  LOST: 'Lost',
  UNREACHABLE: 'No Reply',
  OUT_OF_SEGMENT: 'Out of Segment',
  MERGED: 'Merged',
  INVALID: 'Invalid',
};

export const OpportunitiesView: React.FC = () => {
  const {
    state,
    openBuilding,
    reopenOpportunity,
    setIsAddBuildingOpen,
    opportunitiesFilterPreset,
    clearOpportunitiesFilterPreset,
  } = useCrm();

  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [stepFilter, setStepFilter] = useState<SimplifiedStepId | 'ALL'>('ALL');
  const [mobileStageTab, setMobileStageTab] = useState<OpportunityStage>('PROSPECTING');
  const [dispositionFilter, setDispositionFilter] = useState<string>('OPEN');
  const [localityFilter, setLocalityFilter] = useState<string>('ALL');
  const [execFilter, setExecFilter] = useState<string>('ALL');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openMenuOppId, setOpenMenuOppId] = useState<string | null>(null);

  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuOppId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!opportunitiesFilterPreset) return;
    const nextStage = opportunitiesFilterPreset.stage || 'ALL';
    setStageFilter(nextStage);
    setStepFilter('ALL');
    if (nextStage !== 'ALL') {
      setMobileStageTab(nextStage as OpportunityStage);
    }
    if (opportunitiesFilterPreset.disposition) {
      setDispositionFilter(opportunitiesFilterPreset.disposition);
    } else if (opportunitiesFilterPreset.stage) {
      setDispositionFilter('OPEN');
    }
    if (opportunitiesFilterPreset.ownerId) {
      setExecFilter(opportunitiesFilterPreset.ownerId);
    }
  }, [opportunitiesFilterPreset]);

  // Modals
  const [stageTarget, setStageTarget] = useState<{
    opp: Opportunity;
    buildingName: string;
    toStage: OpportunityStage | null;
  } | null>(null);
  const [dispTarget, setDispTarget] = useState<{
    opp: Opportunity;
    buildingName: string;
    init: OpportunityDisposition;
  } | null>(null);
  const [demoTarget, setDemoTarget] = useState<{
    opp: Opportunity;
    buildingName: string;
    address: string;
  } | null>(null);
  const [assetTarget, setAssetTarget] = useState<{
    buildingId: string;
    assetId?: string;
    mode?: AssetModalMode;
  } | null>(null);

  const baseEnriched = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.opportunities
      .map((opp) => {
        const building = state.buildings.find((b) => b.id === opp.buildingId);
        if (!building) return null;
        const owner = state.teamMembers.find((m) => m.id === opp.ownerId);
        const bContacts = state.buildingContacts.filter(
          (bc) => bc.buildingId === building.id
        );
        const contact = opp.primaryContactId
          ? state.contacts.find((c) => c.id === opp.primaryContactId)
          : undefined;
        const contactLink = opp.primaryContactId
          ? bContacts.find((bc) => bc.contactId === opp.primaryContactId)
          : undefined;
        const adoption = state.adoptionSnapshots.find((a) => a.buildingId === building.id);
        const assetPlaybook = getStageAssetStatus(
          building,
          opp,
          state.marketingAssets,
          state.assetShares,
          adoption
        );
        const qualScore = computeQualificationScore(building, opp, bContacts);
        const sla = computeSlaStatus(opp);
        const daysInStage = getDaysInCurrentStage(opp);
        const stepSummary = getStageStepSummary(opp);

        return {
          opp,
          building,
          owner,
          contact,
          contactLink,
          assetPlaybook,
          qualScore,
          sla,
          daysInStage,
          stepSummary,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .filter(({ opp, building, contact }) => {
        if (dispositionFilter !== 'ALL' && opp.disposition !== dispositionFilter) {
          return false;
        }
        if (localityFilter !== 'ALL' && building.locality !== localityFilter) {
          return false;
        }
        if (execFilter !== 'ALL' && opp.ownerId !== execFilter) return false;
        if (q) {
          const hay = [
            building.name,
            building.locality,
            building.publicRef,
            contact?.fullName,
            contact?.phone,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [
    state.opportunities,
    state.buildings,
    state.teamMembers,
    state.contacts,
    state.buildingContacts,
    state.adoptionSnapshots,
    state.marketingAssets,
    state.assetShares,
    searchQuery,
    dispositionFilter,
    localityFilter,
    execFilter,
  ]);

  const enrichedOpps = useMemo(() => {
    return baseEnriched.filter(({ opp, stepSummary }) => {
      if (stageFilter !== 'ALL' && opp.stage !== stageFilter) return false;
      if (stepFilter !== 'ALL' && stepSummary.activeStep.id !== stepFilter) return false;
      return true;
    });
  }, [baseEnriched, stageFilter, stepFilter]);

  const activeStageKey: OpportunityStage =
    stageFilter !== 'ALL' ? (stageFilter as OpportunityStage) : mobileStageTab;

  const activeStageSteps = useMemo(() => {
    const steps = SIMPLIFIED_STEPS_BY_STAGE[activeStageKey] || [];
    return steps.map((step) => ({
      step,
      count: baseEnriched.filter(
        ({ opp, stepSummary }) =>
          opp.stage === activeStageKey && stepSummary.activeStep.id === step.id
      ).length,
    }));
  }, [activeStageKey, baseEnriched]);

  const activeFilterCount =
    (stageFilter !== 'ALL' ? 1 : 0) +
    (localityFilter !== 'ALL' ? 1 : 0) +
    (execFilter !== 'ALL' ? 1 : 0) +
    (dispositionFilter !== 'OPEN' ? 1 : 0);

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setStageFilter('ALL');
    setStepFilter('ALL');
    setLocalityFilter('ALL');
    setExecFilter('ALL');
    setDispositionFilter('OPEN');
    clearOpportunitiesFilterPreset();
  };

  const handleSelectStageFocus = (stage: OpportunityStage | 'ALL') => {
    setStageFilter(stage);
    setStepFilter('ALL');
    if (stage === 'ALL') {
      clearOpportunitiesFilterPreset();
    } else {
      setMobileStageTab(stage);
    }
  };

  const visibleDesktopStages = useMemo(() => {
    if (stageFilter === 'ALL') return PIPELINE_STAGES;
    return PIPELINE_STAGES.filter((s) => s.key === stageFilter);
  }, [stageFilter]);

  const renderCard = (item: (typeof baseEnriched)[number]) => {
    const {
      opp,
      building,
      owner,
      contact,
      contactLink,
      assetPlaybook,
      qualScore,
      sla,
      daysInStage,
      stepSummary,
    } = item;
    const stageIdx = getStageIndex(opp.stage);
    const nextStage =
      stageIdx < PIPELINE_STAGES.length - 1 ? PIPELINE_STAGES[stageIdx + 1] : null;
    const isMenuOpen = openMenuOppId === opp.id;
    const overdueFollowUp = Boolean(opp.nextActionDate && isOverdue(opp.nextActionDate));
    const progressPct = Math.round(
      (stepSummary.doneCount / Math.max(1, stepSummary.totalCount)) * 100
    );

    return (
      <div
        key={opp.id}
        className="bg-white border border-zinc-200 rounded-lg p-3 space-y-2.5 hover:border-zinc-300 transition-colors relative"
      >
        {/* Row 1: Building Name + Flats / Days */}
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => openBuilding(building.id, 'opportunity')}
            className="text-[13px] font-semibold text-zinc-900 hover:text-burgundy-700 text-left leading-snug line-clamp-1"
          >
            {building.name}
          </button>
          <span className="text-[11px] font-mono tabular-nums text-zinc-500 whitespace-nowrap shrink-0 flex items-center gap-1">
            {sla.state === 'SLA Breached' && (
              <AlertTriangle
                className="w-3 h-3 text-rose-600 shrink-0"
                aria-label="Follow-up delayed"
              />
            )}
            <span>{building.estimatedFlats > 0 ? `${building.estimatedFlats}f` : '?f'}</span>
            <span className="text-zinc-300">·</span>
            <span className={sla.state === 'SLA Breached' ? 'text-rose-700 font-semibold' : ''}>
              {daysInStage}d
            </span>
          </span>
        </div>

        {/* Row 2: Unboxed Locality, Step & Signal */}
        <div className="space-y-1.5">
          <div className="text-[11px] text-zinc-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="text-zinc-800 font-medium">{building.locality}</span>
            <span className="text-zinc-300">·</span>
            <span>
              {stageIdx + 1}.{stepSummary.activeStep.order} {stepSummary.activeStep.shortTitle}
            </span>
            {qualScore.isSufficientlyComplete && (
              <>
                <span className="text-zinc-300">·</span>
                <span
                  className={
                    qualScore.temperature === 'Hot'
                      ? 'text-rose-700 font-semibold'
                      : qualScore.temperature === 'Warm'
                        ? 'text-amber-700 font-medium'
                        : 'text-sky-700'
                  }
                >
                  {qualScore.temperature}
                </span>
              </>
            )}
            {opp.disposition !== 'OPEN' && (
              <>
                <span className="text-zinc-300">·</span>
                <span className="text-amber-800 font-semibold">
                  {DISPOSITION_PLAIN_LABELS[opp.disposition]}
                </span>
              </>
            )}
          </div>

          {/* Clean Hairline Step Progress */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1 bg-zinc-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  opp.stage === 'VERIFIED_ONBOARDED' ? 'bg-emerald-600' : 'bg-burgundy-700'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[10px] font-mono tabular-nums text-zinc-400 shrink-0">
              {stepSummary.doneCount}/{stepSummary.totalCount}
            </span>
          </div>
        </div>

        {building.duplicateFlaggedWithId && (
          <div className="text-[11px] text-amber-800 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 shrink-0" />
            <span>Possible duplicate building</span>
          </div>
        )}

        {/* Row 3: Contact + Next Follow-Up */}
        <div className="pt-2 border-t border-zinc-100 text-[11px] space-y-1">
          <div className="text-zinc-700 truncate">
            <span className="font-medium text-zinc-900">
              {contact?.fullName || 'No contact yet'}
            </span>
            {contactLink ? (
              <span className="text-zinc-500"> ({contactLink.role})</span>
            ) : null}
            <span className="text-zinc-300 mx-1">·</span>
            <span className="text-zinc-500">{owner?.name.split(' ')[0] || 'Unassigned'}</span>
          </div>
          <div
            className={`truncate ${
              overdueFollowUp ? 'text-rose-700 font-medium' : 'text-zinc-600'
            }`}
          >
            Next: {opp.nextAction}
            {opp.nextActionDate ? ` · ${formatShortDate(opp.nextActionDate)}` : ''}
          </div>
        </div>

        {/* Row 4: Clean Touch-Friendly Actions */}
        <div className="pt-1 flex items-center justify-between gap-2">
          {opp.disposition === 'OPEN' ? (
            <>
              {nextStage ? (
                <button
                  type="button"
                  onClick={() =>
                    setStageTarget({
                      opp,
                      buildingName: building.name,
                      toStage: nextStage.key,
                    })
                  }
                  className="h-9 sm:h-8 px-2.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  <span>{nextStage.shortLabel}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openBuilding(building.id, 'adoption')}
                  className="h-9 sm:h-8 px-2.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium whitespace-nowrap"
                >
                  Check Usage
                </button>
              )}

              <div className="flex items-center gap-1">
                {contact?.phone && (
                  <a
                    href={`tel:${contact.phone}`}
                    className="w-9 h-9 sm:w-8 sm:h-8 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 inline-flex items-center justify-center shrink-0"
                    title={`Call ${contact.fullName}`}
                    aria-label={`Call ${contact.fullName}`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                )}
                {opp.stage !== 'VERIFIED_ONBOARDED' && (
                  <button
                    type="button"
                    onClick={() =>
                      setDemoTarget({
                        opp,
                        buildingName: building.name,
                        address: building.address,
                      })
                    }
                    className="w-9 h-9 sm:w-8 sm:h-8 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 inline-flex items-center justify-center shrink-0"
                    title="Schedule Demo"
                    aria-label="Schedule Demo"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                  </button>
                )}
                <div className="relative" ref={isMenuOpen ? menuContainerRef : undefined}>
                  <button
                    type="button"
                    onClick={() => setOpenMenuOppId(isMenuOpen ? null : opp.id)}
                    className="w-9 h-9 sm:w-8 sm:h-8 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 inline-flex items-center justify-center shrink-0"
                    title="More actions"
                    aria-label="More actions"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                  {isMenuOpen && (
                    <div className="absolute right-0 bottom-10 z-30 w-44 bg-white border border-zinc-200 rounded-lg shadow-lg py-1 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuOppId(null);
                          openBuilding(building.id, 'opportunity');
                        }}
                        className="w-full text-left px-3 py-2 text-zinc-800 hover:bg-zinc-50 font-medium"
                      >
                        Open Building Steps
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuOppId(null);
                          setAssetTarget({
                            buildingId: building.id,
                            assetId: assetPlaybook.primaryMissingAsset?.id,
                            mode:
                              assetPlaybook.primaryMissingAsset?.mediaFormat === 'Video Explainer'
                                ? 'in_person'
                                : 'crm_campaign',
                          });
                        }}
                        className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                      >
                        <Send className="w-3.5 h-3.5 text-burgundy-700" />
                        <span>Send Material</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuOppId(null);
                          setDispTarget({
                            opp,
                            buildingName: building.name,
                            init: 'DEFERRED',
                          });
                        }}
                        className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 border-t border-zinc-100"
                      >
                        Pause or Close
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between w-full gap-2">
              <button
                type="button"
                onClick={() => reopenOpportunity(opp.id, 'Reopened from Pipeline')}
                className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reopen</span>
              </button>
              <button
                type="button"
                onClick={() => openBuilding(building.id, 'opportunity')}
                className="text-xs font-medium text-burgundy-700 hover:underline px-2 py-1"
              >
                Open
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Search, Status & View Bar */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search building, area, contact..."
              className="w-full h-9 sm:h-8 pl-8 pr-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Desktop Quick Status Select */}
            <select
              value={dispositionFilter}
              onChange={(e) => setDispositionFilter(e.target.value)}
              className="hidden sm:block h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-800 font-medium"
            >
              <option value="OPEN">Active Only</option>
              <option value="ALL">All Statuses</option>
              {DISPOSITIONS.filter((d) => d.key !== 'OPEN').map((d) => (
                <option key={d.key} value={d.key}>
                  {DISPOSITION_PLAIN_LABELS[d.key]}
                </option>
              ))}
            </select>

            {/* Filters Drawer Toggle */}
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`h-9 sm:h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-burgundy-300 bg-burgundy-50 text-burgundy-800'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="font-mono tabular-nums text-[11px]">({activeFilterCount})</span>
              )}
            </button>

            {/* Board / List Switch */}
            <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`h-8 sm:h-7 px-2.5 rounded font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                  viewMode === 'board' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                <span>Board</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`h-8 sm:h-7 px-2.5 rounded font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                  viewMode === 'list' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Secondary Filters */}
        {filtersOpen && (
          <div className="pt-2.5 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-4 gap-2">
            <select
              value={stageFilter}
              onChange={(e) => handleSelectStageFocus(e.target.value as OpportunityStage | 'ALL')}
              className="h-9 sm:h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-800 font-medium"
            >
              <option value="ALL">All Stages</option>
              {PIPELINE_STAGES.map((s, idx) => (
                <option key={s.key} value={s.key}>
                  {idx + 1}. {s.shortLabel} ({s.label})
                </option>
              ))}
            </select>

            <select
              value={dispositionFilter}
              onChange={(e) => setDispositionFilter(e.target.value)}
              className="h-9 sm:h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-800 font-medium"
            >
              <option value="OPEN">Active Only</option>
              <option value="ALL">All Statuses</option>
              {DISPOSITIONS.filter((d) => d.key !== 'OPEN').map((d) => (
                <option key={d.key} value={d.key}>
                  {DISPOSITION_PLAIN_LABELS[d.key]}
                </option>
              ))}
            </select>

            <select
              value={localityFilter}
              onChange={(e) => setLocalityFilter(e.target.value)}
              className="h-9 sm:h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
            >
              <option value="ALL">All Localities</option>
              {TIRUPATI_LOCALITIES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>

            <select
              value={execFilter}
              onChange={(e) => setExecFilter(e.target.value)}
              className="h-9 sm:h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
            >
              <option value="ALL">All Team Owners</option>
              {state.teamMembers
                .filter((m) => m.active && m.role !== 'Technical Lead')
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </div>
        )}

        {/* Active Filter Summary Line */}
        {(stageFilter !== 'ALL' || stepFilter !== 'ALL' || localityFilter !== 'ALL' || execFilter !== 'ALL' || dispositionFilter !== 'OPEN' || searchQuery.trim()) && (
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-600">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono tabular-nums font-medium text-zinc-800">
                {enrichedOpps.length} buildings
              </span>
              {stageFilter !== 'ALL' && (
                <span>· Stage: {getStageMeta(stageFilter as OpportunityStage).shortLabel}</span>
              )}
              {localityFilter !== 'ALL' && <span>· {localityFilter}</span>}
              {execFilter !== 'ALL' && (
                <span>
                  · Owner: {state.teamMembers.find((m) => m.id === execFilter)?.name.split(' ')[0]}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleClearAllFilters}
              className="text-burgundy-700 font-medium hover:underline inline-flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>

      {/* Focused Stage Step Strip (Desktop when 1 stage selected OR Mobile always inside Board view) */}
      {viewMode === 'board' && stageFilter !== 'ALL' && (
        <div className="bg-white border border-zinc-200 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-zinc-900">
                {getStageMeta(activeStageKey).label}
              </div>
              <div className="text-[11px] text-zinc-500">
                {STAGE_COLUMN_SUBTITLES[activeStageKey]}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSelectStageFocus('ALL')}
              className="text-xs font-medium text-burgundy-700 hover:underline whitespace-nowrap"
            >
              Show all 4 stages
            </button>
          </div>

          {activeStageSteps.length > 1 && (
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setStepFilter('ALL')}
                className={`min-h-[38px] px-2 py-1.5 rounded-md border text-[11px] font-medium transition-colors ${
                  stepFilter === 'ALL'
                    ? 'bg-burgundy-700 border-burgundy-700 text-white'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                All ({baseEnriched.filter(({ opp }) => opp.stage === activeStageKey).length})
              </button>
              {activeStageSteps.map(({ step, count }) => {
                const stageNum = getStageIndex(activeStageKey) + 1;
                const active = stepFilter === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setStepFilter(active ? 'ALL' : step.id)}
                    className={`min-h-[38px] px-1.5 py-1.5 rounded-md border text-[11px] font-medium transition-colors truncate ${
                      active
                        ? 'bg-burgundy-700 border-burgundy-700 text-white'
                        : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {stageNum}.{step.order} {step.shortTitle} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BOARD VIEW */}
      {viewMode === 'board' ? (
        <>
          {/* Mobile Stage Switcher (< lg): Equal 4-Column Bar, Zero Horizontal Scroll */}
          <div className="lg:hidden space-y-3">
            {stageFilter === 'ALL' && (
              <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
                <div className="grid grid-cols-4 divide-x divide-zinc-200">
                  {PIPELINE_STAGES.map((stage, idx) => {
                    const stageCount = baseEnriched.filter(
                      ({ opp }) => opp.stage === stage.key
                    ).length;
                    const isSelected = mobileStageTab === stage.key;
                    return (
                      <button
                        key={stage.key}
                        type="button"
                        onClick={() => {
                          setMobileStageTab(stage.key);
                          setStepFilter('ALL');
                        }}
                        className={`min-h-[48px] px-1 py-2 text-center relative transition-colors ${
                          isSelected ? 'bg-burgundy-50/70' : 'bg-white hover:bg-zinc-50'
                        }`}
                      >
                        {isSelected && (
                          <div className="absolute inset-x-0 bottom-0 h-0.5 bg-burgundy-700" />
                        )}
                        <div className="text-[11px] font-semibold text-zinc-900 truncate">
                          {idx + 1}. {stage.shortLabel}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-zinc-500 mt-0.5">
                          {stageCount}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Mobile Step Filter Strip inside Selected Stage */}
                {activeStageSteps.length > 1 && (
                  <div className="grid grid-cols-4 gap-1 p-2 border-t border-zinc-200 bg-zinc-50/70">
                    <button
                      type="button"
                      onClick={() => setStepFilter('ALL')}
                      className={`min-h-[36px] px-1 rounded border text-[10px] font-medium truncate ${
                        stepFilter === 'ALL'
                          ? 'bg-burgundy-700 border-burgundy-700 text-white'
                          : 'bg-white border-zinc-200 text-zinc-700'
                      }`}
                    >
                      All
                    </button>
                    {activeStageSteps.map(({ step, count }) => {
                      const stageNum = getStageIndex(activeStageKey) + 1;
                      const active = stepFilter === step.id;
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => setStepFilter(active ? 'ALL' : step.id)}
                          className={`min-h-[36px] px-1 rounded border text-[10px] font-medium truncate ${
                            active
                              ? 'bg-burgundy-700 border-burgundy-700 text-white'
                              : 'bg-white border-zinc-200 text-zinc-700'
                          }`}
                        >
                          {stageNum}.{step.order} {step.shortTitle} ({count})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Mobile Cards for Active Stage (Natural Page Scroll, Zero Nested Scroll Trap) */}
            {(() => {
              const mobileItems = enrichedOpps.filter(
                ({ opp }) => opp.stage === activeStageKey
              );
              if (mobileItems.length === 0) {
                return (
                  <div className="bg-white border border-zinc-200 rounded-lg p-6 text-center space-y-2.5">
                    <p className="text-xs text-zinc-500">
                      No buildings in {getStageMeta(activeStageKey).shortLabel} matching these filters.
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      {activeFilterCount > 0 || stepFilter !== 'ALL' || searchQuery.trim() ? (
                        <button
                          type="button"
                          onClick={handleClearAllFilters}
                          className="h-9 px-3 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          Reset Filters
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setIsAddBuildingOpen(true)}
                        className="h-9 px-3 rounded-md bg-burgundy-700 text-white text-xs font-medium inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Building</span>
                      </button>
                    </div>
                  </div>
                );
              }
              return <div className="space-y-2.5">{mobileItems.map(renderCard)}</div>;
            })()}
          </div>

          {/* Desktop 4-Column Board (lg+) */}
          <div
            className={`hidden lg:grid gap-3.5 items-start ${
              visibleDesktopStages.length === 1 ? 'grid-cols-1' : 'grid-cols-4'
            }`}
          >
            {visibleDesktopStages.map((stage) => {
              const stageIdx = PIPELINE_STAGES.findIndex((s) => s.key === stage.key);
              const colItems = enrichedOpps.filter(({ opp }) => opp.stage === stage.key);
              return (
                <div
                  key={stage.key}
                  className="bg-zinc-100/70 border border-zinc-200 rounded-lg flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectStageFocus(stageFilter === stage.key ? 'ALL' : stage.key)
                    }
                    className="px-3 py-2.5 border-b border-zinc-200 bg-white rounded-t-lg flex items-center justify-between text-left hover:bg-zinc-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 truncate">
                        {stageIdx + 1}. {stage.shortLabel}
                      </div>
                      <div className="text-[10px] text-zinc-500 truncate">
                        {STAGE_COLUMN_SUBTITLES[stage.key]}
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-semibold text-zinc-700 ml-2 shrink-0">
                      {colItems.length}
                    </span>
                  </button>

                  <div
                    className={`p-2.5 flex-1 ${
                      visibleDesktopStages.length === 1
                        ? 'grid grid-cols-3 gap-2.5'
                        : 'space-y-2.5'
                    }`}
                  >
                    {colItems.length === 0 ? (
                      <div className="text-[11px] text-zinc-400 text-center py-6 col-span-full">
                        No buildings here
                      </div>
                    ) : (
                      colItems.map(renderCard)
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* LIST VIEW */
        <>
          {/* Mobile List View — Stacked Clean Cards (Zero Horizontal Scroll) */}
          <div className="md:hidden space-y-2.5">
            {enrichedOpps.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-lg p-6 text-center space-y-2.5">
                <p className="text-xs text-zinc-500">No buildings match these filters.</p>
                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="h-9 px-3 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              enrichedOpps.map(renderCard)
            )}
          </div>

          {/* Desktop 6-Column Clean Table */}
          <div className="hidden md:block bg-white border border-zinc-200 rounded-lg overflow-hidden">
            {enrichedOpps.length === 0 ? (
              <div className="p-8 text-center space-y-2.5">
                <p className="text-xs text-zinc-500">No buildings match your filters.</p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearAllFilters}
                    className="h-8 px-3 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Reset Filters
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddBuildingOpen(true)}
                    className="h-8 px-3 rounded-md bg-burgundy-700 text-white text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Building</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-medium">
                      <th className="py-2.5 px-3.5">Building</th>
                      <th className="py-2.5 px-3">Stage &amp; Step</th>
                      <th className="py-2.5 px-3">Contact &amp; Owner</th>
                      <th className="py-2.5 px-3">Next Follow-Up</th>
                      <th className="py-2.5 px-3 text-right">Days</th>
                      <th className="py-2.5 px-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {enrichedOpps.map(
                      ({
                        opp,
                        building,
                        owner,
                        contact,
                        contactLink,
                        assetPlaybook,
                        sla,
                        daysInStage,
                        stepSummary,
                      }) => {
                        const stageIdx = getStageIndex(opp.stage);
                        const stageMeta = getStageMeta(opp.stage);
                        const nextStage =
                          stageIdx < PIPELINE_STAGES.length - 1
                            ? PIPELINE_STAGES[stageIdx + 1]
                            : null;
                        const overdueFollowUp = Boolean(
                          opp.nextActionDate && isOverdue(opp.nextActionDate)
                        );
                        return (
                          <tr key={opp.id} className="hover:bg-zinc-50/80">
                            <td className="py-2.5 px-3.5">
                              <button
                                type="button"
                                onClick={() => openBuilding(building.id, 'opportunity')}
                                className="font-medium text-zinc-900 hover:text-burgundy-700 text-left block"
                              >
                                {building.name}
                              </button>
                              <div className="text-[11px] text-zinc-500 mt-0.5">
                                {building.locality} ·{' '}
                                <span className="font-mono tabular-nums">
                                  {building.estimatedFlats > 0
                                    ? `${building.estimatedFlats} flats`
                                    : 'Flats ?'}
                                </span>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="font-medium text-zinc-800">
                                {stageIdx + 1}. {stageMeta.shortLabel}
                                {opp.disposition !== 'OPEN' && (
                                  <span className="text-amber-800 ml-1.5">
                                    · {DISPOSITION_PLAIN_LABELS[opp.disposition]}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-zinc-500 mt-0.5">
                                {stageIdx + 1}.{stepSummary.activeStep.order}{' '}
                                {stepSummary.activeStep.shortTitle} ({stepSummary.doneCount}/
                                {stepSummary.totalCount})
                              </div>
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="text-zinc-800">
                                {contact?.fullName || 'No contact yet'}
                                {contactLink ? (
                                  <span className="text-zinc-500"> ({contactLink.role})</span>
                                ) : null}
                              </div>
                              <div className="text-[11px] text-zinc-500 mt-0.5">
                                Owner: {owner?.name.split(' ')[0] || 'Unassigned'}
                              </div>
                            </td>

                            <td className="py-2.5 px-3">
                              <div
                                className={
                                  overdueFollowUp
                                    ? 'text-rose-700 font-medium'
                                    : 'text-zinc-700'
                                }
                              >
                                {opp.nextAction}
                              </div>
                              {opp.nextActionDate && (
                                <div className="text-[11px] font-mono tabular-nums text-zinc-400 mt-0.5">
                                  {formatShortDate(opp.nextActionDate)}
                                </div>
                              )}
                            </td>

                            <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                              <span
                                className={
                                  sla.state === 'SLA Breached'
                                    ? 'text-rose-700 font-semibold inline-flex items-center gap-1'
                                    : 'text-zinc-700'
                                }
                              >
                                {sla.state === 'SLA Breached' && (
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                )}
                                <span>{daysInStage}d</span>
                              </span>
                            </td>

                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAssetTarget({
                                      buildingId: building.id,
                                      assetId: assetPlaybook.primaryMissingAsset?.id,
                                      mode: 'crm_campaign',
                                    })
                                  }
                                  className="h-7 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700 inline-flex items-center gap-1"
                                  title="Send Material"
                                >
                                  <Send className="w-3 h-3 text-burgundy-700" />
                                  <span>Material</span>
                                </button>
                                {opp.disposition === 'OPEN' ? (
                                  nextStage ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setStageTarget({
                                          opp,
                                          buildingName: building.name,
                                          toStage: nextStage.key,
                                        })
                                      }
                                      className="h-7 px-2.5 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-[11px] font-medium inline-flex items-center gap-1"
                                    >
                                      <span>{nextStage.shortLabel}</span>
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => openBuilding(building.id, 'adoption')}
                                      className="h-7 px-2.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-medium"
                                    >
                                      Usage
                                    </button>
                                  )
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reopenOpportunity(opp.id, 'Reopened from Pipeline')
                                    }
                                    className="h-7 px-2.5 rounded border border-zinc-200 text-[11px] font-medium hover:bg-zinc-50"
                                  >
                                    Reopen
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      }
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {stageTarget && (
        <StageTransitionModal
          opportunity={stageTarget.opp}
          targetStage={stageTarget.toStage}
          buildingName={stageTarget.buildingName}
          onClose={() => setStageTarget(null)}
        />
      )}

      {dispTarget && (
        <DispositionModal
          opportunity={dispTarget.opp}
          buildingName={dispTarget.buildingName}
          initialDisposition={dispTarget.init}
          onClose={() => setDispTarget(null)}
        />
      )}

      {demoTarget && (
        <ScheduleDemoModal
          buildingId={demoTarget.opp.buildingId}
          opportunityId={demoTarget.opp.id}
          buildingName={demoTarget.buildingName}
          defaultLocation={demoTarget.address}
          onClose={() => setDemoTarget(null)}
        />
      )}

      {assetTarget && (
        <AssetActionModal
          buildingId={assetTarget.buildingId}
          initialAssetId={assetTarget.assetId}
          initialMode={assetTarget.mode}
          onClose={() => setAssetTarget(null)}
        />
      )}
    </div>
  );
};
