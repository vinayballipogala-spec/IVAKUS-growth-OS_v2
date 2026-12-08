import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  Filter,
  FilterX,
  Globe,
  History,
  Library,
  MoreHorizontal,
  Palette,
  QrCode,
  Search,
  Send,
  ServerCog,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  AssetFormatType,
  AssetStatus,
  BrandTemplateDef,
  MarketingAsset,
  OpportunityStage,
  ProductFeatureRef,
  SimplifiedStepId,
  TargetAudience,
} from '../../types/crm';
import {
  ALL_PIPELINE_STEPS_FLAT,
  ASSET_MEDIA_GROUPS,
  AssetMediaGroup,
  computePendingAutoAssignments,
  getAssetPipelineMapping,
  getPipelineStepCatalogItem,
  getPrimaryOpportunity,
  getStageMeta,
  isAssetDistributionReady,
  isAssetPendingApproval,
  matchesAssetMediaGroup,
  PIPELINE_STAGE_ORDER,
  PIPELINE_STAGES,
  sortAssetsByPipelineStep,
} from '../../services/crmUtils';
import {
  downloadAssetBriefFile,
  MarketingAssetPreviewModal,
} from './marketing/MarketingAssetPreviewModal';
import { AssetGeneratorTab, QrInviteKitTab } from './marketing/MarketingGeneratorAndQr';
import {
  ApprovalQueueTab,
  AutomationRulesTab,
  CampaignsTab,
  DistributionHistoryTab,
  PerformanceAnalyticsTab,
  StagePlaybooksTab,
} from './marketing/MarketingPlaybooksAndOps';
import { MarketingBrandKitTab } from './marketing/MarketingBrandKitTab';
import {
  AdCampaignsPublishTab,
  AutomationBlueprintTab,
} from './marketing/MarketingPublishAndBlueprint';
import { MarketingDistributionTab } from './marketing/MarketingDistributionTab';
import { AssetActionModal } from '../modals/AssetActionModal';

type StudioTab =
  | 'playbook'
  | 'brand_kit'
  | 'generator'
  | 'approval'
  | 'library'
  | 'run_ads'
  | 'auto_messages'
  | 'results';

type LibrarySubView = 'materials' | 'campaigns' | 'qr_kits';
type DistributeSubView = 'channels' | 'calendar' | 'ads';
type AutoMessagesSubView = 'rules' | 'history';
type ResultsSubView = 'performance' | 'readiness' | 'blueprint';

const FORMAT_OPTIONS: AssetFormatType[] = [
  'WhatsApp text',
  'Poster/image',
  'Video',
  'Reel',
  'PDF',
  'Presentation',
  'Audio',
  'QR code',
  'Landing page',
  'Checklist',
  'Sales script',
  'Product tutorial',
  'Internal sales material',
];

const AUDIENCE_OPTIONS: TargetAudience[] = [
  'Watchman / Gate',
  'President',
  'Secretary',
  'Treasurer',
  'Committee',
  'All Residents',
  'Senior Citizens',
  'Internal Field Rep',
];

const STATUS_OPTIONS: AssetStatus[] = [
  'Approved',
  'Published',
  'Required',
  'Under Review',
  'AI Generated',
  'Draft',
  'Scheduled',
  'Rejected',
  'Archived',
];

const FEATURE_OPTIONS: ProductFeatureRef[] = [
  'Core Platform',
  'Money Ledger',
  'Payment Proof',
  'Notices & Voting',
  'Documents Vault',
  'Resident Chat',
  'Setup & Invite',
];

function getPlainStatusLabel(status: AssetStatus): { label: string; tone: string } {
  switch (status) {
    case 'Approved':
    case 'Published':
      return { label: status, tone: 'text-emerald-700' };
    case 'Under Review':
    case 'AI Generated':
      return { label: 'Needs Review', tone: 'text-amber-700' };
    case 'Required':
      return { label: 'Needs Content', tone: 'text-amber-700' };
    case 'Rejected':
      return { label: 'Rejected', tone: 'text-rose-700' };
    case 'Scheduled':
      return { label: 'Scheduled', tone: 'text-sky-700' };
    case 'Archived':
      return { label: 'Archived', tone: 'text-zinc-400' };
    default:
      return { label: 'Draft', tone: 'text-zinc-500' };
  }
}

export const MarketingStudioView: React.FC = () => {
  const {
    state,
    updateMarketingAssetStatus,
    duplicateMarketingAsset,
    marketingStudioTabOverride,
    setMarketingStudioTabOverride,
    setApprovalCentreOpen,
    pushToast,
  } = useCrm();

  const [activeTab, setActiveTab] = useState<StudioTab>('playbook');
  const [librarySubView, setLibrarySubView] = useState<LibrarySubView>('materials');
  const [distributeSubView, setDistributeSubView] = useState<DistributeSubView>('channels');
  const [autoMessagesSubView, setAutoMessagesSubView] = useState<AutoMessagesSubView>('rules');
  const [resultsSubView, setResultsSubView] = useState<ResultsSubView>('performance');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openMenuAssetId, setOpenMenuAssetId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Filter State + Search (aligned with 4 Pipeline Stages & 10 Sales Steps + Media Type)
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | OpportunityStage>('ALL');
  const [stepFilter, setStepFilter] = useState<'ALL' | SimplifiedStepId>('ALL');
  const [mediaGroupFilter, setMediaGroupFilter] = useState<AssetMediaGroup>('ALL');
  const [formatFilter, setFormatFilter] = useState<'ALL' | AssetFormatType>('ALL');
  const [audienceFilter, setAudienceFilter] = useState<'ALL' | TargetAudience>('ALL');
  const [languageFilter, setLanguageFilter] = useState<'ALL' | MarketingAsset['language']>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AssetStatus>('ALL');
  const [campaignFilter, setCampaignFilter] = useState<string>('ALL');
  const [featureFilter, setFeatureFilter] = useState<'ALL' | ProductFeatureRef>('ALL');

  // Modals & AI Prefill
  const [previewState, setPreviewState] = useState<{
    assetId: string;
    initialEditing?: boolean;
  } | null>(null);
  const [prefillForAi, setPrefillForAi] = useState<MarketingAsset | null>(null);
  const [prefillTemplate, setPrefillTemplate] = useState<BrandTemplateDef | null>(null);
  const [prefillStepId, setPrefillStepId] = useState<SimplifiedStepId | null>(null);
  const [prefillContext, setPrefillContext] = useState<string | null>(null);

  // Building selector for sending an asset from studio
  const [pushPickerAssetId, setPushPickerAssetId] = useState<string | null>(null);
  const [pushTargetBuildingId, setPushTargetBuildingId] = useState<string>('');
  const [activePushModal, setActivePushModal] = useState<{
    buildingId: string;
    assetId: string;
  } | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuAssetId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!marketingStudioTabOverride) return;
    if (marketingStudioTabOverride === 'distribution') {
      setActiveTab('run_ads');
      setDistributeSubView('channels');
    } else if (marketingStudioTabOverride === 'calendar') {
      setActiveTab('run_ads');
      setDistributeSubView('calendar');
    } else if (marketingStudioTabOverride === 'ads' || marketingStudioTabOverride === 'run_ads') {
      setActiveTab('run_ads');
      setDistributeSubView('ads');
    } else if (marketingStudioTabOverride === 'readiness') {
      setActiveTab('results');
      setResultsSubView('readiness');
    } else if (marketingStudioTabOverride === 'brief' || marketingStudioTabOverride === 'generator') {
      setActiveTab('generator');
    } else if (
      marketingStudioTabOverride === 'playbook' ||
      marketingStudioTabOverride === 'brand_kit' ||
      marketingStudioTabOverride === 'approval' ||
      marketingStudioTabOverride === 'library' ||
      marketingStudioTabOverride === 'auto_messages' ||
      marketingStudioTabOverride === 'results'
    ) {
      setActiveTab(marketingStudioTabOverride);
    }
    setMarketingStudioTabOverride(null);
  }, [marketingStudioTabOverride, setMarketingStudioTabOverride]);

  const pendingApprovalCount = useMemo(
    () => state.marketingAssets.filter((a) => isAssetPendingApproval(a.status)).length,
    [state.marketingAssets]
  );

  const uniqueCampaigns = useMemo(() => {
    return Array.from(
      new Set(state.marketingAssets.map((a) => a.campaignName).filter(Boolean))
    ).sort();
  }, [state.marketingAssets]);

  const stageCounts = useMemo(() => {
    return PIPELINE_STAGES.map((st) => {
      const stageAssets = state.marketingAssets.filter(
        (a) => a.status !== 'Archived' && getAssetPipelineMapping(a).stage === st.key
      );
      return {
        stage: st,
        order: PIPELINE_STAGE_ORDER[st.key],
        total: stageAssets.length,
        ready: stageAssets.filter((a) => isAssetDistributionReady(a.status)).length,
        required: stageAssets.filter((a) => a.status === 'Required').length,
        review: stageAssets.filter((a) => isAssetPendingApproval(a.status)).length,
      };
    });
  }, [state.marketingAssets]);

  const stageStepCounts = useMemo(() => {
    if (stageFilter === 'ALL') return [];
    return ALL_PIPELINE_STEPS_FLAT.filter((item) => item.stage === stageFilter).map((item) => {
      const count = state.marketingAssets.filter(
        (a) => a.status !== 'Archived' && getAssetPipelineMapping(a).stepId === item.stepId
      ).length;
      return { item, count };
    });
  }, [stageFilter, state.marketingAssets]);

  const pendingAutoSummary = useMemo(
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

  const mediaGroupCounts = useMemo(() => {
    const active = state.marketingAssets.filter((a) => {
      if (a.status === 'Archived') return false;
      const mapping = getAssetPipelineMapping(a);
      if (stageFilter !== 'ALL' && mapping.stage !== stageFilter) return false;
      if (stepFilter !== 'ALL' && mapping.stepId !== stepFilter) return false;
      return true;
    });
    return ASSET_MEDIA_GROUPS.map((grp) => ({
      ...grp,
      count:
        grp.id === 'ALL'
          ? active.length
          : active.filter((a) => matchesAssetMediaGroup(a.assetFormat, grp.id)).length,
    }));
  }, [state.marketingAssets, stageFilter, stepFilter]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = state.marketingAssets.filter((a) => {
      if (statusFilter === 'ALL' && a.status === 'Archived') return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      const mapping = getAssetPipelineMapping(a);
      if (stageFilter !== 'ALL' && mapping.stage !== stageFilter) return false;
      if (stepFilter !== 'ALL' && mapping.stepId !== stepFilter) return false;
      if (!matchesAssetMediaGroup(a.assetFormat, mediaGroupFilter)) return false;
      if (formatFilter !== 'ALL' && a.assetFormat !== formatFilter) return false;
      if (audienceFilter !== 'ALL' && a.targetAudience !== audienceFilter) return false;
      if (languageFilter !== 'ALL' && a.language !== languageFilter) return false;
      if (campaignFilter !== 'ALL' && a.campaignName !== campaignFilter) return false;
      if (featureFilter !== 'ALL' && a.productFeature !== featureFilter) return false;
      if (q) {
        const hay = `${a.code} ${a.title} ${a.description} ${a.purpose} ${a.headlineEn} ${a.headlineTe} ${(a.situations || []).join(' ')} ${a.campaignName} ${mapping.stepNumberLabel} ${mapping.stepTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortAssetsByPipelineStep(matched);
  }, [
    state.marketingAssets,
    searchQuery,
    stageFilter,
    stepFilter,
    mediaGroupFilter,
    formatFilter,
    audienceFilter,
    languageFilter,
    statusFilter,
    campaignFilter,
    featureFilter,
  ]);

  const secondaryFilterCount =
    (formatFilter !== 'ALL' ? 1 : 0) +
    (audienceFilter !== 'ALL' ? 1 : 0) +
    (languageFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (campaignFilter !== 'ALL' ? 1 : 0) +
    (featureFilter !== 'ALL' ? 1 : 0);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    stageFilter !== 'ALL' ||
    stepFilter !== 'ALL' ||
    mediaGroupFilter !== 'ALL' ||
    secondaryFilterCount > 0;

  const clearFilters = () => {
    setSearchQuery('');
    setStageFilter('ALL');
    setStepFilter('ALL');
    setMediaGroupFilter('ALL');
    setFormatFilter('ALL');
    setAudienceFilter('ALL');
    setLanguageFilter('ALL');
    setStatusFilter('ALL');
    setCampaignFilter('ALL');
    setFeatureFilter('ALL');
  };

  const openStepInLibrary = (
    stage: OpportunityStage,
    stepId?: SimplifiedStepId,
    mediaGroup?: AssetMediaGroup
  ) => {
    clearFilters();
    setStageFilter(stage);
    if (stepId) {
      setStepFilter(stepId);
    }
    if (mediaGroup) {
      setMediaGroupFilter(mediaGroup);
    }
    setLibrarySubView('materials');
    setActiveTab('library');
  };

  const openCampaignInLibrary = (
    campaignName: string,
    stage?: OpportunityStage,
    mediaGroup?: AssetMediaGroup
  ) => {
    clearFilters();
    setCampaignFilter(campaignName);
    if (stage) {
      setStageFilter(stage);
    }
    if (mediaGroup) {
      setMediaGroupFilter(mediaGroup);
    }
    setLibrarySubView('materials');
    setActiveTab('library');
  };

  const openDraftForStep = (
    stepId: SimplifiedStepId,
    missingAssetId?: string,
    customContextNote?: string
  ) => {
    const missing = missingAssetId
      ? state.marketingAssets.find((a) => a.id === missingAssetId) || null
      : null;
    setPrefillTemplate(null);
    setPrefillForAi(missing);
    setPrefillStepId(stepId);
    setPrefillContext(customContextNote || null);
    setActiveTab('generator');
  };

  const handleOpenPushPicker = (assetId: string) => {
    const asset = state.marketingAssets.find((a) => a.id === assetId);
    const assetMapping = asset ? getAssetPipelineMapping(asset) : null;
    const matchingBuilding =
      state.buildings.find((b) => {
        const opp = getPrimaryOpportunity(state.opportunities, b.id);
        return (
          opp?.disposition === 'OPEN' &&
          Boolean(assetMapping) &&
          opp.stage === assetMapping!.stage
        );
      }) || state.buildings[0];
    setPushTargetBuildingId(matchingBuilding?.id || '');
    setPushPickerAssetId(assetId);
  };

  const handleCopyBilingual = (asset: MarketingAsset) => {
    const text = `${asset.headlineTe}\n${asset.bodyTe}\n\n${asset.headlineEn}\n${asset.bodyEn}`;
    navigator.clipboard?.writeText(text);
    pushToast({ type: 'success', title: `Copied ${asset.code} Telugu + English text` });
  };

  const previewAsset = previewState
    ? state.marketingAssets.find((a) => a.id === previewState.assetId)
    : undefined;

  const activeStageStats =
    stageFilter === 'ALL'
      ? null
      : stageCounts.find((s) => s.stage.key === stageFilter) || null;

  const activeStepCatalog =
    stepFilter !== 'ALL' ? getPipelineStepCatalogItem(stepFilter) : null;

  const workflowTabs: {
    id: StudioTab;
    stepNum: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'playbook', stepNum: '1', label: 'Playbook', icon: BookOpen },
    { id: 'brand_kit', stepNum: '2', label: 'Brand Kit', icon: Palette },
    { id: 'generator', stepNum: '3', label: 'Create AI', icon: Sparkles },
    { id: 'approval', stepNum: '4', label: 'Review', icon: CheckSquare, badge: pendingApprovalCount },
    { id: 'library', stepNum: '5', label: 'Library', icon: Library },
    { id: 'run_ads', stepNum: '6', label: 'Distribute', icon: Globe },
    { id: 'auto_messages', stepNum: '7', label: 'Auto-Messages', icon: ShieldCheck },
    { id: 'results', stepNum: '8', label: 'Results', icon: BarChart3 },
  ];

  return (
    <div className="space-y-4">
      {/* Studio Header */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Marketing Studio — AI Marketing Factory</h2>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            Plan by sales step, lock brand rules, generate full campaign packages &amp; copy, approve, schedule, distribute across 9 channels, automate follow-ups, and track results.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setAutoMessagesSubView('rules');
              setActiveTab('auto_messages');
            }}
            className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5 text-burgundy-700" />
            <span>
              Auto-Messages ({pendingAutoSummary.readyToSend.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPrefillForAi(null);
              setPrefillTemplate(null);
              setPrefillStepId(null);
              setPrefillContext(null);
              setActiveTab('generator');
            }}
            className="h-9 sm:h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Create with AI</span>
          </button>
        </div>
      </div>

      {/* 8-Step Logical Marketing Flow Rail */}
      <div className="bg-white border border-zinc-200 rounded-lg p-1.5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1">
        {workflowTabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[44px] sm:min-h-[38px] px-2 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-burgundy-50 text-burgundy-800 border border-burgundy-200/80'
                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {item.stepNum}. {item.label}
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="font-mono tabular-nums text-[11px] font-semibold text-amber-700">
                  ({item.badge})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* STEP 1: PLAYBOOK (Step Readiness 1.1 -> 4.1, Stage Kits, Doubt Answers) */}
      {activeTab === 'playbook' && (
        <StagePlaybooksTab
          onPreviewAsset={(id) => setPreviewState({ assetId: id })}
          onOpenStepInLibrary={openStepInLibrary}
          onDraftForStep={openDraftForStep}
        />
      )}

      {/* STEP 2: BRAND KIT & TEMPLATES */}
      {activeTab === 'brand_kit' && (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-zinc-600">
              <strong className="text-zinc-900">Step 2 — Brand Standards:</strong>{' '}
              Define colors, Telugu/English fonts, product truths, and card templates once so every AI draft stays consistent.
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('generator')}
              className="h-8 px-3 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Next: 3. Create AI</span>
              <ArrowRight className="w-3.5 h-3.5 text-burgundy-700" />
            </button>
          </div>
          <MarketingBrandKitTab
            onUseTemplateInAi={(tpl) => {
              setPrefillForAi(null);
              setPrefillStepId(null);
              setPrefillContext(null);
              setPrefillTemplate(tpl);
              setActiveTab('generator');
            }}
          />
        </div>
      )}

      {/* STEP 3: CREATE WITH AI */}
      {activeTab === 'generator' && (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-zinc-600">
              <strong className="text-zinc-900">Step 3 — Draft Material:</strong>{' '}
              Generate Telugu + English copy with Gemini AI or copy a brand-grounded brief for Claude or Canva. Saved drafts move straight to Step 4 Review.
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('approval')}
              className="h-8 px-3 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Go to 4. Review</span>
              <ArrowRight className="w-3.5 h-3.5 text-burgundy-700" />
            </button>
          </div>
          <AssetGeneratorTab
            prefillAsset={prefillForAi}
            prefillTemplate={prefillTemplate}
            prefillStepId={prefillStepId}
            prefillContext={prefillContext}
            onClearPrefill={() => {
              setPrefillForAi(null);
              setPrefillTemplate(null);
              setPrefillStepId(null);
              setPrefillContext(null);
            }}
            onOpenBrandKit={() => setActiveTab('brand_kit')}
            onSavedAsset={(assetId) => {
              setActiveTab('approval');
              setPreviewState({ assetId });
            }}
          />
        </div>
      )}

      {/* STEP 4: REVIEW & APPROVAL QUEUE */}
      {activeTab === 'approval' && (
        <ApprovalQueueTab
          onPreviewAsset={(id) => setPreviewState({ assetId: id })}
          onOpenLibrary={() => {
            setLibrarySubView('materials');
            setActiveTab('library');
          }}
          onDraftForDoubt={(contextNote) => openDraftForStep('D1_FEEDBACK_DOUBTS', undefined, contextNote)}
        />
      )}

      {/* STEP 5: LIBRARY, CAMPAIGN PACKS & QR KITS */}
      {activeTab === 'library' && (
        <div className="space-y-3.5">
          {/* Top Bar inside Step 5: Purpose + Materials vs Campaign Packs vs QR Switch */}
          <div className="bg-white border border-zinc-200 rounded-lg p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-zinc-900">
                Step 5 — Field Library, Campaign Packs &amp; QR Kits
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Pick approved flyers, scripts, campaign packs, or building QR kits to send via WhatsApp.
              </p>
            </div>

            <div className="grid grid-cols-3 sm:inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-1 text-xs gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setLibrarySubView('materials')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  librarySubView === 'materials'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Library className="w-3.5 h-3.5" />
                <span>Materials</span>
              </button>
              <button
                type="button"
                onClick={() => setLibrarySubView('campaigns')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  librarySubView === 'campaigns'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Campaign Packs</span>
              </button>
              <button
                type="button"
                onClick={() => setLibrarySubView('qr_kits')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  librarySubView === 'qr_kits'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>QR Kits</span>
              </button>
            </div>
          </div>

          {librarySubView === 'qr_kits' ? (
            <QrInviteKitTab />
          ) : librarySubView === 'campaigns' ? (
            <CampaignsTab
              onPreviewAsset={(id) => setPreviewState({ assetId: id })}
              onOpenCampaignInLibrary={openCampaignInLibrary}
            />
          ) : (
            <div className="space-y-3.5">
              {/* Pipeline Stage & Sales Step Filter Strip */}
              <div className="bg-white border border-zinc-200 rounded-lg p-2.5 space-y-2.5">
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
                    All ({state.marketingAssets.filter((a) => a.status !== 'Archived').length})
                  </button>
                  {stageCounts.map((s) => {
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
                        {s.order}. {s.stage.shortLabel} ({s.total})
                      </button>
                    );
                  })}
                </div>

                {/* Sub-strip for specific Sales Steps when a Pipeline Stage is active */}
                {stageFilter !== 'ALL' && stageStepCounts.length > 0 && (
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

                {/* 1-Tap Content-Type Quick Filters (Messages, Images, Videos/Reels, PDFs, QR) */}
                <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-zinc-500 font-medium mr-1">Format:</span>
                  {mediaGroupCounts.map((grp) => {
                    const active = mediaGroupFilter === grp.id;
                    return (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => {
                          setMediaGroupFilter(grp.id);
                          setFormatFilter('ALL');
                        }}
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

                {(activeStageStats || campaignFilter !== 'ALL') && (
                  <div className="text-[11px] text-zinc-600 flex flex-wrap items-center gap-x-2 gap-y-0.5 px-0.5">
                    {activeStageStats && (
                      <>
                        <span className="font-medium text-zinc-800">
                          {activeStepCatalog
                            ? `${activeStepCatalog.stepNumberLabel} · ${activeStepCatalog.stepTitle}:`
                            : `${activeStageStats.order}. ${activeStageStats.stage.label}:`}
                        </span>
                        <span>
                          {activeStepCatalog
                            ? activeStepCatalog.stepSubtitle
                            : activeStageStats.stage.description}
                        </span>
                        <span className="text-zinc-300">·</span>
                        <span className="font-mono tabular-nums text-emerald-700">
                          {activeStageStats.ready} ready
                        </span>
                        {activeStageStats.required > 0 && (
                          <span className="font-mono tabular-nums text-amber-700">
                            · {activeStageStats.required} need content
                          </span>
                        )}
                      </>
                    )}
                    {campaignFilter !== 'ALL' && (
                      <span className="font-medium text-burgundy-800">
                        Campaign: {campaignFilter}
                      </span>
                    )}
                  </div>
                )}

                {/* Search + Collapsible Secondary Filters */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-100">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search flyers, scripts, IVK codes, steps (1.1, 2.2), Telugu or English..."
                      className="w-full h-9 sm:h-8 pl-8 pr-3 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                      {filteredAssets.length} items
                    </span>
                    <button
                      type="button"
                      onClick={() => setFiltersOpen((v) => !v)}
                      className={`h-9 sm:h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 ${
                        filtersOpen || secondaryFilterCount > 0
                          ? 'border-burgundy-300 bg-burgundy-50 text-burgundy-800'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <Filter className="w-3.5 h-3.5" />
                      <span>Filters</span>
                      {secondaryFilterCount > 0 && (
                        <span className="font-mono tabular-nums text-[11px]">
                          ({secondaryFilterCount})
                        </span>
                      )}
                    </button>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
                      >
                        <FilterX className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Reset</span>
                      </button>
                    )}
                  </div>
                </div>

                {filtersOpen && (
                  <div className="pt-2 border-t border-zinc-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    <select
                      value={formatFilter}
                      onChange={(e) => setFormatFilter(e.target.value as 'ALL' | AssetFormatType)}
                      className="h-9 sm:h-8 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                      aria-label="Filter by Format"
                    >
                      <option value="ALL">All Formats</option>
                      {FORMAT_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>

                    <select
                      value={audienceFilter}
                      onChange={(e) => setAudienceFilter(e.target.value as 'ALL' | TargetAudience)}
                      className="h-9 sm:h-8 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                      aria-label="Filter by Audience"
                    >
                      <option value="ALL">All Audiences</option>
                      {AUDIENCE_OPTIONS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>

                    <select
                      value={languageFilter}
                      onChange={(e) =>
                        setLanguageFilter(e.target.value as 'ALL' | MarketingAsset['language'])
                      }
                      className="h-9 sm:h-8 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                      aria-label="Filter by Language"
                    >
                      <option value="ALL">All Languages</option>
                      <option value="Telugu + English">Telugu + English</option>
                      <option value="Telugu">Telugu</option>
                      <option value="English">English</option>
                    </select>

                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as 'ALL' | AssetStatus)}
                      className="h-9 sm:h-8 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                      aria-label="Filter by Status"
                    >
                      <option value="ALL">All Active Statuses</option>
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <select
                      value={campaignFilter}
                      onChange={(e) => setCampaignFilter(e.target.value)}
                      className="h-9 sm:h-8 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                      aria-label="Filter by Campaign"
                    >
                      <option value="ALL">All Campaigns</option>
                      {uniqueCampaigns.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    <select
                      value={featureFilter}
                      onChange={(e) => setFeatureFilter(e.target.value as 'ALL' | ProductFeatureRef)}
                      className="h-9 sm:h-8 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                      aria-label="Filter by Feature"
                    >
                      <option value="ALL">All Features</option>
                      {FEATURE_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Asset Cards Grid */}
              {filteredAssets.length === 0 ? (
                <div className="bg-white border border-zinc-200 rounded-lg p-10 text-center space-y-2.5">
                  <div className="text-xs font-medium text-zinc-700">
                    No assets match the selected filters.
                  </div>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-8 px-3 rounded-md border border-zinc-200 text-xs text-zinc-700 hover:bg-zinc-50"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredAssets.map((asset) => {
                    const isInternal = asset.distributionChannels?.includes('Internal Only');
                    const isReady = isAssetDistributionReady(asset.status);
                    const shareCount = state.assetShares.filter((s) => s.assetId === asset.id).length;
                    const statusInfo = getPlainStatusLabel(asset.status);
                    const isMenuOpen = openMenuAssetId === asset.id;
                    const mapping = getAssetPipelineMapping(asset);

                    return (
                      <div
                        key={asset.id}
                        className="bg-white border border-zinc-200 rounded-lg p-3.5 flex flex-col justify-between gap-2.5 hover:border-zinc-300 transition-colors"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-[11px] flex items-center gap-1.5 min-w-0">
                              <span className="font-mono font-semibold text-burgundy-700 shrink-0">
                                {asset.code}
                              </span>
                              <span className="text-zinc-300">·</span>
                              <span className="text-zinc-700 font-medium truncate">
                                {mapping.stepNumberLabel}
                              </span>
                            </div>
                            <span className={`text-[11px] font-medium shrink-0 ${statusInfo.tone}`}>
                              {statusInfo.label}
                            </span>
                          </div>

                          <div>
                            <button
                              type="button"
                              onClick={() => setPreviewState({ assetId: asset.id })}
                              className="text-[13px] font-semibold text-zinc-900 hover:text-burgundy-700 text-left leading-snug"
                            >
                              {asset.title}
                            </button>
                            <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2 leading-relaxed">
                              {asset.description || asset.purpose}
                            </p>
                          </div>

                          <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pt-0.5">
                            <span className="text-zinc-700 font-medium">{asset.assetFormat}</span>
                            <span className="text-zinc-300">·</span>
                            <span>{asset.targetAudience}</span>
                            <span className="text-zinc-300">·</span>
                            <span>{asset.language}</span>
                            {isInternal && (
                              <>
                                <span className="text-zinc-300">·</span>
                                <span className="text-zinc-700">Internal</span>
                              </>
                            )}
                            <span className="text-zinc-300">·</span>
                            <span className="font-mono tabular-nums">{shareCount} sent</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-zinc-100">
                          {asset.status === 'Required' ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setPrefillTemplate(null);
                                  setPrefillStepId(null);
                                  setPrefillForAi(asset);
                                  setActiveTab('generator');
                                }}
                                className="flex-1 h-9 sm:h-8 px-2.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                              >
                                <Wand2 className="w-3.5 h-3.5" />
                                <span>Create with AI</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewState({ assetId: asset.id, initialEditing: true })
                                }
                                className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Write</span>
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5">
                                {isReady && !isInternal ? (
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
                                    onClick={() => setPreviewState({ assetId: asset.id })}
                                    className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>View</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleCopyBilingual(asset)}
                                  className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1 whitespace-nowrap"
                                  title="Copy Telugu + English text"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </button>
                              </div>

                              <div className="relative" ref={isMenuOpen ? menuRef : undefined}>
                                <button
                                  type="button"
                                  onClick={() => setOpenMenuAssetId(isMenuOpen ? null : asset.id)}
                                  className="w-9 h-9 sm:w-8 sm:h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 inline-flex items-center justify-center"
                                  aria-label="More asset actions"
                                >
                                  <MoreHorizontal className="w-4 h-4" />
                                </button>

                                {isMenuOpen && (
                                  <div className="absolute right-0 bottom-10 z-30 w-44 bg-white border border-zinc-200 rounded-lg shadow-lg py-1 text-xs">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuAssetId(null);
                                        setPreviewState({ assetId: asset.id });
                                      }}
                                      className="w-full text-left px-3 py-2 text-zinc-800 hover:bg-zinc-50 flex items-center gap-2 font-medium"
                                    >
                                      <Eye className="w-3.5 h-3.5 text-zinc-500" />
                                      <span>Preview</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuAssetId(null);
                                        setPreviewState({ assetId: asset.id, initialEditing: true });
                                      }}
                                      className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                                    >
                                      <Edit3 className="w-3.5 h-3.5 text-zinc-500" />
                                      <span>Edit Copy</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuAssetId(null);
                                        downloadAssetBriefFile(asset);
                                        pushToast({
                                          type: 'success',
                                          title: `Downloaded ${asset.code} brief`,
                                        });
                                      }}
                                      className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                                    >
                                      <Download className="w-3.5 h-3.5 text-zinc-500" />
                                      <span>Download Brief</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuAssetId(null);
                                        duplicateMarketingAsset(asset.id);
                                      }}
                                      className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                                    >
                                      <FilePlus2 className="w-3.5 h-3.5 text-zinc-500" />
                                      <span>Duplicate</span>
                                    </button>
                                    {(asset.status === 'Draft' ||
                                      asset.status === 'AI Generated' ||
                                      asset.status === 'Rejected') && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuAssetId(null);
                                          updateMarketingAssetStatus(
                                            asset.id,
                                            'Under Review',
                                            'Submitted for review'
                                          );
                                        }}
                                        className="w-full text-left px-3 py-2 text-amber-800 hover:bg-amber-50 flex items-center gap-2 border-t border-zinc-100 font-medium"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Submit for Review</span>
                                      </button>
                                    )}
                                    {asset.status !== 'Archived' && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuAssetId(null);
                                          updateMarketingAssetStatus(
                                            asset.id,
                                            'Archived',
                                            'Archived from library'
                                          );
                                        }}
                                        className="w-full text-left px-3 py-2 text-zinc-500 hover:bg-zinc-50 flex items-center gap-2 border-t border-zinc-100"
                                      >
                                        <Archive className="w-3.5 h-3.5" />
                                        <span>Archive</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 6: DISTRIBUTION CONTROL CENTRE, CALENDAR & AD QUEUE */}
      {activeTab === 'run_ads' && (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-lg p-3.5 sm:px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-zinc-900">
                Step 6 — Distribution Control Centre &amp; Campaign Calendar
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Monitor honest channel connection states, schedule campaigns on the calendar, or queue Meta / YouTube / WhatsApp ads with UTM tracking.
              </p>
            </div>

            <div className="grid grid-cols-3 sm:inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-1 text-xs gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setDistributeSubView('channels')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  distributeSubView === 'channels'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>9 Channels</span>
              </button>
              <button
                type="button"
                onClick={() => setDistributeSubView('calendar')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  distributeSubView === 'calendar'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>Calendar ({(state.calendarEntries || []).length})</span>
              </button>
              <button
                type="button"
                onClick={() => setDistributeSubView('ads')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  distributeSubView === 'ads'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>Ad Queue &amp; UTM</span>
              </button>
            </div>
          </div>

          {distributeSubView === 'ads' ? (
            <AdCampaignsPublishTab onPreviewAsset={(id) => setPreviewState({ assetId: id })} />
          ) : (
            <MarketingDistributionTab
              subView={distributeSubView === 'calendar' ? 'calendar' : 'channels'}
              onOpenApprovalCentre={() => setApprovalCentreOpen(true)}
              onJumpToAdQueue={() => setDistributeSubView('ads')}
              onJumpToCampaignBuilder={() => setActiveTab('generator')}
            />
          )}
        </div>
      )}

      {/* STEP 7: AUTO-MESSAGES (Stage WhatsApp Drip + Send Log) */}
      {activeTab === 'auto_messages' && (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-lg p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-zinc-900">
                Step 7 — Automatic WhatsApp Follow-Ups
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Automatically send approved Telugu/English messages when a building enters a CRM stage, and view every message sent.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-1 text-xs gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setAutoMessagesSubView('rules')}
                className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  autoMessagesSubView === 'rules'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Auto-Send Rules</span>
              </button>
              <button
                type="button"
                onClick={() => setAutoMessagesSubView('history')}
                className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  autoMessagesSubView === 'history'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                <span>Send Log</span>
              </button>
            </div>
          </div>

          {autoMessagesSubView === 'rules' ? (
            <AutomationRulesTab onPreviewAsset={(id) => setPreviewState({ assetId: id })} />
          ) : (
            <DistributionHistoryTab onPreviewAsset={(id) => setPreviewState({ assetId: id })} />
          )}
        </div>
      )}

      {/* STEP 8: RESULTS, INTEGRATION READINESS & KARTHIK TECH SPEC */}
      {activeTab === 'results' && (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-lg p-3.5 sm:px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-zinc-900">
                Step 8 — Results, Integration Readiness &amp; Technical Handoff
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Track how materials convert buildings across stages, verify honest system connection status, or copy the blueprint for Karthik and Claude.
              </p>
            </div>

            <div className="grid grid-cols-3 sm:inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-1 text-xs gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setResultsSubView('performance')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  resultsSubView === 'performance'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                <span>Conversion Results</span>
              </button>
              <button
                type="button"
                onClick={() => setResultsSubView('readiness')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  resultsSubView === 'readiness'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Integration Readiness</span>
              </button>
              <button
                type="button"
                onClick={() => setResultsSubView('blueprint')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  resultsSubView === 'blueprint'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <ServerCog className="w-3.5 h-3.5 shrink-0" />
                <span>Tech Spec (For Karthik)</span>
              </button>
            </div>
          </div>

          {resultsSubView === 'performance' ? (
            <PerformanceAnalyticsTab onPreviewAsset={(id) => setPreviewState({ assetId: id })} />
          ) : resultsSubView === 'readiness' ? (
            <MarketingDistributionTab
              subView="readiness"
              onOpenApprovalCentre={() => setApprovalCentreOpen(true)}
              onJumpToAdQueue={() => {
                setActiveTab('run_ads');
                setDistributeSubView('ads');
              }}
              onJumpToCampaignBuilder={() => setActiveTab('generator')}
            />
          ) : (
            <AutomationBlueprintTab />
          )}
        </div>
      )}

      {/* Preview / Edit / Approval Modal */}
      {previewAsset && (
        <MarketingAssetPreviewModal
          asset={previewAsset}
          initialEditing={previewState?.initialEditing}
          onClose={() => setPreviewState(null)}
          onPushToLead={(assetId) => handleOpenPushPicker(assetId)}
        />
      )}

      {/* Target Building Picker Modal when Sending from Studio */}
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
                  {state.buildings.map((b) => {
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

      {/* Asset Dispatch Modal */}
      {activePushModal && (
        <AssetActionModal
          buildingId={activePushModal.buildingId}
          initialAssetId={activePushModal.assetId}
          initialMode="crm_campaign"
          onClose={() => setActivePushModal(null)}
        />
      )}
    </div>
  );
};
