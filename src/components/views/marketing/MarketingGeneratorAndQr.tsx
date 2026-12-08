import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Loader2,
  Copy,
  CheckCircle2,
  QrCode,
  ShieldAlert,
  AlertTriangle,
  Wand2,
  Palette,
  ExternalLink,
  Eye,
  Download,
  Image as ImageIcon,
  Layers,
  Volume2,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';
import { CampaignPackageRecord } from '../../../types/crm';
import { useCrm } from '../../../context/CrmContext';
import {
  AssetCategory,
  AssetFormatType,
  BrandTemplateDef,
  DistributionChannel,
  MarketingAsset,
  ProductFeatureRef,
  SimplifiedStepId,
  TargetAudience,
} from '../../../types/crm';
import {
  ALL_PIPELINE_STEPS_FLAT,
  buildWorkflowPromptPackage,
  canGenerateResidentInviteQr,
  DEFAULT_BRAND_KIT,
  getAssetPipelineMapping,
  getPipelineStepCatalogItem,
  getPrimaryOpportunity,
  getStageMeta,
  mapSimplifiedStepToEnablementStage,
  PIPELINE_STAGES,
} from '../../../services/crmUtils';
import { downloadBrandedPosterSvg } from '../../../services/posterExport';
import { BrandedCreativeMockup } from './BrandedCreativeMockup';

interface GeneratedDraft {
  assetName: string;
  contentBrief: string;
  headlineEn: string;
  headlineTe: string;
  bodyEn: string;
  bodyTe: string;
  backTranslation: string;
  visualDirection: string;
  generationPrompt: string;
  suggestedCta: string;
}

interface GeneratedHookItem {
  angleName: string;
  headlineEn: string;
  headlineTe: string;
  bodyEn: string;
  bodyTe: string;
  suggestedCta: string;
}

interface AssetGeneratorTabProps {
  prefillAsset?: MarketingAsset | null;
  prefillTemplate?: BrandTemplateDef | null;
  prefillStepId?: SimplifiedStepId | null;
  prefillContext?: string | null;
  onClearPrefill: () => void;
  onOpenBrandKit: () => void;
  onSavedAsset: (assetId: string) => void;
}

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

const FEATURE_OPTIONS: ProductFeatureRef[] = [
  'Core Platform',
  'Money Ledger',
  'Payment Proof',
  'Notices & Voting',
  'Documents Vault',
  'Resident Chat',
  'Setup & Invite',
];

const CHANNEL_OPTIONS: DistributionChannel[] = [
  'Rep WhatsApp',
  'CRM WhatsApp Campaign',
  'In-Person Showcase',
  'Print / Lobby QR',
  'Email / PDF',
  'Internal Only',
];

function downloadBase64Wav(audioBase64: string, mimeType: string, filename: string) {
  const binary = atob(audioBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const AssetGeneratorTab: React.FC<AssetGeneratorTabProps> = ({
  prefillAsset,
  prefillTemplate,
  prefillStepId,
  prefillContext,
  onClearPrefill,
  onOpenBrandKit,
  onSavedAsset,
}) => {
  const {
    state,
    createMarketingAsset,
    updateMarketingAsset,
    saveCampaignPackage,
    importCampaignScheduleToCalendar,
    queueApprovalItem,
    pushToast,
  } = useCrm();
  const brandKit = state.brandKit || DEFAULT_BRAND_KIT;

  const [generationMode, setGenerationMode] = useState<'single' | 'hooks' | 'package'>('single');
  const [stepId, setStepId] = useState<SimplifiedStepId>(prefillStepId || 'P1_BUILDING_GATE');
  const [audience, setAudience] = useState<TargetAudience>('Secretary');
  const [format, setFormat] = useState<AssetFormatType>('Poster/image');
  const [objective, setObjective] = useState<string>('Explain Ivakus and convert to demo');
  const [language, setLanguage] = useState<MarketingAsset['language']>('Telugu + English');
  const [productFeature, setProductFeature] = useState<ProductFeatureRef>('Core Platform');
  const [channel, setChannel] = useState<DistributionChannel>('Rep WhatsApp');
  const [campaignName, setCampaignName] = useState('Tirupati Stage Expansion');
  const [customContext, setCustomContext] = useState(prefillContext || '');
  const [packageBrief, setPackageBrief] = useState(
    'Create a campaign to acquire apartment associations in Tirupati.'
  );
  const [packageLocalities, setPackageLocalities] = useState<string[]>([
    'Tiruchanur',
    'MR Palli',
    'Balaji Colony',
  ]);
  const [generatedPackage, setGeneratedPackage] = useState<Omit<
    CampaignPackageRecord,
    'id' | 'createdAt' | 'status'
  > | null>(null);
  const [packageSaved, setPackageSaved] = useState(false);
  const [showVisualMockup, setShowVisualMockup] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draft, setDraft] = useState<GeneratedDraft | null>(null);
  const [hooks, setHooks] = useState<GeneratedHookItem[]>([]);

  // Telugu TTS Audio state
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsAudio, setTtsAudio] = useState<{ base64: string; mimeType: string } | null>(null);

  const activeStepItem = useMemo(() => getPipelineStepCatalogItem(stepId), [stepId]);

  useEffect(() => {
    if (prefillStepId && !prefillAsset && !prefillTemplate) {
      setStepId(prefillStepId);
    }
  }, [prefillStepId, prefillAsset, prefillTemplate]);

  useEffect(() => {
    if (prefillContext && !prefillAsset && !prefillTemplate) {
      setCustomContext(prefillContext);
      setObjective('Address recurring Tirupati committee objection clearly in Telugu & English');
    }
  }, [prefillContext, prefillAsset, prefillTemplate]);

  useEffect(() => {
    if (!prefillAsset) return;
    const mapping = getAssetPipelineMapping(prefillAsset);
    setStepId(mapping.stepId);
    setAudience(prefillAsset.targetAudience);
    setFormat(prefillAsset.assetFormat);
    setObjective(prefillAsset.purpose);
    setLanguage(prefillAsset.language);
    setProductFeature(prefillAsset.productFeature);
    setChannel(prefillAsset.distributionChannels?.[0] || 'Rep WhatsApp');
    setCampaignName(prefillAsset.campaignName);
    setCustomContext(prefillAsset.contentBrief || '');
    setDraft(null);
    setErrorMsg(null);
  }, [prefillAsset]);

  useEffect(() => {
    if (!prefillTemplate) return;
    setStepId(prefillTemplate.salesStepId);
    setAudience(prefillTemplate.audience);
    setFormat(prefillTemplate.format);
    setObjective(prefillTemplate.description);
    setProductFeature(prefillTemplate.productFeature);
    setChannel(prefillTemplate.channel);
    setCustomContext(`Use template "${prefillTemplate.name}": ${prefillTemplate.visualGuidelines}`);
    setDraft({
      assetName: prefillTemplate.name,
      contentBrief: prefillTemplate.description,
      headlineEn: prefillTemplate.sampleHeadlineEn,
      headlineTe: prefillTemplate.sampleHeadlineTe,
      bodyEn: prefillTemplate.sampleBodyEn,
      bodyTe: `${prefillTemplate.sampleHeadlineTe}\n\n${prefillTemplate.sampleBodyEn}`,
      backTranslation: prefillTemplate.sampleHeadlineEn,
      visualDirection: prefillTemplate.visualGuidelines,
      generationPrompt: buildWorkflowPromptPackage({
        brandKit,
        stepItem: getPipelineStepCatalogItem(prefillTemplate.salesStepId),
        audience: prefillTemplate.audience,
        format: prefillTemplate.format,
        productFeature: prefillTemplate.productFeature,
        language: 'Telugu + English',
        objective: prefillTemplate.description,
      }),
      suggestedCta: prefillTemplate.sampleCta,
    });
    setErrorMsg(null);
  }, [prefillTemplate, brandKit]);

  const workflowPromptText = useMemo(
    () =>
      buildWorkflowPromptPackage({
        brandKit,
        stepItem: activeStepItem,
        audience,
        format,
        productFeature,
        language,
        objective,
        customContext,
      }),
    [brandKit, activeStepItem, audience, format, productFeature, language, objective, customContext]
  );

  const handleCopyWorkflowPrompt = () => {
    navigator.clipboard?.writeText(workflowPromptText);
    pushToast({
      type: 'success',
      title: 'Brand-grounded prompt copied',
      detail: 'Paste into Claude, Canva, or Google Flow to stay 100% consistent with Ivakus.',
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setTtsAudio(null);
    setPackageSaved(false);
    try {
      if (generationMode === 'package') {
        const resp = await fetch('/api/gemini/campaign-package', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            brief: packageBrief,
            objective,
            localities: packageLocalities,
            audience,
            language,
            brandKit: {
              brandName: brandKit.brandName,
              tagline: brandKit.tagline,
              colors: brandKit.colors,
              voiceTone: brandKit.voiceTone,
            },
          }),
        });
        const json = await resp.json();
        if (!resp.ok) {
          setErrorMsg(json?.error || `Package generation failed (HTTP ${resp.status})`);
        } else if (json?.packageData) {
          setGeneratedPackage({
            packageName: json.packageData.packageName || campaignName,
            brief: packageBrief,
            localities: packageLocalities,
            strategy: json.packageData.strategy || '',
            targetAudience: json.packageData.targetAudience || audience,
            keyMessaging: json.packageData.keyMessaging || [],
            creativeConcepts: json.packageData.creativeConcepts || [],
            englishHeadline: json.packageData.englishHeadline || '',
            englishBody: json.packageData.englishBody || '',
            englishCta: json.packageData.englishCta || '',
            teluguHeadline: json.packageData.teluguHeadline || '',
            teluguBody: json.packageData.teluguBody || '',
            teluguBackTranslation: json.packageData.teluguBackTranslation || '',
            teluguCta: json.packageData.teluguCta || '',
            posterRequirements: json.packageData.posterRequirements || '',
            videoScript: json.packageData.videoScript || '',
            whatsappCommunication: json.packageData.whatsappCommunication || '',
            landingPageCopy: json.packageData.landingPageCopy || '',
            distributionSchedule: json.packageData.distributionSchedule || [],
            successMetrics: json.packageData.successMetrics || [],
            brandConsistencyCheck: json.packageData.brandConsistencyCheck || '',
          });
          pushToast({
            type: 'success',
            title: 'Complete AI Campaign Package ready',
            detail: 'Review all 11 deliverables, then save to Calendar & Approval Centre.',
          });
        }
        return;
      }

      const endpoint =
        generationMode === 'hooks'
          ? '/api/gemini/generate-hooks'
          : '/api/gemini/generate-asset';

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage: activeStepItem.stageLabel,
          salesStep: `${activeStepItem.stepNumberLabel} — ${activeStepItem.stepTitle}`,
          audience,
          format,
          objective,
          language,
          productFeature,
          distributionChannel: channel,
          existingTitle: prefillAsset?.title || prefillTemplate?.name,
          customContext,
          brandKit: {
            brandName: brandKit.brandName,
            tagline: brandKit.tagline,
            colors: brandKit.colors,
            typography: brandKit.typography,
            voiceTone: brandKit.voiceTone,
            footerSignature: brandKit.footerSignature,
            verifiedPromises: brandKit.verifiedPromises,
            forbiddenClaims: brandKit.forbiddenClaims,
          },
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setErrorMsg(json?.error || `Generation failed (HTTP ${resp.status})`);
      } else if (generationMode === 'hooks' && Array.isArray(json?.hooks)) {
        setHooks(json.hooks);
        pushToast({
          type: 'success',
          title: `${json.hooks.length} distinct ad hooks generated`,
          detail: 'Load any hook into the editor or send straight to Review.',
        });
      } else if (json?.asset) {
        setDraft(json.asset);
        pushToast({
          type: 'success',
          title: 'Gemini AI draft ready',
          detail: 'Review Telugu accuracy and brand preview before saving.',
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Network error calling Gemini generator.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveFullPackageWorkflow = () => {
    if (!generatedPackage || packageSaved) return;
    const saved = saveCampaignPackage({
      ...generatedPackage,
      status: 'Pending Approval',
    });
    const addedCal = importCampaignScheduleToCalendar(saved);
    queueApprovalItem({
      itemType: 'CAMPAIGN_LAUNCH',
      title: saved.packageName,
      summary: `${saved.strategy} (${saved.localities.join(', ')})`,
      channel: 'Multi-Channel (Meta, WhatsApp, Offline)',
      proposedBy: 'AI Marketing Factory',
      impactSummary: `Full 11-deliverable Tirupati campaign + ${addedCal} calendar slots prepared`,
      previewEn: `${saved.englishHeadline}\n${saved.englishBody}\n\nWhatsApp: ${saved.whatsappCommunication}`,
      previewTe: `${saved.teluguHeadline}\n${saved.teluguBody}`,
      targetLocalities: saved.localities,
    });
    setPackageSaved(true);
  };

  const handleLoadHookToDraft = (hook: GeneratedHookItem) => {
    setDraft({
      assetName: `${hook.angleName} — ${activeStepItem.stepNumberLabel}`,
      contentBrief: `Hook angle (${hook.angleName}) for ${audience} at ${activeStepItem.stepNumberLabel} ${activeStepItem.stepTitle}`,
      headlineEn: hook.headlineEn,
      headlineTe: hook.headlineTe,
      bodyEn: hook.bodyEn,
      bodyTe: hook.bodyTe,
      backTranslation: `${hook.headlineEn} — ${hook.bodyEn}`,
      visualDirection: `Use ${brandKit.brandName} palette (${brandKit.colors.primaryHex}) with clean single-message focus on "${hook.angleName}".`,
      generationPrompt: workflowPromptText,
      suggestedCta: hook.suggestedCta,
    });
    setGenerationMode('single');
    setTtsAudio(null);
  };

  const handleSaveHookToReview = (hook: GeneratedHookItem) => {
    const mappedEnablementStage = mapSimplifiedStepToEnablementStage(stepId);
    const created = createMarketingAsset({
      title: `${hook.angleName} (${activeStepItem.stepNumberLabel})`,
      description: `Hook angle to beat local ad fatigue for ${audience}: ${hook.angleName}`,
      contentBrief: `Beat local ad fatigue — ${hook.angleName}`,
      assetFormat: format,
      mediaFormat:
        format === 'Video' || format === 'Reel' || format === 'Product tutorial'
          ? 'Video Explainer'
          : format === 'Poster/image' || format === 'QR code' || format === 'PDF'
            ? 'Creative Poster'
            : 'WhatsApp Message',
      category: inferCategory(),
      objective:
        activeStepItem.stage === 'VERIFIED_ONBOARDED' || stepId === 'D3_LIVE_SETUP'
          ? 'Onboarding Education'
          : 'Acquisition',
      purpose: objective,
      targetAudience: audience,
      language,
      primaryStage: mappedEnablementStage,
      salesStepId: stepId,
      targetStages: [mappedEnablementStage],
      productFeature,
      distributionChannels: [channel],
      visualDirection: `Brand Kit card highlighting ${hook.angleName}`,
      aiGenerationPrompt: workflowPromptText,
      cta: hook.suggestedCta,
      headlineEn: hook.headlineEn,
      headlineTe: hook.headlineTe,
      bodyEn: hook.bodyEn,
      bodyTe: hook.bodyTe,
      backTranslation: hook.headlineEn,
      campaignName: campaignName.trim() || 'Tirupati Multi-Hook Rotation',
      status: 'Under Review',
    });
    pushToast({
      type: 'success',
      title: `Saved ${created.code} (${hook.angleName}) to Step 4 Review`,
    });
  };

  const handleGenerateTeluguVoice = async () => {
    if (!draft) return;
    setTtsLoading(true);
    try {
      const script = `${draft.headlineTe}. ${draft.bodyTe}`;
      const resp = await fetch('/api/gemini/voice-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: script,
          style: 'Speak warmly, clearly, and respectfully in conversational Andhra Pradesh Telugu suitable for a Tirupati apartment committee WhatsApp voice note.',
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        pushToast({
          type: 'error',
          title: 'Voice generation failed',
          detail: json?.error || `HTTP ${resp.status}`,
        });
      } else if (json?.audioBase64) {
        setTtsAudio({ base64: json.audioBase64, mimeType: json.mimeType || 'audio/wav' });
        pushToast({
          type: 'success',
          title: '20-second Telugu voice note ready',
          detail: 'Play preview below or download .wav to share on WhatsApp.',
        });
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Voice generation failed',
        detail: err instanceof Error ? err.message : 'Network error',
      });
    } finally {
      setTtsLoading(false);
    }
  };

  const inferCategory = (): AssetCategory => {
    if (prefillAsset) return prefillAsset.category;
    switch (stepId) {
      case 'P1_BUILDING_GATE':
      case 'P2_COMMITTEE_CONTACT':
        return 'Introduction';
      case 'P3_OUTREACH_REPLY':
        return 'Follow-up';
      case 'C1_PAIN_AND_PITCH':
        return 'Role Pitch';
      case 'C2_DEMO':
        return 'Product Walkthrough';
      case 'C3_INTEREST':
        return 'Follow-up';
      case 'D1_FEEDBACK_DOUBTS':
        return 'Objection Handling';
      case 'D2_APPROVAL':
      case 'D3_LIVE_SETUP':
        return 'Setup & Verification';
      case 'V1_VERIFIED_ONBOARDED':
        return 'Resident Launch';
    }
  };

  const handleSaveDraft = (targetStatus: 'AI Generated' | 'Under Review') => {
    if (!draft) return;
    const mappedEnablementStage = mapSimplifiedStepToEnablementStage(stepId);

    if (prefillAsset) {
      updateMarketingAsset(prefillAsset.id, {
        title: draft.assetName || prefillAsset.title,
        description: draft.contentBrief,
        contentBrief: draft.contentBrief,
        headlineEn: draft.headlineEn,
        headlineTe: draft.headlineTe,
        bodyEn: draft.bodyEn,
        bodyTe: draft.bodyTe,
        backTranslation: draft.backTranslation,
        visualDirection: draft.visualDirection,
        aiGenerationPrompt: draft.generationPrompt,
        cta: draft.suggestedCta,
        primaryStage: mappedEnablementStage,
        salesStepId: stepId,
        targetAudience: audience,
        assetFormat: format,
        language,
        productFeature,
        distributionChannels: [channel],
        status: targetStatus,
      });
      pushToast({
        type: 'success',
        title: `${prefillAsset.code} updated (${targetStatus})`,
        detail: 'Requires human Telugu verification before Approval.',
      });
      const id = prefillAsset.id;
      onClearPrefill();
      onSavedAsset(id);
    } else {
      const created = createMarketingAsset({
        title: draft.assetName,
        description: draft.contentBrief,
        contentBrief: draft.contentBrief,
        assetFormat: format,
        mediaFormat:
          format === 'Video' || format === 'Reel' || format === 'Product tutorial'
            ? 'Video Explainer'
            : format === 'Poster/image' || format === 'QR code' || format === 'PDF'
              ? 'Creative Poster'
              : 'WhatsApp Message',
        category: inferCategory(),
        objective:
          activeStepItem.stage === 'VERIFIED_ONBOARDED' || stepId === 'D3_LIVE_SETUP'
            ? 'Onboarding Education'
            : 'Acquisition',
        purpose: objective,
        targetAudience: audience,
        language,
        primaryStage: mappedEnablementStage,
        salesStepId: stepId,
        templateId: prefillTemplate?.id,
        targetStages: [mappedEnablementStage],
        productFeature,
        distributionChannels: [channel],
        visualDirection: draft.visualDirection,
        aiGenerationPrompt: draft.generationPrompt,
        cta: draft.suggestedCta,
        headlineEn: draft.headlineEn,
        headlineTe: draft.headlineTe,
        bodyEn: draft.bodyEn,
        bodyTe: draft.bodyTe,
        backTranslation: draft.backTranslation,
        campaignName: campaignName.trim() || 'Tirupati AI Enablement',
        status: targetStatus,
      });
      onClearPrefill();
      onSavedAsset(created.id);
    }
    setDraft(null);
  };

  return (
    <div className="space-y-4">
      {(prefillAsset || prefillTemplate) && (
        <div className="p-3 rounded-lg bg-burgundy-50/70 border border-burgundy-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            {prefillAsset ? (
              <>
                <span className="font-mono font-semibold text-burgundy-800">{prefillAsset.code}</span>{' '}
                · Creating content for: <strong>{prefillAsset.title}</strong>
              </>
            ) : (
              <>
                <span className="font-semibold text-burgundy-800">Brand Template:</span>{' '}
                <strong>{prefillTemplate?.name}</strong> (pre-loaded into draft — edit or regenerate with Gemini)
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onClearPrefill();
              setDraft(null);
            }}
            className="text-burgundy-700 hover:underline font-medium"
          >
            Start Fresh
          </button>
        </div>
      )}

      {/* 2-Gate AI Production Flow Strip */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-md border border-burgundy-200 bg-burgundy-50/40 space-y-0.5">
          <div className="font-mono text-[10px] font-semibold uppercase text-burgundy-800">
            Gate 1 · Live Now (Gemini Copy)
          </div>
          <div className="font-semibold text-zinc-900">1. Draft Script &amp; Bilingual Copy</div>
          <div className="text-[11px] text-zinc-600">
            Generate Telugu + English copy, back-translation check, and CTA grounded in Brand Kit truths.
          </div>
        </div>
        <div className="p-2.5 rounded-md border border-zinc-200 bg-zinc-50/70 space-y-0.5">
          <div className="font-mono text-[10px] font-semibold uppercase text-zinc-700">
            Gate 2 · Poster Export + API Contract
          </div>
          <div className="font-semibold text-zinc-900">2. Render Branded Visual / Video</div>
          <div className="text-[11px] text-zinc-600">
            Export Branded SVG Poster now, or trigger Karthik’s worker (<span className="font-mono">POST /api/production/render-creative</span>) for Gemini Image/Veo.
          </div>
        </div>
        <div className="p-2.5 rounded-md border border-zinc-200 bg-zinc-50/70 space-y-0.5">
          <div className="font-mono text-[10px] font-semibold uppercase text-emerald-800">
            Final Sign-Off · Step 4 → Step 6
          </div>
          <div className="font-semibold text-zinc-900">3. Approve &amp; Push to Ads / Reps</div>
          <div className="text-[11px] text-zinc-600">
            Once approved in Step 4, creatives unlock in Step 5 Library, Rep Field Kits, and Step 6 Meta/YouTube Ads.
          </div>
        </div>
      </div>

      {/* Active Brand Kit Connection Strip */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1 shrink-0">
            <span
              className="w-3.5 h-3.5 rounded-sm border border-zinc-300"
              style={{ backgroundColor: brandKit.colors.primaryHex }}
            />
            <span
              className="w-3.5 h-3.5 rounded-sm border border-zinc-300"
              style={{ backgroundColor: brandKit.colors.deepHex }}
            />
          </div>
          <span className="font-semibold text-zinc-900">Brand Kit Active:</span>
          <span className="text-zinc-600 truncate">
            {brandKit.brandName} · {brandKit.typography.displayFont} + {brandKit.typography.teluguFont} ·{' '}
            {brandKit.verifiedPromises.length} truths enforced
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenBrandKit}
            className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5"
          >
            <Palette className="w-3.5 h-3.5 text-burgundy-700" />
            <span>Edit Brand Kit</span>
          </button>
          <button
            type="button"
            onClick={handleCopyWorkflowPrompt}
            className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-zinc-600" />
            <span>Copy Prompt for Claude / Canva</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Brief Builder */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 space-y-3.5"
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-burgundy-700" />
                <span>Create with AI (Gemini Connected)</span>
              </h3>
            </div>

            <div className="grid grid-cols-3 rounded-md border border-zinc-200 bg-zinc-50 p-1 text-xs gap-1">
              <button
                type="button"
                onClick={() => setGenerationMode('single')}
                className={`h-8 px-2 rounded font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                  generationMode === 'single'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Single Asset</span>
              </button>
              <button
                type="button"
                onClick={() => setGenerationMode('hooks')}
                className={`h-8 px-2 rounded font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                  generationMode === 'hooks'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">5 Ad Hooks</span>
              </button>
              <button
                type="button"
                onClick={() => setGenerationMode('package')}
                className={`h-8 px-2 rounded font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                  generationMode === 'package'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Full Package</span>
              </button>
            </div>

            <p className="text-xs text-zinc-500 leading-relaxed">
              {generationMode === 'package'
                ? 'AI Marketing Factory builds an entire multi-channel campaign package (strategy, Telugu + English copy, poster spec, video script, WhatsApp message, landing copy & calendar).'
                : generationMode === 'hooks'
                  ? 'Creates 5 distinct angles from one brief (UPI clutter, handover relief, senior ease, free forever, official notices) to rotate across Tirupati areas.'
                  : 'Built-in Gemini AI drafts bilingual Telugu & English copy using your active Brand Kit rules. You can also generate a 20s Telugu voice note.'}
            </p>
          </div>

          {generationMode === 'package' && (
            <div className="space-y-3 pt-1 border-t border-zinc-100">
              <div>
                <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                  Campaign Brief / Prompt
                </label>
                <textarea
                  rows={3}
                  value={packageBrief}
                  onChange={(e) => setPackageBrief(e.target.value)}
                  placeholder="e.g. Create a campaign to acquire apartment associations in Tirupati."
                  className="w-full p-2.5 text-xs border border-zinc-200 rounded-md leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                  Target Tirupati Localities
                </label>
                <input
                  type="text"
                  value={packageLocalities.join(', ')}
                  onChange={(e) =>
                    setPackageLocalities(
                      e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    )
                  }
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-zinc-700 mb-1">
              Pipeline Stage &amp; Sales Step
            </label>
            <select
              value={stepId}
              onChange={(e) => setStepId(e.target.value as SimplifiedStepId)}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              {PIPELINE_STAGES.map((ps) => (
                <optgroup key={ps.key} label={`${ALL_PIPELINE_STEPS_FLAT.find((x) => x.stage === ps.key)?.stageOrder}. ${ps.shortLabel} (${ps.label})`}>
                  {ALL_PIPELINE_STEPS_FLAT.filter((item) => item.stage === ps.key).map((item) => (
                    <option key={item.stepId} value={item.stepId}>
                      {item.stepNumberLabel} — {item.stepTitle}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                Audience
              </label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as TargetAudience)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {AUDIENCE_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                Format
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as AssetFormatType)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {FORMAT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as MarketingAsset['language'])}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                <option value="Telugu + English">Telugu + English</option>
                <option value="Telugu">Telugu</option>
                <option value="English">English</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                Product Feature
              </label>
              <select
                value={productFeature}
                onChange={(e) => setProductFeature(e.target.value as ProductFeatureRef)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {FEATURE_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                Where to Send
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as DistributionChannel)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {CHANNEL_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                Campaign Name
              </label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-700 mb-1">
              Goal
            </label>
            <input
              type="text"
              required
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="e.g. Convince Treasurer to attend 10-min Money Ledger demo"
              className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-700 mb-1">
              Extra Field / Objection Context
            </label>
            <input
              type="text"
              value={customContext}
              onChange={(e) => setCustomContext(e.target.value)}
              placeholder="Optional note (e.g. Elderly owners, KT Road buildings)"
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>{errorMsg}</div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 h-9 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-60 text-white text-xs font-medium flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>
                    {generationMode === 'package'
                      ? 'Building Full Campaign Package...'
                      : generationMode === 'hooks'
                        ? 'Generating 5 Hooks...'
                        : 'Generating with Gemini AI...'}
                  </span>
                </>
              ) : (
                <>
                  {generationMode === 'package' ? (
                    <Briefcase className="w-3.5 h-3.5" />
                  ) : generationMode === 'hooks' ? (
                    <Layers className="w-3.5 h-3.5" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {generationMode === 'package'
                      ? 'Generate Complete Campaign Package'
                      : generationMode === 'hooks'
                        ? 'Generate 5 Ad Hooks with Gemini'
                        : 'Generate Draft with Gemini'}
                  </span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleCopyWorkflowPrompt}
              className="h-9 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              title="Copy full Brand Kit + Stage Brief for Claude or other tools"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy AI Prompt</span>
            </button>
          </div>
        </form>

        {/* Right: Full Package OR 5 Ad Hooks OR Structured Generated Output */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-lg p-4 sm:p-5">
          {generationMode === 'package' ? (
            !generatedPackage ? (
              <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-4 space-y-2 text-zinc-500">
                <Briefcase className="w-6 h-6 text-zinc-300" />
                <div className="text-xs font-medium text-zinc-700">
                  End-to-End Campaign Package Factory
                </div>
                <p className="text-xs text-zinc-400 max-w-md">
                  Generates Strategy, Target Audience, Key Messaging, Creative Concepts, Telugu &amp; English Copy, Poster Brief, Video Script, WhatsApp Outreach, Landing-Page Copy, Distribution Schedule, and Brand Check in one run.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[680px] overflow-y-auto pr-1 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-zinc-200">
                  <div>
                    <div className="text-[11px] font-mono text-burgundy-700">
                      11-Deliverable Campaign Package · {generatedPackage.localities.join(', ')}
                    </div>
                    <h4 className="text-sm font-semibold text-zinc-900">
                      {generatedPackage.packageName}
                    </h4>
                  </div>
                  <button
                    type="button"
                    disabled={packageSaved}
                    onClick={handleSaveFullPackageWorkflow}
                    className={`h-8 px-3 rounded text-xs font-medium inline-flex items-center gap-1.5 ${
                      packageSaved
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-burgundy-700 hover:bg-burgundy-800 text-white'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      {packageSaved
                        ? 'Saved to Calendar & Approval Centre'
                        : 'Save, Queue Calendar & Send to Approval'}
                    </span>
                  </button>
                </div>

                <div className="p-3 rounded-md bg-emerald-50/70 border border-emerald-200 text-emerald-900">
                  <strong>Brand Consistency Check:</strong> {generatedPackage.brandConsistencyCheck}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded border border-zinc-200 bg-zinc-50/60 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">Strategy</div>
                    <p className="text-zinc-800 leading-relaxed">{generatedPackage.strategy}</p>
                  </div>
                  <div className="p-3 rounded border border-zinc-200 bg-zinc-50/60 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">Target Audience</div>
                    <p className="text-zinc-800 leading-relaxed">{generatedPackage.targetAudience}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded border border-zinc-200 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">Key Messaging</div>
                    <ul className="space-y-1 text-zinc-700 list-disc pl-4">
                      {generatedPackage.keyMessaging.map((m, i) => <li key={i}>{m}</li>)}
                    </ul>
                  </div>
                  <div className="p-3 rounded border border-zinc-200 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">Creative Concepts</div>
                    <ul className="space-y-1 text-zinc-700 list-disc pl-4">
                      {generatedPackage.creativeConcepts.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded border border-zinc-200 bg-white space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">English Copy</div>
                    <div className="font-semibold text-zinc-900">{generatedPackage.englishHeadline}</div>
                    <div className="text-zinc-700 whitespace-pre-line">{generatedPackage.englishBody}</div>
                    <div className="text-[11px] font-medium text-burgundy-700">CTA: {generatedPackage.englishCta}</div>
                  </div>
                  <div className="p-3 rounded border border-zinc-200 bg-white space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">Telugu Copy (తెలుగు)</div>
                    <div className="font-semibold text-zinc-900">{generatedPackage.teluguHeadline}</div>
                    <div className="text-zinc-700 whitespace-pre-line">{generatedPackage.teluguBody}</div>
                    <div className="text-[11px] text-zinc-500">Back-translation: {generatedPackage.teluguBackTranslation}</div>
                    <div className="text-[11px] font-medium text-burgundy-700">CTA: {generatedPackage.teluguCta}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded border border-zinc-200 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">Poster Requirements</div>
                    <p className="text-zinc-700 whitespace-pre-line">{generatedPackage.posterRequirements}</p>
                  </div>
                  <div className="p-3 rounded border border-zinc-200 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">Short Video Script</div>
                    <p className="text-zinc-700 whitespace-pre-line">{generatedPackage.videoScript}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded border border-zinc-200 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">WhatsApp Communication</div>
                    <p className="text-zinc-700 whitespace-pre-line">{generatedPackage.whatsappCommunication}</p>
                  </div>
                  <div className="p-3 rounded border border-zinc-200 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">Landing Page Copy</div>
                    <p className="text-zinc-700 whitespace-pre-line">{generatedPackage.landingPageCopy}</p>
                  </div>
                </div>

                <div className="p-3 rounded border border-zinc-200 space-y-2">
                  <div className="text-[10px] font-semibold uppercase text-zinc-500">
                    Suggested Distribution Schedule
                  </div>
                  <div className="divide-y divide-zinc-100">
                    {generatedPackage.distributionSchedule.map((slot, i) => (
                      <div key={i} className="py-1.5 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold text-burgundy-700">{slot.dayLabel}</span> ·{' '}
                          <span className="font-medium text-zinc-900">{slot.contentTitle}</span>
                          <div className="text-[11px] text-zinc-500">{slot.notes}</div>
                        </div>
                        <span className="text-[11px] font-medium text-zinc-700 shrink-0">{slot.channel}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded border border-zinc-200 bg-zinc-50 space-y-1">
                  <div className="text-[10px] font-semibold uppercase text-zinc-500">Success Metrics</div>
                  <ul className="space-y-0.5 text-zinc-700 list-disc pl-4">
                    {generatedPackage.successMetrics.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
              </div>
            )
          ) : generationMode === 'hooks' ? (
            hooks.length === 0 ? (
              <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-4 space-y-2 text-zinc-500">
                <Layers className="w-6 h-6 text-zinc-300" />
                <div className="text-xs font-medium text-zinc-700">
                  1 Script → 5 Distinct Ad Hooks
                </div>
                <p className="text-xs text-zinc-400 max-w-md">
                  Click &ldquo;Generate 5 Ad Hooks with Gemini&rdquo; to create 5 fresh angles (UPI Clutter, Handover Relief, Senior Ease, Free Forever, Official Notices) ready to test in Meta or WhatsApp.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-200">
                  <div>
                    <div className="text-xs font-semibold text-zinc-900">
                      5 Generated Ad Hooks ({activeStepItem.stepNumberLabel} · {audience})
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Rotate these across Tirupati areas to beat ad fatigue. Load into poster editor or submit straight to Review.
                    </div>
                  </div>
                </div>
                <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
                  {hooks.map((hook, idx) => (
                    <div
                      key={`${hook.angleName}_${idx}`}
                      className="p-3.5 rounded-lg border border-zinc-200 bg-zinc-50/50 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-burgundy-800">
                          Hook {idx + 1}: {hook.angleName}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLoadHookToDraft(hook)}
                            className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700"
                          >
                            Edit &amp; Poster
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveHookToReview(hook)}
                            className="h-7 px-2.5 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-[11px] font-medium inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Save to Review</span>
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                        <div className="p-2 rounded bg-white border border-zinc-200/80 space-y-1">
                          <div className="font-semibold text-zinc-900">{hook.headlineTe}</div>
                          <div className="text-zinc-700 leading-relaxed">{hook.bodyTe}</div>
                        </div>
                        <div className="p-2 rounded bg-white border border-zinc-200/80 space-y-1">
                          <div className="font-semibold text-zinc-900">{hook.headlineEn}</div>
                          <div className="text-zinc-700 leading-relaxed">{hook.bodyEn}</div>
                        </div>
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        <strong className="text-zinc-700">CTA:</strong> {hook.suggestedCta}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : !draft ? (
            <div className="h-full min-h-[340px] flex flex-col justify-between gap-4">
              <div className="flex-1 flex flex-col items-center justify-center text-center px-4 space-y-2 text-zinc-500">
                <Sparkles className="w-6 h-6 text-zinc-300" />
                <div className="text-xs font-medium text-zinc-700">
                  Pick a Sales Step and click Generate with Gemini
                </div>
                <p className="text-xs text-zinc-400 max-w-md">
                  Outputs bilingual English + Telugu copy, back-translation check, visual card preview, and Google Flow / Canva prompt — or copy the Brand-Grounded Prompt for Claude anytime.
                </p>
              </div>

              <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-700">
                  <span>Live Prompt Preview (for Gemini, Claude, or Design Workflows)</span>
                  <button
                    type="button"
                    onClick={handleCopyWorkflowPrompt}
                    className="text-burgundy-700 hover:underline inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>
                <pre className="text-[10px] font-mono text-zinc-600 whitespace-pre-wrap max-h-36 overflow-y-auto leading-relaxed">
                  {workflowPromptText}
                </pre>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-zinc-200">
                <div>
                  <div className="text-[11px] font-medium text-amber-800">
                    {activeStepItem.stageLabel} · {activeStepItem.stepNumberLabel} · Review before sending
                  </div>
                  <h4 className="text-sm font-semibold text-zinc-900 mt-0.5">{draft.assetName}</h4>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowVisualMockup((v) => !v)}
                    className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{showVisualMockup ? 'Hide Card' : 'Show Card'}</span>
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
                        stepLabel: activeStepItem.stepNumberLabel,
                        audience,
                        headlineEn: draft.headlineEn,
                        headlineTe: draft.headlineTe,
                        bodyEn: draft.bodyEn,
                        cta: draft.suggestedCta,
                      });
                      pushToast({
                        type: 'success',
                        title: 'Branded SVG Poster exported',
                        detail: 'Generated directly from Gate 1 copy + active Brand Kit.',
                      });
                    }}
                    className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5 text-burgundy-700" />
                    <span>Export Branded Poster (.svg)</span>
                  </button>
                  <button
                    type="button"
                    disabled={ttsLoading}
                    onClick={handleGenerateTeluguVoice}
                    className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-60 text-xs font-medium text-zinc-800 inline-flex items-center gap-1"
                  >
                    {ttsLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy-700" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-burgundy-700" />
                    )}
                    <span>Telugu Voice Note</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveDraft('AI Generated')}
                    className="h-8 px-3 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveDraft('Under Review')}
                    className="h-8 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Submit for Review</span>
                  </button>
                </div>
              </div>

              {ttsAudio && (
                <div className="p-3 rounded-md bg-burgundy-50/50 border border-burgundy-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-burgundy-900">
                    <Volume2 className="w-4 h-4 text-burgundy-700 shrink-0" />
                    <span>Telugu WhatsApp Voice Note Ready</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                    <audio
                      controls
                      src={`data:${ttsAudio.mimeType};base64,${ttsAudio.base64}`}
                      className="h-8 max-w-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        downloadBase64Wav(
                          ttsAudio.base64,
                          ttsAudio.mimeType,
                          `${activeStepItem.stepNumberLabel.toLowerCase()}-telugu-voice.wav`
                        )
                      }
                      className="h-8 px-2.5 rounded border border-burgundy-300 bg-white hover:bg-burgundy-50 text-xs font-medium text-burgundy-800 inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .wav</span>
                    </button>
                  </div>
                </div>
              )}

              {showVisualMockup && (
                <div className="space-y-2">
                  <BrandedCreativeMockup
                    brandKit={brandKit}
                    stepLabel={activeStepItem.stepNumberLabel}
                    format={format}
                    audience={audience}
                    headlineEn={draft.headlineEn}
                    headlineTe={draft.headlineTe}
                    bodyEn={draft.bodyEn}
                    cta={draft.suggestedCta}
                    showQr={format === 'Poster/image' || format === 'QR code' || format === 'PDF'}
                    compact
                  />
                  <div className="px-3 py-2 rounded-md bg-zinc-50 border border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-600">
                    <div className="flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                      <span>
                        <strong>Gate 2 Render Mode:</strong> Branded SVG export works offline right now. Production target:{' '}
                        <span className="font-mono text-zinc-800">POST /api/production/render-creative</span> (Gemini Image / Veo / Canva).
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                  Content Brief
                </label>
                <input
                  type="text"
                  value={draft.contentBrief}
                  onChange={(e) => setDraft({ ...draft, contentBrief: e.target.value })}
                  className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-semibold uppercase text-zinc-500">
                    English Headline &amp; Copy
                  </label>
                  <input
                    type="text"
                    value={draft.headlineEn}
                    onChange={(e) => setDraft({ ...draft, headlineEn: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs font-medium border border-zinc-200 rounded"
                  />
                  <textarea
                    rows={4}
                    value={draft.bodyEn}
                    onChange={(e) => setDraft({ ...draft, bodyEn: e.target.value })}
                    className="w-full p-2.5 text-xs border border-zinc-200 rounded leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-semibold uppercase text-zinc-500">
                    Telugu Headline &amp; Copy (తెలుగు)
                  </label>
                  <input
                    type="text"
                    value={draft.headlineTe}
                    onChange={(e) => setDraft({ ...draft, headlineTe: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs font-medium border border-zinc-200 rounded"
                  />
                  <textarea
                    rows={4}
                    value={draft.bodyTe}
                    onChange={(e) => setDraft({ ...draft, bodyTe: e.target.value })}
                    className="w-full p-2.5 text-xs border border-zinc-200 rounded leading-relaxed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                  English Back-Translation Verification
                </label>
                <input
                  type="text"
                  value={draft.backTranslation}
                  onChange={(e) => setDraft({ ...draft, backTranslation: e.target.value })}
                  className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded bg-zinc-50"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                    Visual Direction
                  </label>
                  <textarea
                    rows={2}
                    value={draft.visualDirection}
                    onChange={(e) => setDraft({ ...draft, visualDirection: e.target.value })}
                    className="w-full p-2 text-xs border border-zinc-200 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                    Gemini Image / Google Flow / Claude Prompt
                  </label>
                  <textarea
                    rows={2}
                    value={draft.generationPrompt}
                    onChange={(e) => setDraft({ ...draft, generationPrompt: e.target.value })}
                    className="w-full p-2 text-xs font-mono border border-zinc-200 rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                  Suggested Call To Action
                </label>
                <input
                  type="text"
                  value={draft.suggestedCta}
                  onChange={(e) => setDraft({ ...draft, suggestedCta: e.target.value })}
                  className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const QrInviteKitTab: React.FC<{ scope?: 'all' | 'adoption' }> = ({
  scope = 'all',
}) => {
  const { state, pushToast } = useCrm();

  const [kitBuildingId, setKitBuildingId] = useState<string>(
    state.buildings.find((b) => {
      const opp = getPrimaryOpportunity(state.opportunities, b.id);
      return opp?.stage === 'VERIFIED_ONBOARDED' || opp?.stage === 'DECISION_ONBOARDING';
    })?.id || state.buildings[0]?.id || ''
  );

  const selectedBuilding = state.buildings.find((b) => b.id === kitBuildingId);
  const opp = selectedBuilding
    ? getPrimaryOpportunity(state.opportunities, selectedBuilding.id)
    : undefined;
  const onboarding = selectedBuilding
    ? state.onboardingRecords.find((r) => r.buildingId === selectedBuilding.id)
    : undefined;

  const qrGate = canGenerateResidentInviteQr(selectedBuilding, opp, onboarding);

  const [kitVoiceLoading, setKitVoiceLoading] = useState(false);
  const [kitVoiceAudio, setKitVoiceAudio] = useState<{
    buildingId: string;
    base64: string;
    mimeType: string;
  } | null>(null);

  const generatedInviteKit = useMemo(() => {
    if (!selectedBuilding || !qrGate.allowed) return '';
    return `నమస్కారం! ${selectedBuilding.name} (${selectedBuilding.locality}) అపార్ట్‌మెంట్ కోసం Ivakus యాప్ సిద్ధంగా ఉంది.\n\n• నెలవారీ మెయింటెనెన్స్ రసీదులు & ఖర్చులు\n• అసోసియేషన్ నోటీసులు మరియు ఓటింగ్\n• 100% ఉచితం (${selectedBuilding.estimatedFlats} ఫ్లాట్ల కోసం)\n\nVerified Apartment ID: ${qrGate.productCommunityId}\nJoin Link: https://ivakus.in/join/${selectedBuilding.publicRef}\n\nHello residents of ${selectedBuilding.name}! Join our official apartment ledger & notice board on Ivakus using the verified building link above.`;
  }, [selectedBuilding, qrGate]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    pushToast({ type: 'success', title: `Copied ${label}` });
  };

  const handleGenerateBuildingLaunchVoice = async () => {
    if (!selectedBuilding || !qrGate.allowed) return;
    setKitVoiceLoading(true);
    try {
      const voiceScript = `నమస్కారం ${selectedBuilding.name} నివాసితులందరికీ! ${selectedBuilding.locality} లోని మన ${selectedBuilding.estimatedFlats} ఫ్లాట్ల అపార్ట్‌మెంట్ కోసం Ivakus యాప్ ఇప్పుడు సిద్ధంగా ఉంది. నెలవారీ మెయింటెనెన్స్ UPI రసీదులు, అసోసియేషన్ నోటీసులు, ముఖ్యమైన డాక్యుమెంట్లు అన్నీ ఒకే చోట 100 శాతం ఉచితంగా ఉంటాయి. మన అపార్ట్‌మెంట్ కమిటీ షేర్ చేసిన QR కోడ్ లేదా జాయిన్ లింక్ ద్వారా 30 సెకన్లలో చేరండి. ధన్యవాదాలు!`;
      const resp = await fetch('/api/gemini/voice-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: voiceScript,
          style: 'Speak warmly, respectfully, and clearly like a friendly Tirupati apartment coordinator welcoming residents to their society app.',
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        pushToast({
          type: 'error',
          title: 'Launch voice note failed',
          detail: json?.error || `HTTP ${resp.status}`,
        });
      } else if (json?.audioBase64) {
        setKitVoiceAudio({
          buildingId: selectedBuilding.id,
          base64: json.audioBase64,
          mimeType: json.mimeType || 'audio/wav',
        });
        pushToast({
          type: 'success',
          title: `20s Telugu Launch Voice Note ready for ${selectedBuilding.name}`,
        });
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Voice generation failed',
        detail: err instanceof Error ? err.message : 'Network error',
      });
    } finally {
      setKitVoiceLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Public Pre-Setup QR Codes (1. Prospect & 2. Engage) */}
      {scope === 'all' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-zinc-200 rounded-lg p-4 flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="font-mono text-[11px] font-semibold text-burgundy-700">
                IVK-109 · 1. Prospect &amp; 1.1 Building
              </span>
              <h3 className="text-sm font-semibold text-zinc-900">Tirupati Public Enquiry QR</h3>
              <p className="text-xs text-zinc-500">
                Safe for un-onboarded buildings, watchman gate cards, and general flyers. Routes to{' '}
                <span className="font-mono">ivakus.in/tirupati-enquiry</span>.
              </p>
              <button
                type="button"
                onClick={() =>
                  handleCopy('https://ivakus.in/tirupati-enquiry?ref=qr_public_enquiry_tpt', 'Public Enquiry Link')
                }
                className="h-8 sm:h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Public Enquiry URL</span>
              </button>
            </div>
            <div className="p-2.5 rounded border border-zinc-200 bg-zinc-50 text-center shrink-0">
              <QrCode className="w-12 h-12 text-zinc-900 mx-auto" />
              <div className="text-[10px] font-mono text-zinc-500 mt-1">qr_public_enquiry</div>
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-lg p-4 flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="font-mono text-[11px] font-semibold text-burgundy-700">
                IVK-312 · 2. Engage · 2.2 Demo
              </span>
              <h3 className="text-sm font-semibold text-zinc-900">Money Ledger &amp; Notices Demo QR</h3>
              <p className="text-xs text-zinc-500">
                Safe for 2. Engage &amp; 3. Decision committees prior to building setup. Opens interactive public feature demo preview.
              </p>
              <button
                type="button"
                onClick={() =>
                  handleCopy('https://ivakus.in/demo-preview?ref=qr_feature_demo_public', 'Feature Demo Link')
                }
                className="h-8 sm:h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Demo Preview URL</span>
              </button>
            </div>
            <div className="p-2.5 rounded border border-zinc-200 bg-zinc-50 text-center shrink-0">
              <QrCode className="w-12 h-12 text-zinc-900 mx-auto" />
              <div className="text-[10px] font-mono text-zinc-500 mt-1">qr_feature_demo</div>
            </div>
          </div>
        </div>
      )}

      {/* Building-Specific Resident Invite Kit & QR (3.3 Setup & 4.1 Onboarded) */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-burgundy-700" />
              <span>Resident Invite Kit &amp; QR (3.3 Setup &amp; 4.1 Onboarded)</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Unlocks once a building starts 3.3 Setup in Decision or reaches 4. Onboarded.
            </p>
          </div>

          <select
            value={kitBuildingId}
            onChange={(e) => setKitBuildingId(e.target.value)}
            className="h-9 sm:h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white w-full sm:w-auto sm:min-w-[260px]"
          >
            {state.buildings.map((b) => {
              const bOpp = getPrimaryOpportunity(state.opportunities, b.id);
              const stageLabel = bOpp ? getStageMeta(bOpp.stage).shortLabel : 'Unassigned';
              return (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.locality} · {stageLabel})
                </option>
              );
            })}
          </select>
        </div>

        {!qrGate.allowed ? (
          <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold">
                Resident Invite QR Generation Blocked for {selectedBuilding?.name}
              </div>
              <div>{qrGate.reason}</div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-9 p-3.5 rounded-md bg-zinc-50 border border-zinc-200 text-xs text-zinc-800 whitespace-pre-line font-sans leading-relaxed">
                {generatedInviteKit}
              </div>
              <div className="lg:col-span-3 p-4 rounded-md border border-zinc-200 bg-white text-center space-y-2">
                <QrCode className="w-20 h-20 text-zinc-900 mx-auto" />
                <div className="text-xs font-semibold text-zinc-900">{selectedBuilding?.name}</div>
                <div className="text-[10px] font-mono text-zinc-500">
                  {qrGate.productCommunityId} · {selectedBuilding?.publicRef}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(generatedInviteKit, 'building invite kit')}
                  className="w-full h-9 sm:h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Bilingual Kit</span>
                </button>
              </div>
            </div>

            {/* 20-Second Telugu Launch Voice Note for Residents Group */}
            <div className="p-3.5 rounded-md border border-zinc-200 bg-zinc-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-burgundy-700" />
                  <span>20-Second Telugu Launch Voice Note ({selectedBuilding?.name})</span>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Warm conversational Telugu audio note welcoming {selectedBuilding?.estimatedFlats} flats to drop into the society WhatsApp group alongside the QR poster.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {kitVoiceAudio && kitVoiceAudio.buildingId === selectedBuilding?.id && (
                  <>
                    <audio
                      controls
                      src={`data:${kitVoiceAudio.mimeType};base64,${kitVoiceAudio.base64}`}
                      className="h-8 max-w-[220px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        downloadBase64Wav(
                          kitVoiceAudio.base64,
                          kitVoiceAudio.mimeType,
                          `${(selectedBuilding?.publicRef || 'ivakus-launch').toLowerCase()}-telugu-voice.wav`
                        )
                      }
                      className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>.wav</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={kitVoiceLoading}
                  onClick={handleGenerateBuildingLaunchVoice}
                  className="h-8 px-3 rounded border border-burgundy-200 bg-white hover:bg-burgundy-50 text-xs font-medium text-burgundy-800 inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                >
                  {kitVoiceLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {kitVoiceAudio && kitVoiceAudio.buildingId === selectedBuilding?.id
                      ? 'Regenerate Voice'
                      : 'Create Telugu Voice Note'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

