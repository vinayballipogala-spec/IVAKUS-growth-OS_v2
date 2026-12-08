import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FilterX,
  History,
  Layers,
  MessageSquareWarning,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import { OBJECTION_LIBRARY } from '../../../data/marketingCatalog';
import {
  ALL_PIPELINE_STEPS_FLAT,
  ASSET_MEDIA_GROUPS,
  AssetMediaGroup,
  computePendingAutoAssignments,
  formatShortDate,
  getAssetPipelineMapping,
  getStageMeta,
  getStageSharePipelineStage,
  isAssetDistributionReady,
  isAssetPendingApproval,
  mapEnablementStageToPipelineStage,
  matchesAssetMediaGroup,
  PIPELINE_STAGE_ORDER,
  PIPELINE_STAGES,
  sortAssetsByPipelineStep,
} from '../../../services/crmUtils';
import { AssetBundle, OpportunityStage, SimplifiedStepId } from '../../../types/crm';

interface BaseProps {
  onPreviewAsset: (assetId: string) => void;
}

interface StagePlaybooksTabProps extends BaseProps {
  onOpenStepInLibrary: (
    stage: OpportunityStage,
    stepId?: SimplifiedStepId,
    mediaGroup?: AssetMediaGroup
  ) => void;
  onDraftForStep: (stepId: SimplifiedStepId, missingAssetId?: string, customContext?: string) => void;
}

interface RadarCluster {
  id: string;
  label: string;
  count: number;
  localities: string[];
  sampleQuote: string;
  linkedAssetId?: string;
}

function buildFieldObjectionRadar(params: {
  opportunities: ReturnType<typeof useCrm>['state']['opportunities'];
  buildings: ReturnType<typeof useCrm>['state']['buildings'];
  activities: ReturnType<typeof useCrm>['state']['activities'];
}): RadarCluster[] {
  const clusters: {
    id: string;
    label: string;
    keywords: string[];
    linkedAssetId: string;
    hits: { locality: string; quote: string }[];
  }[] = [
    {
      id: 'radar_excel',
      label: 'Excel & Past Records Migration',
      keywords: ['excel', 'sheet', 'register', 'notebook', 'migrate', 'migration', 'balance', 'audit'],
      linkedAssetId: 'mkt_s3_09',
      hits: [],
    },
    {
      id: 'radar_elderly',
      label: 'Senior Citizen App Comfort',
      keywords: ['elderly', 'senior', 'old', 'parent', 'retired', 'telugu', 'big font'],
      linkedAssetId: 'mkt_04',
      hits: [],
    },
    {
      id: 'radar_whatsapp',
      label: 'Already Using WhatsApp Group',
      keywords: ['whatsapp', 'another app', 'install', 'group', 'screenshot', 'clutter'],
      linkedAssetId: 'mkt_s3_08',
      hits: [],
    },
    {
      id: 'radar_privacy',
      label: 'Flat Privacy & Committee Control',
      keywords: ['privacy', 'handover', 'committee', 'trust', 'secret', 'bank', 'control', 'treasurer'],
      linkedAssetId: 'mkt_s4_06',
      hits: [],
    },
    {
      id: 'radar_pricing',
      label: 'Hidden Charges / Free Forever Doubt',
      keywords: ['free', 'charge', 'price', 'cost', 'fee', 'paid', 'annual'],
      linkedAssetId: 'mkt_s3_02',
      hits: [],
    },
  ];

  const bldgMap = new Map(params.buildings.map((b) => [b.id, b]));

  const scanText = (text: string | undefined, buildingId: string) => {
    const clean = (text || '').trim();
    if (!clean || clean.toLowerCase() === 'none' || clean === '—') return;
    const lower = clean.toLowerCase();
    const loc = bldgMap.get(buildingId)?.locality || 'Tirupati';
    for (const c of clusters) {
      if (c.keywords.some((kw) => lower.includes(kw))) {
        c.hits.push({ locality: loc, quote: clean });
        break;
      }
    }
  };

  for (const opp of params.opportunities) {
    scanText(opp.mainObjection, opp.buildingId);
    scanText(opp.stageFields?.questionsObjections, opp.buildingId);
    scanText(opp.stageFields?.objectionResolutionNotes, opp.buildingId);
  }
  for (const act of params.activities) {
    if (
      act.outcome === 'Objection raised' ||
      act.subStage === 'DO_COMMITTEE_FEEDBACK_RECEIVED' ||
      act.subStage === 'DO_OBJECTIONS_RESOLUTION'
    ) {
      scanText(act.notes, act.buildingId);
    }
  }

  return clusters
    .filter((c) => c.hits.length > 0)
    .map((c) => ({
      id: c.id,
      label: c.label,
      count: c.hits.length,
      localities: Array.from(new Set(c.hits.map((h) => h.locality))).slice(0, 3),
      sampleQuote: c.hits[0]?.quote || c.label,
      linkedAssetId: c.linkedAssetId,
    }))
    .sort((a, b) => b.count - a.count);
}

type PlaybookSubView = 'step_map' | 'stage_kits' | 'objections';

export const StagePlaybooksTab: React.FC<StagePlaybooksTabProps> = ({
  onPreviewAsset,
  onOpenStepInLibrary,
  onDraftForStep,
}) => {
  const { state, pushToast } = useCrm();
  const [subView, setSubView] = useState<PlaybookSubView>('step_map');
  const [kitStageFilter, setKitStageFilter] = useState<'ALL' | OpportunityStage>('ALL');
  const [kitMediaGroup, setKitMediaGroup] = useState<AssetMediaGroup>('ALL');
  const [objLang, setObjLang] = useState<'bilingual' | 'te' | 'en'>('bilingual');

  const handleDownloadBundle = (bundle: AssetBundle) => {
    const bundleAssets = sortAssetsByPipelineStep(
      bundle.assetIds
        .map((id) => state.marketingAssets.find((a) => a.id === id))
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
    );
    const pStage = mapEnablementStageToPipelineStage(bundle.stage);
    const stageOrder = PIPELINE_STAGE_ORDER[pStage];

    const content = [
      `IVAKUS STAGE KIT: ${bundle.name}`,
      `Pipeline Stage: ${stageOrder}. ${getStageMeta(pStage).shortLabel} (${getStageMeta(pStage).label})`,
      `Description: ${bundle.description}`,
      `Included Assets (${bundleAssets.length}):`,
      '',
      ...bundleAssets.map((a, i) => {
        const m = getAssetPipelineMapping(a);
        return `${i + 1}. [${a.code} · ${m.stepNumberLabel}] ${a.title} (${a.assetFormat} · ${a.language} · Status: ${a.status})\n   EN: ${a.headlineEn}\n   TE: ${a.headlineTe}\n   CTA: ${a.cta}\n`;
      }),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${bundle.id}-${pStage.toLowerCase()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: `Downloaded ${bundle.name}` });
  };

  const orderedBundles = useMemo(() => {
    return [...state.assetBundles]
      .sort((a, b) => {
        const sa = PIPELINE_STAGE_ORDER[mapEnablementStageToPipelineStage(a.stage)];
        const sb = PIPELINE_STAGE_ORDER[mapEnablementStageToPipelineStage(b.stage)];
        return sa - sb;
      })
      .filter((b) =>
        kitStageFilter === 'ALL'
          ? true
          : mapEnablementStageToPipelineStage(b.stage) === kitStageFilter
      )
      .filter((b) => {
        if (kitMediaGroup === 'ALL') return true;
        return b.assetIds.some((id) => {
          const asset = state.marketingAssets.find((a) => a.id === id);
          return asset ? matchesAssetMediaGroup(asset.assetFormat, kitMediaGroup) : false;
        });
      });
  }, [state.assetBundles, state.marketingAssets, kitStageFilter, kitMediaGroup]);

  const stepRows = useMemo(() => {
    return ALL_PIPELINE_STEPS_FLAT.map((step) => {
      const assets = sortAssetsByPipelineStep(
        state.marketingAssets.filter(
          (a) => a.status !== 'Archived' && getAssetPipelineMapping(a).stepId === step.stepId
        )
      );
      const readyAssets = assets.filter((a) => isAssetDistributionReady(a.status));
      const missingAssets = assets.filter((a) => a.status === 'Required');
      const formats = Array.from(new Set(assets.map((a) => a.assetFormat)));
      return {
        step,
        assets,
        readyCount: readyAssets.length,
        missingAssets,
        formats,
      };
    });
  }, [state.marketingAssets]);

  const totals = useMemo(() => {
    const active = state.marketingAssets.filter((a) => a.status !== 'Archived');
    const ready = active.filter((a) => isAssetDistributionReady(a.status)).length;
    return { total: active.length, ready };
  }, [state.marketingAssets]);

  const objectionRadar = useMemo(
    () =>
      buildFieldObjectionRadar({
        opportunities: state.opportunities,
        buildings: state.buildings,
        activities: state.activities,
      }),
    [state.opportunities, state.buildings, state.activities]
  );

  return (
    <div className="space-y-4">
      {/* Top Playbook Context + Instant Sub-View Switcher */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3.5 sm:px-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-zinc-900">
            Sales Playbook &amp; Readiness ({totals.ready} of {totals.total} materials ready)
          </div>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            See what is ready for each step from 1.1 to 4.1. Click any step or kit to open its materials in Library.
          </p>
        </div>

        <div className="grid grid-cols-3 sm:inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-1 text-xs gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setSubView('step_map')}
            className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              subView === 'step_map'
                ? 'bg-white text-burgundy-800 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Step Map</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('stage_kits')}
            className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              subView === 'stage_kits'
                ? 'bg-white text-burgundy-800 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Stage Kits ({state.assetBundles.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('objections')}
            className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              subView === 'objections'
                ? 'bg-white text-burgundy-800 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <MessageSquareWarning className="w-3.5 h-3.5 shrink-0" />
            <span>Doubt Answers ({OBJECTION_LIBRARY.length})</span>
          </button>
        </div>
      </div>

      {/* Sub-View 1: Clickable Sales-Step Readiness Matrix (1.1 -> 4.1) */}
      {subView === 'step_map' && (
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="md:hidden divide-y divide-zinc-100">
            {stepRows.map(({ step, assets, readyCount, missingAssets, formats }) => (
              <div key={step.stepId} className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenStepInLibrary(step.stage, step.stepId)}
                    className="text-left group min-w-0"
                  >
                    <div className="text-[11px] font-medium text-zinc-500">
                      {step.stageLabel}
                    </div>
                    <div className="text-xs font-semibold text-zinc-900 group-hover:text-burgundy-700 flex items-center gap-1">
                      <span>
                        {step.stepNumberLabel} · {step.stepTitle}
                      </span>
                      <ArrowRight className="w-3 h-3 text-burgundy-700 shrink-0" />
                    </div>
                  </button>

                  <div className="text-right font-mono tabular-nums text-xs shrink-0">
                    <span className="font-semibold text-emerald-700">{readyCount}</span>
                    <span className="text-zinc-400"> / {assets.length} ready</span>
                  </div>
                </div>

                <p className="text-[11px] text-zinc-600">{step.stepSubtitle}</p>

                {formats.length > 0 && (
                  <div className="text-[11px] text-zinc-500">
                    Formats: {formats.slice(0, 3).join(', ')}
                  </div>
                )}

                {assets.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {assets.slice(0, 4).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => onPreviewAsset(a.id)}
                        className="h-7 px-2 rounded border border-zinc-200 bg-zinc-50 hover:bg-burgundy-50 hover:border-burgundy-200 text-[11px] font-mono text-zinc-700"
                      >
                        {a.code}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenStepInLibrary(step.stage, step.stepId)}
                    className="flex-1 h-9 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Open {assets.length} in Library</span>
                    <ArrowRight className="w-3.5 h-3.5 text-burgundy-700" />
                  </button>
                  {missingAssets.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onDraftForStep(step.stepId, missingAssets[0].id)}
                      className="h-9 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Draft ({missingAssets.length})</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50/80 text-[11px] text-zinc-500 border-b border-zinc-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Stage &amp; Sales Step</th>
                  <th className="py-2.5 px-4 font-semibold">What Reps Need Here</th>
                  <th className="py-2.5 px-4 font-semibold">Quick Preview</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Ready / Total</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {stepRows.map(({ step, assets, readyCount, missingAssets, formats }) => (
                  <tr
                    key={step.stepId}
                    onClick={() => onOpenStepInLibrary(step.stage, step.stepId)}
                    className="hover:bg-burgundy-50/35 cursor-pointer transition-colors group"
                  >
                    <td className="py-3 px-4 whitespace-nowrap align-top">
                      <div className="text-[11px] text-zinc-500">{step.stageLabel}</div>
                      <div className="font-semibold text-zinc-900 group-hover:text-burgundy-700 mt-0.5">
                        {step.stepNumberLabel} · {step.stepTitle}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top max-w-[260px]">
                      <div className="text-zinc-700">{step.stepSubtitle}</div>
                      {formats.length > 0 && (
                        <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                          {formats.slice(0, 4).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 align-top" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap gap-1 max-w-[240px]">
                        {assets.slice(0, 4).map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => onPreviewAsset(a.id)}
                            className={`text-[11px] font-mono px-1.5 py-0.5 rounded border transition-colors ${
                              a.status === 'Required'
                                ? 'border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100'
                                : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-burgundy-50 hover:border-burgundy-200'
                            }`}
                            title={a.title}
                          >
                            {a.code}
                          </button>
                        ))}
                        {assets.length > 4 && (
                          <button
                            type="button"
                            onClick={() => onOpenStepInLibrary(step.stage, step.stepId)}
                            className="text-[11px] font-mono px-1.5 py-0.5 text-zinc-500 hover:text-burgundy-700"
                          >
                            +{assets.length - 4} more
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap align-top">
                      <div>
                        <span className="font-semibold text-emerald-700">{readyCount}</span>
                        <span className="text-zinc-500"> / {assets.length}</span>
                      </div>
                      {missingAssets.length > 0 && (
                        <div className="text-[11px] text-amber-700 mt-0.5">
                          {missingAssets.length} need content
                        </div>
                      )}
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap align-top"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        {missingAssets.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onDraftForStep(step.stepId, missingAssets[0].id)}
                            className="h-8 px-2.5 rounded border border-amber-200 bg-amber-50/70 hover:bg-amber-100 text-amber-900 text-[11px] font-medium inline-flex items-center gap-1"
                          >
                            <Wand2 className="w-3 h-3" />
                            <span>Draft Gap</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenStepInLibrary(step.stage, step.stepId)}
                          className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-burgundy-50 hover:border-burgundy-200 text-zinc-800 text-[11px] font-medium inline-flex items-center gap-1"
                        >
                          <span>View Assets</span>
                          <ArrowRight className="w-3 h-3 text-burgundy-700" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-View 2: Ready-to-Use Stage Kits (Aligned with 4 Pipeline Stages + Content Type Filters) */}
      {subView === 'stage_kits' && (
        <div className="space-y-3.5">
          {/* Unified Pipeline Stage & Media Type Filters */}
          <div className="bg-white border border-zinc-200 rounded-lg p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setKitStageFilter('ALL')}
                  className={`h-8 px-2.5 rounded text-xs font-medium border transition-colors ${
                    kitStageFilter === 'ALL'
                      ? 'bg-burgundy-700 text-white border-burgundy-700'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  All Stages
                </button>
                {PIPELINE_STAGES.map((ps) => {
                  const active = kitStageFilter === ps.key;
                  return (
                    <button
                      key={ps.key}
                      type="button"
                      onClick={() => setKitStageFilter(active ? 'ALL' : ps.key)}
                      className={`h-8 px-2.5 rounded text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-burgundy-700 text-white border-burgundy-700'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      {PIPELINE_STAGE_ORDER[ps.key]}. {ps.shortLabel}
                    </button>
                  );
                })}
              </div>
              {(kitStageFilter !== 'ALL' || kitMediaGroup !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setKitStageFilter('ALL');
                    setKitMediaGroup('ALL');
                  }}
                  className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
                >
                  <FilterX className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-zinc-500 font-medium mr-1">Contains:</span>
              {ASSET_MEDIA_GROUPS.map((grp) => {
                const active = kitMediaGroup === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setKitMediaGroup(grp.id)}
                    className={`h-7 px-2.5 rounded text-[11px] font-medium border transition-colors ${
                      active
                        ? 'bg-burgundy-50 text-burgundy-800 border-burgundy-200'
                        : 'bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    {grp.label}
                  </button>
                );
              })}
            </div>
          </div>

          {orderedBundles.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-500">
              No stage kits match the selected stage or content type filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {orderedBundles.map((bundle) => {
                const pStage = mapEnablementStageToPipelineStage(bundle.stage);
                const stageOrder = PIPELINE_STAGE_ORDER[pStage];
                const allBundleAssets = sortAssetsByPipelineStep(
                  bundle.assetIds
                    .map((id) => state.marketingAssets.find((a) => a.id === id))
                    .filter((x): x is NonNullable<typeof x> => Boolean(x))
                );
                const displayedAssets =
                  kitMediaGroup === 'ALL'
                    ? allBundleAssets
                    : allBundleAssets.filter((a) =>
                        matchesAssetMediaGroup(a.assetFormat, kitMediaGroup)
                      );
                const stepsCovered = Array.from(
                  new Set(allBundleAssets.map((a) => getAssetPipelineMapping(a).stepNumberLabel))
                );

                return (
                  <div
                    key={bundle.id}
                    className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-burgundy-700">
                          {stageOrder}. {getStageMeta(pStage).shortLabel}
                        </span>
                        <span className="font-mono tabular-nums text-zinc-500">
                          {displayedAssets.length}
                          {kitMediaGroup !== 'ALL' ? `/${allBundleAssets.length}` : ''} items
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-zinc-900">{bundle.name}</div>
                      <p className="text-xs text-zinc-500 leading-relaxed">{bundle.description}</p>
                      <div className="text-[11px] text-zinc-500">
                        Covers: {stepsCovered.join(' · ')}
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {displayedAssets.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => onPreviewAsset(a.id)}
                            className="text-[11px] font-mono px-2 py-0.5 rounded border border-zinc-200 bg-zinc-50 hover:bg-burgundy-50 hover:border-burgundy-200 text-zinc-700"
                            title={`${a.title} (${a.assetFormat})`}
                          >
                            {a.code}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenStepInLibrary(
                            pStage,
                            undefined,
                            kitMediaGroup !== 'ALL' ? kitMediaGroup : undefined
                          )
                        }
                        className="flex-1 h-9 sm:h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <span>Open in Library</span>
                        <ArrowRight className="w-3 h-3 text-burgundy-700" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadBundle(bundle)}
                        className="h-9 sm:h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sub-View 3: Field Objection Radar + Committee Doubt Answers (3.1 Doubts) */}
      {subView === 'objections' && (
        <div className="space-y-4">
          {/* Field Objection Radar (Live CRM Feedback -> Next Week's Content) */}
          <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-burgundy-700" />
                  <span>Field Objection Radar — Turn Rep Doubts Into Next Week&apos;s Content</span>
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Automatically scans your live Tirupati CRM deals &amp; call logs to spot recurring doubts worth addressing with fresh AI posters or Telugu scripts.
                </p>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-zinc-500">
                {objectionRadar.length} active themes
              </span>
            </div>

            {objectionRadar.length === 0 ? (
              <div className="text-xs text-zinc-500 bg-zinc-50 border border-zinc-200 rounded p-3">
                No repeated field objections logged yet. Use 3.1 Doubts on any building card to track committee questions here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {objectionRadar.map((cluster) => (
                  <div
                    key={cluster.id}
                    className="p-3 rounded-md border border-zinc-200 bg-zinc-50/70 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-zinc-900">{cluster.label}</span>
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-burgundy-700 shrink-0">
                          {cluster.count} deals
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        Areas: {cluster.localities.join(', ')}
                      </div>
                      <div className="text-[11px] text-zinc-700 line-clamp-2 italic">
                        &ldquo;{cluster.sampleQuote}&rdquo;
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onDraftForStep(
                          'D1_FEEDBACK_DOUBTS',
                          undefined,
                          `Rising Tirupati field objection (${cluster.count} buildings in ${cluster.localities.join(', ')}): "${cluster.label}". Sample committee doubt: "${cluster.sampleQuote}"`
                        )
                      }
                      className="h-8 px-2.5 rounded border border-burgundy-200 bg-white hover:bg-burgundy-50 text-xs font-medium text-burgundy-800 inline-flex items-center justify-center gap-1.5"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Draft Content for This Doubt</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">
                Common Committee Doubts &amp; Ready Answers (3.1 Doubts)
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Copy ready Telugu or English replies for WhatsApp or preview the linked proof card
              </p>
            </div>
            <div className="inline-flex rounded border border-zinc-200 bg-white p-0.5 text-[11px]">
              {(['bilingual', 'te', 'en'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setObjLang(mode)}
                  className={`px-2.5 py-1 rounded font-medium ${
                    objLang === mode ? 'bg-burgundy-50 text-burgundy-800' : 'text-zinc-500'
                  }`}
                >
                  {mode === 'bilingual' ? 'EN + తెలుగు' : mode === 'te' ? 'తెలుగు' : 'English'}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-zinc-200">
            {OBJECTION_LIBRARY.map((obj) => (
              <div key={obj.id} className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-zinc-900">
                    &ldquo;{obj.objection}&rdquo;
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {obj.mappedAssetIds.map((id) => {
                      const asset = state.marketingAssets.find((a) => a.id === id);
                      if (!asset) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onPreviewAsset(id)}
                          className="text-[11px] font-mono px-2 py-0.5 rounded border border-burgundy-200 bg-burgundy-50/70 text-burgundy-800 hover:bg-burgundy-100"
                        >
                          {asset.code} · {getAssetPipelineMapping(asset).stepNumberLabel}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(`${obj.answerTe}\n\n${obj.answerEn}`);
                        pushToast({ type: 'success', title: 'Copied Telugu + English answer' });
                      }}
                      className="h-7 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700 inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy Reply</span>
                    </button>
                  </div>
                </div>
                <div className="text-[11px] text-zinc-500">Why raised: {obj.whyRaised}</div>
                {(objLang === 'bilingual' || objLang === 'en') && (
                  <div className="text-xs text-zinc-800 leading-relaxed bg-zinc-50/70 p-2.5 rounded border border-zinc-200/80">
                    <strong className="text-zinc-600">English:</strong> {obj.answerEn}
                  </div>
                )}
                {(objLang === 'bilingual' || objLang === 'te') && (
                  <div className="text-xs text-zinc-800 leading-relaxed bg-zinc-50/70 p-2.5 rounded border border-zinc-200/80">
                    <strong className="text-zinc-600">తెలుగు:</strong> {obj.answerTe}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        </div>
      )}
    </div>
  );
};

export const AutomationRulesTab: React.FC<BaseProps> = ({ onPreviewAsset }) => {
  const { state, toggleAutomationRule, autoPushMissingAssets, openBuilding } = useCrm();

  const orderedRules = useMemo(() => {
    return [...state.automationRules].sort((a, b) => {
      const assetA = state.marketingAssets.find((x) => x.id === a.assetId);
      const assetB = state.marketingAssets.find((x) => x.id === b.assetId);
      const rankA = assetA
        ? getAssetPipelineMapping(assetA).sortRank
        : PIPELINE_STAGE_ORDER[mapEnablementStageToPipelineStage(a.triggerStage)] * 100;
      const rankB = assetB
        ? getAssetPipelineMapping(assetB).sortRank
        : PIPELINE_STAGE_ORDER[mapEnablementStageToPipelineStage(b.triggerStage)] * 100;
      return rankA - rankB;
    });
  }, [state.automationRules, state.marketingAssets]);

  const preview = useMemo(
    () =>
      computePendingAutoAssignments({
        buildings: state.buildings,
        opportunities: state.opportunities,
        buildingContacts: state.buildingContacts,
        contacts: state.contacts,
        marketingAssets: state.marketingAssets,
        assetShares: state.assetShares,
        adoptionSnapshots: state.adoptionSnapshots,
        onboardingRecords: state.onboardingRecords,
        automationRules: state.automationRules,
      }),
    [
      state.buildings,
      state.opportunities,
      state.buildingContacts,
      state.contacts,
      state.marketingAssets,
      state.assetShares,
      state.adoptionSnapshots,
      state.onboardingRecords,
      state.automationRules,
    ]
  );

  const activeRuleCount = orderedRules.filter((r) => r.active).length;

  return (
    <div className="space-y-4">
      {/* Decision Summary & Live Pending Queue */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3.5 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-burgundy-700" />
              <span>Pending Auto-Sends Decision Preview</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              See exactly which buildings and materials are queued before you run Auto-Assign. Only sends when WhatsApp consent is Granted.
            </p>
          </div>
          <button
            type="button"
            disabled={preview.readyToSend.length === 0}
            onClick={() => autoPushMissingAssets()}
            className="h-9 sm:h-8 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-45 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              Run Auto-Assign ({preview.readyToSend.length})
            </span>
          </button>
        </div>

        {/* 3 Decision Metrics */}
        <div className="grid grid-cols-3 divide-x divide-zinc-200 border-b border-zinc-200 text-center">
          <div className="p-3">
            <div className="text-[11px] text-zinc-500">Ready to Send Now</div>
            <div className="text-base font-mono tabular-nums font-semibold text-zinc-900 mt-0.5">
              {preview.readyToSend.length}{' '}
              <span className="text-xs font-sans font-normal text-zinc-500">
                ({preview.readyBuildingCount} bldgs)
              </span>
            </div>
          </div>
          <div className="p-3">
            <div className="text-[11px] text-zinc-500">Held (No Consent)</div>
            <div className="text-base font-mono tabular-nums font-semibold text-amber-700 mt-0.5">
              {preview.blockedConsent.length}
            </div>
          </div>
          <div className="p-3">
            <div className="text-[11px] text-zinc-500">Rules Active</div>
            <div className="text-base font-mono tabular-nums font-semibold text-emerald-700 mt-0.5">
              {activeRuleCount} / {orderedRules.length}
            </div>
          </div>
        </div>

        {/* Live Queued Sends Table */}
        {preview.readyToSend.length === 0 ? (
          <div className="p-5 text-center text-xs text-zinc-500">
            All eligible buildings with Granted WhatsApp consent already have their current stage materials.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {preview.readyToSend.map((item) => (
              <div
                key={`${item.building.id}_${item.asset.id}`}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-zinc-50/70"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => openBuilding(item.building.id)}
                      className="font-semibold text-zinc-900 hover:text-burgundy-700"
                    >
                      {item.building.name}
                    </button>
                    <span className="text-zinc-300">·</span>
                    <span className="text-zinc-600 font-medium">{item.stageLabel}</span>
                    <span className="text-zinc-300">·</span>
                    <span className="text-zinc-500">To: {item.contactName}</span>
                  </div>
                  <div className="text-[11px] text-zinc-600 flex flex-wrap items-center gap-x-1.5">
                    <span>Will send</span>
                    <button
                      type="button"
                      onClick={() => onPreviewAsset(item.asset.id)}
                      className="font-mono font-semibold text-burgundy-700 hover:underline"
                    >
                      {item.asset.code}
                    </button>
                    <span className="text-zinc-800">{item.asset.title}</span>
                    <span className="text-zinc-400">({item.asset.assetFormat})</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => autoPushMissingAssets([item.building.id])}
                  className="h-8 px-3 rounded border border-zinc-200 bg-white hover:bg-burgundy-50 hover:border-burgundy-200 text-xs font-medium text-zinc-800 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Send className="w-3 h-3 text-burgundy-700" />
                  <span>Send This</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {preview.blockedConsent.length > 0 && (
          <div className="px-4 py-2.5 bg-amber-50/60 border-t border-amber-200/70 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-amber-900">
            <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="font-medium">Safely held (awaiting WhatsApp consent):</span>
            {preview.blockedConsent.slice(0, 4).map((b, idx) => (
              <React.Fragment key={b.building.id}>
                {idx > 0 && <span className="text-amber-400">·</span>}
                <button
                  type="button"
                  onClick={() => openBuilding(b.building.id)}
                  className="underline hover:text-burgundy-800"
                >
                  {b.building.name} ({b.stageLabel})
                </button>
              </React.Fragment>
            ))}
            {preview.blockedConsent.length > 4 && (
              <span>+{preview.blockedConsent.length - 4} more</span>
            )}
          </div>
        )}
      </div>

      {/* Clear, Scannable Rule Controls */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-200">
          <h3 className="text-xs font-semibold text-zinc-900">
            Stage Auto-Assign Rules (1.1 → 4.1)
          </h3>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            Pause any stage rule below if you only want manual rep WhatsApp for that step.
          </p>
        </div>

        <div className="divide-y divide-zinc-200">
          {orderedRules.map((rule) => {
            const linkedAsset = state.marketingAssets.find((a) => a.id === rule.assetId);
            const mapped = linkedAsset ? getAssetPipelineMapping(linkedAsset) : null;
            const ruleStage = mapEnablementStageToPipelineStage(rule.triggerStage);
            return (
              <div key={rule.id} className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-zinc-900">{rule.name}</div>
                    <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-x-1.5">
                      <span>
                        {mapped
                          ? `${mapped.stageNumberLabel} · ${mapped.stepNumberLabel}`
                          : `${PIPELINE_STAGE_ORDER[ruleStage]}. ${getStageMeta(ruleStage).shortLabel}`}
                      </span>
                      <span>·</span>
                      <span
                        className={
                          rule.humanApprovalRequired
                            ? 'text-amber-700 font-medium'
                            : 'text-emerald-700 font-medium'
                        }
                      >
                        {rule.humanApprovalRequired ? 'Checks consent & log' : 'Direct send on entry'}
                      </span>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50">
                    <input
                      type="checkbox"
                      checked={rule.active}
                      onChange={(e) => toggleAutomationRule(rule.id, e.target.checked)}
                      className="rounded border-zinc-300 text-burgundy-700"
                    />
                    <span>{rule.active ? 'Active' : 'Paused'}</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] text-zinc-600 bg-zinc-50/70 rounded p-2.5 border border-zinc-200/70">
                  <div>
                    <div className="font-semibold text-zinc-800">When</div>
                    <div className="mt-0.5">{rule.triggerEvent}</div>
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-800">Material &amp; Timing</div>
                    <div className="mt-0.5">
                      {linkedAsset ? (
                        <button
                          type="button"
                          onClick={() => onPreviewAsset(linkedAsset.id)}
                          className="font-mono font-semibold text-burgundy-700 hover:underline"
                        >
                          {linkedAsset.code}
                        </button>
                      ) : (
                        rule.assetId
                      )}{' '}
                      ({linkedAsset?.assetFormat || 'Asset'}) · {rule.delayLabel}
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-800">Safety Limit</div>
                    <div className="mt-0.5">
                      {rule.frequencyCap}. Stops on: {rule.stopConditions[0]}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface CampaignsTabProps extends BaseProps {
  onOpenCampaignInLibrary?: (
    campaignName: string,
    stage?: OpportunityStage,
    mediaGroup?: AssetMediaGroup
  ) => void;
}

export const CampaignsTab: React.FC<CampaignsTabProps> = ({
  onPreviewAsset,
  onOpenCampaignInLibrary,
}) => {
  const { state } = useCrm();
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | OpportunityStage>('ALL');
  const [mediaGroup, setMediaGroup] = useState<AssetMediaGroup>('ALL');

  const allCampaigns = useMemo(() => {
    const map = new Map<string, typeof state.marketingAssets>();
    for (const a of state.marketingAssets) {
      if (a.status === 'Archived') continue;
      const key = a.campaignName || 'General Library';
      const arr = map.get(key) || [];
      arr.push(a);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([name, rawAssets]) => {
      const assets = sortAssetsByPipelineStep(rawAssets);
      const stagesMap = new Map<OpportunityStage, string>();
      assets.forEach((a) => {
        const m = getAssetPipelineMapping(a);
        stagesMap.set(m.stage, m.stageNumberLabel);
      });
      const formatSummary = Array.from(
        assets.reduce((acc, a) => {
          acc.set(a.assetFormat, (acc.get(a.assetFormat) || 0) + 1);
          return acc;
        }, new Map<string, number>())
      )
        .map(([fmt, cnt]) => `${cnt} ${fmt}`)
        .slice(0, 3);
      const ready = assets.filter((a) => isAssetDistributionReady(a.status)).length;
      const shares = state.assetShares.filter((s) =>
        assets.some((a) => a.id === s.assetId)
      );
      const buildingsReached = new Set(shares.map((s) => s.buildingId)).size;
      const enquiries = assets.reduce(
        (sum, a) => sum + (a.performance?.enquiriesAttributed || a.leadsAttributed || 0),
        0
      );
      return {
        name,
        assets,
        stageKeys: Array.from(stagesMap.keys()),
        stageLabels: Array.from(stagesMap.values()),
        formatSummary,
        ready,
        sharesCount: shares.length,
        buildingsReached,
        enquiries,
      };
    });
  }, [state.marketingAssets, state.assetShares]);

  const filteredCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCampaigns
      .filter((c) => (stageFilter === 'ALL' ? true : c.stageKeys.includes(stageFilter)))
      .filter((c) =>
        mediaGroup === 'ALL'
          ? true
          : c.assets.some((a) => matchesAssetMediaGroup(a.assetFormat, mediaGroup))
      )
      .filter((c) => {
        if (!q) return true;
        const hay = `${c.name} ${c.stageLabels.join(' ')} ${c.assets
          .map((a) => `${a.code} ${a.title} ${a.assetFormat}`)
          .join(' ')}`.toLowerCase();
        return hay.includes(q);
      });
  }, [allCampaigns, searchQuery, stageFilter, mediaGroup]);

  const hasFilters = Boolean(searchQuery.trim()) || stageFilter !== 'ALL' || mediaGroup !== 'ALL';

  return (
    <div className="space-y-4">
      {/* Campaign Filter Bar: Search + Pipeline Stage + Content Type (Messages, Images, Videos/Reels, PDFs, QR) */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campaigns, reels, scripts, or asset codes..."
              className="w-full h-9 sm:h-8 pl-8 pr-3 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'ALL' | OpportunityStage)}
              className="h-9 sm:h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              aria-label="Filter campaigns by stage"
            >
              <option value="ALL">All Stages</option>
              {PIPELINE_STAGES.map((st) => (
                <option key={st.key} value={st.key}>
                  {PIPELINE_STAGE_ORDER[st.key]}. {st.shortLabel}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStageFilter('ALL');
                  setMediaGroup('ALL');
                }}
                className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
              >
                <FilterX className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Media / Content Type Quick Filter Strip */}
        <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 font-medium mr-1">Filter by type:</span>
          {ASSET_MEDIA_GROUPS.map((grp) => {
            const active = mediaGroup === grp.id;
            const matchCount =
              grp.id === 'ALL'
                ? allCampaigns.length
                : allCampaigns.filter((c) =>
                    c.assets.some((a) => matchesAssetMediaGroup(a.assetFormat, grp.id))
                  ).length;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => setMediaGroup(grp.id)}
                className={`h-8 sm:h-7 px-2.5 rounded text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-burgundy-700 text-white border-burgundy-700'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                }`}
              >
                {grp.label} ({matchCount})
              </button>
            );
          })}
        </div>
      </div>

      {filteredCampaigns.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-500">
          No campaigns match these filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCampaigns.map((camp) => {
            const visibleAssets =
              mediaGroup === 'ALL'
                ? camp.assets
                : camp.assets.filter((a) => matchesAssetMediaGroup(a.assetFormat, mediaGroup));

            return (
              <div
                key={camp.name}
                className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900">{camp.name}</h3>
                      <div className="text-[11px] text-zinc-500 mt-0.5">
                        {camp.stageLabels.join(', ')} · {camp.formatSummary.join(', ')}
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-xs text-zinc-600 shrink-0">
                      {camp.ready}/{camp.assets.length} ready
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center bg-zinc-50 border border-zinc-200/80 rounded p-2">
                    <div>
                      <div className="text-[11px] text-zinc-500">CRM Shares</div>
                      <div className="text-xs font-mono tabular-nums font-semibold text-zinc-900">
                        {camp.sharesCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-zinc-500">Buildings</div>
                      <div className="text-xs font-mono tabular-nums font-semibold text-zinc-900">
                        {camp.buildingsReached}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-zinc-500">Enquiries</div>
                      <div className="text-xs font-mono tabular-nums font-semibold text-zinc-900">
                        {camp.enquiries}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {visibleAssets.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => onPreviewAsset(a.id)}
                        className="text-[11px] px-2 py-1 rounded border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center gap-1.5"
                      >
                        <span className="font-mono font-semibold text-burgundy-700">{a.code}</span>
                        <span className="truncate max-w-[140px] text-zinc-700">{a.title}</span>
                        <span className="text-[10px] text-zinc-400">· {a.assetFormat}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {onOpenCampaignInLibrary && (
                  <div className="pt-2 border-t border-zinc-100 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCampaignInLibrary(
                          camp.name,
                          stageFilter !== 'ALL' ? stageFilter : undefined,
                          mediaGroup !== 'ALL' ? mediaGroup : undefined
                        )
                      }
                      className="h-8 px-3 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1"
                    >
                      <span>Open in Library</span>
                      <ArrowRight className="w-3.5 h-3.5 text-burgundy-700" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface ApprovalQueueTabProps extends BaseProps {
  onOpenLibrary?: () => void;
  onDraftForDoubt?: (contextNote: string) => void;
}

export const ApprovalQueueTab: React.FC<ApprovalQueueTabProps> = ({
  onPreviewAsset,
  onOpenLibrary,
  onDraftForDoubt,
}) => {
  const { state, updateMarketingAssetStatus } = useCrm();
  const [filterMode, setFilterMode] = useState<'pending' | 'drafts' | 'rejected'>('pending');

  const topRadarDoubt = useMemo(() => {
    const clusters = buildFieldObjectionRadar({
      opportunities: state.opportunities,
      buildings: state.buildings,
      activities: state.activities,
    });
    return clusters[0] || null;
  }, [state.opportunities, state.buildings, state.activities]);

  const items = useMemo(() => {
    const matched = state.marketingAssets.filter((a) => {
      if (filterMode === 'pending') return isAssetPendingApproval(a.status);
      if (filterMode === 'drafts') return a.status === 'Draft';
      return a.status === 'Rejected';
    });
    return sortAssetsByPipelineStep(matched);
  }, [state.marketingAssets, filterMode]);

  return (
    <div className="space-y-4">
      {topRadarDoubt && onDraftForDoubt && (
        <div className="bg-white border border-zinc-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-zinc-700">
            <strong className="text-burgundy-800">Field Objection Radar:</strong>{' '}
            <span>
              <strong>{topRadarDoubt.label}</strong> came up across{' '}
              <span className="font-mono font-semibold">{topRadarDoubt.count}</span> deals (
              {topRadarDoubt.localities.join(', ')}).
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onDraftForDoubt(
                `Top Field Objection Radar theme (${topRadarDoubt.count} deals in ${topRadarDoubt.localities.join(', ')}): "${topRadarDoubt.label}". Quote: "${topRadarDoubt.sampleQuote}"`
              )
            }
            className="h-8 px-3 rounded border border-burgundy-200 bg-burgundy-50/70 hover:bg-burgundy-50 text-xs font-medium text-burgundy-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Draft Answer Card</span>
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white border border-zinc-200 rounded-lg p-3.5">
        <div>
          <div className="text-xs font-semibold text-zinc-900">Quality Check Before Sending</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            Verify Telugu phrasing and Ivakus claims. Published items immediately appear in Library for your reps.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="grid grid-cols-3 sm:inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs flex-1 sm:flex-initial">
            <button
              type="button"
              onClick={() => setFilterMode('pending')}
              className={`px-2 sm:px-3 py-1.5 sm:py-1 rounded font-medium truncate ${
                filterMode === 'pending' ? 'bg-white text-burgundy-800 shadow-xs' : 'text-zinc-600'
              }`}
            >
              Needs Review ({state.marketingAssets.filter((a) => isAssetPendingApproval(a.status)).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('drafts')}
              className={`px-2 sm:px-3 py-1.5 sm:py-1 rounded font-medium truncate ${
                filterMode === 'drafts' ? 'bg-white text-burgundy-800 shadow-xs' : 'text-zinc-600'
              }`}
            >
              Drafts ({state.marketingAssets.filter((a) => a.status === 'Draft').length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('rejected')}
              className={`px-2 sm:px-3 py-1.5 sm:py-1 rounded font-medium truncate ${
                filterMode === 'rejected' ? 'bg-white text-burgundy-800 shadow-xs' : 'text-zinc-600'
              }`}
            >
              Rejected ({state.marketingAssets.filter((a) => a.status === 'Rejected').length})
            </button>
          </div>
          {onOpenLibrary && (
            <button
              type="button"
              onClick={onOpenLibrary}
              className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Go to Library</span>
              <ArrowRight className="w-3.5 h-3.5 text-burgundy-700" />
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-500">
          No items waiting in this queue.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((asset) => {
            const mapping = getAssetPipelineMapping(asset);
            return (
              <div
                key={asset.id}
                className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-zinc-500">
                      <span className="font-mono font-semibold text-burgundy-700">
                        {asset.code}
                      </span>
                      <span>·</span>
                      <span className="font-medium text-amber-700">{asset.status}</span>
                      <span>·</span>
                      <span>
                        {mapping.stageNumberLabel} → {mapping.stepNumberLabel} · {asset.assetFormat} ·{' '}
                        {asset.targetAudience}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-zinc-900 mt-1">{asset.title}</h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPreviewAsset(asset.id)}
                      className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect / Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateMarketingAssetStatus(
                          asset.id,
                          'Approved',
                          'Verified Telugu tone & Ivakus product truth'
                        )
                      }
                      className="h-8 px-3 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateMarketingAssetStatus(
                          asset.id,
                          'Published',
                          'Approved & published directly to field reps'
                        )
                      }
                      className="h-8 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Publish</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateMarketingAssetStatus(
                          asset.id,
                          'Rejected',
                          'Needs Telugu or copy revision'
                        )
                      }
                      className="h-8 px-2.5 rounded border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-medium flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded bg-zinc-50 border border-zinc-200">
                    <div className="text-[11px] font-semibold text-zinc-500">English</div>
                    <div className="font-medium text-zinc-900 mt-0.5">{asset.headlineEn}</div>
                    <div className="text-zinc-600 mt-1">{asset.bodyEn}</div>
                  </div>
                  <div className="p-2.5 rounded bg-zinc-50 border border-zinc-200">
                    <div className="text-[11px] font-semibold text-zinc-500">Telugu (తెలుగు)</div>
                    <div className="font-medium text-zinc-900 mt-0.5">{asset.headlineTe}</div>
                    <div className="text-zinc-600 mt-1">{asset.bodyTe}</div>
                  </div>
                </div>

                <div className="text-[11px] text-zinc-600">
                  <strong>Back-Translation Check:</strong> {asset.backTranslation}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const DistributionHistoryTab: React.FC<BaseProps> = ({ onPreviewAsset }) => {
  const { state, openBuilding } = useCrm();
  const [channelFilter, setChannelFilter] = useState<string>('ALL');
  const [stageFilter, setStageFilter] = useState<'ALL' | OpportunityStage>('ALL');

  const rows = useMemo(() => {
    return [...state.assetShares]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .filter((s) => (channelFilter === 'ALL' ? true : s.channel === channelFilter))
      .filter((s) =>
        stageFilter === 'ALL'
          ? true
          : getStageSharePipelineStage(s.stageAtShare) === stageFilter
      );
  }, [state.assetShares, channelFilter, stageFilter]);

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            <History className="w-4 h-4 text-burgundy-700" />
            <span>Send History ({rows.length})</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Every brochure, WhatsApp pitch, or video shared with Tirupati buildings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'ALL' | OpportunityStage)}
            className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
          >
            <option value="ALL">All Stages</option>
            {PIPELINE_STAGES.map((st) => (
              <option key={st.key} value={st.key}>
                {PIPELINE_STAGE_ORDER[st.key]}. {st.shortLabel}
              </option>
            ))}
          </select>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
          >
            <option value="ALL">All Channels</option>
            <option value="CRM WhatsApp Campaign">CRM WhatsApp Campaign</option>
            <option value="Rep WhatsApp">Rep WhatsApp</option>
            <option value="In-Person Showcase">In-Person Showcase</option>
            <option value="Print / Lobby QR">Print / Lobby QR</option>
            <option value="Email / PDF">Email / PDF</option>
          </select>
        </div>
      </div>

      <div className="md:hidden divide-y divide-zinc-100">
        {rows.length === 0 ? (
          <div className="p-6 text-center text-xs text-zinc-500">No send logs match filters.</div>
        ) : (
          rows.map((sh) => {
            const asset = state.marketingAssets.find((a) => a.id === sh.assetId);
            const building = state.buildings.find((b) => b.id === sh.buildingId);
            const contact = state.contacts.find((c) => c.id === sh.contactId);
            const sender = state.teamMembers.find((m) => m.id === sh.sentById);
            const pStage = getStageSharePipelineStage(sh.stageAtShare);
            return (
              <div key={sh.id} className="p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => building && openBuilding(building.id)}
                    className="text-xs font-semibold text-zinc-900 hover:text-burgundy-700 text-left truncate"
                  >
                    {building?.name || sh.buildingId}
                  </button>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-500 shrink-0">
                    {formatShortDate(sh.timestamp)}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-600 flex flex-wrap items-center gap-x-1.5">
                  {asset && (
                    <button
                      type="button"
                      onClick={() => onPreviewAsset(asset.id)}
                      className="font-mono font-semibold text-burgundy-700 hover:underline"
                    >
                      {asset.code}
                    </button>
                  )}
                  <span>·</span>
                  <span>
                    {PIPELINE_STAGE_ORDER[pStage]}. {getStageMeta(pStage).shortLabel}
                  </span>
                  <span>·</span>
                  <span>{sh.channel}</span>
                  <span>·</span>
                  <span className="font-medium text-zinc-800">{sh.deliveryStatus}</span>
                </div>
                <div className="text-[11px] text-zinc-500">
                  {contact?.fullName || 'Contact'} · By {sender?.name.split(' ')[0] || 'Team'}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-zinc-50/70 text-[11px] text-zinc-500 border-b border-zinc-200">
            <tr>
              <th className="py-2.5 px-3 font-semibold">Asset</th>
              <th className="py-2.5 px-3 font-semibold">Building &amp; Stage</th>
              <th className="py-2.5 px-3 font-semibold">Contact</th>
              <th className="py-2.5 px-3 font-semibold">Executive</th>
              <th className="py-2.5 px-3 font-semibold">Channel</th>
              <th className="py-2.5 px-3 font-semibold">Delivery</th>
              <th className="py-2.5 px-3 font-semibold">Opens / Clicks</th>
              <th className="py-2.5 px-3 font-semibold">Next Action</th>
              <th className="py-2.5 px-3 font-semibold">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {rows.map((sh) => {
              const asset = state.marketingAssets.find((a) => a.id === sh.assetId);
              const building = state.buildings.find((b) => b.id === sh.buildingId);
              const contact = state.contacts.find((c) => c.id === sh.contactId);
              const sender = state.teamMembers.find((m) => m.id === sh.sentById);
              const pStage = getStageSharePipelineStage(sh.stageAtShare);
              return (
                <tr key={sh.id} className="hover:bg-zinc-50/60">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {asset ? (
                      <button
                        type="button"
                        onClick={() => onPreviewAsset(asset.id)}
                        className="font-mono font-semibold text-burgundy-700 hover:underline"
                      >
                        {asset.code}
                      </button>
                    ) : (
                      sh.assetId
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    {building ? (
                      <button
                        type="button"
                        onClick={() => openBuilding(building.id)}
                        className="font-medium text-zinc-900 hover:text-burgundy-700"
                      >
                        {building.name}
                      </button>
                    ) : (
                      sh.buildingId
                    )}
                    <div className="text-[11px] text-zinc-500">
                      {PIPELINE_STAGE_ORDER[pStage]}. {getStageMeta(pStage).shortLabel}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-zinc-700">{contact?.fullName || '—'}</td>
                  <td className="py-2.5 px-3 text-zinc-600">{sender?.name.split(' ')[0] || '—'}</td>
                  <td className="py-2.5 px-3 text-zinc-700 whitespace-nowrap">{sh.channel}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="text-[11px] font-medium text-zinc-800">{sh.deliveryStatus}</span>
                  </td>
                  <td className="py-2.5 px-3 text-[11px] font-mono tabular-nums text-zinc-600 whitespace-nowrap">
                    {sh.openObserved ? 'Open: Observed' : 'Open: Not tracked'}
                    {' · '}
                    {sh.clickObserved ? 'Click: Yes' : 'Click: —'}
                  </td>
                  <td className="py-2.5 px-3 text-zinc-600 max-w-[180px] truncate">
                    {sh.nextAction || '—'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-[11px] text-zinc-500 whitespace-nowrap">
                    {formatShortDate(sh.timestamp)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const PerformanceAnalyticsTab: React.FC<BaseProps> = ({ onPreviewAsset }) => {
  const { state } = useCrm();
  const [stageFilter, setStageFilter] = useState<'ALL' | OpportunityStage>('ALL');
  const [mediaGroup, setMediaGroup] = useState<AssetMediaGroup>('ALL');

  const stageSummary = useMemo(() => {
    return PIPELINE_STAGES.map((st) => {
      const assets = state.marketingAssets.filter(
        (a) => a.status !== 'Archived' && getAssetPipelineMapping(a).stage === st.key
      );
      const shares = state.assetShares.filter(
        (s) => getStageSharePipelineStage(s.stageAtShare) === st.key
      );
      const buildings = new Set(shares.map((s) => s.buildingId)).size;
      const demos = assets.reduce((sum, a) => sum + (a.performance?.demosInfluenced || 0), 0);
      const setups = assets.reduce(
        (sum, a) => sum + (a.performance?.setupStartsInfluenced || 0),
        0
      );
      const verified = assets.reduce(
        (sum, a) => sum + (a.performance?.verifiedInfluenced || 0),
        0
      );
      return {
        stage: st,
        order: PIPELINE_STAGE_ORDER[st.key],
        assetsCount: assets.length,
        sharesCount: shares.length,
        buildings,
        demos,
        setups,
        verified,
      };
    });
  }, [state.marketingAssets, state.assetShares]);

  const assetRows = useMemo(() => {
    const filtered = state.marketingAssets
      .filter((a) => a.status !== 'Required' && a.status !== 'Archived')
      .filter((a) =>
        stageFilter === 'ALL' ? true : getAssetPipelineMapping(a).stage === stageFilter
      )
      .filter((a) => matchesAssetMediaGroup(a.assetFormat, mediaGroup));
    return sortAssetsByPipelineStep(filtered).map((a) => {
      const shares = state.assetShares.filter((s) => s.assetId === a.id);
      const buildingsReached = new Set(shares.map((s) => s.buildingId)).size;
      const mapping = getAssetPipelineMapping(a);
      return { asset: a, mapping, sharesCount: shares.length, buildingsReached };
    });
  }, [state.marketingAssets, state.assetShares, stageFilter, mediaGroup]);

  return (
    <div className="space-y-5">
      {/* Stage-wise Funnel Influence (4 Pipeline Stages) */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-200">
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-burgundy-700" />
            <span>Stage Performance</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Shares, buildings reached, demos, and onboardings across your 4 Pipeline Stages
          </p>
        </div>

        <div className="md:hidden divide-y divide-zinc-100">
          {stageSummary.map((row) => (
            <div key={row.stage.key} className="p-3.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-900">
                  {row.order}. {row.stage.shortLabel}
                </span>
                <span className="text-xs font-mono tabular-nums text-emerald-700 font-semibold">
                  {row.verified} onboarded
                </span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-zinc-600">
                {row.sharesCount} shares · {row.buildings} buildings · {row.demos} demos · {row.setups} setups
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-50/70 text-[11px] text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Pipeline Stage</th>
                <th className="py-2.5 px-4 font-semibold text-right">Items</th>
                <th className="py-2.5 px-4 font-semibold text-right">Shares</th>
                <th className="py-2.5 px-4 font-semibold text-right">Buildings</th>
                <th className="py-2.5 px-4 font-semibold text-right">Demos</th>
                <th className="py-2.5 px-4 font-semibold text-right">Setups</th>
                <th className="py-2.5 px-4 font-semibold text-right">Onboardings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {stageSummary.map((row) => (
                <tr key={row.stage.key} className="hover:bg-zinc-50/60">
                  <td className="py-2.5 px-4 font-semibold text-zinc-900">
                    {row.order}. {row.stage.shortLabel}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{row.assetsCount}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{row.sharesCount}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{row.buildings}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{row.demos}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{row.setups}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                    {row.verified}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-Asset Performance Sorted by Sales Steps + Content-Type Filter */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-zinc-900">
            Per-Asset Usage by Sales Step ({assetRows.length} authored assets)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={mediaGroup}
              onChange={(e) => setMediaGroup(e.target.value as AssetMediaGroup)}
              className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              {ASSET_MEDIA_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'ALL' | OpportunityStage)}
              className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              <option value="ALL">All Stages (1.1 → 4.1)</option>
              {PIPELINE_STAGES.map((st) => (
                <option key={st.key} value={st.key}>
                  {PIPELINE_STAGE_ORDER[st.key]}. {st.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-50/70 text-[11px] text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Asset</th>
                <th className="py-2.5 px-3 font-semibold">Sales Step &amp; Format</th>
                <th className="py-2.5 px-3 font-semibold text-right">Shares</th>
                <th className="py-2.5 px-3 font-semibold text-right">Buildings</th>
                <th className="py-2.5 px-3 font-semibold text-right">Delivery Tracked</th>
                <th className="py-2.5 px-3 font-semibold text-right">Observed Opens</th>
                <th className="py-2.5 px-3 font-semibold text-right">Clicks / Scans</th>
                <th className="py-2.5 px-3 font-semibold text-right">Enquiries</th>
                <th className="py-2.5 px-3 font-semibold text-right">Demos / Setups</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {assetRows.map(({ asset, mapping, sharesCount, buildingsReached }) => {
                const p = asset.performance;
                return (
                  <tr key={asset.id} className="hover:bg-zinc-50/60">
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => onPreviewAsset(asset.id)}
                        className="text-left group"
                      >
                        <span className="font-mono font-semibold text-burgundy-700 group-hover:underline">
                          {asset.code}
                        </span>
                        <div className="font-medium text-zinc-900 max-w-[240px] truncate">
                          {asset.title}
                        </div>
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-zinc-600 whitespace-nowrap">
                      {mapping.stepNumberLabel} · {asset.assetFormat}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{sharesCount}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{buildingsReached}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-600">
                      {p?.deliveryTracked ? `${p.deliveredCount ?? 0}` : 'Not tracked'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-500">
                      {p?.openTracked ? `${p.opensCount ?? 0}` : 'Not tracked'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-700">
                      {p?.clickTracked ? `${p.clicksCount ?? asset.scansCount}` : 'Not tracked'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {p?.enquiriesAttributed ?? asset.leadsAttributed}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-700">
                      {p?.demosInfluenced ?? 0} / {p?.setupStartsInfluenced ?? 0}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
