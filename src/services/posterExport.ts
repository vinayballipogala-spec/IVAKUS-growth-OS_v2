export interface BrandedPosterParams {
  brandName: string;
  tagline: string;
  footerSignature: string;
  primaryHex: string;
  deepHex: string;
  softTintHex: string;
  inkHex: string;
  canvasHex: string;
  displayFont: string;
  teluguFont: string;
  stepLabel: string;
  audience: string;
  headlineEn: string;
  headlineTe: string;
  bodyEn: string;
  cta: string;
  buildingBadge?: string;
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!w) continue;
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines.slice(0, maxLines);
}

export function downloadBrandedPosterSvg(params: BrandedPosterParams) {
  const headEnLines = wrapLines(params.headlineEn, 32, 3);
  const headTeLines = wrapLines(params.headlineTe, 30, 3);
  const bodyLines = wrapLines(params.bodyEn, 46, 5);
  const slugBase = params.buildingBadge || params.headlineEn || 'ivakus-poster';
  const filenameSlug = slugBase
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42);

  const badgeText = params.buildingBadge
    ? params.buildingBadge.slice(0, 34)
    : `${params.stepLabel} · ${params.audience}`.slice(0, 34);

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <rect width="1080" height="1350" fill="${escapeXml(params.canvasHex || '#F8F6F2')}" />
  <rect x="48" y="48" width="984" height="1254" rx="28" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="3" />
  <rect x="48" y="48" width="984" height="168" rx="28" fill="${escapeXml(params.primaryHex)}" />
  <rect x="48" y="180" width="984" height="36" fill="${escapeXml(params.primaryHex)}" />

  <text x="96" y="118" font-family="${escapeXml(params.displayFont)}, sans-serif" font-size="38" font-weight="700" fill="#FFFFFF">
    ${escapeXml(params.brandName)}
  </text>
  <text x="96" y="160" font-family="${escapeXml(params.displayFont)}, sans-serif" font-size="22" fill="#FDE8EE">
    ${escapeXml(params.tagline)}
  </text>
  <rect x="650" y="88" width="334" height="54" rx="12" fill="${escapeXml(params.deepHex)}" />
  <text x="817" y="123" text-anchor="middle" font-family="monospace" font-size="19" font-weight="700" fill="#FFFFFF">
    ${escapeXml(badgeText)}
  </text>

  <rect x="96" y="264" width="888" height="220" rx="18" fill="${escapeXml(params.softTintHex || '#FDF4F6')}" stroke="#F3D0DA" stroke-width="2" />
  ${headTeLines
    .map(
      (line, idx) =>
        `<text x="128" y="${330 + idx * 54}" font-family="${escapeXml(params.teluguFont)}, sans-serif" font-size="36" font-weight="700" fill="${escapeXml(params.deepHex)}">${escapeXml(line)}</text>`
    )
    .join('\n  ')}

  ${headEnLines
    .map(
      (line, idx) =>
        `<text x="96" y="${560 + idx * 56}" font-family="${escapeXml(params.displayFont)}, sans-serif" font-size="42" font-weight="700" fill="${escapeXml(params.inkHex || '#18181B')}">${escapeXml(line)}</text>`
    )
    .join('\n  ')}

  ${bodyLines
    .map(
      (line, idx) =>
        `<text x="96" y="${765 + idx * 46}" font-family="${escapeXml(params.displayFont)}, sans-serif" font-size="29" fill="#3F3F46">${escapeXml(line)}</text>`
    )
    .join('\n  ')}

  <rect x="96" y="1030" width="620" height="128" rx="18" fill="${escapeXml(params.primaryHex)}" />
  <text x="128" y="1080" font-family="${escapeXml(params.displayFont)}, sans-serif" font-size="20" font-weight="600" fill="#FDE8EE">
    NEXT ACTION
  </text>
  <text x="128" y="1126" font-family="${escapeXml(params.displayFont)}, sans-serif" font-size="28" font-weight="700" fill="#FFFFFF">
    ${escapeXml(params.cta.slice(0, 44))}
  </text>

  <rect x="756" y="998" width="228" height="190" rx="16" fill="#FAFAFA" stroke="#D4D4D8" stroke-width="2" />
  <rect x="814" y="1024" width="112" height="112" rx="8" fill="#FFFFFF" stroke="#18181B" stroke-width="4" />
  <rect x="830" y="1040" width="28" height="28" fill="#18181B" />
  <rect x="882" y="1040" width="28" height="28" fill="#18181B" />
  <rect x="830" y="1092" width="28" height="28" fill="#18181B" />
  <rect x="872" y="1082" width="38" height="38" fill="${escapeXml(params.primaryHex)}" />
  <text x="870" y="1168" text-anchor="middle" font-family="monospace" font-size="16" fill="#52525B">
    SCAN FOR DEMO / QR
  </text>

  <line x1="96" y1="1220" x2="984" y2="1220" stroke="#E4E4E7" stroke-width="2" />
  <text x="96" y="1264" font-family="${escapeXml(params.displayFont)}, sans-serif" font-size="22" font-weight="600" fill="#52525B">
    ${escapeXml(params.footerSignature)}
  </text>
</svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenameSlug || 'ivakus-creative'}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
