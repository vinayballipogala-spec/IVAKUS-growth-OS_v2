import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  GitMerge,
  Loader2,
  MoreHorizontal,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  Calendar,
  ArrowRight,
  RefreshCw,
  Send,
  MapPin,
  Database,
  ShieldAlert,
  PauseCircle,
  X,
  XCircle,
  Ban,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  ActivityType,
  BuildingContact,
  CommunicationChannel,
  ConsentStatus,
  ContactRole,
  DemoAppointment,
  LeadSource,
  OpportunityDisposition,
  OpportunityStage,
  OpportunitySubStage,
  PreferredLanguage,
  TirupatiLocality,
} from '../../types/crm';
import {
  ACTIVITY_TYPES_22,
  computeQualificationScore,
  computeSlaStatus,
  CONTACT_ROLES,
  findContactByPhone,
  formatDateTime,
  formatFullDate,
  formatShortDate,
  getDaysInCurrentStage,
  getPrimaryOpportunity,
  getStageAssetStatus,
  getStageIndex,
  getStageMeta,
  getSubStageMeta,
  isOverdue,
  LEAD_SOURCES,
  PIPELINE_STAGES,
  PROTOTYPE_TODAY,
  SUB_STAGES_BY_STAGE,
  TIRUPATI_LOCALITIES,
} from '../../services/crmUtils';
import {
  ConsentBadge,
  DispositionBadge,
  StageBadge,
  SubStageBadge,
} from '../ui/Badges';
import {
  DispositionModal,
  RecordDemoOutcomeModal,
  ScheduleDemoModal,
  StageTransitionModal,
} from '../modals/StageTransitionModal';
import { AssetActionModal, AssetModalMode } from '../modals/AssetActionModal';
import { PipelineProgressBoard } from '../pipeline/PipelineProgressBoard';

export const BuildingDetailView: React.FC = () => {
  const {
    state,
    currentUser,
    selectedBuildingId,
    navigateToBuildingsWithFilter,
    buildingDetailTab,
    setBuildingDetailTab,
    openBuilding,
    updateBuilding,
    overrideOutOfSegment,
    addContactToBuilding,
    updateBuildingContactConsent,
    logActivity,
    createTask,
    reopenOpportunity,
    createNewOpportunityForBuilding,
    reassignOwner,
    flagDuplicateBuilding,
    mergeDuplicateBuilding,
    updateOnboardingChecks,
    verifyBuildingOnboarding,
    queueApprovalItem,
    pushToast,
    setActiveSection,
  } = useCrm();

  const building = useMemo(
    () => state.buildings.find((b) => b.id === selectedBuildingId),
    [state.buildings, selectedBuildingId]
  );

  // Quick Actions Drawer state
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);

  // Edit Building modal state
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editLocality, setEditLocality] = useState<TirupatiLocality>('Tiruchanur');
  const [editFlats, setEditFlats] = useState('30');
  const [editAddress, setEditAddress] = useState('');
  const [editMapPinUrl, setEditMapPinUrl] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Out-of-segment override state
  const [oosOverrideOpen, setOosOverrideOpen] = useState(false);
  const [oosOverrideReason, setOosOverrideReason] = useState('');

  // Quick follow-up task modal
  const [followupModalOpen, setFollowupModalOpen] = useState(false);
  const [fTitle, setFTitle] = useState('Follow-up with Committee');
  const [fDate, setFDate] = useState(PROTOTYPE_TODAY);
  const [fContext, setFContext] = useState('');

  // Reassign / Duplicate modals
  const [reassignOpen, setReassignOpen] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [reassignTasks, setReassignTasks] = useState(true);
  const [reassignReason, setReassignReason] = useState('');

  const [flagDupOpen, setFlagDupOpen] = useState(false);
  const [dupTargetId, setDupTargetId] = useState('');

  // Opportunity modals
  const [stageModalTarget, setStageModalTarget] = useState<OpportunityStage | null>(null);
  const [stageModalSubStage, setStageModalSubStage] = useState<OpportunitySubStage | undefined>(
    undefined
  );
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [dispModalInit, setDispModalInit] = useState<OpportunityDisposition>('DEFERRED');
  const [dispModalOpen, setDispModalOpen] = useState(false);
  const [scheduleDemoOpen, setScheduleDemoOpen] = useState(false);
  const [recordDemoTarget, setRecordDemoTarget] = useState<DemoAppointment | null>(null);
  const [assetModalState, setAssetModalState] = useState<{
    assetId?: string;
    mode: AssetModalMode;
  } | null>(null);

  // Add Contact state
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cRole, setCRole] = useState<ContactRole>('Committee member');
  const [cRoleOther, setCRoleOther] = useState('');
  const [cDM, setCDM] = useState(true);
  const [cLang, setCLang] = useState<PreferredLanguage>('Telugu');
  const [cChannel, setCChannel] = useState<CommunicationChannel>('WhatsApp');
  const [cPurpose, setCPurpose] =
    useState<BuildingContact['contactPurpose']>('Committee coordination');
  const [cConsent, setCConsent] = useState<ConsentStatus>('Granted');
  const [cMethod, setCMethod] =
    useState<BuildingContact['consentMethod']>('Verbal in person');
  const [cReuseId, setCReuseId] = useState<string | undefined>(undefined);

  // Log Activity state
  const [actType, setActType] = useState<ActivityType>('Call');
  const [actContactId, setActContactId] = useState('');
  const [actSubStage, setActSubStage] = useState<OpportunitySubStage | ''>('');
  const [actTwoWay, setActTwoWay] = useState(false);
  const [actOutcome, setActOutcome] = useState('');
  const [actNotes, setActNotes] = useState('');
  const [actNextAction, setActNextAction] = useState('');
  const [actNextDate, setActNextDate] = useState('');

  // New Opportunity form
  const [newOppSource, setNewOppSource] = useState<LeadSource>('Referral');

  // AI Sales Next-Action Assistant
  const [aiNextLoading, setAiNextLoading] = useState(false);
  const [aiNextError, setAiNextError] = useState('');
  const [aiNextQueuedBuildingId, setAiNextQueuedBuildingId] = useState<string | null>(null);
  const [aiNextResult, setAiNextResult] = useState<{
    buildingId: string;
    model: string;
    diagnosis: string;
    recommendedNextAction: string;
    dueDateSuggestion: string;
    whyNow: string;
    whatsappDraftTe: string;
    whatsappDraftEn: string;
    suggestedAssetCode: string;
  } | null>(null);

  // Normalize tab aliases ('overview'/'opportunity' -> 'pipeline', 'onboarding'/'adoption' -> 'setup')
  const normalizedTab =
    buildingDetailTab === 'contacts'
      ? 'contacts'
      : buildingDetailTab === 'activities'
        ? 'activities'
        : buildingDetailTab === 'onboarding' ||
            buildingDetailTab === 'adoption' ||
            buildingDetailTab === 'setup'
          ? 'setup'
          : 'pipeline';

  const unifiedTimeline = useMemo(() => {
    if (!building) return [];
    const acts = state.activities
      .filter((a) => a.buildingId === building.id)
      .map((a) => ({ kind: 'activity' as const, ts: a.timestamp, item: a }));
    const trans = state.stageTransitions
      .filter((t) => t.buildingId === building.id)
      .map((t) => ({ kind: 'transition' as const, ts: t.timestamp, item: t }));
    return [...acts, ...trans].sort(
      (a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime()
    );
  }, [state.activities, state.stageTransitions, building]);

  if (!building) {
    return (
      <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center">
        <p className="text-sm text-zinc-600">Select a building to view its workspace.</p>
        <button
          type="button"
          onClick={() => navigateToBuildingsWithFilter({})}
          className="mt-3 h-8 px-3 rounded-md bg-burgundy-700 text-white text-xs font-medium"
        >
          Back to Buildings
        </button>
      </div>
    );
  }

  const primaryOpp = getPrimaryOpportunity(state.opportunities, building.id);
  const buildingContacts = state.buildingContacts
    .filter((bc) => bc.buildingId === building.id)
    .map((bc) => ({
      link: bc,
      contact: state.contacts.find((c) => c.id === bc.contactId),
      otherBuildingsCount: state.buildingContacts.filter(
        (other) => other.contactId === bc.contactId && other.buildingId !== building.id
      ).length,
    }))
    .filter((x) => Boolean(x.contact));

  const exec = state.teamMembers.find((m) => m.id === building.assignedExecutiveId);
  const dupTarget = building.duplicateFlaggedWithId
    ? state.buildings.find((b) => b.id === building.duplicateFlaggedWithId)
    : undefined;

  const buildingDemos = state.demos
    .filter((d) => d.buildingId === building.id)
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  const onboarding = state.onboardingRecords.find((r) => r.buildingId === building.id);
  const adoption = state.adoptionSnapshots.find((a) => a.buildingId === building.id);
  const primaryContactEntry =
    buildingContacts.find((c) => c.contact?.id === primaryOpp?.primaryContactId) ||
    buildingContacts[0];
  const recentDemoObjections = buildingDemos.flatMap((d) => d.objectionsRaised || []);
  const hasScheduledDemo = buildingDemos.some((d) => d.status === 'Scheduled');

  const assetPlaybook = getStageAssetStatus(
    building,
    primaryOpp,
    state.marketingAssets,
    state.assetShares,
    adoption,
    {
      contactRole: primaryContactEntry?.link.role,
      preferredLanguage: primaryContactEntry?.contact?.preferredLanguage,
      recentDemoObjections,
      hasScheduledDemo,
    }
  );

  const rawBuildingContactLinks = state.buildingContacts.filter(
    (bc) => bc.buildingId === building.id
  );
  const qualScore = computeQualificationScore(building, primaryOpp, rawBuildingContactLinks);
  const sla = primaryOpp ? computeSlaStatus(primaryOpp) : null;
  const canOverride = currentUser.role === 'Founder' || currentUser.role === 'Technical Lead';
  const scheduledDemo = buildingDemos.find((d) => d.status === 'Scheduled');
  const buildingTasks = state.tasks.filter((t) => t.buildingId === building.id);

  const phoneMatch = findContactByPhone(state.contacts, cPhone);

  const startEdit = () => {
    setEditName(building.name);
    setEditLocality(building.locality);
    setEditFlats(building.estimatedFlats > 0 ? String(building.estimatedFlats) : '');
    setEditAddress(building.address);
    setEditMapPinUrl(building.mapPinUrl || '');
    setEditNotes(building.notes);
    setEditing(true);
  };

  const saveEdit = () => {
    const nextFlats = editFlats.trim() ? Math.max(0, Number(editFlats) || 0) : 0;
    updateBuilding(building.id, {
      name: editName.trim() || building.name,
      locality: editLocality,
      estimatedFlats: nextFlats,
      address: editAddress.trim() || `${editLocality}, Tirupati`,
      mapPinUrl: editMapPinUrl.trim() || undefined,
      notes: editNotes,
    });
    setEditing(false);
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    addContactToBuilding(building.id, {
      existingContactId: cReuseId,
      fullName: cName,
      phone: cPhone || '+91 00000 00000',
      preferredLanguage: cLang,
      preferredChannel: cChannel,
      role: cRole,
      roleOther: cRole === 'Other' ? cRoleOther : undefined,
      isDecisionMaker: cDM,
      contactPurpose: cPurpose,
      consentStatus: cConsent,
      consentMethod: cMethod,
    });
    setCName('');
    setCPhone('');
    setCRoleOther('');
    setCReuseId(undefined);
    setAddContactOpen(false);
  };

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actOutcome.trim()) return;
    logActivity({
      buildingId: building.id,
      contactId: actContactId || undefined,
      opportunityId: primaryOpp?.id,
      subStage: (actSubStage || primaryOpp?.subStage) as OpportunitySubStage | undefined,
      isTwoWayResponse: actTwoWay,
      type: actType,
      outcome: actOutcome.trim(),
      notes: actNotes.trim() || actOutcome.trim(),
      nextAction: actNextAction.trim() || undefined,
      nextActionDate: actNextDate || undefined,
    });
    setActOutcome('');
    setActNotes('');
    setActNextAction('');
    setActNextDate('');
    setActTwoWay(false);
  };

  const nextStageInOrder = (): OpportunityStage | null => {
    if (!primaryOpp) return null;
    const idx = getStageIndex(primaryOpp.stage);
    if (idx >= 0 && idx < PIPELINE_STAGES.length - 1) {
      return PIPELINE_STAGES[idx + 1].key;
    }
    return null;
  };

  const nextStage = nextStageInOrder();

  const all4ChecksDone = onboarding
    ? onboarding.checks.communityLinked &&
      onboarding.checks.committeeOwnerVerified &&
      onboarding.checks.flatsConfigured &&
      onboarding.checks.invitePathTested
    : false;

  const daysInStage = primaryOpp ? getDaysInCurrentStage(primaryOpp) : 0;
  const assignedExec = primaryOpp
    ? state.teamMembers.find((m) => m.id === primaryOpp.ownerId) || exec
    : exec;

  const handleOpenStageModal = (
    target: OpportunityStage | null,
    subStage?: OpportunitySubStage
  ) => {
    setStageModalTarget(target);
    setStageModalSubStage(subStage);
    setStageModalOpen(true);
  };

  const handleLogActivityForSubStage = (subStage: OpportunitySubStage) => {
    setActSubStage(subStage);
    setBuildingDetailTab('activities');
  };

  const handleRecommendNextAction = async () => {
    setAiNextLoading(true);
    setAiNextError('');
    try {
      const resp = await fetch('/api/gemini/lead-next-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buildingContext: {
            building: {
              id: building.id,
              name: building.name,
              locality: building.locality,
              zone: building.zone,
              estimatedFlats: building.estimatedFlats,
              prospectSource: building.prospectSource,
            },
            opportunity: primaryOpp
              ? {
                  stage: primaryOpp.stage,
                  subStage: primaryOpp.subStage,
                  disposition: primaryOpp.disposition,
                  daysInStage,
                  qualificationScore: qualScore.score,
                  slaState: sla?.state,
                  nextAction: primaryOpp.nextAction,
                  nextActionDate: primaryOpp.nextActionDate,
                }
              : null,
            contacts: buildingContacts.map(({ link, contact }) => ({
              name: contact?.fullName,
              role: link.role,
              isDecisionMaker: link.isDecisionMaker,
              preferredLanguage: contact?.preferredLanguage,
              consentStatus: link.consentStatus,
            })),
            recentActivities: unifiedTimeline.slice(0, 6).map((ev) =>
              ev.kind === 'activity'
                ? { type: ev.item.type, outcome: ev.item.outcome, timestamp: ev.ts }
                : { transition: `${ev.item.fromStage} -> ${ev.item.toStage}`, reason: ev.item.reason, timestamp: ev.ts }
            ),
            demos: buildingDemos.map((d) => ({
              status: d.status,
              scheduledAt: d.scheduledAt,
              objectionsRaised: d.objectionsRaised,
              decisionTimeline: d.decisionTimeline,
              nextStep: d.nextStep,
            })),
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Could not generate next-action recommendation');
      }
      setAiNextResult({
        buildingId: building.id,
        model: data.model || 'gemini-4-hydrogen',
        ...data.recommendation,
      });
      setAiNextQueuedBuildingId(null);
      pushToast({ type: 'success', title: `Next-action recommendation ready for ${building.name}` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI next-action failed';
      setAiNextError(msg);
      pushToast({ type: 'error', title: msg });
    } finally {
      setAiNextLoading(false);
    }
  };

  const activeAiRecommendation =
    aiNextResult && aiNextResult.buildingId === building.id ? aiNextResult : null;

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {/* Desktop Top Breadcrumb */}
      <div className="hidden sm:flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigateToBuildingsWithFilter({})}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Buildings</span>
        </button>
        {primaryOpp && (
          <div className="text-[11px] font-mono text-zinc-500">
            Owner: <span className="text-zinc-800 font-medium">{assignedExec?.name || '—'}</span> ·
            Entered {formatShortDate(primaryOpp.stageEnteredAt)} ({daysInStage}d)
          </div>
        )}
      </div>

      {/* Duplicate Warning */}
      {dupTarget && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Possible Duplicate:</span> Matches{' '}
              <button
                type="button"
                onClick={() => openBuilding(dupTarget.id)}
                className="underline font-semibold"
              >
                {dupTarget.name}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              mergeDuplicateBuilding(building.id, dupTarget.id);
              openBuilding(dupTarget.id);
            }}
            className="h-9 sm:h-8 px-3 rounded-md bg-amber-900 hover:bg-amber-950 text-white text-xs font-medium flex items-center justify-center gap-1.5 shrink-0"
          >
            <GitMerge className="w-3.5 h-3.5" />
            <span>Merge</span>
          </button>
        </div>
      )}

      {/* Minimal Building Header Card */}
      <div className="bg-white border border-zinc-200 rounded-lg p-2.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => navigateToBuildingsWithFilter({})}
              className="sm:hidden w-8 h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center justify-center text-zinc-600 shrink-0"
              aria-label="Back to all buildings"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <h2 className="text-sm sm:text-lg font-semibold text-zinc-900 tracking-tight truncate">
                {building.name}
              </h2>
              <span className="hidden sm:inline-flex items-center gap-1.5 shrink-0">
                {primaryOpp && <StageBadge stage={primaryOpp.stage} compact />}
                {primaryOpp && primaryOpp.disposition !== 'OPEN' && (
                  <DispositionBadge disposition={primaryOpp.disposition} />
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {primaryContactEntry?.contact && (
              <a
                href={`tel:${primaryContactEntry.contact.phone}`}
                className="sm:hidden h-8 px-2 rounded-md border border-burgundy-200 bg-burgundy-50 text-burgundy-800 text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                title={`Call ${primaryContactEntry.contact.fullName}`}
              >
                <Phone className="w-3 h-3 shrink-0" />
                <span className="max-w-[68px] truncate">
                  {primaryContactEntry.contact.fullName.split(' ')[0]}
                </span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setActionsMenuOpen(true)}
              className="h-8 px-2 sm:px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              aria-label="Open building actions"
            >
              <MoreHorizontal className="w-4 h-4 text-zinc-600" />
              <span className="hidden sm:inline">Actions</span>
            </button>
            {primaryOpp && primaryOpp.disposition === 'OPEN' && nextStage && (
              <button
                type="button"
                onClick={() => handleOpenStageModal(nextStage)}
                className="hidden sm:inline-flex h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>Move to {PIPELINE_STAGES.find((s) => s.key === nextStage)?.shortLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Full-Width Metadata Line (Zero overlap with right-side phone/action buttons) */}
        <div className="mt-1.5 text-[11px] sm:text-xs text-zinc-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          {primaryOpp && (
            <span className="sm:hidden font-semibold text-burgundy-700">
              {getStageMeta(primaryOpp.stage).shortLabel}
              <span className="text-zinc-300 font-normal ml-1.5">·</span>
            </span>
          )}
          {primaryOpp && primaryOpp.disposition !== 'OPEN' && (
            <span className="sm:hidden font-semibold text-amber-800">
              {primaryOpp.disposition}
              <span className="text-zinc-300 font-normal ml-1.5">·</span>
            </span>
          )}
          <span className="font-medium text-zinc-800">{building.locality}</span>
          <span className="text-zinc-300">·</span>
          <span className="font-mono">
            {building.estimatedFlats > 0 ? `${building.estimatedFlats} flats` : 'Flats ?'}
          </span>
          {building.completionYear && (
            <>
              <span className="text-zinc-300">·</span>
              <span className="font-mono text-zinc-500">Built {building.completionYear}</span>
            </>
          )}
          {building.reraId && (
            <>
              <span className="text-zinc-300">·</span>
              <span className="font-mono text-zinc-500">RERA {building.reraId}</span>
            </>
          )}
          <span className="text-zinc-300">·</span>
          <span>
            {qualScore.displayLabel}{' '}
            <span className="font-mono text-zinc-500">{qualScore.score}/100</span>
          </span>
          {sla && (sla.state === 'SLA Breached' || sla.state === 'Target Exceeded') && (
            <span
              className={
                sla.state === 'SLA Breached'
                  ? 'text-rose-700 font-medium'
                  : 'text-amber-700 font-medium'
              }
            >
              <span className="text-zinc-300 mr-1.5">·</span>
              {sla.state}
            </span>
          )}
          {primaryContactEntry?.contact && (
            <a
              href={`tel:${primaryContactEntry.contact.phone}`}
              className="hidden sm:inline-flex items-center gap-1 text-burgundy-700 font-medium hover:underline"
            >
              <span className="text-zinc-300 mr-0.5">·</span>
              <Phone className="w-3 h-3 shrink-0" />
              <span>
                {primaryContactEntry.contact.fullName.split(' ')[0]} ·{' '}
                <span className="font-mono">{primaryContactEntry.contact.phone}</span>
              </span>
            </a>
          )}
          {primaryOpp && (
            <span className="hidden md:inline text-zinc-500">
              <span className="text-zinc-300 mr-1.5">·</span>
              <span
                className={
                  primaryOpp.nextActionDate && isOverdue(primaryOpp.nextActionDate)
                    ? 'text-rose-700 font-medium'
                    : 'text-zinc-700'
                }
              >
                Next: {primaryOpp.nextAction}
                {primaryOpp.nextActionDate
                  ? ` (${formatShortDate(primaryOpp.nextActionDate)})`
                  : ''}
              </span>
            </span>
          )}
        </div>

        {/* Out-of-Segment Banner & Override */}
        {primaryOpp?.disposition === 'OUT_OF_SEGMENT' && (
          <div className="mt-2.5 p-2.5 rounded-md border border-amber-200 bg-amber-50/70 space-y-2 text-xs text-amber-950">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  <strong>Outside 10–100 flats ({building.estimatedFlats} flats):</strong>{' '}
                  {primaryOpp.dispositionReason || 'Needs manager approval to work on this.'}
                </span>
              </div>
              {canOverride && !oosOverrideOpen && (
                <button
                  type="button"
                  onClick={() => setOosOverrideOpen(true)}
                  className="h-8 px-2.5 rounded bg-amber-900 hover:bg-amber-950 text-white text-[11px] font-medium whitespace-nowrap"
                >
                  Manager Approve
                </button>
              )}
            </div>
            {oosOverrideOpen && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <input
                  type="text"
                  value={oosOverrideReason}
                  onChange={(e) => setOosOverrideReason(e.target.value)}
                  placeholder="Reason to approve this building..."
                  className="flex-1 h-9 px-2.5 text-xs border border-amber-300 rounded bg-white"
                />
                <button
                  type="button"
                  disabled={!oosOverrideReason.trim()}
                  onClick={() => {
                    overrideOutOfSegment(primaryOpp.id, oosOverrideReason.trim());
                    setOosOverrideOpen(false);
                    setOosOverrideReason('');
                  }}
                  className="h-9 px-3 rounded bg-burgundy-700 disabled:opacity-40 text-white text-xs font-medium"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => setOosOverrideOpen(false)}
                  className="h-9 px-2.5 rounded border border-zinc-300 bg-white text-xs text-zinc-700"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {/* Closed / Deferred Reopen Banner */}
        {primaryOpp &&
          primaryOpp.disposition !== 'OPEN' &&
          primaryOpp.disposition !== 'OUT_OF_SEGMENT' && (
            <div className="mt-2.5 p-2.5 rounded-md border border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-zinc-700">
                <strong className="text-zinc-900">{primaryOpp.disposition}:</strong>{' '}
                {primaryOpp.dispositionReason || 'Paused / closed'}
                {primaryOpp.revisitDate
                  ? ` · Revisit: ${formatFullDate(primaryOpp.revisitDate)}`
                  : ''}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    reopenOpportunity(primaryOpp.id, 'Reopened from Building Workspace')
                  }
                  className="h-8 px-3 rounded bg-burgundy-700 text-white text-[11px] font-medium inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reopen Lead</span>
                </button>
                <select
                  value={newOppSource}
                  onChange={(e) => setNewOppSource(e.target.value as LeadSource)}
                  className="h-8 px-2 text-[11px] border border-zinc-200 rounded bg-white"
                >
                  {LEAD_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    createNewOpportunityForBuilding(building.id, newOppSource, currentUser.id)
                  }
                  className="h-8 px-2.5 rounded border border-zinc-200 bg-white text-[11px] font-medium text-zinc-700"
                >
                  + New Lead
                </button>
              </div>
            </div>
          )}

        {/* 4 Clean Tabs — Equal-Width Grid on Mobile (No Scrolling) */}
        <div className="mt-2 pt-2 border-t border-zinc-100 grid grid-cols-4 sm:flex sm:items-center gap-1">
          {[
            { id: 'pipeline', mobileLabel: 'Steps', label: 'Sales Steps' },
            {
              id: 'contacts',
              mobileLabel: `Contacts (${buildingContacts.length})`,
              label: `Contacts (${buildingContacts.length})`,
            },
            {
              id: 'activities',
              mobileLabel: `Timeline`,
              label: `Timeline (${unifiedTimeline.length})`,
            },
            { id: 'setup', mobileLabel: 'Setup', label: 'Setup & Live' },
          ].map((tab) => {
            const active = normalizedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBuildingDetailTab(tab.id)}
                className={`min-h-[36px] px-1.5 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-medium whitespace-nowrap text-center transition-colors ${
                  active
                    ? 'bg-burgundy-50 text-burgundy-800'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: PIPELINE & SUB-STAGES */}
      {normalizedTab === 'pipeline' && (
        <div className="space-y-4">
          {primaryOpp && (
            <PipelineProgressBoard
              opportunity={primaryOpp}
              activities={state.activities.filter((a) => a.buildingId === building.id)}
              demos={buildingDemos}
              onRequestAdvanceStage={(stage, sub) => handleOpenStageModal(stage, sub)}
              onScheduleDemo={() => setScheduleDemoOpen(true)}
              onRecordDemoOutcome={(demo) => setRecordDemoTarget(demo)}
              onLogActivityForSubStage={handleLogActivityForSubStage}
            />
          )}

          {/* AI Sales Next-Action Intelligence */}
          <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-burgundy-700" />
                  <span>AI Sales Next-Action Assistant</span>
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Reads {building.name}’s stage, SLA, demo objections, and recent activity to recommend the next step and prepare an approval-ready Telugu + English WhatsApp draft.
                </p>
              </div>
              <button
                type="button"
                disabled={aiNextLoading}
                onClick={handleRecommendNextAction}
                className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {aiNextLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Analysing Deal...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{activeAiRecommendation ? 'Refresh Recommendation' : 'Recommend Next Action'}</span>
                  </>
                )}
              </button>
            </div>

            {aiNextError && (
              <div className="p-2.5 rounded border border-rose-200 bg-rose-50 text-xs text-rose-800">
                {aiNextError}
              </div>
            )}

            {activeAiRecommendation && (
              <div className="pt-2 border-t border-zinc-100 space-y-3 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div className="p-2.5 rounded bg-zinc-50 border border-zinc-200">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      Deal Diagnosis
                    </div>
                    <div className="text-zinc-800 mt-1 leading-relaxed">
                      {activeAiRecommendation.diagnosis}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-emerald-50/60 border border-emerald-200">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                      Recommended Next Step ({activeAiRecommendation.dueDateSuggestion})
                    </div>
                    <div className="font-medium text-emerald-950 mt-1 leading-relaxed">
                      {activeAiRecommendation.recommendedNextAction}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-zinc-50 border border-zinc-200">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      Why Now · Suggested Material
                    </div>
                    <div className="text-zinc-800 mt-1 leading-relaxed">
                      {activeAiRecommendation.whyNow}{' '}
                      <span className="font-mono font-semibold text-burgundy-700">
                        ({activeAiRecommendation.suggestedAssetCode})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded border border-zinc-200 bg-white space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      Telugu WhatsApp Follow-Up Draft
                    </div>
                    <div className="text-zinc-800 leading-relaxed whitespace-pre-line">
                      {activeAiRecommendation.whatsappDraftTe}
                    </div>
                  </div>
                  <div className="p-2.5 rounded border border-zinc-200 bg-white space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      English WhatsApp Follow-Up Draft
                    </div>
                    <div className="text-zinc-800 leading-relaxed whitespace-pre-line">
                      {activeAiRecommendation.whatsappDraftEn}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-zinc-500">
                    Model: <span className="font-mono">{activeAiRecommendation.model}</span> · Outbound message waits in Approval Centre until approved.
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        createTask({
                          buildingId: building.id,
                          opportunityId: primaryOpp?.id,
                          contactId: primaryOpp?.primaryContactId,
                          title: activeAiRecommendation.recommendedNextAction,
                          type: 'Follow-up',
                          dueDate: `${PROTOTYPE_TODAY}T11:00:00`,
                          assignedOwnerId: primaryOpp?.ownerId || building.assignedExecutiveId,
                          priority: 'High',
                          context: activeAiRecommendation.whyNow,
                          expectedOutcome: activeAiRecommendation.diagnosis,
                        });
                      }}
                      className="h-8 px-3 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800"
                    >
                      Create CRM Task
                    </button>
                    <button
                      type="button"
                      disabled={aiNextQueuedBuildingId === building.id}
                      onClick={() => {
                        queueApprovalItem({
                          itemType: 'LEAD_FOLLOWUP',
                          title: `WhatsApp Follow-Up — ${building.name}`,
                          summary: activeAiRecommendation.recommendedNextAction,
                          channel: 'WhatsApp Business',
                          proposedBy: 'AI Sales Next-Action Assistant',
                          impactSummary: `Stage advance support for ${building.name} (${building.locality})`,
                          previewEn: activeAiRecommendation.whatsappDraftEn,
                          previewTe: activeAiRecommendation.whatsappDraftTe,
                          targetLocalities: [building.locality],
                          targetBuildingIds: [building.id],
                        });
                        setAiNextQueuedBuildingId(building.id);
                      }}
                      className="h-8 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 disabled:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {aiNextQueuedBuildingId === building.id
                          ? 'Queued in Approval Centre'
                          : 'Send Follow-Up to Approval Queue'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Compact Profile + Contacts Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-lg p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-zinc-900">Building Profile</h3>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={startEdit}
                    className="text-xs font-medium text-burgundy-700 hover:underline"
                  >
                    Edit
                  </button>
                  {!building.duplicateFlaggedWithId && (
                    <button
                      type="button"
                      onClick={() => {
                        const other = state.buildings.find((b) => b.id !== building.id);
                        setDupTargetId(other?.id || '');
                        setFlagDupOpen(true);
                      }}
                      className="text-[11px] text-zinc-500 hover:text-zinc-800 underline"
                    >
                      Flag Duplicate
                    </button>
                  )}
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
                <div>
                  <dt className="text-zinc-500">Zone &amp; Locality</dt>
                  <dd className="text-zinc-900 mt-0.5">
                    {building.locality} ({building.zone})
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Flats &amp; Segment</dt>
                  <dd className="text-zinc-900 font-mono mt-0.5">
                    {building.estimatedFlats > 0
                      ? `${building.estimatedFlats} flats · ${building.buildingSegment}`
                      : 'Unknown'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Lead Source</dt>
                  <dd className="text-zinc-900 mt-0.5">
                    {building.prospectSource}
                    {building.sourceCampaignOrReferral &&
                    building.sourceCampaignOrReferral !== building.prospectSource
                      ? ` (${building.sourceCampaignOrReferral})`
                      : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Address &amp; Pin</dt>
                  <dd className="text-zinc-900 mt-0.5 flex items-center gap-1.5">
                    <span>{building.address}</span>
                    {building.mapPinUrl && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] text-sky-700 font-mono">
                        <MapPin className="w-3 h-3" />
                        Pin
                      </span>
                    )}
                  </dd>
                </div>
                {building.notes && (
                  <div className="sm:col-span-2 pt-2 border-t border-zinc-100">
                    <dt className="text-zinc-500">Notes</dt>
                    <dd className="text-zinc-800 mt-0.5">{building.notes}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-900">Contacts</h3>
                <button
                  type="button"
                  onClick={() => setBuildingDetailTab('contacts')}
                  className="text-xs font-medium text-burgundy-700 hover:underline"
                >
                  Manage ({buildingContacts.length})
                </button>
              </div>
              {buildingContacts.length === 0 ? (
                <div className="text-xs text-zinc-500 py-2">No contacts linked yet.</div>
              ) : (
                <div className="space-y-2">
                  {buildingContacts.slice(0, 3).map(({ link, contact }) => (
                    <div
                      key={link.id}
                      className="p-2.5 rounded border border-zinc-200 text-xs space-y-0.5"
                    >
                      <div className="font-medium text-zinc-900 flex items-center justify-between gap-2">
                        <span>{contact!.fullName}</span>
                        <span className="text-[11px] text-zinc-500">{link.role}</span>
                      </div>
                      <div className="font-mono text-[11px] text-zinc-600">{contact!.phone}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONTACTS */}
      {normalizedTab === 'contacts' && (
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">
                Linked Contacts &amp; Consent
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Shared contacts retain separate role and consent records per building
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddContactOpen((v) => !v)}
              className="h-8 px-3 rounded-md bg-burgundy-700 text-white text-xs font-medium flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Contact</span>
            </button>
          </div>

          {addContactOpen && (
            <form
              onSubmit={handleAddContact}
              className="p-5 bg-zinc-50 border-b border-zinc-200 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={cPhone}
                    onChange={(e) => {
                      setCPhone(e.target.value);
                      setCReuseId(undefined);
                    }}
                    placeholder="+91 98490 ..."
                    className="w-full h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Role in Building
                  </label>
                  <select
                    value={cRole}
                    onChange={(e) => setCRole(e.target.value as ContactRole)}
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                  >
                    {CONTACT_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {cRole === 'Other' && (
                    <input
                      type="text"
                      value={cRoleOther}
                      onChange={(e) => setCRoleOther(e.target.value)}
                      placeholder="Specify contact role..."
                      className="w-full h-8 px-2.5 mt-1.5 text-xs border border-zinc-200 rounded-md bg-white"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Language
                  </label>
                  <select
                    value={cLang}
                    onChange={(e) => setCLang(e.target.value as PreferredLanguage)}
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                  >
                    <option value="Telugu">Telugu</option>
                    <option value="English">English</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Channel
                  </label>
                  <select
                    value={cChannel}
                    onChange={(e) => setCChannel(e.target.value as CommunicationChannel)}
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                  >
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Phone">Phone</option>
                    <option value="In-person">In-person</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Consent
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={cConsent}
                      onChange={(e) => setCConsent(e.target.value as ConsentStatus)}
                      className="flex-1 h-9 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                    >
                      <option value="Granted">Granted</option>
                      <option value="Pending">Pending</option>
                      <option value="Withdrawn">Withdrawn</option>
                    </select>
                    <select
                      value={cMethod}
                      onChange={(e) =>
                        setCMethod(e.target.value as BuildingContact['consentMethod'])
                      }
                      className="flex-1 h-9 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                    >
                      <option value="Verbal in person">Verbal</option>
                      <option value="WhatsApp reply">WhatsApp</option>
                      <option value="Web form">Web form</option>
                      <option value="Not yet asked">Not asked</option>
                    </select>
                  </div>
                </div>
              </div>

              {phoneMatch && cReuseId !== phoneMatch.id && (
                <div className="p-2.5 rounded bg-sky-50 border border-sky-200 flex items-center justify-between text-xs text-sky-900">
                  <span>
                    Existing person found: <strong>{phoneMatch.fullName}</strong> (
                    {phoneMatch.phone}). Reuse person record?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCReuseId(phoneMatch.id);
                      setCName(phoneMatch.fullName);
                      setCPhone(phoneMatch.phone);
                      setCLang(phoneMatch.preferredLanguage);
                      setCChannel(phoneMatch.preferredChannel);
                    }}
                    className="px-2.5 py-1 rounded bg-sky-700 text-white font-medium"
                  >
                    Reuse Person
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-zinc-700">
                  <input
                    type="checkbox"
                    checked={cDM}
                    onChange={(e) => setCDM(e.target.checked)}
                    className="rounded border-zinc-300"
                  />
                  <span>Committee decision-maker</span>
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAddContactOpen(false)}
                    className="h-8 px-3 rounded border border-zinc-200 bg-white text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-8 px-3.5 rounded bg-burgundy-700 text-white text-xs font-medium"
                  >
                    Link Contact
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="divide-y divide-zinc-100">
            {buildingContacts.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-500">
                No contacts linked to {building.name} yet.
              </div>
            ) : (
              buildingContacts.map(({ link, contact, otherBuildingsCount }) => (
                <div
                  key={link.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-900">
                        {contact!.fullName}
                      </span>
                      <span className="text-[11px] font-medium text-burgundy-800 bg-burgundy-50 px-1.5 py-0.5 rounded border border-burgundy-200">
                        {link.role === 'Other' && link.roleOther
                          ? `Other: ${link.roleOther}`
                          : link.role}
                      </span>
                      {link.isDecisionMaker && (
                        <span className="text-[11px] text-zinc-600 flex items-center gap-1">
                          <UserCheck className="w-3 h-3 text-emerald-600" />
                          <span>Decision-maker</span>
                        </span>
                      )}
                      {otherBuildingsCount > 0 && (
                        <span className="text-[11px] text-sky-700 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded">
                          +{otherBuildingsCount} other building
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-600 font-mono">
                      {contact!.phone} · {contact!.preferredLanguage} ·{' '}
                      {contact!.preferredChannel}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <ConsentBadge status={link.consentStatus} />
                    <select
                      value={link.consentStatus}
                      onChange={(e) =>
                        updateBuildingContactConsent(link.id, e.target.value as ConsentStatus)
                      }
                      className="h-7 px-2 text-[11px] border border-zinc-200 rounded bg-white"
                      aria-label="Update consent status"
                    >
                      <option value="Granted">Granted</option>
                      <option value="Pending">Pending</option>
                      <option value="Withdrawn">Withdrawn</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: TIMELINE & TASKS */}
      {normalizedTab === 'activities' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={handleLogActivity}
            className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3 h-fit"
          >
            <h3 className="text-sm font-semibold text-zinc-900">Log Interaction</h3>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Activity Type
              </label>
              <select
                value={actType}
                onChange={(e) => setActType(e.target.value as ActivityType)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {ACTIVITY_TYPES_22.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            {buildingContacts.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Contact Spoke With
                </label>
                <select
                  value={actContactId}
                  onChange={(e) => setActContactId(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                >
                  <option value="">General / Watchman / Committee</option>
                  {buildingContacts.map(({ link, contact }) => (
                    <option key={link.id} value={contact!.id}>
                      {contact!.fullName} ({link.role})
                    </option>
                  ))}
                </select>
              </div>
            )}
            {primaryOpp && (
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Sub-Stage Checkpoint
                </label>
                <select
                  value={actSubStage || primaryOpp.subStage}
                  onChange={(e) => setActSubStage(e.target.value as OpportunitySubStage)}
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                >
                  {SUB_STAGES_BY_STAGE[primaryOpp.stage].map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.order}. {s.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
              <input
                type="checkbox"
                checked={actTwoWay}
                onChange={(e) => setActTwoWay(e.target.checked)}
                className="rounded border-zinc-300 text-burgundy-700"
              />
              <span>Two-way committee conversation / reply</span>
            </label>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Outcome Summary *
              </label>
              <input
                type="text"
                required
                value={actOutcome}
                onChange={(e) => setActOutcome(e.target.value)}
                placeholder="e.g. Secretary agreed to Sunday committee review"
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={actNotes}
                onChange={(e) => setActNotes(e.target.value)}
                className="w-full p-2.5 text-xs border border-zinc-200 rounded-md"
              />
            </div>
            <div className="pt-2 border-t border-zinc-100 space-y-2">
              <div className="text-[11px] font-medium text-zinc-600">
                Optional Next Commitment
              </div>
              <input
                type="text"
                value={actNextAction}
                onChange={(e) => setActNextAction(e.target.value)}
                placeholder="Next action (creates My Work task)"
                className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded-md"
              />
              <input
                type="date"
                value={actNextDate}
                onChange={(e) => setActNextDate(e.target.value)}
                className="w-full h-8 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
              />
            </div>
            <button
              type="submit"
              className="w-full h-9 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Activity</span>
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white border border-zinc-200 rounded-lg p-5">
              <h3 className="text-sm font-semibold text-zinc-900 mb-3">
                Chronological Timeline
              </h3>
              {unifiedTimeline.length === 0 ? (
                <div className="text-xs text-zinc-500 py-6 text-center">
                  No activities or transitions recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {unifiedTimeline.map((entry) => {
                    if (entry.kind === 'transition') {
                      const tr = entry.item;
                      const actor = state.teamMembers.find((m) => m.id === tr.userId);
                      return (
                        <div key={tr.id} className="py-3 flex items-start gap-3">
                          <ShieldCheck className="w-4 h-4 text-burgundy-700 shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-burgundy-900">
                                {tr.fromStage ? `${getStageMeta(tr.fromStage).label} → ` : ''}
                                {getStageMeta(tr.toStage).label}
                                {tr.toSubStage
                                  ? ` (${getSubStageMeta(tr.toSubStage).label})`
                                  : ''}{' '}
                                · {tr.toDisposition}
                              </span>
                              <span className="font-mono text-[11px] text-zinc-400">
                                {formatDateTime(tr.timestamp)}
                              </span>
                            </div>
                            <div className="text-zinc-700 mt-0.5">{tr.evidenceSummary}</div>
                            <div className="text-[11px] text-zinc-500 mt-0.5">
                              {tr.reason} · {actor?.name || tr.userId}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const act = entry.item;
                    const actor = state.teamMembers.find((m) => m.id === act.executiveId);
                    return (
                      <div key={act.id} className="py-3 flex items-start gap-3">
                        <Clock className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-medium text-zinc-900">
                                {act.type} · {act.outcome}
                              </span>
                              {act.subStage && <SubStageBadge subStage={act.subStage} compact />}
                              {act.isTwoWayResponse && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-medium">
                                  Two-way reply
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[11px] text-zinc-400">
                              {formatDateTime(act.timestamp)}
                            </span>
                          </div>
                          {act.notes !== act.outcome && (
                            <div className="text-zinc-600 mt-0.5">{act.notes}</div>
                          )}
                          <div className="text-[11px] text-zinc-400 mt-0.5">
                            {actor?.name || act.executiveId}
                            {act.nextAction ? ` · Next: ${act.nextAction}` : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {buildingTasks.length > 0 && (
              <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Tasks &amp; Scheduled Follow-ups ({buildingTasks.filter((t) => t.status === 'Open').length} open)
                </h4>
                <div className="divide-y divide-zinc-100">
                  {buildingTasks.map((t) => (
                    <div key={t.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-zinc-900 truncate">{t.title}</div>
                        <div className="text-[11px] text-zinc-500">
                          {t.type} · {t.status}
                          {t.escalatedToManager ? ' · Escalated' : ''}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[11px] shrink-0 ${
                          t.status === 'Open' && isOverdue(t.dueDate)
                            ? 'text-rose-700 font-semibold'
                            : 'text-zinc-500'
                        }`}
                      >
                        Due {formatShortDate(t.dueDate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SETUP & ADOPTION */}
      {normalizedTab === 'setup' && (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-5">
            {!onboarding ? (
              <div className="text-center py-8 space-y-3">
                <Building2 className="w-8 h-8 text-zinc-300 mx-auto" />
                <div className="text-sm font-medium text-zinc-900">
                  Onboarding Not Started Yet
                </div>
                <p className="text-xs text-zinc-500 max-w-md mx-auto">
                  Starts once the committee approves in Decision &amp; Onboarding.
                </p>
                {primaryOpp && primaryOpp.disposition === 'OPEN' && (
                  <button
                    type="button"
                    onClick={() => handleOpenStageModal('DECISION_ONBOARDING', 'DO_SETUP_INITIATED')}
                    className="h-8 px-3.5 rounded-md bg-burgundy-700 text-white text-xs font-medium"
                  >
                    Start Onboarding Setup
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-900">
                        Product Setup &amp; 4-Point Verification
                      </h3>
                      {onboarding.verifiedAt ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verified {formatFullDate(onboarding.verifiedAt)}</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
                          Verification Pending
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-500 font-mono mt-1">
                      Workspace ID: {onboarding.productCommunityId} · Residents joined:{' '}
                      {adoption?.residentsJoined ?? 0}
                    </div>
                  </div>

                  {!onboarding.verifiedAt && (
                    <button
                      type="button"
                      disabled={
                        !all4ChecksDone ||
                        !(onboarding.checklist.firstNoticePosted || onboarding.checklist.ledgerOpened)
                      }
                      onClick={() => verifyBuildingOnboarding(building.id)}
                      className="h-8 px-3.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-medium whitespace-nowrap"
                    >
                      Verify Setup (
                      {!(onboarding.checklist.firstNoticePosted || onboarding.checklist.ledgerOpened)
                        ? 'Needs 1st Bill/Notice'
                        : (adoption?.residentsJoined ?? 0) >= 1
                          ? 'Move to Onboarded'
                          : 'Needs ≥1 Resident'}
                      )
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-zinc-900">
                      Mandatory Verification Checks (4/4)
                    </div>
                    {(
                      [
                        {
                          key: 'communityLinked',
                          label: '1. Real Ivakus apartment workspace created & linked',
                        },
                        {
                          key: 'committeeOwnerVerified',
                          label: '2. Admin / Committee owner verified',
                        },
                        {
                          key: 'flatsConfigured',
                          label: '3. Flat / unit structure configured',
                        },
                        {
                          key: 'invitePathTested',
                          label: '4. Resident invite path tested',
                        },
                      ] as const
                    ).map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center gap-2.5 p-2.5 rounded border border-zinc-200 text-xs cursor-pointer hover:bg-zinc-50"
                      >
                        <input
                          type="checkbox"
                          checked={onboarding.checks[item.key]}
                          onChange={(e) =>
                            updateOnboardingChecks(building.id, {
                              [item.key]: e.target.checked,
                            })
                          }
                          className="rounded border-zinc-300 text-burgundy-700"
                        />
                        <span className="text-zinc-800">{item.label}</span>
                      </label>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-zinc-900">
                      Month-1 Trigger &amp; Launch Checklist{' '}
                      <span className="font-normal text-zinc-500">
                        (Post 1st notice or bill before exit)
                      </span>
                    </div>
                    {(
                      [
                        { key: 'firstNoticePosted', label: 'First welcome notice posted' },
                        { key: 'ledgerOpened', label: 'Maintenance ledger opened' },
                        { key: 'documentUploaded', label: 'Society rules / doc uploaded' },
                        { key: 'inviteKitShared', label: 'Bilingual EN/TE invite kit shared' },
                      ] as const
                    ).map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center gap-2.5 p-2.5 rounded border border-zinc-200 text-xs cursor-pointer hover:bg-zinc-50"
                      >
                        <input
                          type="checkbox"
                          checked={onboarding.checklist[item.key]}
                          onChange={(e) =>
                            updateOnboardingChecks(building.id, undefined, {
                              [item.key]: e.target.checked,
                            })
                          }
                          className="rounded border-zinc-300 text-burgundy-700"
                        />
                        <span className="text-zinc-800">{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-200 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-zinc-600" />
                      <h4 className="text-xs font-semibold text-zinc-900">
                        Application Database Verification (Supabase Event Hooks)
                      </h4>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-700 text-[10px] font-mono">
                      [Pending Supabase Integration]
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {adoption && (
            <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-900">
                  Resident Adoption Snapshot
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveSection('adoption')}
                  className="text-xs font-medium text-burgundy-700 hover:underline"
                >
                  Open Adoption Console
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded border border-zinc-200">
                  <div className="text-[11px] text-zinc-500">Residents Joined</div>
                  <div className="text-lg font-semibold font-mono mt-0.5">
                    {adoption.residentsJoined} / {adoption.expectedResidentDenominator}
                  </div>
                </div>
                <div className="p-3 rounded border border-zinc-200">
                  <div className="text-[11px] text-zinc-500">7-Day Activated</div>
                  <div className="text-lg font-semibold font-mono mt-0.5">
                    {adoption.sevenDayActivatedCount}
                  </div>
                </div>
                <div className="p-3 rounded border border-zinc-200">
                  <div className="text-[11px] text-zinc-500">Returning Residents</div>
                  <div className="text-lg font-semibold font-mono mt-0.5">
                    {adoption.returningResidentsCount}
                  </div>
                </div>
                <div className="p-3 rounded border border-zinc-200">
                  <div className="text-[11px] text-zinc-500">Notices / Ledger (30d)</div>
                  <div className="text-lg font-semibold font-mono mt-0.5">
                    {adoption.notices30d} / {adoption.ledgerEntries30d}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reassign Owner Modal */}
      {reassignOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md p-5 space-y-3.5">
            <h3 className="text-sm font-semibold text-zinc-900">
              Reassign Building Owner · {building.name}
            </h3>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                New Assigned Executive
              </label>
              <select
                value={newOwnerId}
                onChange={(e) => setNewOwnerId(e.target.value)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {state.teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Reason</label>
              <input
                type="text"
                value={reassignReason}
                onChange={(e) => setReassignReason(e.target.value)}
                placeholder="e.g. Locality territory coverage"
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-zinc-700">
              <input
                type="checkbox"
                checked={reassignTasks}
                onChange={(e) => setReassignTasks(e.target.checked)}
                className="rounded border-zinc-300"
              />
              <span>Also transfer open follow-up tasks</span>
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReassignOpen(false)}
                className="h-8 px-3 rounded border border-zinc-200 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  reassignOwner(building.id, newOwnerId, reassignTasks, reassignReason);
                  setReassignOpen(false);
                }}
                className="h-8 px-3.5 rounded bg-burgundy-700 text-white text-xs font-medium"
              >
                Confirm Reassignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flag Duplicate Modal */}
      {flagDupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md p-5 space-y-3.5">
            <h3 className="text-sm font-semibold text-zinc-900">
              Flag Potential Duplicate Building
            </h3>
            <select
              value={dupTargetId}
              onChange={(e) => setDupTargetId(e.target.value)}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              {state.buildings
                .filter((b) => b.id !== building.id)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.locality} · {b.estimatedFlats} flats)
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFlagDupOpen(false)}
                className="h-8 px-3 rounded border border-zinc-200 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (dupTargetId) flagDuplicateBuilding(building.id, dupTargetId);
                  setFlagDupOpen(false);
                }}
                className="h-8 px-3.5 rounded bg-amber-800 text-white text-xs font-medium"
              >
                Flag for Review
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage, Disposition, and Demo Modals */}
      {stageModalOpen && primaryOpp && (
        <StageTransitionModal
          opportunity={primaryOpp}
          targetStage={stageModalTarget}
          initialSubStage={stageModalSubStage}
          buildingName={building.name}
          onClose={() => setStageModalOpen(false)}
        />
      )}

      {dispModalOpen && primaryOpp && (
        <DispositionModal
          opportunity={primaryOpp}
          buildingName={building.name}
          initialDisposition={dispModalInit}
          onClose={() => setDispModalOpen(false)}
        />
      )}

      {scheduleDemoOpen && primaryOpp && (
        <ScheduleDemoModal
          buildingId={building.id}
          opportunityId={primaryOpp.id}
          buildingName={building.name}
          defaultLocation={building.address}
          onClose={() => setScheduleDemoOpen(false)}
        />
      )}

      {recordDemoTarget && (
        <RecordDemoOutcomeModal
          demo={recordDemoTarget}
          buildingName={building.name}
          onClose={() => setRecordDemoTarget(null)}
        />
      )}

      {assetModalState && (
        <AssetActionModal
          buildingId={building.id}
          initialAssetId={assetModalState.assetId}
          initialMode={assetModalState.mode}
          onClose={() => setAssetModalState(null)}
        />
      )}

      {/* Quick Follow-up Task Modal */}
      {followupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md p-5 space-y-3.5">
            <h3 className="text-sm font-semibold text-zinc-900">
              Schedule Follow-up · {building.name}
            </h3>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Follow-up Title *
              </label>
              <input
                type="text"
                value={fTitle}
                onChange={(e) => setFTitle(e.target.value)}
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Due Date *</label>
              <input
                type="date"
                value={fDate}
                onChange={(e) => setFDate(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Context</label>
              <textarea
                rows={2}
                value={fContext}
                onChange={(e) => setFContext(e.target.value)}
                placeholder="What should happen on this follow-up?"
                className="w-full p-2.5 text-xs border border-zinc-200 rounded-md"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFollowupModalOpen(false)}
                className="h-8 px-3 rounded border border-zinc-200 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!fTitle.trim() || !fDate}
                onClick={() => {
                  createTask({
                    buildingId: building.id,
                    opportunityId: primaryOpp?.id,
                    contactId: primaryOpp?.primaryContactId,
                    title: fTitle.trim(),
                    type: 'Follow-up',
                    dueDate: `${fDate}T10:30:00`,
                    assignedOwnerId: primaryOpp?.ownerId || building.assignedExecutiveId,
                    priority: 'High',
                    context: fContext.trim() || fTitle.trim(),
                    expectedOutcome: 'Update stage/sub-stage progress',
                  });
                  setFollowupModalOpen(false);
                }}
                className="h-8 px-3.5 rounded bg-burgundy-700 disabled:opacity-40 text-white text-xs font-medium"
              >
                Create Follow-up
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions Drawer (Bottom Sheet on Mobile, Centered Menu on Desktop) */}
      {actionsMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-900/40 sm:p-4"
          onClick={() => setActionsMenuOpen(false)}
        >
          <div
            className="bg-white border-t sm:border border-zinc-200 rounded-t-xl sm:rounded-lg shadow-xl w-full sm:max-w-md max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-9 h-1 rounded-full bg-zinc-300" />
            </div>
            <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-zinc-900 truncate">{building.name}</h3>
                <p className="text-[11px] text-zinc-500">
                  Owner: {assignedExec?.name || '—'} · {daysInStage}d in stage
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActionsMenuOpen(false)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
                aria-label="Close actions menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 space-y-3">
              {/* Quick Tools */}
              <div className="space-y-1">
                <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Quick Tools
                </div>

                {primaryOpp && primaryOpp.disposition === 'OPEN' && nextStage && (
                  <button
                    type="button"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      handleOpenStageModal(nextStage);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-md bg-burgundy-50 hover:bg-burgundy-100/70 text-burgundy-900 text-xs font-semibold flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2.5">
                      <ArrowRight className="w-4 h-4 text-burgundy-700" />
                      <span>
                        Move to {PIPELINE_STAGES.find((s) => s.key === nextStage)?.shortLabel}
                      </span>
                    </span>
                    <span className="text-[11px] font-normal text-burgundy-700">Next stage</span>
                  </button>
                )}

                {scheduledDemo && (
                  <button
                    type="button"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      setRecordDemoTarget(scheduledDemo);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-md bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      <span>Record Demo Result</span>
                    </span>
                    <span className="text-[11px] font-mono text-emerald-700">
                      {formatShortDate(scheduledDemo.scheduledAt)}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setActionsMenuOpen(false);
                    setAssetModalState({
                      assetId: assetPlaybook.primaryMissingAsset?.id,
                      mode: 'crm_campaign',
                    });
                  }}
                  className="w-full min-h-[44px] px-3 rounded-md hover:bg-zinc-50 text-zinc-800 text-xs font-medium flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2.5">
                    <Send className="w-4 h-4 text-zinc-500" />
                    <span>Share Materials (WhatsApp / Flyer)</span>
                  </span>
                  {assetPlaybook.missingApprovedAssets.length > 0 && (
                    <span className="text-[11px] text-burgundy-700 font-medium">
                      {assetPlaybook.missingApprovedAssets.length} ready
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActionsMenuOpen(false);
                    setAddContactOpen(true);
                    setBuildingDetailTab('contacts');
                  }}
                  className="w-full min-h-[44px] px-3 rounded-md hover:bg-zinc-50 text-zinc-800 text-xs font-medium flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2.5">
                    <UserPlus className="w-4 h-4 text-zinc-500" />
                    <span>Add Contact</span>
                  </span>
                  <span className="text-[11px] text-zinc-400 font-mono">
                    {buildingContacts.length} linked
                  </span>
                </button>

                {primaryOpp && primaryOpp.disposition === 'OPEN' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        setScheduleDemoOpen(true);
                      }}
                      className="w-full min-h-[44px] px-3 rounded-md hover:bg-zinc-50 text-zinc-800 text-xs font-medium flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2.5">
                        <Calendar className="w-4 h-4 text-sky-700" />
                        <span>Schedule Demo</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        setFTitle(`Follow-up — ${building.name}`);
                        setFDate(primaryOpp.nextActionDate || PROTOTYPE_TODAY);
                        setFContext('');
                        setFollowupModalOpen(true);
                      }}
                      className="w-full min-h-[44px] px-3 rounded-md hover:bg-zinc-50 text-zinc-800 text-xs font-medium flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2.5">
                        <Plus className="w-4 h-4 text-zinc-500" />
                        <span>Add Follow-up Task</span>
                      </span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setActionsMenuOpen(false);
                    startEdit();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-md hover:bg-zinc-50 text-zinc-800 text-xs font-medium flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2.5">
                    <Edit3 className="w-4 h-4 text-zinc-500" />
                    <span>Edit Building Details</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActionsMenuOpen(false);
                    setNewOwnerId(building.assignedExecutiveId);
                    setReassignOpen(true);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-md hover:bg-zinc-50 text-zinc-800 text-xs font-medium flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-zinc-500" />
                    <span>Reassign Owner</span>
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {assignedExec?.name || '—'}
                  </span>
                </button>
              </div>

              {/* Pause or Close Lead */}
              {primaryOpp && primaryOpp.disposition === 'OPEN' && (
                <div className="pt-2 border-t border-zinc-200 space-y-1">
                  <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Pause or Close Lead
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        setDispModalInit('DEFERRED');
                        setDispModalOpen(true);
                      }}
                      className="min-h-[44px] px-3 rounded-md border border-amber-200 bg-amber-50/60 hover:bg-amber-100/70 text-amber-900 text-xs font-medium flex items-center gap-2"
                    >
                      <PauseCircle className="w-4 h-4 shrink-0" />
                      <span>Revisit Later</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        setDispModalInit('UNREACHABLE');
                        setDispModalOpen(true);
                      }}
                      className="min-h-[44px] px-3 rounded-md border border-orange-200 bg-orange-50/70 hover:bg-orange-100 text-orange-800 text-xs font-medium flex items-center gap-2"
                    >
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>No Answer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        setDispModalInit('LOST');
                        setDispModalOpen(true);
                      }}
                      className="min-h-[44px] px-3 rounded-md border border-rose-200 bg-rose-50/60 hover:bg-rose-100/70 text-rose-800 text-xs font-medium flex items-center gap-2"
                    >
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Not Interested</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        setDispModalInit('INVALID');
                        setDispModalOpen(true);
                      }}
                      className="min-h-[44px] px-3 rounded-md border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 text-xs font-medium flex items-center gap-2"
                    >
                      <Ban className="w-4 h-4 shrink-0" />
                      <span>Invalid Lead</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Building Details Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-900/40 sm:p-4"
          onClick={() => setEditing(false)}
        >
          <div
            className="bg-white border-t sm:border border-zinc-200 rounded-t-xl sm:rounded-lg shadow-xl w-full sm:max-w-lg p-4 sm:p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">
                Edit Building · {building.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-zinc-500 hover:bg-zinc-100"
                aria-label="Close edit modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Building Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-10 sm:h-9 px-3 text-xs border border-zinc-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Locality</label>
                <select
                  value={editLocality}
                  onChange={(e) => setEditLocality(e.target.value as TirupatiLocality)}
                  className="w-full h-10 sm:h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                >
                  {TIRUPATI_LOCALITIES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Total Flats (blank = unknown)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editFlats}
                  onChange={(e) => setEditFlats(e.target.value)}
                  className="w-full h-10 sm:h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Address</label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full h-10 sm:h-9 px-3 text-xs border border-zinc-200 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">Map Pin URL</label>
                <input
                  type="text"
                  value={editMapPinUrl}
                  onChange={(e) => setEditMapPinUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="w-full h-10 sm:h-9 px-3 text-xs border border-zinc-200 rounded-md"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full p-2.5 text-xs border border-zinc-200 rounded-md"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="h-10 sm:h-8 px-3.5 rounded border border-zinc-200 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="h-10 sm:h-8 px-4 rounded bg-burgundy-700 text-white text-xs font-medium"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
