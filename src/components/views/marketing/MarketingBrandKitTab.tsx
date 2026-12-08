import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Palette,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  Type,
  Wand2,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import { BrandKitConfig, BrandTemplateDef } from '../../../types/crm';
import {
  DEFAULT_BRAND_KIT,
  getPipelineStepCatalogItem,
} from '../../../services/crmUtils';
import { BrandedCreativeMockup } from './BrandedCreativeMockup';

interface MarketingBrandKitTabProps {
  onUseTemplateInAi: (template: BrandTemplateDef) => void;
}

export const MarketingBrandKitTab: React.FC<MarketingBrandKitTabProps> = ({
  onUseTemplateInAi,
}) => {
  const { state, updateBrandKit, resetBrandKit, pushToast } = useCrm();
  const savedKit = state.brandKit || DEFAULT_BRAND_KIT;

  const [draft, setDraft] = useState<BrandKitConfig>(savedKit);
  const [promisesText, setPromisesText] = useState(savedKit.verifiedPromises.join('\n'));
  const [forbiddenText, setForbiddenText] = useState(savedKit.forbiddenClaims.join('\n'));

  useEffect(() => {
    setDraft(savedKit);
    setPromisesText(savedKit.verifiedPromises.join('\n'));
    setForbiddenText(savedKit.forbiddenClaims.join('\n'));
  }, [savedKit]);

  const handleSaveKit = (e: React.FormEvent) => {
    e.preventDefault();
    updateBrandKit({
      ...draft,
      verifiedPromises: promisesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      forbiddenClaims: forbiddenText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  };

  const handleCopySpec = (tpl: BrandTemplateDef) => {
    const step = getPipelineStepCatalogItem(tpl.salesStepId);
    const spec = [
      `IVAKUS BRAND TEMPLATE: ${tpl.name}`,
      `Step: ${step.stageLabel} → ${step.stepNumberLabel} (${step.stepTitle})`,
      `Format: ${tpl.format} | Audience: ${tpl.audience} | Channel: ${tpl.channel}`,
      `Colors: Primary ${draft.colors.primaryHex}, Deep ${draft.colors.deepHex}, Soft ${draft.colors.softTintHex}`,
      `Fonts: ${draft.typography.displayFont} + ${draft.typography.teluguFont} + ${draft.typography.monoFont}`,
      `English Headline: ${tpl.sampleHeadlineEn}`,
      `Telugu Headline: ${tpl.sampleHeadlineTe}`,
      `Body: ${tpl.sampleBodyEn}`,
      `CTA: ${tpl.sampleCta}`,
      `Footer: ${draft.footerSignature}`,
      `Visual Layout Notes: ${tpl.visualGuidelines}`,
    ].join('\n');
    navigator.clipboard?.writeText(spec);
    pushToast({ type: 'success', title: `Copied "${tpl.name}" brand spec` });
  };

  const colorEntries: { key: keyof BrandKitConfig['colors']; label: string; usage: string }[] = [
    { key: 'primaryHex', label: 'Primary Brand', usage: 'CTAs, headers & badges' },
    { key: 'deepHex', label: 'Deep Print', usage: 'Notice board posters' },
    { key: 'softTintHex', label: 'Soft Surface', usage: 'Truth callout strips' },
    { key: 'inkHex', label: 'Body Ink', usage: 'High-contrast copy' },
    { key: 'canvasHex', label: 'Paper Canvas', usage: 'Card & flyer base' },
  ];

  return (
    <div className="space-y-5">
      {/* Core Brand Identity, Palette & Typography */}
      <form
        onSubmit={handleSaveKit}
        className="bg-white border border-zinc-200 rounded-lg overflow-hidden"
      >
        <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <Palette className="w-4 h-4 text-burgundy-700" />
              <span>Ivakus Brand System &amp; App Identity</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Synced with your core CRM typography and colors — automatically guides Create with AI and poster previews.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetBrandKit}
              className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="submit"
              className="h-9 sm:h-8 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Brand Kit</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Row 1: Identity Strings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">Brand Name</label>
              <input
                type="text"
                value={draft.brandName}
                onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">Core Promise Tagline</label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">City &amp; Market Anchor</label>
              <input
                type="text"
                value={draft.cityAnchor}
                onChange={(e) => setDraft({ ...draft, cityAnchor: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">Standard Footer Signature</label>
              <input
                type="text"
                value={draft.footerSignature}
                onChange={(e) => setDraft({ ...draft, footerSignature: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
              />
            </div>
          </div>

          {/* Row 2: Color Swatches & Typography Specimen */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 p-3.5 rounded-lg border border-zinc-200 bg-zinc-50/50 space-y-3">
              <div className="text-xs font-semibold text-zinc-900">Color Palette</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {colorEntries.map((item) => {
                  const hex = draft.colors[item.key];
                  return (
                    <div
                      key={item.key}
                      className="p-2.5 rounded-md border border-zinc-200 bg-white flex items-center gap-2.5"
                    >
                      <input
                        type="color"
                        value={hex}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            colors: { ...draft.colors, [item.key]: e.target.value.toUpperCase() },
                          })
                        }
                        className="w-8 h-8 rounded border border-zinc-200 cursor-pointer shrink-0 p-0 bg-transparent"
                        aria-label={`${item.label} color`}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-zinc-900 truncate">
                          {item.label}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-600">{hex}</div>
                        <div className="text-[10px] text-zinc-400 truncate">{item.usage}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 p-3.5 rounded-lg border border-zinc-200 bg-zinc-50/50 space-y-3">
              <div className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-burgundy-700" />
                <span>Typography System</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
                <div className="flex items-center justify-between gap-2 bg-white border border-zinc-200 rounded px-2.5 py-2">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase text-zinc-400 font-semibold">English Display</div>
                    <input
                      type="text"
                      value={draft.typography.displayFont}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          typography: { ...draft.typography, displayFont: e.target.value },
                        })
                      }
                      className="w-full text-xs font-semibold text-zinc-900 focus:outline-none"
                    />
                  </div>
                  <span className="text-sm font-bold text-zinc-800 shrink-0">Aa</span>
                </div>
                <div className="flex items-center justify-between gap-2 bg-white border border-zinc-200 rounded px-2.5 py-2">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase text-zinc-400 font-semibold">Telugu Script</div>
                    <input
                      type="text"
                      value={draft.typography.teluguFont}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          typography: { ...draft.typography, teluguFont: e.target.value },
                        })
                      }
                      className="w-full text-xs font-semibold text-zinc-900 focus:outline-none"
                    />
                  </div>
                  <span className="text-sm font-bold text-zinc-800 shrink-0">అఆ</span>
                </div>
                <div className="flex items-center justify-between gap-2 bg-white border border-zinc-200 rounded px-2.5 py-2">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase text-zinc-400 font-semibold">Codes &amp; Flats</div>
                    <input
                      type="text"
                      value={draft.typography.monoFont}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          typography: { ...draft.typography, monoFont: e.target.value },
                        })
                      }
                      className="w-full text-xs font-mono font-semibold text-zinc-900 focus:outline-none"
                    />
                  </div>
                  <span className="text-xs font-mono text-zinc-600 shrink-0">101</span>
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Voice, Verified Promises & Strict Guardrails */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-700">
                Voice &amp; Field Tone
              </label>
              <textarea
                rows={4}
                value={draft.voiceTone}
                onChange={(e) => setDraft({ ...draft, voiceTone: e.target.value })}
                className="w-full p-2.5 text-xs border border-zinc-200 rounded-md leading-relaxed"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Core Product Truths (1 per line)</span>
              </label>
              <textarea
                rows={4}
                value={promisesText}
                onChange={(e) => setPromisesText(e.target.value)}
                className="w-full p-2.5 text-xs border border-emerald-200 bg-emerald-50/30 rounded-md leading-relaxed"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-rose-800 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Never Claim Guardrails (1 per line)</span>
              </label>
              <textarea
                rows={4}
                value={forbiddenText}
                onChange={(e) => setForbiddenText(e.target.value)}
                className="w-full p-2.5 text-xs border border-rose-200 bg-rose-50/30 rounded-md leading-relaxed"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Section 2: Reusable Brand Layout Templates */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-burgundy-700" />
              <span>Reusable Brand Templates ({draft.templates.length})</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Consistent layouts tied to your Sales Steps — pick one to create new assets in seconds.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {draft.templates.map((tpl) => {
            const stepItem = getPipelineStepCatalogItem(tpl.salesStepId);
            return (
              <div
                key={tpl.id}
                className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono font-semibold text-burgundy-700">
                        {stepItem.stageLabel} · {stepItem.stepNumberLabel} ({stepItem.stepTitle})
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-900 mt-0.5">{tpl.name}</h4>
                      <p className="text-xs text-zinc-500 mt-0.5">{tpl.description}</p>
                    </div>
                  </div>

                  {/* Live Branded Template Mockup */}
                  <BrandedCreativeMockup
                    brandKit={draft}
                    stepLabel={stepItem.stepNumberLabel}
                    format={tpl.format}
                    audience={tpl.audience}
                    headlineEn={tpl.sampleHeadlineEn}
                    headlineTe={tpl.sampleHeadlineTe}
                    bodyEn={tpl.sampleBodyEn}
                    cta={tpl.sampleCta}
                    showQr={tpl.layoutStyle === 'lobby-poster' || tpl.layoutStyle === 'gate-card'}
                    compact
                  />

                  <div className="text-[11px] text-zinc-600 bg-zinc-50 border border-zinc-200/80 rounded px-2.5 py-2">
                    <strong className="text-zinc-800">Layout Spec:</strong> {tpl.visualGuidelines}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100">
                  <div className="text-[11px] text-zinc-500">
                    {tpl.format} · {tpl.channel}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopySpec(tpl)}
                      className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Brand Spec</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseTemplateInAi(tpl)}
                      className="h-9 sm:h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Use in Create AI</span>
                    </button>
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
