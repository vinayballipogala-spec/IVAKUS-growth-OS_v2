import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Upload,
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Building2,
  Radar,
} from 'lucide-react';
import { DiscoveryPoolView } from './DiscoveryPoolView';
import { useCrm } from '../../context/CrmContext';
import {
  computeQualificationScore,
  computeSlaStatus,
  formatShortDate,
  getCheckpointCounts,
  getDaysInCurrentStage,
  getPrimaryOpportunity,
  isOverdue,
  isToday,
  isWithinDays,
  LEAD_SOURCES,
  PIPELINE_STAGES,
  TIRUPATI_LOCALITIES,
} from '../../services/crmUtils';
import {
  DispositionBadge,
  SlaBadge,
  StageBadge,
  SubStageBadge,
  TemperatureBadge,
} from '../ui/Badges';

interface BuildingsListViewProps {
  onOpenCsvImport: () => void;
}

const SAVED_VIEWS = [
  { id: 'all', label: 'All' },
  { id: 'mine', label: 'Mine' },
  { id: 'new_prospects', label: 'Prospecting' },
  { id: 'active', label: 'Active' },
  { id: 'followups_due', label: 'Follow-ups Due' },
  { id: 'stalled', label: 'Stalled' },
  { id: 'verified', label: 'Onboarded' },
  { id: 'deferred', label: 'Deferred' },
  { id: 'unreachable', label: 'Unreachable' },
  { id: 'lost', label: 'Lost' },
  { id: 'duplicates', label: 'Duplicates' },
];

type SortField = 'name' | 'flats' | 'lastInteraction' | 'createdAt';

export const BuildingsListView: React.FC<BuildingsListViewProps> = ({
  onOpenCsvImport,
}) => {
  const {
    state,
    currentUser,
    openBuilding,
    setIsAddBuildingOpen,
    buildingsFilterPreset,
    buildingsTab,
    setBuildingsTab,
  } = useCrm();

  const poolCounts = useMemo(() => {
    const active = (state.discoveryPool || []).filter(
      (item) => item.status === 'Unscouted' || item.status === 'Assigned'
    );
    const tierA = active.filter((item) => item.priorityTier === 'A').length;
    return { activeCount: active.length, tierA };
  }, [state.discoveryPool]);

  const [savedView, setSavedView] = useState('all');
  const [search, setSearch] = useState('');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [execFilter, setExecFilter] = useState('ALL');
  const [sortField, setSortField] = useState<SortField>('lastInteraction');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    if (!buildingsFilterPreset) return;
    setSavedView(buildingsFilterPreset.savedView || 'all');
    setLocalityFilter(buildingsFilterPreset.locality || 'ALL');
    setSourceFilter(buildingsFilterPreset.source || 'ALL');
    setStageFilter(buildingsFilterPreset.stage || 'ALL');
    setExecFilter(buildingsFilterPreset.ownerId || 'ALL');
    setPage(1);
  }, [buildingsFilterPreset]);

  const enrichedRows = useMemo(() => {
    return state.buildings.map((building) => {
      const opp = getPrimaryOpportunity(state.opportunities, building.id);
      const links = state.buildingContacts.filter((bc) => bc.buildingId === building.id);
      const primaryLink =
        links.find((bc) => bc.contactId === opp?.primaryContactId) ||
        links.find((bc) => bc.isDecisionMaker) ||
        links[0];
      const primaryContact = primaryLink
        ? state.contacts.find((c) => c.id === primaryLink.contactId)
        : undefined;
      const exec = state.teamMembers.find((m) => m.id === building.assignedExecutiveId);
      const lastAct = state.activities
        .filter((a) => a.buildingId === building.id)
        .sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        )[0];

      const qualScore = computeQualificationScore(building, opp, links);
      const sla = opp ? computeSlaStatus(opp) : null;

      return {
        building,
        opp,
        qualScore,
        sla,
        primaryContact,
        primaryRole: primaryLink?.role,
        exec,
        lastInteractionAt: lastAct?.timestamp || building.updatedAt,
      };
    });
  }, [
    state.buildings,
    state.opportunities,
    state.buildingContacts,
    state.contacts,
    state.teamMembers,
    state.activities,
  ]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedRows
      .filter((row) => {
        const { building, opp, primaryContact } = row;

        if (savedView === 'mine' && building.assignedExecutiveId !== currentUser.id) {
          return false;
        }
        if (
          savedView === 'new_prospects' &&
          !(opp?.stage === 'PROSPECTING' && opp.disposition === 'OPEN')
        ) {
          return false;
        }
        if (savedView === 'active' && opp?.disposition !== 'OPEN') {
          return false;
        }
        if (savedView === 'followups_due') {
          const hasDueTask = state.tasks.some(
            (t) =>
              t.buildingId === building.id &&
              t.status === 'Open' &&
              (isOverdue(t.dueDate) || isToday(t.dueDate))
          );
          const hasDueOpp =
            opp?.nextActionDate &&
            (isOverdue(opp.nextActionDate) || isToday(opp.nextActionDate));
          if (!hasDueTask && !hasDueOpp) return false;
        }
        if (savedView === 'stalled') {
          if (
            !opp ||
            opp.disposition !== 'OPEN' ||
            opp.stage === 'VERIFIED_ONBOARDED' ||
            isWithinDays(row.lastInteractionAt, 5)
          ) {
            return false;
          }
        }
        if (savedView === 'verified' && opp?.stage !== 'VERIFIED_ONBOARDED') {
          return false;
        }
        if (savedView === 'deferred' && opp?.disposition !== 'DEFERRED') {
          return false;
        }
        if (savedView === 'unreachable' && opp?.disposition !== 'UNREACHABLE') {
          return false;
        }
        if (savedView === 'lost' && opp?.disposition !== 'LOST') {
          return false;
        }
        if (
          savedView === 'duplicates' &&
          !building.duplicateFlaggedWithId &&
          opp?.disposition !== 'MERGED'
        ) {
          return false;
        }

        if (localityFilter !== 'ALL' && building.locality !== localityFilter) return false;
        if (sourceFilter !== 'ALL' && building.prospectSource !== sourceFilter) return false;
        if (stageFilter !== 'ALL' && opp?.stage !== stageFilter) return false;
        if (execFilter !== 'ALL' && building.assignedExecutiveId !== execFilter) return false;

        if (q) {
          const hay = [
            building.name,
            building.locality,
            building.publicRef,
            building.address,
            primaryContact?.fullName,
            primaryContact?.phone,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'name') {
          cmp = a.building.name.localeCompare(b.building.name);
        } else if (sortField === 'flats') {
          cmp = a.building.estimatedFlats - b.building.estimatedFlats;
        } else if (sortField === 'createdAt') {
          cmp =
            new Date(a.building.createdAt).getTime() -
            new Date(b.building.createdAt).getTime();
        } else {
          cmp =
            new Date(a.lastInteractionAt).getTime() -
            new Date(b.lastInteractionAt).getTime();
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [
    enrichedRows,
    savedView,
    currentUser.id,
    state.tasks,
    localityFilter,
    sourceFilter,
    stageFilter,
    execFilter,
    search,
    sortField,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const pagedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Workspace Switcher: CRM Pipeline Buildings vs Unscouted Discovery Pool */}
      <div className="bg-white border border-zinc-200 rounded-lg p-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => setBuildingsTab('crm')}
            className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              buildingsTab === 'crm'
                ? 'bg-burgundy-700 text-white'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span>CRM Pipeline ({state.buildings.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setBuildingsTab('discovery')}
            className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              buildingsTab === 'discovery'
                ? 'bg-burgundy-700 text-white'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
            }`}
          >
            <Radar className="w-3.5 h-3.5 shrink-0" />
            <span>
              Discovery Pool ({poolCounts.activeCount} unscouted · {poolCounts.tierA} Tier A)
            </span>
          </button>
        </div>
        <span className="hidden md:inline text-[11px] text-zinc-500 pr-2">
          Top-of-funnel discovery feeds 20–60 flat standalone apartments into rep beat routes
        </span>
      </div>

      {buildingsTab === 'discovery' ? (
        <DiscoveryPoolView />
      ) : (
        <>
      {/* Saved Views & Primary Actions */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {SAVED_VIEWS.map((view) => {
            const active = savedView === view.id;
            return (
              <button
                key={view.id}
                type="button"
                onClick={() => {
                  setSavedView(view.id);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-burgundy-700 text-white border-burgundy-700'
                    : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900'
                }`}
              >
                {view.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCsvImport}
            className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddBuildingOpen(true)}
            className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Building</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search building, locality, contact, phone..."
            className="w-full h-8 pl-8 pr-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
          />
        </div>

        <select
          value={localityFilter}
          onChange={(e) => {
            setLocalityFilter(e.target.value);
            setPage(1);
          }}
          className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
        >
          <option value="ALL">All Localities</option>
          {TIRUPATI_LOCALITIES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <select
          value={stageFilter}
          onChange={(e) => {
            setStageFilter(e.target.value);
            setPage(1);
          }}
          className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
        >
          <option value="ALL">All Stages</option>
          {PIPELINE_STAGES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
        >
          <option value="ALL">All Sources</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={execFilter}
          onChange={(e) => {
            setExecFilter(e.target.value);
            setPage(1);
          }}
          className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
        >
          <option value="ALL">All Owners</option>
          {state.teamMembers
            .filter((m) => m.active && m.role !== 'Technical Lead')
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
        </select>

        <select
          value={sortField}
          onChange={(e) => {
            setSortField(e.target.value as SortField);
            setSortAsc(false);
          }}
          className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
          aria-label="Sort buildings"
        >
          <option value="lastInteraction">Sort: Recent Activity</option>
          <option value="createdAt">Sort: Date Added</option>
          <option value="name">Sort: Building Name</option>
          <option value="flats">Sort: Flat Count</option>
        </select>
      </div>

      {/* Clean 6-Column Buildings Table */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-medium">
                <th className="py-2.5 px-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-zinc-900"
                  >
                    <span>Building &amp; Locality</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 whitespace-nowrap">Primary Contact</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Source &amp; Owner</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Stage &amp; Active Sub-Stage</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Score &amp; SLA</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Next Action &amp; Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-zinc-500">
                    No buildings match the selected filters.
                  </td>
                </tr>
              ) : (
                pagedRows.map(
                  ({
                    building,
                    opp,
                    qualScore,
                    sla,
                    primaryContact,
                    primaryRole,
                    exec,
                  }) => {
                    const cpCounts = opp ? getCheckpointCounts(opp) : null;
                    const daysInStage = opp ? getDaysInCurrentStage(opp) : 0;

                    return (
                      <tr
                        key={building.id}
                        onClick={() => openBuilding(building.id)}
                        className="hover:bg-zinc-50/90 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 max-w-[260px]">
                          <div className="font-semibold text-zinc-900 flex items-center gap-1.5">
                            <span className="truncate">{building.name}</span>
                            {building.duplicateFlaggedWithId && (
                              <AlertTriangle
                                className="w-3.5 h-3.5 text-amber-600 shrink-0"
                                aria-label="Possible duplicate flagged"
                              />
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5 flex items-center gap-1.5">
                            <span>{building.locality}</span>
                            <span>·</span>
                            <span className="font-mono text-zinc-700">
                              {building.estimatedFlats > 0
                                ? `${building.estimatedFlats} flats`
                                : 'Flats unknown'}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-3 text-zinc-800 whitespace-nowrap">
                          {primaryContact ? (
                            <div>
                              <div className="font-medium">{primaryContact.fullName}</div>
                              <div className="text-[11px] text-zinc-500">
                                {primaryRole || 'Contact'} ·{' '}
                                <span className="font-mono">{primaryContact.phone}</span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-zinc-400">No contact yet</span>
                          )}
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="text-zinc-800">{building.prospectSource}</div>
                          <div className="text-[11px] text-zinc-500">
                            Owner: {exec?.name.split(' ')[0] || '—'}
                          </div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          {opp ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <StageBadge stage={opp.stage} compact />
                                {cpCounts && (
                                  <span className="text-[10px] font-mono text-zinc-500">
                                    {cpCounts.completed}/{cpCounts.total}
                                  </span>
                                )}
                                {opp.disposition !== 'OPEN' && (
                                  <DispositionBadge disposition={opp.disposition} />
                                )}
                              </div>
                              <SubStageBadge subStage={opp.subStage} />
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          {opp ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <TemperatureBadge
                                  temperature={qualScore.temperature}
                                  displayLabel={qualScore.displayLabel}
                                  score={qualScore.score}
                                  completenessPct={qualScore.completenessPct}
                                />
                                <span className="font-mono text-[11px] text-zinc-500">
                                  {daysInStage}d
                                </span>
                              </div>
                              {sla && <SlaBadge sla={sla} compact />}
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap max-w-[220px]">
                          {opp ? (
                            <div>
                              <div className="text-zinc-800 truncate" title={opp.nextAction}>
                                {opp.nextAction}
                              </div>
                              {opp.nextActionDate && (
                                <div
                                  className={`font-mono text-[11px] ${
                                    isOverdue(opp.nextActionDate)
                                      ? 'text-rose-700 font-semibold'
                                      : 'text-zinc-500'
                                  }`}
                                >
                                  Due {formatShortDate(opp.nextActionDate)}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-zinc-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  }
                )
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-2.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between text-xs text-zinc-500">
          <span className="font-mono tabular-nums">
            Showing {pagedRows.length} of {filteredRows.length} buildings
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 px-2 rounded border border-zinc-200 bg-white disabled:opacity-40 flex items-center"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono px-2">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 px-2 rounded border border-zinc-200 bg-white disabled:opacity-40 flex items-center"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
