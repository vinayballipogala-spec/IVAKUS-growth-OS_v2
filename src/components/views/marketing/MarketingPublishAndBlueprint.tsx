import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Download,
  ExternalLink,
  Globe,
  PauseCircle,
  PlayCircle,
  Plus,
  Radio,
  ServerCog,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import {
  ContactRole,
  ExternalAdCampaign,
  ExternalAdChannel,
  TirupatiLocality,
} from '../../../types/crm';
import {
  isAssetDistributionReady,
  TIRUPATI_LOCALITIES,
} from '../../../services/crmUtils';

interface AdCampaignsPublishTabProps {
  onPreviewAsset: (assetId: string) => void;
}

const AD_CHANNELS: ExternalAdChannel[] = [
  'Meta (Instagram + Facebook)',
  'YouTube Ads',
  'WhatsApp Business Broadcast',
];

const AD_OBJECTIVES: ExternalAdCampaign['objective'][] = [
  'Apartment Lead Form',
  'WhatsApp Click-to-Chat',
  'Landing / QR Enquiry',
];

const QUICK_LOCALITIES: TirupatiLocality[] = [
  'Tiruchanur',
  'MR Palli',
  'Balaji Colony',
  'Tata Nagar',
  'Korlagunta',
  'Renigunta Road',
  'SV Nagar',
  'KT Road',
  'Avilala',
  'Padmavathi Puram',
];

const ROLES_FOR_INBOUND: ContactRole[] = [
  'Secretary',
  'Treasurer',
  'President',
  'Committee member',
  'Resident',
];

function buildUtmUrl(channel: ExternalAdChannel, assetCode: string, campaignName: string): string {
  const sourceSlug =
    channel === 'Meta (Instagram + Facebook)'
      ? 'meta_ig_fb'
      : channel === 'YouTube Ads'
        ? 'youtube_ads'
        : 'wa_broadcast';
  const campSlug = (campaignName || 'tirupati_campaign')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 32);
  return `https://ivakus.in/tirupati-enquiry?utm_source=${sourceSlug}&utm_campaign=${campSlug}&asset=${encodeURIComponent(assetCode)}`;
}

export const AdCampaignsPublishTab: React.FC<AdCampaignsPublishTabProps> = ({
  onPreviewAsset,
}) => {
  const {
    state,
    createAdCampaign,
    updateAdCampaignStatus,
    simulateInboundAdLead,
    openBuilding,
    pushToast,
  } = useCrm();

  const readyAssets = useMemo(
    () =>
      state.marketingAssets.filter(
        (a) =>
          isAssetDistributionReady(a.status) &&
          !a.distributionChannels?.includes('Internal Only')
      ),
    [state.marketingAssets]
  );

  const campaigns = state.adCampaigns || [];

  // Create Ad Form State
  const [selectedAssetId, setSelectedAssetId] = useState<string>(readyAssets[0]?.id || '');
  const [channel, setChannel] = useState<ExternalAdChannel>('Meta (Instagram + Facebook)');
  const [objective, setObjective] = useState<ExternalAdCampaign['objective']>('Apartment Lead Form');
  const [campaignName, setCampaignName] = useState<string>('Tirupati 30-Flats Ledger Ad — Meta');
  const [selectedLocalities, setSelectedLocalities] = useState<TirupatiLocality[]>([
    'Tiruchanur',
    'MR Palli',
    'Balaji Colony',
  ]);
  const [dailyBudgetInr, setDailyBudgetInr] = useState<number>(400);

  // Optional Sample Enquiry Test Drawer (collapsed by default so screen stays clean)
  const [showSampleTester, setShowSampleTester] = useState<boolean>(false);
  const [simCampaignId, setSimCampaignId] = useState<string>(campaigns[0]?.id || '');
  const [simBuildingName, setSimBuildingName] = useState<string>('Annapurna Residency');
  const [simLocality, setSimLocality] = useState<TirupatiLocality>('Tiruchanur');
  const [simFlats, setSimFlats] = useState<number>(36);
  const [simContactName, setSimContactName] = useState<string>('Venkata Rao');
  const [simPhone, setSimPhone] = useState<string>('+91 98481 55210');
  const [simRole, setSimRole] = useState<ContactRole>('Treasurer');
  const [simMessage, setSimMessage] = useState<string>(
    'We have 36 flats in Tiruchanur. Currently we track maintenance in Excel & WhatsApp. Is Ivakus really free forever?'
  );
  const [waLoading, setWaLoading] = useState(false);
  const [waReply, setWaReply] = useState<{
    replyTe: string;
    replyEn: string;
    detectedFlats?: number | null;
    detectedPain: string;
    readiness: string;
    recommendedAssetCode: string;
  } | null>(null);
  const [lastCapturedResult, setLastCapturedResult] = useState<{
    buildingId: string;
    buildingName: string;
    repName: string;
    locality: string;
  } | null>(null);

  const selectedAsset = readyAssets.find((a) => a.id === selectedAssetId) || readyAssets[0];
  const liveUtmPreview = useMemo(
    () => buildUtmUrl(channel, selectedAsset?.code || 'IVK-000', campaignName),
    [channel, selectedAsset?.code, campaignName]
  );

  const matchedZoneRep = useMemo(
    () =>
      state.teamMembers.find(
        (m) =>
          m.active &&
          m.role === 'Field Executive' &&
          m.assignedLocalities.includes(simLocality)
      ) ||
      state.teamMembers.find((m) => m.active && m.role === 'Field Executive') ||
      state.teamMembers[0],
    [state.teamMembers, simLocality]
  );

  const toggleLocality = (loc: TirupatiLocality) => {
    setSelectedLocalities((prev) =>
      prev.includes(loc) ? (prev.length > 1 ? prev.filter((l) => l !== loc) : prev) : [...prev, loc]
    );
  };

  const handleCreateCampaign = (status: ExternalAdCampaign['status']) => {
    if (!selectedAsset || !campaignName.trim()) {
      pushToast({
        type: 'error',
        title: 'Campaign name and approved material required',
      });
      return;
    }
    const created = createAdCampaign({
      name: campaignName,
      channel,
      assetId: selectedAsset.id,
      objective,
      targetLocalities: selectedLocalities,
      dailyBudgetInr,
      utmUrl: liveUtmPreview,
      status,
    });
    setSimCampaignId(created.id);
  };

  const activeSimCampaign =
    campaigns.find((c) => c.id === simCampaignId) || campaigns[0];

  const handleTestWaQualifier = async () => {
    if (!simMessage.trim()) return;
    setWaLoading(true);
    try {
      const resp = await fetch('/api/gemini/whatsapp-qualifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inboundMessage: simMessage,
          buildingName: simBuildingName,
          locality: simLocality,
          estimatedFlats: simFlats,
          contactRole: simRole,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        pushToast({
          type: 'error',
          title: 'WhatsApp AI Qualifier failed',
          detail: json?.error || `HTTP ${resp.status}`,
        });
      } else if (json?.qualifier) {
        setWaReply(json.qualifier);
        pushToast({
          type: 'success',
          title: '30-second Telugu + English reply generated',
        });
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'WhatsApp AI Qualifier failed',
        detail: err instanceof Error ? err.message : 'Network error',
      });
    } finally {
      setWaLoading(false);
    }
  };

  const handleSimulateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSimCampaign) return;
    const res = simulateInboundAdLead({
      campaignId: activeSimCampaign.id,
      buildingName: simBuildingName.trim() || 'Tirupati Demo Residency',
      locality: simLocality,
      estimatedFlats: simFlats,
      contactName: simContactName.trim() || 'Committee Contact',
      contactPhone: simPhone.trim() || '+91 98480 00000',
      contactRole: simRole,
    });
    setLastCapturedResult({
      buildingId: res.building.id,
      buildingName: res.building.name,
      repName: res.assignedRep.name,
      locality: res.building.locality,
    });
  };

  return (
    <div className="space-y-4">
      {/* Simple 3-Step Visual Explanation */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3.5 sm:px-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-burgundy-700" />
              <span>Run Paid Ads &amp; Broadcasts to Bring New Apartments In</span>
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Set up your Meta (Instagram/Facebook), YouTube, or WhatsApp Broadcast ads here. Campaigns queue safely until Karthik links your live ad accounts.
            </p>
          </div>
          <span className="text-[11px] text-zinc-500">
            Ad Accounts: Not linked yet (Queue ready)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs pt-1 border-t border-zinc-100">
          <div className="py-1 space-y-0.5">
            <div className="text-[11px] font-semibold text-burgundy-800">
              1. Pick Approved Creative
            </div>
            <div className="text-[11px] text-zinc-600">
              Only founder-approved posters, videos, or messages from Step 4 appear here.
            </div>
          </div>
          <div className="py-1 space-y-0.5">
            <div className="text-[11px] font-semibold text-zinc-900">
              2. Target Tirupati Areas &amp; Budget
            </div>
            <div className="text-[11px] text-zinc-600">
              Choose neighborhoods (e.g. Tiruchanur, MR Palli) and daily ₹ budget.
            </div>
          </div>
          <div className="py-1 space-y-0.5">
            <div className="text-[11px] font-semibold text-emerald-800">
              3. Enquiries Auto-Assign to Reps
            </div>
            <div className="text-[11px] text-zinc-600">
              Every ad enquiry creates a building in 1. Prospecting and alerts that area’s Field Rep.
            </div>
          </div>
        </div>
      </div>

      {/* Create New Ad Campaign Form */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-burgundy-700" />
            <span>Create New Ad</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Prepare an ad with your approved content and area targeting.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label className="block text-[11px] font-medium text-zinc-700 mb-1">
              Approved Material
            </label>
            <select
              value={selectedAsset?.id || ''}
              onChange={(e) => setSelectedAssetId(e.target.value)}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              {readyAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} · {a.title} ({a.assetFormat})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-[11px] font-medium text-zinc-700 mb-1">
              Where to Run
            </label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as ExternalAdChannel)}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              {AD_CHANNELS.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-medium text-zinc-700 mb-1">
              Daily Budget (₹)
            </label>
            <input
              type="number"
              min={100}
              step={50}
              value={dailyBudgetInr}
              onChange={(e) => setDailyBudgetInr(Number(e.target.value) || 300)}
              className="w-full h-9 px-2.5 text-xs font-mono tabular-nums border border-zinc-200 rounded-md bg-white"
            />
          </div>

          <div className="md:col-span-7">
            <label className="block text-[11px] font-medium text-zinc-700 mb-1">
              Ad Name
            </label>
            <input
              type="text"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              placeholder="e.g. Tirupati 30-Flats Ledger Ad — Meta"
            />
          </div>

          <div className="md:col-span-5">
            <label className="block text-[11px] font-medium text-zinc-700 mb-1">
              What Happens When They Click
            </label>
            <select
              value={objective}
              onChange={(e) => setObjective(e.target.value as ExternalAdCampaign['objective'])}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              {AD_OBJECTIVES.map((obj) => (
                <option key={obj} value={obj}>
                  {obj}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tirupati Localities Target Strip */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-zinc-700">
            Tirupati Areas to Show This Ad ({selectedLocalities.length} selected)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_LOCALITIES.map((loc) => {
              const active = selectedLocalities.includes(loc);
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => toggleLocality(loc)}
                  className={`h-8 sm:h-7 px-2.5 rounded text-[11px] font-medium border transition-colors ${
                    active
                      ? 'bg-burgundy-50 text-burgundy-800 border-burgundy-200'
                      : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  {loc}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-[11px] text-zinc-500">
            Tracking link is automatically attached so CRM knows which ad brought each building.
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCreateCampaign('Draft')}
              className="h-9 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => handleCreateCampaign('Queued for Publish')}
              className="h-9 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Queue Ad</span>
            </button>
          </div>
        </div>
      </div>

      {/* Your Ad Campaigns & Results Table */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">
              Your Ad Campaigns ({campaigns.length})
            </h3>
            <p className="text-[11px] text-zinc-500">
              Track leads, demos booked, and verified apartments coming from each ad.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowSampleTester((v) => !v)}
            className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5 text-burgundy-700" />
            <span>Try Sample Enquiry</span>
            {showSampleTester ? (
              <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            )}
          </button>
        </div>

        {/* Collapsible Clean Sample Enquiry Tester (No JSON Clutter) */}
        {showSampleTester && (
          <form
            onSubmit={handleSimulateLead}
            className="p-4 bg-zinc-50 border-b border-zinc-200 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-zinc-900">
                Try What Happens When an Apartment Submits an Ad Form
              </div>
              <div className="text-[11px] text-zinc-600 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-burgundy-700" />
                <span>
                  Assigns to <strong>{matchedZoneRep?.name}</strong> (handles {simLocality})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              <select
                value={activeSimCampaign?.id || ''}
                onChange={(e) => setSimCampaignId(e.target.value)}
                className="h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white lg:col-span-2"
                aria-label="Campaign"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                value={simBuildingName}
                onChange={(e) => setSimBuildingName(e.target.value)}
                placeholder="Building Name"
                className="h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              />

              <select
                value={simLocality}
                onChange={(e) => setSimLocality(e.target.value as TirupatiLocality)}
                className="h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                aria-label="Tirupati Locality"
              >
                {TIRUPATI_LOCALITIES.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                value={simContactName}
                onChange={(e) => setSimContactName(e.target.value)}
                placeholder="Contact Name"
                className="h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              />

              <button
                type="submit"
                disabled={!activeSimCampaign}
                className="h-9 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Send Test Lead</span>
              </button>
            </div>

            {/* Instant 30-Second Telugu/English WhatsApp AI Qualifier Preview */}
            <div className="p-3 rounded-md bg-white border border-zinc-200 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-burgundy-700" />
                  <span>Instant 30-Sec WhatsApp AI Qualifier Reply</span>
                </div>
                <span className="text-[11px] text-zinc-500">
                  Replies in natural Telugu + English within 30s before rep calls
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={simMessage}
                  onChange={(e) => setSimMessage(e.target.value)}
                  placeholder="Sample WhatsApp enquiry from resident or treasurer..."
                  className="flex-1 h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                />
                <button
                  type="button"
                  disabled={waLoading || !simMessage.trim()}
                  onClick={handleTestWaQualifier}
                  className="h-9 px-3 rounded-md border border-burgundy-200 bg-burgundy-50/70 hover:bg-burgundy-50 text-burgundy-800 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                >
                  {waLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Generate 30-Sec AI Reply</span>
                </button>
              </div>

              {waReply && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-600">
                    <span>
                      Pain: <strong className="text-zinc-900">{waReply.detectedPain}</strong>
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span>
                      Readiness: <strong className="text-emerald-700">{waReply.readiness}</strong>
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span>
                      Suggested Card:{' '}
                      <strong className="font-mono text-burgundy-700">
                        {waReply.recommendedAssetCode}
                      </strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded bg-zinc-50 border border-zinc-200 space-y-1">
                      <div className="text-[10px] font-semibold uppercase text-zinc-500">
                        Telugu Auto-Reply
                      </div>
                      <div className="text-zinc-800 leading-relaxed">{waReply.replyTe}</div>
                    </div>
                    <div className="p-2.5 rounded bg-zinc-50 border border-zinc-200 space-y-1">
                      <div className="text-[10px] font-semibold uppercase text-zinc-500">
                        English Auto-Reply
                      </div>
                      <div className="text-zinc-800 leading-relaxed">{waReply.replyEn}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {lastCapturedResult && (
              <div className="p-2.5 rounded-md bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    <strong>{lastCapturedResult.buildingName}</strong> ({lastCapturedResult.locality}) added to 1. Prospecting &amp; assigned to{' '}
                    <strong>{lastCapturedResult.repName}</strong>.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openBuilding(lastCapturedResult.buildingId)}
                  className="h-7 px-2.5 rounded bg-white border border-emerald-300 text-emerald-800 font-medium inline-flex items-center gap-1 hover:bg-emerald-100/50"
                >
                  <span>Open Building</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-[11px] text-zinc-500 font-medium">
                <th className="py-2.5 px-3">Ad &amp; Channel</th>
                <th className="py-2.5 px-3">Creative</th>
                <th className="py-2.5 px-3">Areas</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Budget/d</th>
                <th className="py-2.5 px-3 text-right">Leads</th>
                <th className="py-2.5 px-3 text-right">Demos</th>
                <th className="py-2.5 px-3 text-right">Onboarded</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {campaigns.map((cmp) => {
                const asset = state.marketingAssets.find((a) => a.id === cmp.assetId);
                return (
                  <tr key={cmp.id} className="hover:bg-zinc-50/70">
                    <td className="py-2.5 px-3 min-w-[210px]">
                      <div className="font-semibold text-zinc-900">{cmp.name}</div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">{cmp.channel}</div>
                    </td>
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
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-zinc-600 max-w-[180px]">
                      {cmp.targetLocalities.join(', ')}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-medium ${
                          cmp.status === 'Queued for Publish'
                            ? 'text-emerald-700'
                            : cmp.status === 'Paused'
                              ? 'text-amber-700'
                              : 'text-zinc-500'
                        }`}
                      >
                        {cmp.status === 'Queued for Publish' ? 'Ready to Run' : cmp.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-800">
                      ₹{cmp.dailyBudgetInr}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-burgundy-700">
                      {cmp.leadsCaptured}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-700">
                      {cmp.demosBooked}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {cmp.onboardedCount}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {cmp.status === 'Queued for Publish' ? (
                          <button
                            type="button"
                            onClick={() => updateAdCampaignStatus(cmp.id, 'Paused')}
                            className="h-7 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] text-zinc-700 inline-flex items-center gap-1"
                          >
                            <PauseCircle className="w-3 h-3" />
                            <span>Pause</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateAdCampaignStatus(cmp.id, 'Queued for Publish')}
                            className="h-7 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] text-emerald-700 inline-flex items-center gap-1"
                          >
                            <PlayCircle className="w-3 h-3" />
                            <span>Queue</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSimCampaignId(cmp.id);
                            setShowSampleTester(true);
                          }}
                          className="h-7 px-2 rounded border border-burgundy-200 bg-burgundy-50/70 hover:bg-burgundy-50 text-[11px] font-medium text-burgundy-800"
                        >
                          Test Lead
                        </button>
                      </div>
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

interface BlueprintBridge {
  step: string;
  title: string;
  statusLabel: string;
  builtHere: string[];
  toConnectProd: string[];
  endpoints: string[];
}

const ARCHITECTURAL_BRIDGES: BlueprintBridge[] = [
  {
    step: 'Bridge 1',
    title: '2-Gate AI Creative Production + Multi-Hook & Telugu Voice',
    statusLabel: 'Gate 1, Hooks & TTS Live · Gate 2 Contract Ready',
    builtHere: [
      'Brand Kit & 4 reusable layout templates lock Ivakus colors, Telugu/English fonts, verified truths, and forbidden claims.',
      'Step 3 Create AI calls Gemini (/api/gemini/generate-asset, /api/gemini/generate-hooks) for bilingual scripts, 5 fatigue-beating ad hooks, and Branded SVG Poster export.',
      'Gemini TTS (/api/gemini/voice-note) produces 20-second conversational Telugu launch voice notes (.wav) inside Create AI, QR Kits, and Launch & Adoption Kit.',
      'Step 1 Doubt Answers & Step 4 Review run a live Field Objection Radar scanning Tirupati CRM deals to auto-draft next week’s answer cards.',
    ],
    toConnectProd: [
      'Wire Claude / Gemini Image / Veo creative worker so Gate 2 renders final PNG flyers, Reels MP4s, and PDF decks into cloud storage.',
      'Push approved asset JSON back to CRM Library automatically as "Under Review" -> "Approved".',
    ],
    endpoints: [
      'POST /api/gemini/generate-asset (Live)',
      'POST /api/gemini/generate-hooks (Live)',
      'POST /api/gemini/voice-note (Live)',
      'POST /api/production/render-creative (To Wire)',
    ],
  },
  {
    step: 'Bridge 2',
    title: 'External Ads Publishing & Lead Attribution',
    statusLabel: 'UI Queue + Lead Simulator Live',
    builtHere: [
      'Step 6 Run Ads lets Admin queue approved creatives for Meta (IG/FB), YouTube Ads, and WhatsApp Broadcast with Tirupati locality targeting & UTM links.',
      'Attribution table tracks Daily Budget, CRM Leads, Demos Booked, and Verified Apartments per ad.',
      'Sample Enquiry Tester verifies zone routing + Building/Contact/Opportunity/Task creation.',
    ],
    toConnectProd: [
      'Connect Meta Marketing API + Lead Gen webhook and Google/YouTube Ads OAuth worker to push queued campaigns live and sync daily spend/clicks.',
      'Point Meta Lead Ads & ivakus.in landing forms to POST /api/webhooks/inbound-lead.',
    ],
    endpoints: [
      'POST /api/ads/publish (To Wire)',
      'POST /api/webhooks/inbound-lead (Simulated Locally)',
    ],
  },
  {
    step: 'Bridge 3',
    title: '30-Sec WhatsApp AI Qualifier, Zone Routing & Consent Drip',
    statusLabel: 'AI Qualifier & Rule Engine Live · WABA API Ready',
    builtHere: [
      'Instant 30-Sec WhatsApp AI Qualifier (/api/gemini/whatsapp-qualifier) answers inbound ad enquiries in natural Telugu + English, extracts flat count & pain, and recommends the matching IVK card.',
      'Incoming leads auto-match Tirupati localities to Sales Executive 1, Sales Executive 2, or Vinay and insert urgent 2h call tasks into My Work.',
      'Step 7 Auto-Messages triggers consent-checked stage materials with opt-out and cooldown guards.',
    ],
    toConnectProd: [
      'Connect WhatsApp Business Cloud API webhook so inbound ad Click-to-WhatsApp chats immediately send the Gemini qualifier reply and create CRM records.',
      'Escalate uncontacted 2-hour inbound ad leads to Vinay if rep does not log first call in SLA window.',
    ],
    endpoints: [
      'POST /api/gemini/whatsapp-qualifier (Live)',
      'POST /api/whatsapp/send-template (To Wire)',
      'POST /api/webhooks/whatsapp-status (To Wire)',
    ],
  },
  {
    step: 'Bridge 4',
    title: 'Role-Split Field Execution & Voice-to-CRM',
    statusLabel: 'Live Today',
    builtHere: [
      'Marketing Studio is Admin-only (Founder + Technical Lead) for creation, pricing truth governance, ad budget, and approvals.',
      'Field Executives get clean read-only Sales Content Kit (Stages 1–3 + Objection Answers) inside Acquisition and Launch & Adoption Kit (Stage 4 + Verified QR) inside Adoption.',
      'Mobile Voice-to-CRM transcribes Telugu/English/Hindi field audio via Gemini into structured CRM fields.',
    ],
    toConnectProd: [
      'Sync Role Claims (Founder / Field Executive / Technical Lead) with production Firebase/JWT auth.',
      'Track rep-shared WhatsApp clickbacks via short-link redirect telemetry.',
    ],
    endpoints: [
      'POST /api/gemini/voice-autofill (Live)',
    ],
  },
  {
    step: 'Bridge 5',
    title: 'Two-Way Loop: CRM ↔ Main Ivakus Production App',
    statusLabel: '4-Check Gate & Telemetry Schema Live',
    builtHere: [
      'Stage 3.3 Setup tracks the 4 onboarding checks (Apartment Workspace Linked, Owner Verified, Flats Configured, Invite Tested) before unlocking Verified Resident Invite QR and Stage 4.1 Onboarded.',
      'Post-Onboarding Adoption screen tracks Expected Flats, Joined Residents, 7-Day Active, Returning, and Dormancy alerts.',
      'Launch & Adoption Kit equips reps/admins to boost resident join %, notices, and ledger trust.',
    ],
    toConnectProd: [
      'CRM -> Main App (At 3.2 Approval / 3.3 Setup Start): Pre-create the draft apartment workspace in Main Ivakus App passing building name, locality, flat count, and committee admin phone so reps never re-enter data.',
      'Main App -> CRM (Real-Time Loop): As the committee/rep creates the apartment workspace, configures flats, verifies admin, and tests the first invite INSIDE the Main App, Main App webhooks automatically tick the 4 checks in CRM 3.3, unlock the verified QR, advance to 4.1 Onboarded, and stream resident joins + notices/ledger activity to trigger Day-7 zero-join and Day-14 dormancy tasks.',
    ],
    endpoints: [
      'POST /api/production/communities (CRM -> App Pre-Setup)',
      'POST /api/webhooks/product-onboarding (App -> CRM 4-Check + Month-1 Trigger)',
      'POST /api/webhooks/product-adoption (App -> CRM Usage + ≥40% Incentive Unlock)',
    ],
  },
  {
    step: 'Bridge 6',
    title: 'Top-of-Funnel Tirupati Discovery Pool, Market Coverage & Rep Runway',
    statusLabel: 'OSM Overpass + Web Search + RERA + Gate Vision Live',
    builtHere: [
      'Free OpenStreetMap Overpass pull (/api/discovery/osm-overpass), Gemini Web Directory Search (/api/gemini/web-discovery), Maps Grid Scan (/api/gemini/maps-discovery), AP RERA CSV import, and Gate Photo Scanner.',
      'Auto-deduplicates candidates against active CRM buildings & Discovery Pool by RERA ID, Place ID, aliases, normalized name, and 120m GPS proximity.',
      'Quarantines 2027+ under-construction projects into Future Watch so field reps only see occupied 15–75 flat Priority A/B buildings, and tracks 22-pocket TAM coverage & per-rep scout runway on Overview.',
    ],
    toConnectProd: [
      'Schedule a weekly cron job refreshing Tirupati AP RERA & OpenStreetMap Overpass deltas into the Discovery Pool without manual triggers.',
      'Sync rep gate photos (Firebase/GCS object storage) so Admin can audit First-Visit Capture photos.',
    ],
    endpoints: [
      'POST /api/discovery/osm-overpass (Live · Free)',
      'POST /api/gemini/web-discovery (Live)',
      'POST /api/gemini/gate-scan (Live)',
    ],
  },
  {
    step: 'Bridge 7',
    title: 'Production Multi-Rep Persistence, Live IST Clock & Two-Part Incentives',
    statusLabel: 'Business Rules Locked in UI · Backend DB/Auth To Wire',
    builtHere: [
      'Strict Month-1 Trigger in Stage 3.3 Setup & Building Detail: requires all 4 setup checks PLUS (First Welcome Notice Posted OR Maintenance Ledger Opened) and ≥1 resident joined before advancing to 4.1 Onboarded.',
      'Two-Part Closure Incentive (TeamView & MyWorkView): 50% Setup Live bonus (₹100 default) unlocked at Verified Onboarded + 50% Resident Activation Kicker (₹100 default) unlocked automatically when building crosses ≥40% flat joins.',
      'Overview 45-Day Launch Sprint tracks 9 -> 100 apartments (~2.4/day) and 2,000-resident Discover marketplace launch gate.',
    ],
    toConnectProd: [
      'Replace browser localStorage with shared Firestore / Postgres DB + Firebase Auth role claims (Founder, Field Executive, Technical Lead) so Vinay & field reps sync in real time across phones.',
      'Switch PROTOTYPE_TODAY (2026-12-05) to live Asia/Kolkata current date and purge all isDemoData:true sample records before launch.',
      'Automate weekly/monthly rep payout ledger from verified Stage 4 setups + 40% resident activation events.',
    ],
    endpoints: [
      'Firestore / Postgres Shared CRM Store (To Wire)',
      'Firebase Auth / JWT Role Claims (To Wire)',
    ],
  },
  {
    step: 'Bridge 8',
    title: 'Day-0 Existing 9 Apartments DB Link + Online Discovery Pipeline (Karthik & Claude)',
    statusLabel: 'Handover Spec Ready · To Wire in Backend',
    builtHere: [
      'Discovery Pool already seeds 23 real publicly indexed Tirupati residential buildings (99acres, CommonFloor, Housing.com, Justdial, AP RERA) with honest unknown flat counts ready for rep gate confirmation.',
      'Deduplication engine checks RERA ID, Google Place ID, building aliases, normalized name tokens, and 120m GPS radius so scraped leads never duplicate existing CRM or onboarded buildings.',
    ],
    toConnectProd: [
      'Day-0 Existing 9 Societies Link: Run a one-time sync (POST /api/webhooks/product-sync-existing) reading your 9 live apartments from Ivakus Production DB into crm.buildings + VERIFIED_ONBOARDED + adoptionSnapshots + dedup index so reps never pitch an already-live apartment.',
      'Automated Online Discovery Cron (Claude + Backend): (1) Parse AP RERA portal (rera.ap.gov.in) Tirupati/Chittoor projects -> park 2027+ in Future Watch; (2) Sweep Google Places Text/Nearby Search across 22 Tirupati locality centroids + 30km expansion pockets (Puttur, Srikalahasti, Chittoor) with your Maps key; (3) Run scheduled Web Directory search (99acres, MagicBricks, Justdial, Housing.com) via POST /api/gemini/web-discovery; (4) Run Overpass OSM apartment polygon pulls from your production VPC IP (public Overpass throttles sandbox egress IPs); (5) Field reps fill unknown flat counts & watchman contacts at the gate via Snap Nameboard.',
    ],
    endpoints: [
      'POST /api/webhooks/product-sync-existing (Day-0 9 DB Import)',
      'Cron: AP RERA + Google Places Grid + Web Search',
      'POST /api/gemini/gate-scan (Live Street Enrichment)',
    ],
  },
];

const SAMPLE_INBOUND_WEBHOOK_JSON = `{
  "event": "ad_lead.captured",
  "campaignId": "adcmp_01",
  "channel": "Meta (Instagram + Facebook)",
  "assetCode": "IVK-0021",
  "buildingName": "Annapurna Residency",
  "locality": "Tiruchanur",
  "estimatedFlats": 36,
  "contact": {
    "fullName": "Venkata Rao",
    "phone": "+91 98481 55210",
    "role": "Treasurer",
    "consentGranted": true
  }
}`;

const SAMPLE_ONBOARDING_WEBHOOK_JSON = `{
  "event": "community.onboarding_sync",
  "buildingId": "bld_annapurna_01",
  "productCommunityId": "prod_comm_410",
  "checks": {
    "communityLinked": true,
    "committeeOwnerVerified": true,
    "flatsConfigured": true,
    "invitePathTested": true
  },
  "month1Trigger": {
    "firstNoticePosted": true,
    "ledgerOpened": true,
    "inviteKitShared": true
  },
  "adoption": {
    "expectedFlats": 36,
    "residentsJoined": 16,
    "weeklyActiveResidents": 12
  }
}`;

const SAMPLE_EXISTING_9_SYNC_JSON = `{
  "event": "product.sync_existing_societies",
  "wipeDemoRecords": true,
  "societies": [
    {
      "productCommunityId": "prod_live_001",
      "name": "Existing Live Apartment Name",
      "locality": "Tiruchanur",
      "address": "Full street address from Ivakus DB",
      "estimatedFlats": 36,
      "gpsCoords": { "lat": 13.6081, "lng": 79.4485 },
      "primaryAdmin": { "fullName": "Secretary Name", "phone": "+91 98XXXXXXXX", "role": "Secretary" },
      "onboardedAt": "2026-10-15T10:00:00Z",
      "residentsJoined": 18,
      "weeklyActiveResidents": 12,
      "notices30d": 4,
      "ledgerEntries30d": 22
    }
  ]
}`;

export const AutomationBlueprintTab: React.FC = () => {
  const { state, pushToast } = useCrm();
  const brandKit = state.brandKit;

  const fullMarkdownSpec = useMemo(() => {
    const repRoutingLines = state.teamMembers
      .filter((m) => m.role === 'Field Executive' && m.active)
      .map((m) => `- **${m.name}** (\`${m.id}\`): ${m.assignedLocalities.join(', ')}`)
      .join('\n');

    return `# Ivakus Growth OS — End-to-End Business & Engineering Blueprint (For Karthik & Claude)

## 1. Core System Intent & Goal
- **Goal:** Scale Ivakus from **9 currently onboarded apartments -> 100 active apartments (~2,000 residents)** in Tirupati within **30–45 days** of field sales launch, unlocking the Ivakus **Discover** local marketplace toward **5,000–10,000 Tirupati users**.
- **Segment Focus:** Standalone apartments with **15–75 flats** (₹0 enterprise software competition) across **22 Tirupati localities**, later expanding along the 30 km corridor (**Puttur, Srikalahasti, Chittoor**).
- **End-to-End Loop:** Discovery Pool Scouting -> Field Rep Prospecting (Stages 1–3) -> Strict Month-1 Live Trigger (4 Setup Checks + 1st Live Notice/Ledger + >=1 Resident) -> Stage 4 Verified Onboarded -> Two-Part Rep Incentive (₹100 Setup Live + ₹100 @ >=40% Flat Joins) -> Dormancy & Zero-Join Recovery.

## 2. Role & Access Boundary
- **Admin Only (\`Founder\` Vinay, \`Technical Lead\` Karthik):** Full Marketing Studio (Playbook, Brand Kit, Create AI, Review, Library + QR Kits, Run Ads, Auto-Messages, Tech Spec) + Expense/ROI & Team Incentive Configuration.
- **Field Executives (\`Sales Executive 1\`, \`Sales Executive 2\`):** Marketing Studio is hidden. Reps access Discovery Pool, My Work, Pipeline, Adoption, **Sales Content Kit** (Stages 1–3 + Objections), and **Launch & Adoption Kit** (Stage 4 + Verified QR).

## 3. Zone-Based Field Routing Map
${repRoutingLines}

## 4. Brand Governance Defaults
- **Brand:** ${brandKit?.brandName || 'Ivakus'} — ${brandKit?.tagline || 'Simple Apartment Accounts & Notices'}
- **Colors:** Primary \`${brandKit?.colors.primaryHex || '#8C2342'}\`, Deep \`${brandKit?.colors.deepHex || '#5E162B'}\`
- **Verified Truths:** ${(brandKit?.verifiedPromises || []).join(' | ')}

## 5. Production Bridges & Webhooks to Wire
${ARCHITECTURAL_BRIDGES.map(
  (b) => `### ${b.step}: ${b.title} (${b.statusLabel})
- Built in UI: ${b.builtHere.join(' ')}
- Connect in Backend: ${b.toConnectProd.join(' ')}
- Contracts: ${b.endpoints.map((e) => `\`${e}\``).join(', ')}`
).join('\n\n')}

## 6. Day-0 Migration: Link Existing 9 Apartments From Ivakus Production DB
Before reps log in on Day 1:
1. Purge all \`isDemoData: true\` fixtures from the database.
2. Run a one-time sync importing the **9 existing live societies** from the Ivakus Main DB via \`POST /api/webhooks/product-sync-existing\`.
3. Create matching \`buildings\`, \`contacts\`, \`opportunities\` (\`VERIFIED_ONBOARDED / VO_ACQUISITION_COMPLETED\`), \`onboardingRecords\` (linked by \`productCommunityId\`), and initial \`adoptionSnapshots\`.
4. Feed all 9 names + GPS coordinates into the Discovery Pool deduplication index so neither online scrapers nor field reps pitch an already-live society.

\`\`\`json
${SAMPLE_EXISTING_9_SYNC_JSON}
\`\`\`

## 7. Automated Online Discovery Playbook (How Karthik & Claude Populate Tirupati Pool)
To keep 2+ field reps continuously supplied with 15–75 flat leads without manual searching:
1. **AP RERA Harvester (\`rera.ap.gov.in\`):** Parse Chittoor/Tirupati District residential registrations weekly (Project Name, RERA ID, Total Units, Possession Date). Auto-quarantine \`completionYear >= 2027\` into **Future Watch** so reps never waste visits on empty sites.
2. **Google Places API Grid Sweep (With Maps Key):** Run server-side Nearby/Text Search across all 22 Tirupati \`lat/lng\` centroids (and later Puttur, Srikalahasti, Chittoor) with keywords \`Apartments\`, \`Residency\`, \`Enclave\`, \`Nilayam\`, \`Towers\`. Store \`placeId\` + GPS for deduplication.
3. **Property Portals Grounded Search (\`99acres\`, \`MagicBricks\`, \`Justdial\`, \`Housing.com\`):** Schedule corridor queries using Gemini Web Search grounding (\`POST /api/gemini/web-discovery\`) or Claude search agents. Leave \`estimatedFlats: null\` when unit counts aren't published online (scores Priority Tier B).
4. **OpenStreetMap Overpass From Production VPC:** Note public Overpass mirrors often block shared sandbox IPs; run OSM \`building=apartments\` polygon pulls from a clean production VPC IP to capture unnamed residential footprints.
5. **Street-Level Enrichment by Field Reps:** When Sales Executive 1 or 2 visits a Tier B "Flats ?" lead, they tap **Snap Nameboard / Card** (\`POST /api/gemini/gate-scan\`) to extract verified flat counts and watchman/secretary contacts in 15 seconds.

## 8. Inbound Ad Lead Webhook Schema (\`POST /api/webhooks/inbound-lead\`)
\`\`\`json
${SAMPLE_INBOUND_WEBHOOK_JSON}
\`\`\`

## 9. Main App -> CRM Onboarding & Month-1 Trigger Schema (\`POST /api/webhooks/product-onboarding\`)
\`\`\`json
${SAMPLE_ONBOARDING_WEBHOOK_JSON}
\`\`\`
`;
  }, [state.teamMembers, brandKit]);

  const handleCopySpec = () => {
    navigator.clipboard?.writeText(fullMarkdownSpec);
    pushToast({
      type: 'success',
      title: 'Full Karthik & Claude Spec copied',
      detail: 'Paste directly into Claude Code or Karthik’s engineering doc.',
    });
  };

  const handleDownloadSpec = () => {
    const blob = new Blob([fullMarkdownSpec], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ivakus-automation-blueprint-spec.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Downloaded ivakus-automation-blueprint-spec.md' });
  };

  return (
    <div className="space-y-4">
      {/* Top Action Banner */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] font-mono font-semibold text-burgundy-700 flex items-center gap-1.5">
            <ServerCog className="w-3.5 h-3.5" />
            <span>Technical Handoff · For Karthik &amp; Claude</span>
          </div>
          <h3 className="text-sm font-semibold text-zinc-900">
            End-to-End Business Automation &amp; Two-Way App Sync Spec
          </h3>
          <p className="text-xs text-zinc-500 max-w-3xl leading-relaxed">
            Maps every CRM screen to Meta, YouTube, WhatsApp Cloud, AI creative rendering, and two-way sync with the Main Ivakus Production App.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadSpec}
            className="h-9 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Spec (.md)</span>
          </button>
          <button
            type="button"
            onClick={handleCopySpec}
            className="h-9 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <ClipboardCopy className="w-3.5 h-3.5" />
            <span>Copy Spec for Karthik &amp; Claude</span>
          </button>
        </div>
      </div>

      {/* Role Governance Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-1.5">
          <div className="font-semibold text-zinc-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-burgundy-700" />
            <span>Admin Control Plane (Vinay &amp; Karthik Only)</span>
          </div>
          <p className="text-zinc-600 leading-relaxed">
            Brand Kit promises, Telugu/English AI review gates, Meta/YouTube ad budgets, CRM WhatsApp drip rules, and funnel ROI spend stay strictly inside Marketing Studio.
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-1.5">
          <div className="font-semibold text-zinc-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-700" />
            <span>Rep Field Execution Kits (Sales Executive 1 &amp; 2)</span>
          </div>
          <p className="text-zinc-600 leading-relaxed">
            Field Executives only see approved stage-ready assets in <strong>Sales Content Kit</strong> (Acquisition 1.1–3.3 + Objections) and <strong>Launch &amp; Adoption Kit</strong> (4.1 Resident QR &amp; posters).
          </p>
        </div>
      </div>

      {/* 5 Bridges Architecture Cards */}
      <div className="space-y-3">
        {ARCHITECTURAL_BRIDGES.map((bridge) => (
          <div
            key={bridge.step}
            className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-burgundy-700">
                  {bridge.step}
                </span>
                <h4 className="text-sm font-semibold text-zinc-900">{bridge.title}</h4>
              </div>
              <span className="text-[11px] font-mono text-zinc-600">
                {bridge.statusLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-emerald-800">
                  Built Live in This CRM UI
                </div>
                <ul className="space-y-1.5 text-zinc-700 list-disc pl-4 leading-relaxed">
                  {bridge.builtHere.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-amber-800">
                  To Wire in Production Backend (Karthik + Claude)
                </div>
                <ul className="space-y-1.5 text-zinc-700 list-disc pl-4 leading-relaxed">
                  {bridge.toConnectProd.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold text-zinc-600 inline-flex items-center gap-1">
                <ExternalLink className="w-3 h-3" />
                <span>API Contracts:</span>
              </span>
              {bridge.endpoints.map((ep) => (
                <span
                  key={ep}
                  className="font-mono text-zinc-800 bg-zinc-50 border border-zinc-200 px-2 py-0.5 rounded"
                >
                  {ep}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Reference Webhook Payloads for Engineering */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-zinc-900">
              Inbound Ad Lead Webhook (POST /api/webhooks/inbound-lead)
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(SAMPLE_INBOUND_WEBHOOK_JSON);
                pushToast({ type: 'success', title: 'Inbound lead payload JSON copied' });
              }}
              className="text-xs font-medium text-burgundy-700 hover:underline inline-flex items-center gap-1"
            >
              <ClipboardCopy className="w-3.5 h-3.5" />
              <span>Copy JSON</span>
            </button>
          </div>
          <pre className="p-3 rounded bg-zinc-50 border border-zinc-200 text-[11px] font-mono text-zinc-700 whitespace-pre-wrap leading-relaxed">
            {SAMPLE_INBOUND_WEBHOOK_JSON}
          </pre>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-zinc-900">
              Main App Sync &amp; Month-1 Trigger (POST /api/webhooks/product-onboarding)
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(SAMPLE_ONBOARDING_WEBHOOK_JSON);
                pushToast({ type: 'success', title: 'Onboarding sync payload JSON copied' });
              }}
              className="text-xs font-medium text-burgundy-700 hover:underline inline-flex items-center gap-1"
            >
              <ClipboardCopy className="w-3.5 h-3.5" />
              <span>Copy JSON</span>
            </button>
          </div>
          <pre className="p-3 rounded bg-zinc-50 border border-zinc-200 text-[11px] font-mono text-zinc-700 whitespace-pre-wrap leading-relaxed">
            {SAMPLE_ONBOARDING_WEBHOOK_JSON}
          </pre>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-2 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-zinc-900">
              Day-0 Import: Link Existing 9 Apartments From Ivakus Production DB (POST /api/webhooks/product-sync-existing)
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(SAMPLE_EXISTING_9_SYNC_JSON);
                pushToast({ type: 'success', title: 'Existing 9 DB sync payload JSON copied' });
              }}
              className="text-xs font-medium text-burgundy-700 hover:underline inline-flex items-center gap-1"
            >
              <ClipboardCopy className="w-3.5 h-3.5" />
              <span>Copy JSON</span>
            </button>
          </div>
          <pre className="p-3 rounded bg-zinc-50 border border-zinc-200 text-[11px] font-mono text-zinc-700 whitespace-pre-wrap leading-relaxed">
            {SAMPLE_EXISTING_9_SYNC_JSON}
          </pre>
        </div>
      </div>
    </div>
  );
};
