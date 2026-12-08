import React from 'react';
import { Building2, CheckCircle2, QrCode } from 'lucide-react';
import { BrandKitConfig } from '../../../types/crm';

interface BrandedCreativeMockupProps {
  brandKit: BrandKitConfig;
  stepLabel: string;
  format: string;
  audience: string;
  headlineEn: string;
  headlineTe: string;
  bodyEn: string;
  cta: string;
  showQr?: boolean;
  compact?: boolean;
  buildingBadge?: string;
}

export const BrandedCreativeMockup: React.FC<BrandedCreativeMockupProps> = ({
  brandKit,
  stepLabel,
  format,
  audience,
  headlineEn,
  headlineTe,
  bodyEn,
  cta,
  showQr = false,
  compact = false,
  buildingBadge,
}) => {
  const { colors, typography } = brandKit;
  const isPoster = format === 'Poster/image' || format === 'QR code' || format === 'PDF' || showQr;

  return (
    <div
      className="rounded-lg border border-zinc-200 overflow-hidden shadow-xs"
      style={{ backgroundColor: colors.canvasHex, color: colors.inkHex }}
    >
      {/* Top Brand Header Strip */}
      <div
        className="px-3.5 py-2.5 text-white flex items-center justify-between gap-2"
        style={{ backgroundColor: isPoster ? colors.deepHex : colors.primaryHex }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded bg-white/15 flex items-center justify-center shrink-0">
            <Building2 className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold tracking-tight truncate">
              {brandKit.brandName}
            </div>
            <div className="text-[10px] text-white/85 truncate">{brandKit.cityAnchor}</div>
          </div>
        </div>
        <div className="text-[10px] font-mono text-white/90 shrink-0 text-right">
          {buildingBadge || `${stepLabel} · ${audience}`}
        </div>
      </div>

      {/* Main Card Body */}
      <div className={`${compact ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3'} bg-white`}>
        <div
          className="px-2.5 py-1.5 rounded text-[11px] font-medium flex items-center gap-1.5"
          style={{ backgroundColor: colors.softTintHex, color: colors.primaryHex }}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{buildingBadge ? `${buildingBadge} · ${brandKit.tagline}` : brandKit.tagline}</span>
        </div>

        <div className={isPoster && showQr ? 'grid grid-cols-1 sm:grid-cols-12 gap-3 items-center' : 'space-y-2'}>
          <div className={isPoster && showQr ? 'sm:col-span-8 space-y-1.5' : 'space-y-1.5'}>
            <div className="text-[13px] font-bold leading-snug text-zinc-900">
              {headlineTe || headlineEn}
            </div>
            {headlineTe && headlineEn && (
              <div className="text-xs font-semibold text-zinc-700 leading-snug">
                {headlineEn}
              </div>
            )}
            <p className="text-[11px] text-zinc-600 leading-relaxed whitespace-pre-line">
              {bodyEn}
            </p>
          </div>

          {isPoster && showQr && (
            <div className="sm:col-span-4 flex flex-col items-center justify-center p-2.5 rounded-md border border-zinc-200 bg-zinc-50 text-center">
              <QrCode className="w-14 h-14 text-zinc-900" />
              <div className="text-[9px] font-mono text-zinc-500 mt-1">SCAN TO OPEN</div>
            </div>
          )}
        </div>

        {/* CTA Bar */}
        <div
          className="px-3 py-2 rounded-md text-xs font-semibold text-white text-center"
          style={{ backgroundColor: colors.primaryHex }}
        >
          {cta}
        </div>
      </div>

      {/* Brand Footer Strip */}
      <div className="px-3.5 py-2 border-t border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-500">
        <span className="truncate">{brandKit.footerSignature}</span>
        <span className="font-mono shrink-0">{typography.displayFont}</span>
      </div>
    </div>
  );
};
