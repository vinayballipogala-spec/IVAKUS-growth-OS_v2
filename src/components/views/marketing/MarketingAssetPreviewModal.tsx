import React, { useState } from 'react';
import {
  X,
  Copy,
  Download,
  CheckCircle2,
  XCircle,
  Archive,
  Languages,
  Send,
  History,
  Edit3,
  Save,
  Sparkles,
  FileText,
  Video,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import {
  AssetFormatType,
  AssetStatus,
  MarketingAsset,
  ProductFeatureRef,
  SimplifiedStepId,
  TargetAudience,
} from '../../../types/crm';
import {
  ALL_PIPELINE_STEPS_FLAT,
  DEFAULT_BRAND_KIT,
  formatDateTime,
  getAssetPipelineMapping,
  isAssetDistributionReady,
  mapSimplifiedStepToEnablementStage,
  PIPELINE_STAGES,
} from '../../../services/crmUtils';
import { downloadBrandedPosterSvg } from '../../../services/posterExport';
import { BrandedCreativeMockup } from './BrandedCreativeMockup';

interface MarketingAssetPreviewModalProps {
  asset: MarketingAsset;
  initialEditing?: boolean;
  readOnly?: boolean;
  initialBuildingId?: string;
  onClose: () => void;
  onPushToLead: (assetId: string) => void;
}

const ASSET_STATUS_STYLES: Record<AssetStatus, string> = {
  Required: 'bg-zinc-100 text-zinc-700 border-zinc-300',
  Draft: 'bg-zinc-100 text-zinc-700 border-zinc-300',
  'AI Generated': 'bg-amber-50 text-amber-800 border-amber-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Scheduled: 'bg-blue-50 text-blue-800 border-blue-200',
  Published: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  Archived: 'bg-zinc-100 text-zinc-500 border-zinc-200',
};

const ALL_FORMATS: AssetFormatType[] = [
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

const ALL_AUDIENCES: TargetAudience[] = [
  'Watchman / Gate',
  'President',
  'Secretary',
  'Treasurer',
  'Committee',
  'All Residents',
  'Senior Citizens',
  'Internal Field Rep',
];

const ALL_FEATURES: ProductFeatureRef[] = [
  'Core Platform',
  'Money Ledger',
  'Payment Proof',
  'Notices & Voting',
  'Documents Vault',
  'Resident Chat',
  'Setup & Invite',
];

export function downloadAssetBriefFile(asset: MarketingAsset) {
  const stepMap = getAssetPipelineMapping(asset);
  const lines = [
    `IVAKUS MARKETING STUDIO — ASSET BRIEF`,
    `Code: ${asset.code} | Version: ${asset.version} | Status: ${asset.status}`,
    `Title: ${asset.title}`,
    `Pipeline Stage & Step: ${stepMap.stageNumberLabel} • ${stepMap.stepNumberLabel}`,
    `Format: ${asset.assetFormat} | Category: ${asset.category} | Audience: ${asset.targetAudience}`,
    `Language: ${asset.language} | Product Feature: ${asset.productFeature}`,
    `Distribution Channels: ${(asset.distributionChannels || []).join(', ')}`,
    `Campaign: ${asset.campaignName}`,
    ``,
    `--- PURPOSE & BRIEF ---`,
    asset.purpose,
    asset.contentBrief || '',
    ``,
    `--- ENGLISH COPY ---`,
    `Headline: ${asset.headlineEn}`,
    asset.bodyEn,
    ``,
    `--- TELUGU COPY ---`,
    `Headline: ${asset.headlineTe}`,
    asset.bodyTe,
    ``,
    `--- BACK-TRANSLATION CHECK ---`,
    asset.backTranslation,
    ``,
    `--- VISUAL DIRECTION ---`,
    asset.visualDirection || '—',
    ``,
    `--- AI / PRODUCTION PROMPT ---`,
    asset.aiGenerationPrompt || '—',
    ``,
    `--- CTA ---`,
    asset.cta,
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${asset.code}-${asset.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export const MarketingAssetPreviewModal: React.FC<MarketingAssetPreviewModalProps> = ({
  asset,
  initialEditing = false,
  readOnly = false,
  initialBuildingId = '',
  onClose,
  onPushToLead,
}) => {
  const mapping = getAssetPipelineMapping(asset);
  const {
    state,
    currentUser,
    updateMarketingAsset,
    updateMarketingAssetStatus,
    duplicateMarketingAsset,
    toggleAssetAutoPush,
    pushToast,
  } = useCrm();
  const brandKit = state.brandKit || DEFAULT_BRAND_KIT;
  const isAdminView = !readOnly && currentUser.role !== 'Field Executive';

  const [editing, setEditing] = useState(isAdminView && initialEditing);
  const [showCardMockup, setShowCardMockup] = useState(Boolean(initialBuildingId));
  const [personalizeBuildingId, setPersonalizeBuildingId] = useState(initialBuildingId);
  const [reviewNote, setReviewNote] = useState('');

  const personalizedBuilding = state.buildings.find((b) => b.id === personalizeBuildingId);
  const buildingBadge = personalizedBuilding
    ? `Built for ${personalizedBuilding.name} (${personalizedBuilding.estimatedFlats} Flats)`
    : undefined;

  // Edit form fields
  const [title, setTitle] = useState(asset.title);
  const [description, setDescription] = useState(asset.description);
  const [purpose, setPurpose] = useState(asset.purpose);
  const [salesStepId, setSalesStepId] = useState<SimplifiedStepId>(mapping.stepId);
  const [assetFormat, setAssetFormat] = useState<AssetFormatType>(asset.assetFormat);
  const [targetAudience, setTargetAudience] = useState<TargetAudience>(asset.targetAudience);
  const [language, setLanguage] = useState<MarketingAsset['language']>(asset.language);
  const [productFeature, setProductFeature] = useState<ProductFeatureRef>(asset.productFeature);
  const [headlineEn, setHeadlineEn] = useState(asset.headlineEn);
  const [headlineTe, setHeadlineTe] = useState(asset.headlineTe);
  const [bodyEn, setBodyEn] = useState(asset.bodyEn);
  const [bodyTe, setBodyTe] = useState(asset.bodyTe);
  const [backTranslation, setBackTranslation] = useState(asset.backTranslation);
  const [visualDirection, setVisualDirection] = useState(asset.visualDirection || '');
  const [aiGenerationPrompt, setAiGenerationPrompt] = useState(asset.aiGenerationPrompt || '');
  const [cta, setCta] = useState(asset.cta);

  const handleSaveEdit = () => {
    const mappedStage = mapSimplifiedStepToEnablementStage(salesStepId);
    updateMarketingAsset(asset.id, {
      title: title.trim() || asset.title,
      description: description.trim() || asset.description,
      purpose: purpose.trim() || asset.purpose,
      primaryStage: mappedStage,
      salesStepId,
      assetFormat,
      targetAudience,
      language,
      productFeature,
      headlineEn,
      headlineTe,
      bodyEn,
      bodyTe,
      backTranslation,
      visualDirection,
      aiGenerationPrompt,
      cta,
    });
    setEditing(false);
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    pushToast({ type: 'success', title: `Copied ${label}` });
  };

  const isReady = isAssetDistributionReady(asset.status);
  const isInternal = asset.distributionChannels?.includes('Internal Only');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-zinc-900/45 backdrop-blur-[1px]">
      <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-zinc-200 bg-zinc-50/80 flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-burgundy-700">
                {asset.code}
              </span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${
                  ASSET_STATUS_STYLES[asset.status]
                }`}
              >
                {asset.status}
              </span>
              <span className="font-mono text-[11px] text-zinc-500">{asset.version}</span>
              <span className="text-[11px] text-zinc-500">·</span>
              <span className="text-[11px] font-medium text-zinc-700">
                {mapping.stageNumberLabel} → {mapping.stepNumberLabel}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-zinc-900">{asset.title}</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-200/60 shrink-0"
            aria-label="Close preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Quick Action Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const prefixTe = personalizedBuilding
                    ? `నమస్కారం! ${personalizedBuilding.name} (${personalizedBuilding.locality}, ${personalizedBuilding.estimatedFlats} ఫ్లాట్లు) కమిటీ కోసం:\n\n`
                    : '';
                  const prefixEn = personalizedBuilding
                    ? `Built for ${personalizedBuilding.name}, ${personalizedBuilding.locality} (${personalizedBuilding.estimatedFlats} Flats):\n\n`
                    : '';
                  handleCopy(
                    `${prefixTe}${asset.headlineTe}\n${asset.bodyTe}\n\n${prefixEn}${asset.headlineEn}\n${asset.bodyEn}`,
                    personalizedBuilding ? `${asset.code} for ${personalizedBuilding.name}` : `${asset.code} bilingual copy`
                  );
                }}
                className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{personalizedBuilding ? 'Copy Personalized' : 'Copy Bilingual'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadAssetBriefFile(asset);
                  pushToast({ type: 'success', title: `Downloaded ${asset.code} brief` });
                }}
                className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Brief</span>
              </button>
              {isAdminView && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{editing ? 'Cancel Edit' : 'Edit Asset'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      duplicateMarketingAsset(asset.id);
                      onClose();
                    }}
                    className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Duplicate</span>
                  </button>
                </>
              )}
              {!editing && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowCardMockup((v) => !v)}
                    className={`h-8 px-2.5 rounded-md border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
                      showCardMockup
                        ? 'border-burgundy-300 bg-burgundy-50 text-burgundy-800'
                        : 'border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{showCardMockup ? 'Hide Poster' : 'Poster Preview'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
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
                        buildingBadge,
                      });
                      pushToast({
                        type: 'success',
                        title: personalizedBuilding
                          ? `Downloaded poster for ${personalizedBuilding.name}`
                          : `Downloaded ${asset.code} poster (.svg)`,
                      });
                    }}
                    className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-burgundy-700" />
                    <span>{personalizedBuilding ? 'Download Personalized Poster' : 'Poster (.svg)'}</span>
                  </button>
                </>
              )}
            </div>

            {!isInternal && isReady && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPushToLead(asset.id);
                }}
                className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Push / Show to Building</span>
              </button>
            )}
          </div>

          {/* Personalize Poster & Text for Any Apartment */}
          {!editing && (
            <div className="p-2.5 rounded-md bg-zinc-50 border border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-zinc-700">Personalize for Apartment:</span>
              <select
                value={personalizeBuildingId}
                onChange={(e) => {
                  setPersonalizeBuildingId(e.target.value);
                  if (e.target.value) setShowCardMockup(true);
                }}
                className="h-8 px-2.5 text-xs border border-zinc-200 rounded bg-white min-w-[220px]"
              >
                <option value="">Generic (No Building Name)</option>
                {state.buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.locality} · {b.estimatedFlats} Flats)
                  </option>
                ))}
              </select>
            </div>
          )}

          {editing ? (
            <div className="space-y-3 bg-zinc-50 border border-zinc-200 rounded-lg p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Sales Step
                  </label>
                  <select
                    value={salesStepId}
                    onChange={(e) => setSalesStepId(e.target.value as SimplifiedStepId)}
                    className="w-full h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
                  >
                    {PIPELINE_STAGES.map((ps) => (
                      <optgroup key={ps.key} label={ps.shortLabel}>
                        {ALL_PIPELINE_STEPS_FLAT.filter((item) => item.stage === ps.key).map(
                          (item) => (
                            <option key={item.stepId} value={item.stepId}>
                              {item.stepNumberLabel} — {item.stepTitle}
                            </option>
                          )
                        )}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Asset Format
                  </label>
                  <select
                    value={assetFormat}
                    onChange={(e) => setAssetFormat(e.target.value as AssetFormatType)}
                    className="w-full h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
                  >
                    {ALL_FORMATS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Target Audience
                  </label>
                  <select
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value as TargetAudience)}
                    className="w-full h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
                  >
                    {ALL_AUDIENCES.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as MarketingAsset['language'])}
                    className="w-full h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
                  >
                    <option value="Telugu + English">Telugu + English</option>
                    <option value="Telugu">Telugu</option>
                    <option value="English">English</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Product Feature
                  </label>
                  <select
                    value={productFeature}
                    onChange={(e) => setProductFeature(e.target.value as ProductFeatureRef)}
                    className="w-full h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
                  >
                    {ALL_FEATURES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">CTA</label>
                  <input
                    type="text"
                    value={cta}
                    onChange={(e) => setCta(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Purpose / Description
                  </label>
                  <input
                    type="text"
                    value={purpose}
                    onChange={(e) => {
                      setPurpose(e.target.value);
                      setDescription(e.target.value);
                    }}
                    className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Headline (English)
                  </label>
                  <input
                    type="text"
                    value={headlineEn}
                    onChange={(e) => setHeadlineEn(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Headline (Telugu)
                  </label>
                  <input
                    type="text"
                    value={headlineTe}
                    onChange={(e) => setHeadlineTe(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Copy (English)
                  </label>
                  <textarea
                    rows={3}
                    value={bodyEn}
                    onChange={(e) => setBodyEn(e.target.value)}
                    className="w-full p-2.5 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Copy (Telugu)
                  </label>
                  <textarea
                    rows={3}
                    value={bodyTe}
                    onChange={(e) => setBodyTe(e.target.value)}
                    className="w-full p-2.5 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Back-Translation Verification
                  </label>
                  <input
                    type="text"
                    value={backTranslation}
                    onChange={(e) => setBackTranslation(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Visual Direction
                  </label>
                  <textarea
                    rows={2}
                    value={visualDirection}
                    onChange={(e) => setVisualDirection(e.target.value)}
                    className="w-full p-2 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Gemini / Google Flow Prompt
                  </label>
                  <textarea
                    rows={2}
                    value={aiGenerationPrompt}
                    onChange={(e) => setAiGenerationPrompt(e.target.value)}
                    className="w-full p-2 text-xs border border-zinc-200 rounded bg-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="h-8 px-3 rounded border border-zinc-200 bg-white text-xs text-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="h-8 px-3.5 rounded bg-burgundy-700 text-white text-xs font-medium flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-zinc-50/70 border border-zinc-200 rounded-md p-3.5">
                <div>
                  <div className="text-[10px] uppercase text-zinc-400 font-semibold">Format</div>
                  <div className="text-zinc-900 font-medium mt-0.5">{asset.assetFormat}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-zinc-400 font-semibold">Audience</div>
                  <div className="text-zinc-900 font-medium mt-0.5">{asset.targetAudience}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-zinc-400 font-semibold">Feature</div>
                  <div className="text-zinc-900 font-medium mt-0.5">{asset.productFeature}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-zinc-400 font-semibold">Language</div>
                  <div className="text-zinc-900 font-medium mt-0.5">{asset.language}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[10px] uppercase text-zinc-400 font-semibold">
                    Purpose / When to Send
                  </div>
                  <div className="text-zinc-700 mt-0.5">{asset.purpose}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[10px] uppercase text-zinc-400 font-semibold">
                    Channels &amp; Storage Location
                  </div>
                  <div className="text-zinc-700 mt-0.5">
                    {(asset.distributionChannels || []).join(', ')} ·{' '}
                    <span className="font-mono text-[11px] text-zinc-500">{asset.fileLocation}</span>
                  </div>
                </div>
              </div>

              {showCardMockup && (
                <BrandedCreativeMockup
                  brandKit={brandKit}
                  stepLabel={mapping.stepNumberLabel}
                  format={asset.assetFormat}
                  audience={asset.targetAudience}
                  headlineEn={asset.headlineEn}
                  headlineTe={asset.headlineTe}
                  bodyEn={asset.bodyEn}
                  cta={asset.cta}
                  buildingBadge={buildingBadge}
                  showQr={
                    asset.assetFormat === 'Poster/image' ||
                    asset.assetFormat === 'QR code' ||
                    asset.assetFormat === 'PDF'
                  }
                />
              )}

              {/* Bilingual Copy */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-md border border-zinc-200 bg-white space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 uppercase">
                    <span>English Version</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(`${asset.headlineEn}\n\n${asset.bodyEn}`, 'English copy')
                      }
                      className="text-burgundy-700 flex items-center gap-1 normal-case"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-zinc-900">{asset.headlineEn}</div>
                  <div className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line">
                    {asset.bodyEn}
                  </div>
                </div>

                <div className="p-3.5 rounded-md border border-zinc-200 bg-white space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 uppercase">
                    <span>Telugu Version (తెలుగు)</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(`${asset.headlineTe}\n\n${asset.bodyTe}`, 'Telugu copy')
                      }
                      className="text-burgundy-700 flex items-center gap-1 normal-case"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-zinc-900">{asset.headlineTe}</div>
                  <div className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line">
                    {asset.bodyTe}
                  </div>
                </div>
              </div>

              {/* Back-Translation Check */}
              <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs text-zinc-700 flex items-start gap-2">
                <Languages className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-zinc-900">
                    Telugu Back-Translation Meaning Check:
                  </span>{' '}
                  {asset.backTranslation}
                </div>
              </div>

              {/* Video Chapters if Video */}
              {asset.videoChapters && asset.videoChapters.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-burgundy-700" />
                    <span>Video Storyboard Chapters ({asset.durationOrSpec})</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {asset.videoChapters.map((ch) => (
                      <div
                        key={ch.time}
                        className="p-2.5 rounded border border-zinc-200 bg-zinc-50/50 text-xs space-y-1"
                      >
                        <div className="font-mono text-[10px] text-burgundy-700 font-semibold">
                          {ch.time}
                        </div>
                        <div className="font-medium text-zinc-900">{ch.title}</div>
                        <div className="text-[11px] text-zinc-600">{ch.visualSummary}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Visual Direction & AI Generation Prompt (Admin Only) */}
              {isAdminView && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-md border border-zinc-200 bg-zinc-50/40 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">
                      Visual Direction &amp; CTA
                    </div>
                    <div className="text-zinc-700">{asset.visualDirection || 'Standard brand layout'}</div>
                    <div className="pt-1 text-burgundy-800 font-medium">CTA: {asset.cta}</div>
                  </div>
                  <div className="p-3 rounded-md border border-zinc-200 bg-zinc-50/40 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase text-zinc-500 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-burgundy-700" />
                        <span>Gemini Image / Google Flow Prompt</span>
                      </span>
                      {asset.aiGenerationPrompt && (
                        <button
                          type="button"
                          onClick={() => handleCopy(asset.aiGenerationPrompt || '', 'AI prompt')}
                          className="text-[11px] text-burgundy-700 hover:underline"
                        >
                          Copy prompt
                        </button>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-600 font-mono leading-relaxed">
                      {asset.aiGenerationPrompt || 'Not specified'}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Approval Workflow & Auto-Push Governance (Admin Only) */}
          {isAdminView && (
            <div className="p-4 rounded-lg border border-zinc-200 bg-zinc-50/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-zinc-900">
                Approval Workflow &amp; Stage Automation
              </div>
              {!isInternal && (
                <label className="inline-flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={asset.autoPushOnStageEntry}
                    onChange={(e) => toggleAssetAutoPush(asset.id, e.target.checked)}
                    className="rounded border-zinc-300 text-burgundy-700"
                  />
                  <span>Eligible for governed CRM stage auto-push</span>
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Optional review / Telugu check note..."
                className="flex-1 min-w-[200px] h-8 px-2.5 text-xs border border-zinc-200 rounded bg-white"
              />
              {asset.status !== 'Under Review' && asset.status !== 'Approved' && asset.status !== 'Published' && (
                <button
                  type="button"
                  onClick={() =>
                    updateMarketingAssetStatus(
                      asset.id,
                      'Under Review',
                      reviewNote.trim() || 'Submitted for founder & Telugu verification'
                    )
                  }
                  className="h-8 px-3 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-medium whitespace-nowrap"
                >
                  Request Approval
                </button>
              )}
              {asset.status !== 'Approved' && asset.status !== 'Published' && (
                <button
                  type="button"
                  onClick={() =>
                    updateMarketingAssetStatus(
                      asset.id,
                      'Approved',
                      reviewNote.trim() || 'Approved for field & WhatsApp distribution'
                    )
                  }
                  className="h-8 px-3 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
              )}
              {asset.status === 'Approved' && (
                <button
                  type="button"
                  onClick={() =>
                    updateMarketingAssetStatus(
                      asset.id,
                      'Published',
                      reviewNote.trim() || 'Published to active field playbook'
                    )
                  }
                  className="h-8 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Publish</span>
                </button>
              )}
              {asset.status !== 'Rejected' && asset.status !== 'Archived' && (
                <button
                  type="button"
                  onClick={() =>
                    updateMarketingAssetStatus(
                      asset.id,
                      'Rejected',
                      reviewNote.trim() || 'Needs Telugu / product accuracy revision'
                    )
                  }
                  className="h-8 px-2.5 rounded border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-medium flex items-center gap-1 whitespace-nowrap"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              )}
              {asset.status !== 'Archived' && (
                <button
                  type="button"
                  onClick={() =>
                    updateMarketingAssetStatus(
                      asset.id,
                      'Archived',
                      reviewNote.trim() || 'Archived from active rotation'
                    )
                  }
                  className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-600 text-xs font-medium flex items-center gap-1 whitespace-nowrap"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Archive</span>
                </button>
              )}
            </div>

            {/* Version & Approval History */}
            {asset.approvalHistory && asset.approvalHistory.length > 0 && (
              <div className="pt-2 border-t border-zinc-200 space-y-1.5">
                <div className="text-[11px] font-semibold text-zinc-600 flex items-center gap-1">
                  <History className="w-3 h-3" />
                  <span>Version &amp; Approval History</span>
                </div>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {asset.approvalHistory.map((h, i) => (
                    <div
                      key={`${h.timestamp}_${i}`}
                      className="text-[11px] text-zinc-600 flex flex-wrap items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded border border-zinc-200/80"
                    >
                      <span>
                        <span className="font-mono font-semibold text-zinc-800">{h.version}</span>{' '}
                        · <strong>{h.status}</strong> by {h.by}
                        {h.note ? ` — ${h.note}` : ''}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">
                        {formatDateTime(h.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
