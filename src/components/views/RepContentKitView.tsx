import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Copy,
  Download,
  Eye,
  FilterX,
  FolderOpen,
  MessageSquareWarning,
  QrCode,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { OBJECTION_LIBRARY } from '../../data/marketingCatalog';
import {
  ALL_PIPELINE_STEPS_FLAT,
  ASSET_MEDIA_GROUPS,
  AssetMediaGroup,
  DEFAULT_BRAND_KIT,
  getAssetPipelineMapping,
  getPrimaryOpportunity,
  getStageMeta,
  isAssetDistributionReady,
  matchesAssetMediaGroup,
  PIPELINE_STAGE_ORDER,
  PIPELINE_STAGES,
  sortAssetsByPipelineStep,
} from '../../services/crmUtils';
import { downloadBrandedPosterSvg } from '../../services/posterExport';
import {
  OpportunityStage,
  SimplifiedStepId,
} from '../../types/crm';
import {
  downloadAssetBriefFile,
  MarketingAssetPreviewModal,
} from './marketing/MarketingAssetPreviewModal';
import { QrInviteKitTab } from './marketing/MarketingGeneratorAndQr';
import { AssetActionModal } from '../modals/AssetActionModal';
import { SocietyCalculatorModal } from '../modals/SocietyCalculatorModal';

interface RepContentKitViewProps {
  mode: 'acquisition' | 'adoption';
}

const ACQUISITION_STAGES: OpportunityStage[] = [
  'PROSPECTING',
  'COMMITTEE_ENGAGEMENT',
  'DECISION_ONBOARDING',
];

export const RepContentKitView: React.FC<RepContentKitViewProps> = ({ mode }) => {
  const { state, pushToast } = useCrm();

  const [subTab, setSubTab] = useState<'materials' | 'objections' | 'qr_kits'>('materials');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | OpportunityStage>('ALL');
  const [stepFilter, setStepFilter] = useState<'ALL' | SimplifiedStepId>('ALL');
  const [mediaGroupFilter, setMediaGroupFilter] = useState<AssetMediaGroup>('ALL');
  const [objLang, setObjLang] = useState<'bilingual' | 'te' | 'en'>('bilingual');
  const [personalizeBuildingId, setPersonalizeBuildingId] = useState<string>('');

  const [previewAssetId, setPreviewAssetId] = useState<string | null>(null);
  const personalizedBuilding = state.buildings.find((b) => b.id === personalizeBuildingId);
  const brandKit = state.brandKit || DEFAULT_BRAND_KIT;
  const [pushPickerAssetId, setPushPickerAssetId] = useState<string | null>(null);
  const [pushTargetBuildingId, setPushTargetBuildingId] = useState<string>('');
  const [activePushModal, setActivePushModal] = useState<{
    buildingId: string;
    assetId: string;
  } | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);

  // Ready external assets scoped strictly to Acquisition (1-3) OR Post-Onboarding (4)
  const scopedReadyAssets = useMemo(() => {
    const matched = state.marketingAssets.filter((a) => {
      if (!isAssetDistributionReady(a.status)) return false;
      const mapping = getAssetPipelineMapping(a);
      if (mode === 'acquisition') {
        return ACQUISITION_STAGES.includes(mapping.stage);
      }
      return mapping.stage === 'VERIFIED_ONBOARDED' || a.category === 'Resident Launch';
    });
    return sortAssetsByPipelineStep(matched);
  }, [state.marketingAssets, mode]);

  const acquisitionStageCounts = useMemo(() => {
    if (mode !== 'acquisition') return [];
    return PIPELINE_STAGES.filter((st) => ACQUISITION_STAGES.includes(st.key)).map((st) => ({
      stage: st,
      order: PIPELINE_STAGE_ORDER[st.key],
      count: scopedReadyAssets.filter((a) => getAssetPipelineMapping(a).stage === st.key).length,
    }));
  }, [scopedReadyAssets, mode]);

  const stageStepCounts = useMemo(() => {
    if (mode !== 'acquisition' || stageFilter === 'ALL') return [];
    return ALL_PIPELINE_STEPS_FLAT.filter((item) => item.stage === stageFilter).map((item) => ({
      item,
      count: scopedReadyAssets.filter((a) => getAssetPipelineMapping(a).stepId === item.stepId)
        .length,
    }));
  }, [mode, stageFilter, scopedReadyAssets]);

  const mediaGroupCounts = useMemo(() => {
    const base = scopedReadyAssets.filter((a) => {
      if (mode === 'acquisition') {
        const mapping = getAssetPipelineMapping(a);
        if (stageFilter !== 'ALL' && mapping.stage !== stageFilter) return false;
        if (stepFilter !== 'ALL' && mapping.stepId !== stepFilter) return false;
      }
      return true;
    });
    return ASSET_MEDIA_GROUPS.map((grp) => ({
      ...grp,
      count:
        grp.id === 'ALL'
          ? base.length
          : base.filter((a) => matchesAssetMediaGroup(a.assetFormat, grp.id)).length,
    }));
  }, [scopedReadyAssets, mode, stageFilter, stepFilter]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedReadyAssets.filter((a) => {
      const mapping = getAssetPipelineMapping(a);
      if (mode === 'acquisition') {
        if (stageFilter !== 'ALL' && mapping.stage !== stageFilter) return false;
        if (stepFilter !== 'ALL' && mapping.stepId !== stepFilter) return false;
      }
      if (!matchesAssetMediaGroup(a.assetFormat, mediaGroupFilter)) return false;
      if (q) {
        const hay = `${a.code} ${a.title} ${a.description} ${a.purpose} ${a.headlineEn} ${a.headlineTe} ${a.assetFormat} ${a.targetAudience} ${mapping.stepNumberLabel} ${mapping.stepTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedReadyAssets, mode, stageFilter, stepFilter, mediaGroupFilter, searchQuery]);

  const sortedBuildingsForPicker = useMemo(() => {
    const pickAsset = pushPickerAssetId
      ? state.marketingAssets.find((a) => a.id === pushPickerAssetId)
      : undefined;
    const assetStage = pickAsset ? getAssetPipelineMapping(pickAsset).stage : null;

    return [...state.buildings].sort((a, b) => {
      const oppA = getPrimaryOpportunity(state.opportunities, a.id);
      const oppB = getPrimaryOpportunity(state.opportunities, b.id);
      const scoreA =
        mode === 'adoption'
          ? oppA?.stage === 'VERIFIED_ONBOARDED'
            ? 0
            : oppA?.stage === 'DECISION_ONBOARDING'
              ? 1
              : 2
          : oppA?.disposition === 'OPEN' && oppA.stage === assetStage
            ? 0
            : oppA?.disposition === 'OPEN' && ACQUISITION_STAGES.includes(oppA.stage)
              ? 1
              : 2;
      const scoreB =
        mode === 'adoption'
          ? oppB?.stage === 'VERIFIED_ONBOARDED'
            ? 0
            : oppB?.stage === 'DECISION_ONBOARDING'
              ? 1
              : 2
          : oppB?.disposition === 'OPEN' && oppB.stage === assetStage
            ? 0
            : oppB?.disposition === 'OPEN' && ACQUISITION_STAGES.includes(oppB.stage)
              ? 1
              : 2;
      if (scoreA !== scoreB) return scoreA - scoreB;
      return a.name.localeCompare(b.name);
    });
  }, [state.buildings, state.opportunities, state.marketingAssets, pushPickerAssetId, mode]);

  const handleOpenPushPicker = (assetId: string) => {
    const asset = state.marketingAssets.find((a) => a.id === assetId);
    const assetStage = asset ? getAssetPipelineMapping(asset).stage : null;
    const preferredBuilding =
      mode === 'adoption'
        ? state.buildings.find((b) => {
            const opp = getPrimaryOpportunity(state.opportunities, b.id);
            return opp?.stage === 'VERIFIED_ONBOARDED';
          }) || state.buildings[0]
        : state.buildings.find((b) => {
            const opp = getPrimaryOpportunity(state.opportunities, b.id);
            return opp?.disposition === 'OPEN' && opp.stage === assetStage;
          }) ||
          state.buildings.find((b) => {
            const opp = getPrimaryOpportunity(state.opportunities, b.id);
            return opp?.disposition === 'OPEN' && ACQUISITION_STAGES.includes(opp.stage);
          }) ||
          state.buildings[0];

    setPushTargetBuildingId(preferredBuilding?.id || '');
    setPushPickerAssetId(assetId);
  };

  const handleCopyBilingual = (headlineTe: string, bodyTe: string, headlineEn: string, bodyEn: string, code: string) => {
    const prefixTe = personalizedBuilding
      ? `నమస్కారం! ${personalizedBuilding.name} (${personalizedBuilding.locality}, ${personalizedBuilding.estimatedFlats} ఫ్లాట్లు) కమిటీ కోసం:\n\n`
      : '';
    const prefixEn = personalizedBuilding
      ? `Built for ${personalizedBuilding.name}, ${personalizedBuilding.locality} (${personalizedBuilding.estimatedFlats} Flats):\n\n`
      : '';
    const text = `${prefixTe}${headlineTe}\n${bodyTe}\n\n${prefixEn}${headlineEn}\n${bodyEn}`;
    navigator.clipboard?.writeText(text);
    pushToast({
      type: 'success',
      title: personalizedBuilding
        ? `Copied ${code} personalized for ${personalizedBuilding.name}`
        : `Copied ${code} Telugu + English text`,
    });
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStageFilter('ALL');
    setStepFilter('ALL');
    setMediaGroupFilter('ALL');
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    stageFilter !== 'ALL' ||
    stepFilter !== 'ALL' ||
    mediaGroupFilter !== 'ALL';

  const previewAsset = previewAssetId
    ? state.marketingAssets.find((a) => a.id === previewAssetId)
    : undefined;

  return (
    <div className="space-y-4">
      {/* Header + Sub-View Switch */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">
            {mode === 'acquisition' ? 'Sales Content Kit' : 'Launch & Adoption Kit'}
          </h2>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            {mode === 'acquisition'
              ? 'Approved flyers, WhatsApp scripts, demo videos, and doubt answers for 1. Prospect through 3. Decision.'
              : 'Approved resident launch messages, join walkthrough reels, and verified lobby QR kits for 4. Onboarded buildings.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCalcOpen(true)}
            className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Calculator className="w-3.5 h-3.5 text-burgundy-700" />
            <span>Savings Calc</span>
          </button>

          <div className="grid grid-cols-2 sm:inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-1 text-xs gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('materials')}
              className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                subTab === 'materials'
                  ? 'bg-white text-burgundy-800 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>
                {mode === 'acquisition'
                  ? `Stage Kit (${scopedReadyAssets.length})`
                  : `Launch Materials (${scopedReadyAssets.length})`}
              </span>
            </button>

            {mode === 'acquisition' ? (
              <button
                type="button"
                onClick={() => setSubTab('objections')}
                className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  subTab === 'objections'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <MessageSquareWarning className="w-3.5 h-3.5" />
                <span>Doubt Answers ({OBJECTION_LIBRARY.length})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSubTab('qr_kits')}
                className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  subTab === 'qr_kits'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Building QR Kits</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sub-tab: Doubt Answers (Acquisition only) */}
      {mode === 'acquisition' && subTab === 'objections' && (
        <div className="space-y-3">
          <div className="bg-white border border-zinc-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-zinc-600">
              Verified replies for watchmen &amp; committee meetings. Copy or send the matching proof card directly.
            </div>
            <div className="inline-flex rounded border border-zinc-200 bg-zinc-50 p-0.5 text-[11px]">
              {(
                [
                  { id: 'bilingual', label: 'Telugu + English' },
                  { id: 'te', label: 'తెలుగు' },
                  { id: 'en', label: 'English' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setObjLang(opt.id)}
                  className={`px-2.5 py-1 rounded font-medium ${
                    objLang === opt.id ? 'bg-white text-burgundy-800 shadow-xs' : 'text-zinc-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {OBJECTION_LIBRARY.map((obj) => {
              const linkedAsset = obj.mappedAssetIds
                .map((id) => state.marketingAssets.find((a) => a.id === id))
                .find((a) => a && isAssetDistributionReady(a.status));

              return (
                <div
                  key={obj.id}
                  className="bg-white border border-zinc-200 rounded-lg p-4 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-zinc-900">
                      &ldquo;{obj.objection}&rdquo;
                    </div>

                    {(objLang === 'bilingual' || objLang === 'en') && (
                      <p className="text-xs text-zinc-700 leading-relaxed">{obj.answerEn}</p>
                    )}

                    {(objLang === 'bilingual' || objLang === 'te') && (
                      <p className="text-xs text-zinc-700 leading-relaxed bg-zinc-50 p-2.5 rounded border border-zinc-200/80">
                        {obj.answerTe}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(`${obj.answerTe}\n\n${obj.answerEn}`);
                        pushToast({ type: 'success', title: 'Copied Telugu + English reply' });
                      }}
                      className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy Reply</span>
                    </button>

                    {linkedAsset && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewAssetId(linkedAsset.id)}
                          className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700"
                        >
                          View {linkedAsset.code}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenPushPicker(linkedAsset.id)}
                          className="h-8 px-2.5 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1"
                        >
                          <Send className="w-3 h-3" />
                          <span>Send</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-tab: Building QR Kits (Adoption only) */}
      {mode === 'adoption' && subTab === 'qr_kits' && <QrInviteKitTab scope="adoption" />}

      {/* Sub-tab: Ready Field Materials */}
      {subTab === 'materials' && (
        <div className="space-y-3.5">
          {/* Filters */}
          <div className="bg-white border border-zinc-200 rounded-lg p-3 space-y-2.5">
            {mode === 'acquisition' && (
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setStageFilter('ALL');
                    setStepFilter('ALL');
                  }}
                  className={`h-9 sm:h-8 px-2.5 rounded-md text-xs font-medium border whitespace-nowrap transition-colors ${
                    stageFilter === 'ALL'
                      ? 'bg-burgundy-700 text-white border-burgundy-700'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  All Ready ({scopedReadyAssets.length})
                </button>
                {acquisitionStageCounts.map((s) => {
                  const active = stageFilter === s.stage.key;
                  return (
                    <button
                      key={s.stage.key}
                      type="button"
                      onClick={() => {
                        if (active) {
                          setStageFilter('ALL');
                          setStepFilter('ALL');
                        } else {
                          setStageFilter(s.stage.key);
                          setStepFilter('ALL');
                        }
                      }}
                      className={`h-9 sm:h-8 px-2.5 rounded-md text-xs font-medium border whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-burgundy-700 text-white border-burgundy-700'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      {s.order}. {s.stage.shortLabel} ({s.count})
                    </button>
                  );
                })}
              </div>
            )}

            {mode === 'acquisition' && stageFilter !== 'ALL' && stageStepCounts.length > 0 && (
              <div className="pt-1.5 border-t border-zinc-100 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStepFilter('ALL')}
                  className={`h-8 sm:h-7 px-2.5 rounded text-[11px] font-medium border transition-colors ${
                    stepFilter === 'ALL'
                      ? 'bg-burgundy-50 text-burgundy-800 border-burgundy-200'
                      : 'bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100'
                  }`}
                >
                  All Steps
                </button>
                {stageStepCounts.map(({ item, count }) => {
                  const active = stepFilter === item.stepId;
                  return (
                    <button
                      key={item.stepId}
                      type="button"
                      onClick={() => setStepFilter(active ? 'ALL' : item.stepId)}
                      className={`h-8 sm:h-7 px-2.5 rounded text-[11px] font-medium border transition-colors ${
                        active
                          ? 'bg-burgundy-50 text-burgundy-800 border-burgundy-200'
                          : 'bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100'
                      }`}
                    >
                      {item.stepNumberLabel} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Media Type Quick Filter Strip */}
            <div
              className={`${
                mode === 'acquisition' ? 'pt-2 border-t border-zinc-100' : ''
              } flex flex-wrap items-center gap-1.5`}
            >
              <span className="text-[11px] text-zinc-500 font-medium mr-1">Type:</span>
              {mediaGroupCounts.map((grp) => {
                const active = mediaGroupFilter === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setMediaGroupFilter(grp.id)}
                    className={`h-8 sm:h-7 px-2.5 rounded text-[11px] font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-burgundy-50 text-burgundy-800 border-burgundy-200'
                        : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    {grp.label} ({grp.count})
                  </button>
                );
              })}
            </div>

            {/* Search & Personalize for Apartment */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-zinc-100">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    mode === 'acquisition'
                      ? 'Search ready flyers, WhatsApp scripts, videos, codes...'
                      : 'Search resident invites, join reels, launch guides...'
                  }
                  className="w-full h-9 sm:h-8 pl-8 pr-3 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={personalizeBuildingId}
                  onChange={(e) => setPersonalizeBuildingId(e.target.value)}
                  aria-label="Personalize posters and scripts for apartment"
                  className="h-9 sm:h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white max-w-[240px]"
                >
                  <option value="">Personalize: Generic</option>
                  {state.buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      For: {b.name} ({b.estimatedFlats} Flats)
                    </option>
                  ))}
                </select>
                <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                  {filteredAssets.length} ready
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
                  >
                    <FilterX className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Ready Material Cards */}
          {filteredAssets.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-lg p-10 text-center space-y-2.5">
              <div className="text-xs font-medium text-zinc-700">
                No approved materials match your selection.
              </div>
              <button
                type="button"
                onClick={clearFilters}
                className="h-8 px-3 rounded-md border border-zinc-200 text-xs text-zinc-700 hover:bg-zinc-50"
              >
                Show All Ready Materials
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredAssets.map((asset) => {
                const mapping = getAssetPipelineMapping(asset);
                const isInternal = asset.distributionChannels?.includes('Internal Only');

                return (
                  <div
                    key={asset.id}
                    className="bg-white border border-zinc-200 rounded-lg p-3.5 flex flex-col justify-between gap-3 hover:border-zinc-300 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-semibold text-burgundy-700 shrink-0">
                            {asset.code}
                          </span>
                          <span className="text-zinc-300">·</span>
                          <span className="text-zinc-700 font-medium truncate">
                            {mapping.stepNumberLabel}
                          </span>
                        </div>
                        <span className="text-zinc-500 shrink-0">{asset.assetFormat}</span>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => setPreviewAssetId(asset.id)}
                          className="text-[13px] font-semibold text-zinc-900 hover:text-burgundy-700 text-left leading-snug"
                        >
                          {asset.title}
                        </button>
                        <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2 leading-relaxed">
                          {asset.description || asset.purpose}
                        </p>
                      </div>

                      <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pt-0.5">
                        <span>For: {asset.targetAudience}</span>
                        <span className="text-zinc-300">·</span>
                        <span>{asset.language}</span>
                        {isInternal && (
                          <>
                            <span className="text-zinc-300">·</span>
                            <span className="text-zinc-700 font-medium">Internal Prep</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {!isInternal ? (
                          <button
                            type="button"
                            onClick={() => handleOpenPushPicker(asset.id)}
                            className="h-9 sm:h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Send</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPreviewAssetId(asset.id)}
                            className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Open Guide</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            handleCopyBilingual(
                              asset.headlineTe,
                              asset.bodyTe,
                              asset.headlineEn,
                              asset.bodyEn,
                              asset.code
                            )
                          }
                          className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewAssetId(asset.id)}
                          className="w-9 h-9 sm:w-8 sm:h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 inline-flex items-center justify-center"
                          title="Preview Telugu & English copy"
                          aria-label="Preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (personalizedBuilding) {
                              downloadBrandedPosterSvg({
                                brandName: brandKit.brandName,
                                tagline: brandKit.tagline,
                                footerSignature: brandKit.footerSignature,
                                primaryHex: brandKit.colors.primaryHex,
                                deepHex: brandKit.colors.deepHex,
                                softTintHex: brandKit.colors.softTintHex,
                                inkHex: brandKit.colors.inkHex,
                                canvasHex: brandKit.colors.canvasHex,
                                displayFont: brandKit.typography.displayFont,
                                teluguFont: brandKit.typography.teluguFont,
                                stepLabel: mapping.stepNumberLabel,
                                audience: asset.targetAudience,
                                headlineEn: asset.headlineEn,
                                headlineTe: asset.headlineTe,
                                bodyEn: asset.bodyEn,
                                cta: asset.cta,
                                buildingBadge: `Built for ${personalizedBuilding.name} (${personalizedBuilding.estimatedFlats} Flats)`,
                              });
                              pushToast({
                                type: 'success',
                                title: `Downloaded ${asset.code} poster for ${personalizedBuilding.name}`,
                              });
                            } else {
                              downloadAssetBriefFile(asset);
                              pushToast({ type: 'success', title: `Downloaded ${asset.code} brief` });
                            }
                          }}
                          className="w-9 h-9 sm:w-8 sm:h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 inline-flex items-center justify-center"
                          title={personalizedBuilding ? 'Download Personalized Poster (.svg)' : 'Download Brief'}
                          aria-label={personalizedBuilding ? 'Download Personalized Poster' : 'Download Brief'}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Read-Only Rep Preview Modal */}
      {previewAsset && (
        <MarketingAssetPreviewModal
          asset={previewAsset}
          readOnly
          initialBuildingId={personalizeBuildingId}
          onClose={() => setPreviewAssetId(null)}
          onPushToLead={(assetId) => handleOpenPushPicker(assetId)}
        />
      )}

      {/* Building Picker Modal for Sending Material */}
      {pushPickerAssetId && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-900/45 sm:p-4"
          onClick={() => setPushPickerAssetId(null)}
        >
          <div
            className="bg-white border-t sm:border border-zinc-200 rounded-t-2xl sm:rounded-lg shadow-xl w-full sm:max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-9 h-1 rounded-full bg-zinc-300" />
            </div>
            <div className="px-4 sm:px-5 py-3 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">Choose Building to Send</h3>
              <button
                type="button"
                onClick={() => setPushPickerAssetId(null)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700">Building</label>
                <select
                  value={pushTargetBuildingId}
                  onChange={(e) => setPushTargetBuildingId(e.target.value)}
                  className="w-full h-10 sm:h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                >
                  {sortedBuildingsForPicker.map((b) => {
                    const opp = getPrimaryOpportunity(state.opportunities, b.id);
                    return (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.locality} · {opp ? getStageMeta(opp.stage).shortLabel : 'New'})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPushPickerAssetId(null)}
                  className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!pushTargetBuildingId}
                  onClick={() => {
                    const assetId = pushPickerAssetId;
                    const buildingId = pushTargetBuildingId;
                    setPushPickerAssetId(null);
                    setActivePushModal({ buildingId, assetId });
                  }}
                  className="h-9 sm:h-8 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium"
                >
                  Continue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dispatch Modal (CRM WhatsApp / Rep WhatsApp / Show In-Person) */}
      {activePushModal && (
        <AssetActionModal
          buildingId={activePushModal.buildingId}
          initialAssetId={activePushModal.assetId}
          initialMode="rep_whatsapp"
          onClose={() => setActivePushModal(null)}
        />
      )}

      <SocietyCalculatorModal
        open={calcOpen}
        onClose={() => setCalcOpen(false)}
        buildingId={personalizedBuilding?.id}
        initialBuildingName={personalizedBuilding?.name}
        initialFlats={personalizedBuilding?.estimatedFlats}
      />
    </div>
  );
};
