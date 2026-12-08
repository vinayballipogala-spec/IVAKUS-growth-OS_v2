import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Send,
  MessageCircle,
  Play,
  Pause,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  AlertTriangle,
  Video,
  FileImage,
  Sparkles,
  Clock,
  ShieldAlert,
  Languages,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  buildPersonalizedAssetMessage,
  canGenerateResidentInviteQr,
  formatDateTime,
  formatShortDate,
  getPrimaryOpportunity,
  getStageAssetStatus,
  getStageMeta,
  isAssetDistributionReady,
} from '../../services/crmUtils';
import { ConsentBadge, StageBadge } from '../ui/Badges';
import { AssetShareEvent, MarketingAsset } from '../../types/crm';

export type AssetModalMode = 'crm_campaign' | 'rep_whatsapp' | 'in_person';

interface AssetActionModalProps {
  buildingId: string;
  initialAssetId?: string;
  initialMode?: AssetModalMode;
  onClose: () => void;
}

export const AssetActionModal: React.FC<AssetActionModalProps> = ({
  buildingId,
  initialAssetId,
  initialMode = 'crm_campaign',
  onClose,
}) => {
  const { state, currentUser, shareAssetWithBuilding, updateMarketingAssetStatus, pushToast } = useCrm();
  const isFieldRep = currentUser.role === 'Field Executive';

  const building = state.buildings.find((b) => b.id === buildingId);
  const opp = building ? getPrimaryOpportunity(state.opportunities, building.id) : undefined;
  const adoption = building
    ? state.adoptionSnapshots.find((a) => a.buildingId === building.id)
    : undefined;
  const onboarding = building
    ? state.onboardingRecords.find((r) => r.buildingId === building.id)
    : undefined;

  const contactsForBuilding = useMemo(() => {
    if (!building) return [];
    return state.buildingContacts
      .filter((bc) => bc.buildingId === building.id)
      .map((bc) => ({
        link: bc,
        contact: state.contacts.find((c) => c.id === bc.contactId),
      }))
      .filter((x): x is { link: typeof x.link; contact: NonNullable<typeof x.contact> } =>
        Boolean(x.contact)
      );
  }, [building, state.buildingContacts, state.contacts]);

  const primaryContactEntry =
    contactsForBuilding.find((c) => c.contact.id === opp?.primaryContactId) ||
    contactsForBuilding[0];

  const recentDemoObjections = useMemo(() => {
    if (!building) return [];
    return state.demos
      .filter((d) => d.buildingId === building.id)
      .flatMap((d) => d.objectionsRaised || []);
  }, [state.demos, building]);

  const hasScheduledDemo = useMemo(() => {
    if (!building) return false;
    return state.demos.some((d) => d.buildingId === building.id && d.status === 'Scheduled');
  }, [state.demos, building]);

  const playbook = useMemo(() => {
    if (!building) return null;
    return getStageAssetStatus(building, opp, state.marketingAssets, state.assetShares, adoption, {
      contactRole: primaryContactEntry?.link.role,
      preferredLanguage: primaryContactEntry?.contact.preferredLanguage,
      recentDemoObjections,
      hasScheduledDemo,
    });
  }, [
    building,
    opp,
    state.marketingAssets,
    state.assetShares,
    adoption,
    primaryContactEntry,
    recentDemoObjections,
    hasScheduledDemo,
  ]);

  const defaultAssetId = useMemo(() => {
    if (initialAssetId && state.marketingAssets.some((a) => a.id === initialAssetId)) {
      return initialAssetId;
    }
    return (
      playbook?.primaryMissingAsset?.id ||
      playbook?.recommendedAssets[0]?.id ||
      state.marketingAssets[0]?.id ||
      ''
    );
  }, [initialAssetId, playbook, state.marketingAssets]);

  const [selectedAssetId, setSelectedAssetId] = useState<string>(defaultAssetId);
  const [showAllAssets, setShowAllAssets] = useState(false);
  const [mode, setMode] = useState<AssetModalMode>(initialMode);
  const [selectedContactId, setSelectedContactId] = useState<string>(
    opp?.primaryContactId || contactsForBuilding[0]?.contact.id || ''
  );
  const [showcaseLang, setShowcaseLang] = useState<'te' | 'en'>(
    primaryContactEntry?.contact.preferredLanguage === 'English' ? 'en' : 'te'
  );
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const [shareNote, setShareNote] = useState('');
  const [nextActionText, setNextActionText] = useState(opp?.nextAction || '');
  const [deliveryStatus, setDeliveryStatus] =
    useState<AssetShareEvent['deliveryStatus']>('Sent');

  const selectedAsset: MarketingAsset | undefined =
    state.marketingAssets.find((a) => a.id === selectedAssetId) ||
    state.marketingAssets[0];

  const selectedContactEntry = contactsForBuilding.find(
    (c) => c.contact.id === selectedContactId
  );

  useEffect(() => {
    if (!building || !selectedAsset) return;
    setCustomMessage(
      buildPersonalizedAssetMessage(selectedAsset, building, selectedContactEntry?.contact)
    );
    setActiveChapterIdx(0);
    setIsPlaying(false);
  }, [building, selectedAsset, selectedContactEntry?.contact]);

  useEffect(() => {
    if (!isPlaying || !selectedAsset?.videoChapters?.length) return;
    const chaptersLen = selectedAsset.videoChapters.length;
    const timer = setInterval(() => {
      setActiveChapterIdx((prev) => {
        if (prev >= chaptersLen - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 3200);
    return () => clearInterval(timer);
  }, [isPlaying, selectedAsset]);

  if (!building || !playbook || !selectedAsset) return null;

  const displayedAssets = showAllAssets
    ? state.marketingAssets.filter(
        (a) =>
          !a.distributionChannels?.includes('Internal Only') &&
          (!isFieldRep || isAssetDistributionReady(a.status))
      )
    : playbook.recommendedAssets.length > 0
      ? playbook.recommendedAssets.filter((a) => !isFieldRep || isAssetDistributionReady(a.status))
      : state.marketingAssets.filter(
          (a) =>
            !a.distributionChannels?.includes('Internal Only') &&
            (!isFieldRep || isAssetDistributionReady(a.status))
        );

  const isSelectedShared = playbook.sharedAssetIds.has(selectedAsset.id);
  const selectedAssetLastShare = playbook.buildingShares.find(
    (s) => s.assetId === selectedAsset.id
  );
  const selectedReasons = playbook.recommendationReasons[selectedAsset.id] || [];
  const isReady = isAssetDistributionReady(selectedAsset.status);

  const qrGate =
    selectedAsset.category === 'Resident Launch' && selectedAsset.assetFormat === 'QR code'
      ? canGenerateResidentInviteQr(building, opp, onboarding)
      : { allowed: true, reason: '' };

  const stageMeta = getStageMeta(opp?.stage || 'PROSPECTING');
  const consentStatus = selectedContactEntry?.link.consentStatus;
  const cleanPhoneDigits = (selectedContactEntry?.contact.phone || '').replace(/\D/g, '');
  const waPhone =
    cleanPhoneDigits.length === 10
      ? `91${cleanPhoneDigits}`
      : cleanPhoneDigits.startsWith('91')
        ? cleanPhoneDigits
        : cleanPhoneDigits;

  const waHref = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(customMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(customMessage)}`;

  const handleCopyMessage = () => {
    navigator.clipboard?.writeText(customMessage);
    pushToast({ type: 'success', title: 'Personalized message copied' });
  };

  const handleSendCrmCampaign = () => {
    const ok = shareAssetWithBuilding({
      assetId: selectedAsset.id,
      buildingId: building.id,
      contactId: selectedContactId || undefined,
      channel: 'CRM WhatsApp Campaign',
      deliveryStatus: 'Delivered',
      nextAction: nextActionText,
      notes: shareNote.trim() || `Sent ${selectedAsset.code} via CRM WhatsApp Campaign`,
    });
    if (ok) onClose();
  };

  const handleLogRepWhatsapp = () => {
    const ok = shareAssetWithBuilding({
      assetId: selectedAsset.id,
      buildingId: building.id,
      contactId: selectedContactId || undefined,
      channel: 'Rep WhatsApp',
      deliveryStatus,
      nextAction: nextActionText,
      notes: shareNote.trim() || `Shared ${selectedAsset.code} directly via rep WhatsApp`,
    });
    if (ok) onClose();
  };

  const handleMarkShownInPerson = () => {
    const ok = shareAssetWithBuilding({
      assetId: selectedAsset.id,
      buildingId: building.id,
      contactId: selectedContactId || undefined,
      channel: 'In-Person Showcase',
      deliveryStatus: 'Shown In-Person',
      nextAction: nextActionText,
      notes:
        shareNote.trim() ||
        `Presented ${selectedAsset.code} (${selectedAsset.assetFormat}) in ${showcaseLang === 'te' ? 'Telugu' : 'English'} on-site`,
    });
    if (ok) onClose();
  };

  const chapters = selectedAsset.videoChapters || [];
  const activeChapter = chapters[activeChapterIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-zinc-900/45 backdrop-blur-[1px]">
      <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-zinc-200 bg-zinc-50/80 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-zinc-900 truncate">
                {building.name}
              </span>
              <span className="font-mono text-[11px] text-zinc-400">
                {building.publicRef}
              </span>
              {opp && <StageBadge stage={opp.stage} compact />}
            </div>
            <div className="text-xs text-zinc-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                {building.locality} · {building.estimatedFlats} flats
              </span>
              <span className="text-zinc-300">·</span>
              <span>
                Stage Playbook:{' '}
                <strong className="font-medium text-zinc-800">
                  {playbook.sharedStageAssets.length}/{playbook.approvedRecommended.length}
                </strong>{' '}
                ready stage assets shared
              </span>
              {opp?.mainObjection && opp.mainObjection !== 'None logged yet' && (
                <>
                  <span className="text-zinc-300">·</span>
                  <span className="text-amber-700">Objection: {opp.mainObjection}</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-200/60 shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main 2-Column Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200">
          {/* Left Column: Stage Assets & Share Status */}
          <div className="lg:col-span-4 p-4 space-y-3 bg-zinc-50/40">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-zinc-900">
                {showAllAssets
                  ? `All External Assets (${displayedAssets.length})`
                  : `${stageMeta.shortLabel} Recommended (${displayedAssets.length})`}
              </div>
              <button
                type="button"
                onClick={() => setShowAllAssets((v) => !v)}
                className="text-[11px] font-medium text-burgundy-700 hover:underline whitespace-nowrap"
              >
                {showAllAssets ? 'Stage Recommended' : 'All Library'}
              </button>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {displayedAssets.map((asset) => {
                const isSelected = asset.id === selectedAsset.id;
                const shared = playbook.sharedAssetIds.has(asset.id);
                const shareEvt = playbook.buildingShares.find((s) => s.assetId === asset.id);
                const assetReady = isAssetDistributionReady(asset.status);
                const reasons = playbook.recommendationReasons[asset.id] || [];

                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSelectedAssetId(asset.id)}
                    className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-1 ${
                      isSelected
                        ? 'bg-white border-burgundy-700 ring-1 ring-burgundy-700/20'
                        : 'bg-white border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {asset.mediaFormat === 'Video Explainer' ? (
                          <Video className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                        ) : (
                          <FileImage className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        )}
                        <span className="font-mono text-[11px] font-semibold text-burgundy-700">
                          {asset.code}
                        </span>
                      </div>

                      {!assetReady ? (
                        <span className="text-[10px] font-medium text-amber-700">
                          {asset.status}
                        </span>
                      ) : shared ? (
                        <span className="text-[10px] font-medium text-emerald-700 flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Shared</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-rose-700">
                          Not shared
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-medium text-zinc-900 leading-snug">
                      {asset.title}
                    </div>

                    <div className="text-[10px] text-zinc-500 flex flex-wrap items-center gap-1">
                      <span>{asset.assetFormat}</span>
                      <span>·</span>
                      <span>{asset.targetAudience}</span>
                      <span>·</span>
                      <span>{asset.language}</span>
                    </div>

                    {reasons.length > 0 && !shareEvt && (
                      <div className="text-[10px] text-burgundy-700 truncate">
                        Why: {reasons[0]}
                      </div>
                    )}

                    {shareEvt && (
                      <div className="text-[10px] text-emerald-700 pt-0.5">
                        {shareEvt.deliveryStatus} via {shareEvt.channel} ({formatShortDate(shareEvt.timestamp)})
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Recent Asset History on this building */}
            <div className="pt-2 border-t border-zinc-200 space-y-1.5">
              <div className="text-[11px] font-semibold text-zinc-700">
                Share Audit Trail ({playbook.buildingShares.length})
              </div>
              {playbook.buildingShares.length === 0 ? (
                <div className="text-[11px] text-zinc-500">
                  No creatives or videos shared with {building.name} yet.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {playbook.buildingShares.slice(0, 5).map((sh) => {
                    const a = state.marketingAssets.find((m) => m.id === sh.assetId);
                    const sender = state.teamMembers.find((m) => m.id === sh.sentById);
                    return (
                      <div
                        key={sh.id}
                        className="text-[11px] p-2 rounded border border-zinc-200/80 bg-white space-y-0.5"
                      >
                        <div className="flex items-center justify-between font-medium text-zinc-800">
                          <span className="font-mono text-burgundy-700">{a?.code || sh.assetId}</span>
                          <span className="text-[10px] text-zinc-500">{sh.deliveryStatus}</span>
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          {sh.channel} · {sender?.name.split(' ')[0]} ·{' '}
                          {formatShortDate(sh.timestamp)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Context + 3 Execution Channels */}
          <div className="lg:col-span-8 p-4 sm:p-5 space-y-4">
            {/* Why Recommended + Bilingual Indicator */}
            <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5 min-w-0">
                <div className="font-semibold text-zinc-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                  <span>{selectedAsset.code} · {selectedAsset.purpose}</span>
                </div>
                <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-2">
                  <span>Audience: <strong className="text-zinc-700">{selectedAsset.targetAudience}</strong></span>
                  <span>·</span>
                  <span>Format: <strong className="text-zinc-700">{selectedAsset.assetFormat}</strong></span>
                  {selectedReasons.length > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-burgundy-700 font-medium">{selectedReasons.join(' · ')}</span>
                    </>
                  )}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border border-zinc-200 bg-white text-zinc-700 shrink-0">
                <Languages className="w-3 h-3" />
                <span>{selectedAsset.language}</span>
              </span>
            </div>

            {!qrGate.allowed && (
              <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                <div>{qrGate.reason}</div>
              </div>
            )}

            {/* Recipient Selector & Approval Warning */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200">
              <div className="flex-1 min-w-0">
                <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                  Recipient Committee / Building Contact
                </label>
                {contactsForBuilding.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedContactId}
                      onChange={(e) => setSelectedContactId(e.target.value)}
                      className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-900"
                    >
                      {contactsForBuilding.map(({ link, contact }) => (
                        <option key={contact.id} value={contact.id}>
                          {contact.fullName} ({link.role}) · {contact.preferredLanguage} · {contact.phone}
                        </option>
                      ))}
                    </select>
                    {selectedContactEntry && (
                      <ConsentBadge status={selectedContactEntry.link.consentStatus} />
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-amber-700 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      No committee phone logged yet — you can still show the video/creative in person.
                    </span>
                  </div>
                )}
              </div>

              {!isReady && (
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
                  <span className="text-[11px] text-amber-900 font-medium">
                    Status: {selectedAsset.status}
                  </span>
                  {!isFieldRep && selectedAsset.status !== 'Required' && (
                    <button
                      type="button"
                      onClick={() => updateMarketingAssetStatus(selectedAsset.id, 'Approved')}
                      className="h-6 px-2 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-medium whitespace-nowrap"
                    >
                      Approve Now
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 3 Execution Mode Tabs */}
            <div className="inline-flex flex-wrap rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('crm_campaign')}
                className={`px-3 py-1.5 rounded font-medium flex items-center gap-1.5 whitespace-nowrap ${
                  mode === 'crm_campaign'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>CRM WhatsApp Campaign</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('rep_whatsapp')}
                className={`px-3 py-1.5 rounded font-medium flex items-center gap-1.5 whitespace-nowrap ${
                  mode === 'rep_whatsapp'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Share via My WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('in_person')}
                className={`px-3 py-1.5 rounded font-medium flex items-center gap-1.5 whitespace-nowrap ${
                  mode === 'in_person'
                    ? 'bg-white text-burgundy-800 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Show Video / Creative Now</span>
              </button>
            </div>

            {isSelectedShared && selectedAssetLastShare && (
              <div className="p-2.5 rounded-md bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>
                    Shared via <strong>{selectedAssetLastShare.channel}</strong> ({selectedAssetLastShare.deliveryStatus}) on{' '}
                    {formatDateTime(selectedAssetLastShare.timestamp)}
                  </span>
                </span>
                <span className="text-[11px] text-emerald-800 font-mono">
                  Opens: {selectedAssetLastShare.openObserved ? 'Observed' : 'Not tracked'}
                </span>
              </div>
            )}

            {/* MODE 1: CRM WHATSAPP CAMPAIGN */}
            {mode === 'crm_campaign' && (
              <div className="space-y-3">
                {consentStatus === 'Withdrawn' && (
                  <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                    <div>
                      <strong>Campaign Blocked (DPDP Consent Withdrawn):</strong> Switch to{' '}
                      <strong>Show Video / Creative Now</strong> during a physical visit.
                    </div>
                  </div>
                )}
                {consentStatus === 'Pending' && (
                  <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <strong>WhatsApp Consent Pending:</strong> Contact has not confirmed Notice B-1 opt-in yet.
                    </div>
                  </div>
                )}

                <div className="p-3.5 rounded-md border border-zinc-200 bg-zinc-50/60 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span className="font-semibold uppercase tracking-wide">
                      Official Ivakus WhatsApp Template · {selectedAsset.code}
                    </span>
                    <span className="font-mono">QR Ref: {selectedAsset.qrCodeRef}</span>
                  </div>
                  <div className="text-xs text-zinc-800 whitespace-pre-line leading-relaxed bg-white p-3 rounded border border-zinc-200">
                    {customMessage}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                      Campaign dispatch note
                    </label>
                    <input
                      type="text"
                      value={shareNote}
                      onChange={(e) => setShareNote(e.target.value)}
                      placeholder={`e.g. Pushed ${selectedAsset.code} for ${stageMeta.label}`}
                      className="w-full h-8 px-3 text-xs border border-zinc-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                      Next Action after share
                    </label>
                    <input
                      type="text"
                      value={nextActionText}
                      onChange={(e) => setNextActionText(e.target.value)}
                      placeholder="e.g. Call Treasurer tomorrow 11 AM"
                      className="w-full h-8 px-3 text-xs border border-zinc-200 rounded-md"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-zinc-500">
                    Logs share event &amp; activity · Opens tracked only when link/QR pinged
                  </span>
                  <button
                    type="button"
                    disabled={
                      consentStatus === 'Withdrawn' || !isReady || !qrGate.allowed
                    }
                    onClick={handleSendCrmCampaign}
                    className="h-9 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>1-Tap Send via CRM Campaign</span>
                  </button>
                </div>
              </div>
            )}

            {/* MODE 2: SHARE VIA REP WHATSAPP */}
            {mode === 'rep_whatsapp' && (
              <div className="space-y-3">
                <div className="text-xs text-zinc-600">
                  Edit the message below, open WhatsApp to{' '}
                  <strong>{selectedContactEntry?.contact.fullName || 'the committee'}</strong>,
                  and log delivery status honestly (WhatsApp read receipts are not auto-tracked).
                </div>

                <textarea
                  rows={5}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  className="w-full p-3 text-xs border border-zinc-200 rounded-md leading-relaxed focus:outline-none focus:border-burgundy-700"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                      Delivery Status
                    </label>
                    <select
                      value={deliveryStatus}
                      onChange={(e) =>
                        setDeliveryStatus(e.target.value as AssetShareEvent['deliveryStatus'])
                      }
                      className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                    >
                      <option value="Sent">Sent (Open not tracked)</option>
                      <option value="Delivered">Delivered (Double-tick confirmed)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                      Next Action
                    </label>
                    <input
                      type="text"
                      value={nextActionText}
                      onChange={(e) => setNextActionText(e.target.value)}
                      className="w-full h-8 px-3 text-xs border border-zinc-200 rounded-md"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyMessage}
                      className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Text</span>
                    </button>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 px-3 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-medium text-emerald-800 flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open in WhatsApp</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    disabled={!isReady || !qrGate.allowed}
                    onClick={handleLogRepWhatsapp}
                    className="h-8 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-45 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Sent via My WhatsApp</span>
                  </button>
                </div>
              </div>
            )}

            {/* MODE 3: IN-PERSON VIDEO / CREATIVE PRESENTER */}
            {mode === 'in_person' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-zinc-600">
                    Field Presentation Mode — show directly to Secretary / Watchman / Committee
                  </div>
                  <div className="inline-flex rounded border border-zinc-200 bg-zinc-50 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setShowcaseLang('te')}
                      className={`px-2.5 py-0.5 rounded font-medium ${
                        showcaseLang === 'te' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                      }`}
                    >
                      తెలుగు (Telugu)
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowcaseLang('en')}
                      className={`px-2.5 py-0.5 rounded font-medium ${
                        showcaseLang === 'en' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>

                {selectedAsset.mediaFormat === 'Video Explainer' && chapters.length > 0 ? (
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 text-white p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                      <span className="font-mono text-burgundy-300">
                        {selectedAsset.code} · {selectedAsset.durationOrSpec || 'Video Explainer'}
                      </span>
                      <span className="font-mono">
                        {building.name} ({building.estimatedFlats} flats)
                      </span>
                    </div>

                    <div className="rounded-md bg-zinc-900 border border-zinc-800 p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-emerald-400">
                          Chapter {activeChapterIdx + 1}/{chapters.length} · {activeChapter?.time}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsPlaying((p) => !p)}
                          className="h-7 px-3 rounded bg-burgundy-700 hover:bg-burgundy-600 text-white text-xs font-medium flex items-center gap-1.5"
                        >
                          {isPlaying ? (
                            <>
                              <Pause className="w-3 h-3" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3" />
                              <span>Play Storyboard</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="text-sm font-semibold text-white">
                        {activeChapter?.title}
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {activeChapter?.visualSummary}
                      </p>

                      <div className="pt-2 border-t border-zinc-800 text-xs text-zinc-200 leading-relaxed">
                        {showcaseLang === 'te' ? (
                          <div>
                            <div className="font-semibold text-white mb-0.5">
                              {selectedAsset.headlineTe}
                            </div>
                            <div className="text-zinc-300">{selectedAsset.bodyTe}</div>
                          </div>
                        ) : (
                          <div>
                            <div className="font-semibold text-white mb-0.5">
                              {selectedAsset.headlineEn}
                            </div>
                            <div className="text-zinc-300">{selectedAsset.bodyEn}</div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {chapters.map((ch, idx) => (
                        <button
                          key={ch.time}
                          type="button"
                          onClick={() => {
                            setActiveChapterIdx(idx);
                            setIsPlaying(false);
                          }}
                          className={`text-left p-2 rounded border text-[11px] transition-colors ${
                            idx === activeChapterIdx
                              ? 'border-burgundy-500 bg-burgundy-950/60 text-white'
                              : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <div className="font-mono text-[10px]">{ch.time}</div>
                          <div className="font-medium truncate mt-0.5">{ch.title}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border-2 border-burgundy-700/25 bg-white p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-200">
                      <div>
                        <div className="text-[11px] font-mono font-semibold text-burgundy-700 uppercase">
                          Ivakus Official Material · {building.locality}
                        </div>
                        <h4 className="text-base font-semibold text-zinc-900 mt-0.5">
                          {building.name} ({building.estimatedFlats} Flats)
                        </h4>
                      </div>
                      <div className="p-2 rounded border border-zinc-200 bg-zinc-50 text-center shrink-0">
                        <QrCode className="w-10 h-10 text-zinc-900 mx-auto" />
                        <div className="text-[9px] font-mono text-zinc-500 mt-0.5">
                          {selectedAsset.qrCodeRef}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-zinc-900 leading-snug">
                        {showcaseLang === 'te'
                          ? selectedAsset.headlineTe
                          : selectedAsset.headlineEn}
                      </div>
                      <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line">
                        {showcaseLang === 'te' ? selectedAsset.bodyTe : selectedAsset.bodyEn}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-500">
                      <span>100% Free Core Society App</span>
                      <span className="font-mono">
                        {onboarding?.productCommunityId
                          ? `ivakus.in/join/${building.publicRef}`
                          : `ivakus.in/kit/${selectedAsset.qrCodeRef}`}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <input
                    type="text"
                    value={shareNote}
                    onChange={(e) => setShareNote(e.target.value)}
                    placeholder="Optional visit note (e.g. Secretary saw walkthrough, agreed to Sunday demo)"
                    className="flex-1 min-w-[200px] h-8 px-3 text-xs border border-zinc-200 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={handleMarkShownInPerson}
                    className="h-8 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Shown In-Person</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
