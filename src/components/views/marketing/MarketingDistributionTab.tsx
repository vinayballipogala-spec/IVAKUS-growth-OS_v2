import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Globe,
  Info,
  Layers,
  Plus,
  RefreshCw,
  ServerCog,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import { ConnectionReadinessState, MarketingCalendarEntry } from '../../../types/crm';
import { PROTOTYPE_TODAY, TIRUPATI_LOCALITIES } from '../../../services/crmUtils';

interface IntegrationLiveCheck {
  geminiConnected: boolean;
  mapsConfigured: boolean;
  supabaseConfigured: boolean;
  checkedAt?: string;
}

function getStatusTone(state: ConnectionReadinessState): string {
  switch (state) {
    case 'Connected':
      return 'text-emerald-700 font-semibold';
    case 'Configured, Not Connected':
      return 'text-amber-700 font-semibold';
    case 'Demo / Simulated':
      return 'text-sky-700 font-semibold';
    case 'Requires Developer Implementation':
      return 'text-zinc-600 font-semibold';
  }
}

export const MarketingDistributionTab: React.FC<{
  subView: 'channels' | 'calendar' | 'readiness';
  onOpenApprovalCentre: () => void;
  onJumpToAdQueue: () => void;
  onJumpToCampaignBuilder: () => void;
}> = ({ subView, onOpenApprovalCentre, onJumpToAdQueue, onJumpToCampaignBuilder }) => {
  const {
    state,
    addCalendarEntry,
    updateCalendarEntryStatus,
    queueApprovalItem,
    launchAiManagerWithCommand,
    pushToast,
  } = useCrm();

  const [liveStatus, setLiveStatus] = useState<IntegrationLiveCheck>({
    geminiConnected: true,
    mapsConfigured: false,
    supabaseConfigured: false,
  });
  const [statusLoading, setStatusLoading] = useState(false);

  // Calendar add form
  const [calDate, setCalDate] = useState(PROTOTYPE_TODAY);
  const [calTime, setCalTime] = useState('10:00 AM');
  const [calTitle, setCalTitle] = useState('');
  const [calChannel, setCalChannel] = useState('Instagram');
  const [calLocality, setCalLocality] = useState<string>('Tiruchanur');
  const [calLang, setCalLang] = useState<MarketingCalendarEntry['language']>('Telugu + English');
  const [calNotes, setCalNotes] = useState('');

  const fetchIntegrationStatus = async () => {
    setStatusLoading(true);
    try {
      const resp = await fetch('/api/integrations/status');
      if (resp.ok) {
        const data = await resp.json();
        setLiveStatus(data);
      }
    } catch {
      // keep fallback honest defaults
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    void fetchIntegrationStatus();
  }, []);

  const calendarEntries = useMemo(
    () => (state.calendarEntries || []).slice().sort((a, b) => a.date.localeCompare(b.date)),
    [state.calendarEntries]
  );

  const packages = state.campaignPackages || [];
  const adCampaigns = state.adCampaigns || [];

  const channelsMatrix = useMemo(() => {
    const metaQueue = adCampaigns.filter((c) => c.channel === 'Meta (Instagram + Facebook)').length;
    const ytQueue = adCampaigns.filter((c) => c.channel === 'YouTube Ads').length;
    const waQueue = adCampaigns.filter((c) => c.channel === 'WhatsApp Business Broadcast').length;
    const calCount = (ch: string) =>
      calendarEntries.filter((e) => e.channel.toLowerCase().includes(ch.toLowerCase())).length;
    const approvedAssets = state.marketingAssets.filter(
      (a) => a.status === 'Approved' || a.status === 'Published'
    ).length;

    return [
      {
        channel: 'Facebook',
        connection: 'Configured, Not Connected' as ConnectionReadinessState,
        readiness: `${approvedAssets} approved bilingual assets ready; ${calCount('Facebook')} scheduled calendar slots`,
        queueCount: metaQueue + calCount('Facebook'),
        notes: 'Requires Meta Page OAuth token & Graph API publisher worker before live autoposting.',
      },
      {
        channel: 'Instagram',
        connection: 'Configured, Not Connected' as ConnectionReadinessState,
        readiness: `${calCount('Instagram')} calendar slots · Reels & poster briefs ready`,
        queueCount: metaQueue + calCount('Instagram'),
        notes: 'Requires Instagram Business Graph API link to publish Reels/carousels directly.',
      },
      {
        channel: 'Meta Ads',
        connection: 'Configured, Not Connected' as ConnectionReadinessState,
        readiness: `${metaQueue} campaign drafts queued with Tirupati locality & UTM tags`,
        queueCount: metaQueue,
        notes: 'Ad budget & campaign creation require Meta Marketing API access token and Founder approval.',
      },
      {
        channel: 'WhatsApp Business',
        connection: 'Configured, Not Connected' as ConnectionReadinessState,
        readiness: `${waQueue} broadcast queues · ${state.automationRules.filter((r) => r.active).length} stage auto-rules · ${state.buildingContacts.filter((bc) => bc.consentStatus === 'Granted').length} consented contacts`,
        queueCount: waQueue + (state.approvalQueue || []).filter((a) => a.status === 'Pending' && a.channel.includes('WhatsApp')).length,
        notes: 'AI replies & stage messages work locally for rep copy/send; Cloud API dispatch needs WABA verification.',
      },
      {
        channel: 'Website and landing pages',
        connection: 'Demo / Simulated' as ConnectionReadinessState,
        readiness: `UTM generator + inbound webhook simulator active (${calCount('Website') + calCount('Landing')} scheduled)`,
        queueCount: calCount('Website') + calCount('Landing'),
        notes: 'Landing form schema (POST /api/webhooks/inbound-lead) ready to point from ivakus.in.',
      },
      {
        channel: 'YouTube',
        connection: 'Configured, Not Connected' as ConnectionReadinessState,
        readiness: `${ytQueue} ad queues · ${state.marketingAssets.filter((a) => a.assetFormat === 'Video' || a.assetFormat === 'Reel').length} video scripts ready`,
        queueCount: ytQueue + calCount('YouTube'),
        notes: 'Requires YouTube Data API OAuth & rendered MP4 upload pipeline.',
      },
      {
        channel: 'QR campaigns',
        connection: 'Connected' as ConnectionReadinessState,
        readiness: `Live SVG QR & Launch Kit generator inside Studio + Rep Adoption Kit`,
        queueCount: state.adoptionSnapshots.length,
        notes: 'Operational locally for gate posters & resident notice-board invite kits.',
      },
      {
        channel: 'Referral campaigns',
        connection: 'Connected' as ConnectionReadinessState,
        readiness: `Tracked via CRM Lead Source "Referral" (${state.buildings.filter((b) => b.prospectSource === 'Referral').length} buildings)`,
        queueCount: state.buildings.filter((b) => b.prospectSource === 'Referral').length,
        notes: 'Reps can share bilingual referral cards in Sales Content Kit & log source attribution.',
      },
      {
        channel: 'Offline marketing activities',
        connection: 'Connected' as ConnectionReadinessState,
        readiness: `Exportable Branded SVG Posters + Snap Gate Nameboard + Printable checklists`,
        queueCount: calCount('Offline') + state.marketingAssets.filter((a) => a.assetFormat === 'Poster/image').length,
        notes: 'Fully operational for Tirupati field sweeps, watchman handoffs & notice board flyers.',
      },
    ];
  }, [adCampaigns, calendarEntries, state]);

  const integrationReadinessRows: Array<{
    system: string;
    status: ConnectionReadinessState;
    details: string;
  }> = [
    {
      system: 'Gemini API',
      status: liveStatus.geminiConnected ? 'Connected' : 'Configured, Not Connected',
      details: liveStatus.geminiConnected
        ? 'Live on server (/api/gemini/daily-briefing, campaign-package, growth-manager, asset, hooks, whatsapp-qualifier, voice-note, gate-scan, voice-autofill, web-discovery).'
        : 'Server missing valid GEMINI_API_KEY.',
    },
    {
      system: 'Supabase',
      status: liveStatus.supabaseConfigured ? 'Connected' : 'Requires Developer Implementation',
      details: liveStatus.supabaseConfigured
        ? 'Environment keys present — wire persistent tables in production backend.'
        : 'CRM currently runs in browser localStorage. Karthik/Claude need to provision Supabase/Postgres tables + auth for multi-device rep sync.',
    },
    {
      system: 'Meta Marketing API',
      status: 'Configured, Not Connected',
      details: 'Campaign payloads, Tirupati locality targeting, and UTM links are structured in Run Ads; Ad Manager token & Lead Gen webhook remain to be connected.',
    },
    {
      system: 'WhatsApp Business Cloud API',
      status: 'Configured, Not Connected',
      details: 'Consent tracking, cooldown caps, and 30-sec Gemini AI qualifier work locally; Meta WABA template IDs & webhook endpoints remain to be wired.',
    },
    {
      system: 'Website forms & webhooks',
      status: 'Demo / Simulated',
      details: 'POST /api/webhooks/inbound-lead contract & Sample Enquiry Tester work locally; connect live ivakus.in enquiry forms in production.',
    },
    {
      system: 'Ivakus product backend',
      status: 'Requires Developer Implementation',
      details: 'Two-way sync contracts (Day-0 9 societies import, 4-check onboarding webhook, resident join/adoption telemetry) defined in Tech Spec.',
    },
    {
      system: 'Social publishing services',
      status: 'Requires Developer Implementation',
      details: 'Campaign Calendar & Approval Centre queue Facebook, Instagram, and YouTube posts honestly; automated OAuth publishing worker is not yet attached.',
    },
    {
      system: 'Video and image generation services',
      status: 'Configured, Not Connected',
      details: 'Branded SVG Poster export & Gemini Telugu TTS (.wav) run live; high-res Imagen / Veo / Canva batch render worker contract documented for backend.',
    },
  ];

  const handleAddCalendar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!calTitle.trim()) return;
    addCalendarEntry({
      date: calDate || PROTOTYPE_TODAY,
      timeSlot: calTime,
      title: calTitle.trim(),
      channel: calChannel,
      localityFocus: calLocality,
      language: calLang,
      status: 'Planned',
      notes: calNotes.trim() || undefined,
    });
    setCalTitle('');
    setCalNotes('');
  };

  const handleSendSlotForApproval = (slot: MarketingCalendarEntry) => {
    updateCalendarEntryStatus(slot.id, 'Pending Approval');
    queueApprovalItem({
      itemType: 'CALENDAR_POST',
      title: slot.title,
      summary: `${slot.date} (${slot.timeSlot}) · Target: ${slot.localityFocus} · Language: ${slot.language}`,
      channel: slot.channel,
      proposedBy: 'Marketing Studio Calendar',
      impactSummary: `Scheduled distribution slot for ${slot.localityFocus}`,
      previewEn: slot.notes || `${slot.title} via ${slot.channel}`,
    });
  };

  if (subView === 'calendar') {
    return (
      <div className="space-y-4">
        <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-burgundy-700" />
              <span>Campaign Calendar &amp; Publishing Schedule</span>
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Plan bilingual Tirupati posts across channels, send slots for human approval, or let the AI Growth Manager propose the week’s calendar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => launchAiManagerWithCommand("Prepare this week's marketing calendar")}
              className="h-8 px-3 rounded border border-burgundy-200 bg-burgundy-50 hover:bg-burgundy-100/70 text-xs font-medium text-burgundy-800 inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Plan Week</span>
            </button>
            <button
              type="button"
              onClick={onOpenApprovalCentre}
              className="h-8 px-3 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Approval Centre</span>
            </button>
          </div>
        </div>

        {/* Add Calendar Slot */}
        <form
          onSubmit={handleAddCalendar}
          className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3"
        >
          <div className="text-xs font-semibold text-zinc-900">Schedule New Content Slot</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <input
              type="date"
              value={calDate}
              onChange={(e) => setCalDate(e.target.value)}
              className="h-8 px-2.5 text-xs font-mono border border-zinc-200 rounded"
            />
            <input
              type="text"
              value={calTime}
              onChange={(e) => setCalTime(e.target.value)}
              placeholder="Time slot"
              className="h-8 px-2.5 text-xs border border-zinc-200 rounded"
            />
            <select
              value={calChannel}
              onChange={(e) => setCalChannel(e.target.value)}
              className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
            >
              <option value="Instagram">Instagram</option>
              <option value="Facebook">Facebook</option>
              <option value="Meta Ads">Meta Ads</option>
              <option value="WhatsApp Business">WhatsApp Business</option>
              <option value="YouTube">YouTube</option>
              <option value="Website & Landing Page">Website &amp; Landing Page</option>
              <option value="QR Campaign">QR Campaign</option>
              <option value="Offline Poster">Offline Poster</option>
            </select>
            <select
              value={calLocality}
              onChange={(e) => setCalLocality(e.target.value)}
              className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
            >
              <option value="All Tirupati">All Tirupati</option>
              {TIRUPATI_LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
            <select
              value={calLang}
              onChange={(e) => setCalLang(e.target.value as MarketingCalendarEntry['language'])}
              className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
            >
              <option value="Telugu + English">Telugu + English</option>
              <option value="Telugu">Telugu</option>
              <option value="English">English</option>
            </select>
            <button
              type="submit"
              className="h-8 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Slot</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={calTitle}
              onChange={(e) => setCalTitle(e.target.value)}
              placeholder="Content title (e.g. Zero Annual Fee Reel for MR Palli)"
              className="h-8 px-2.5 text-xs border border-zinc-200 rounded"
            />
            <input
              type="text"
              value={calNotes}
              onChange={(e) => setCalNotes(e.target.value)}
              placeholder="Brief notes or asset reference"
              className="h-8 px-2.5 text-xs border border-zinc-200 rounded"
            />
          </div>
        </form>

        {/* Calendar Entries */}
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] text-zinc-500">
                  <th className="py-2.5 px-3 font-medium">Date &amp; Time</th>
                  <th className="py-2.5 px-3 font-medium">Content &amp; Focus</th>
                  <th className="py-2.5 px-3 font-medium">Channel</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {calendarEntries.map((slot) => (
                  <tr key={slot.id} className="hover:bg-zinc-50/60">
                    <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-700 whitespace-nowrap">
                      <div>{slot.date}</div>
                      <div className="text-zinc-400">{slot.timeSlot}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-zinc-900">{slot.title}</div>
                      <div className="text-[11px] text-zinc-500">
                        {slot.localityFocus} · {slot.language}
                        {slot.notes ? ` · ${slot.notes}` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-zinc-700 whitespace-nowrap">
                      {slot.channel}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-semibold ${
                          slot.status === 'Completed' || slot.status === 'Approved'
                            ? 'text-emerald-700'
                            : slot.status === 'Pending Approval'
                              ? 'text-amber-700'
                              : slot.status === 'Scheduled'
                                ? 'text-sky-700'
                                : 'text-zinc-600'
                        }`}
                      >
                        {slot.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {slot.status === 'Planned' && (
                          <button
                            type="button"
                            onClick={() => handleSendSlotForApproval(slot)}
                            className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-burgundy-700"
                          >
                            Send to Approval
                          </button>
                        )}
                        {slot.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => updateCalendarEntryStatus(slot.id, 'Completed')}
                            className="h-7 px-2 rounded border border-zinc-200 bg-white hover:bg-emerald-50 text-[11px] text-emerald-700"
                          >
                            Mark Done
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Saved Full AI Campaign Packages */}
        {packages.length > 0 && (
          <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-burgundy-700" />
                <span>Saved Full Campaign Packages ({packages.length})</span>
              </div>
            </div>
            <div className="space-y-2">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="p-3 rounded-md border border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-zinc-900">{pkg.packageName}</div>
                    <div className="text-[11px] text-zinc-500">
                      {pkg.localities.join(', ')} · {pkg.distributionSchedule.length} calendar slots ·{' '}
                      <span className="font-semibold text-zinc-700">{pkg.status}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${pkg.packageName}\n\nStrategy: ${pkg.strategy}\n\nEN: ${pkg.englishHeadline}\n${pkg.englishBody}\n\nTE: ${pkg.teluguHeadline}\n${pkg.teluguBody}\n\nWhatsApp: ${pkg.whatsappCommunication}`
                      );
                      pushToast({ type: 'success', title: 'Campaign Package copied' });
                    }}
                    className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700"
                  >
                    Copy Full Package
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (subView === 'readiness') {
    return (
      <div className="space-y-4">
        <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
              <ServerCog className="w-4 h-4 text-burgundy-700" />
              <span>Integration Readiness Matrix</span>
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Truthful live server &amp; environment status. Unconnected channels never claim live external publishing.
            </p>
          </div>
          <button
            type="button"
            disabled={statusLoading}
            onClick={() => void fetchIntegrationStatus()}
            className="h-8 px-3 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${statusLoading ? 'animate-spin' : ''}`} />
            <span>Re-check Live Server</span>
          </button>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] text-zinc-500">
                  <th className="py-2.5 px-3.5 font-medium">System / API</th>
                  <th className="py-2.5 px-3.5 font-medium">Status</th>
                  <th className="py-2.5 px-3.5 font-medium">Honest Operational Scope</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {integrationReadinessRows.map((row) => (
                  <tr key={row.system} className="hover:bg-zinc-50/60">
                    <td className="py-2.5 px-3.5 font-semibold text-zinc-900 whitespace-nowrap">
                      {row.system}
                    </td>
                    <td className={`py-2.5 px-3.5 whitespace-nowrap ${getStatusTone(row.status)}`}>
                      {row.status}
                    </td>
                    <td className="py-2.5 px-3.5 text-zinc-600 leading-relaxed">{row.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Default: 9-Channel Distribution Control Centre
  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-burgundy-700" />
            <span>Distribution Control Centre (9 Channels)</span>
          </h3>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            Track real connection state, approval gates, queued campaigns, and readiness across every online &amp; offline channel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onJumpToCampaignBuilder}
            className="h-8 px-3 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-burgundy-700" />
            <span>Generate Campaign Package</span>
          </button>
          <button
            type="button"
            onClick={onJumpToAdQueue}
            className="h-8 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Open Ad Queue &amp; UTM</span>
          </button>
        </div>
      </div>

      <div className="px-3.5 py-2.5 rounded-md border border-amber-200 bg-amber-50/70 text-xs text-amber-900 flex items-start gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
        <span>
          <strong>No Fake Channel State:</strong> Only local QR, Referral attribution, and Offline printable flyers are live today. External APIs (Facebook, Instagram, Meta Ads, WhatsApp Cloud, YouTube) remain truthfully marked <strong>Configured, Not Connected</strong> until production tokens are attached.
        </span>
      </div>

      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] text-zinc-500">
                <th className="py-2.5 px-3.5 font-medium">Channel</th>
                <th className="py-2.5 px-3.5 font-medium">Connection Status</th>
                <th className="py-2.5 px-3.5 font-medium text-right">Queued / Active</th>
                <th className="py-2.5 px-3.5 font-medium">Publishing Readiness &amp; Next Engineering Step</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {channelsMatrix.map((row) => (
                <tr key={row.channel} className="hover:bg-zinc-50/60">
                  <td className="py-3 px-3.5 font-semibold text-zinc-900 whitespace-nowrap">
                    {row.channel}
                  </td>
                  <td className={`py-3 px-3.5 whitespace-nowrap text-xs ${getStatusTone(row.connection)}`}>
                    {row.connection}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono tabular-nums font-semibold text-zinc-900">
                    {row.queueCount}
                  </td>
                  <td className="py-3 px-3.5">
                    <div className="text-zinc-800">{row.readiness}</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">{row.notes}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
