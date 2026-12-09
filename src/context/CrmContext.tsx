import React, { createContext, useContext, useEffect, useState } from 'react';
import { SEED_CRM_DATA } from '../data/seedData';
import {
  Activity,
  ActivityType,
  AdoptionSnapshot,
  AiDailyBriefingCache,
  ApprovalItem,
  AssetBundle,
  AssetShareChannel,
  AssetShareEvent,
  AssetStatus,
  AutomationRule,
  BrandKitConfig,
  Building,
  BuildingContact,
  BuildingSegment,
  CampaignPackageRecord,
  CommunicationChannel,
  ConsentStatus,
  Contact,
  ContactRole,
  CrmState,
  DailyRepQuota,
  DemoAppointment,
  DemoOutcomeLabel,
  DemoReminderConfig,
  DiscoverVendorLead,
  DiscoveryPoolItem,
  DiscoveryRunLog,
  DiscoverySourceType,
  ExecutiveDemoAvailability,
  ExternalAdCampaign,
  ExternalAdChannel,
  ExternalCampaignStatus,
  IncentiveRateConfig,
  LeadSource,
  MarketingAsset,
  MarketingCalendarEntry,
  MarketingEnablementStage,
  MarketingSalesExpense,
  NavSection,
  OnboardingRecord,
  OperationalRole,
  Opportunity,
  OpportunityDisposition,
  OpportunityStage,
  OpportunitySubStage,
  PreferredLanguage,
  QualificationInputs,
  QualificationTemperature,
  ScoutSubmission,
  SelfServiceDemoScreen,
  SelfServiceDemoSession,
  SelfServiceRequestType,
  StageSpecificFields,
  StageTransition,
  SubStageCheckpointStatus,
  Task,
  TaskType,
  TeamMember,
  TirupatiLocality,
} from '../types/crm';
import {
  addDaysToKolkataDate,
  addWorkingDaysKolkata,
  ALL_SUB_STAGES,
  buildDefaultCheckpoints,
  checkExecutiveSlotAvailability,
  checkScoutDuplicates,
  COMMITTEE_ROLES,
  computeDiscoveryPriorityScore,
  computeQualificationScore,
  computeSegment,
  DEFAULT_BRAND_KIT,
  generatePublicRef,
  getDefaultSubStageForStage,
  getPrimaryOpportunity,
  getStageAssetStatus,
  getStageIndex,
  getStageMeta,
  getSubStageMeta,
  isAssetDistributionReady,
  isFutureConstruction,
  isOutOfSegmentFlats,
  mapPipelineToEnablementStages,
  matchDiscoveryDuplicate,
  normalizeActivityType,
  normalizeDemoStatus,
  normalizeLeadSource,
  normalizeLegacyStage,
  PROTOTYPE_TODAY,
  SOURCE_PROSPECTING_GUIDES,
  SUB_STAGES_BY_STAGE,
  validateStageTransition,
  validateSubStageCompletion,
  ZONE_BY_LOCALITY,
} from '../services/crmUtils';

const STORAGE_KEY = 'ivakus_growth_os_state_v2';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}

export interface BuildingCaptureInput {
  name: string;
  locality: TirupatiLocality;
  estimatedFlats: number;
  address?: string;
  buildingType?: Building['buildingType'];
  hasAssociation?: boolean;
  currentTools?: string[];
  prospectSource: LeadSource;
  sourceCampaignOrReferral?: string;
  assignedExecutiveId: string;
  gpsCoords?: { lat: number; lng: number };
  mapPinUrl?: string;
  flatCountSource?: Building['flatCountSource'];
  completionYear?: number;
  reraId?: string;
  qualificationInputs?: QualificationInputs;
  notes?: string;
  isDraft?: boolean;
  contact?: {
    existingContactId?: string;
    fullName: string;
    phone: string;
    role: ContactRole;
    roleOther?: string;
    isDecisionMaker: boolean;
    preferredLanguage: PreferredLanguage;
    preferredChannel: CommunicationChannel;
    contactPurpose: BuildingContact['contactPurpose'];
    consentStatus: ConsentStatus;
    consentMethod: BuildingContact['consentMethod'];
  };
  discovery?: {
    currentProcess?: string;
    committeeProblem?: string;
    isAuthorised?: boolean;
    committeeMeetingRequired?: boolean;
    decisionTiming?: string;
    qualificationTemperature?: QualificationTemperature;
    initialSubStage?: OpportunitySubStage;
  };
  nextAction?: {
    type: string;
    dueDate?: string;
    notes?: string;
  };
}

export interface OpportunitiesFilterPreset {
  stage?: OpportunityStage;
  disposition?: string;
  ownerId?: string;
}

export interface DiscoveryPoolCandidateInput {
  name: string;
  locality: TirupatiLocality;
  address?: string;
  estimatedFlats?: number | null;
  completionYear?: number;
  reraId?: string;
  buildingType?: Building['buildingType'];
  source: DiscoverySourceType;
  searchKeyword?: string;
  gpsCoords?: { lat: number; lng: number };
  mapsUri?: string;
  sourceUrls?: Array<{ title: string; uri: string }>;
  placeId?: string;
  gatePhone?: string;
  watchmanName?: string;
  readinessStatus?: 'Occupied / Ready' | 'Under Construction';
  skipFutureQuarantine?: boolean;
  notes?: string;
}

export interface ScoutSubmissionInput {
  buildingName?: string;
  estimatedFlats: number | null;
  locality: TirupatiLocality;
  address: string;
  gpsCoords?: { lat: number; lng: number };
  photoDataUrl?: string;
  watchmanName?: string;
  watchmanPhone?: string;
  committeeContactName?: string;
  committeeContactPhone?: string;
  committeeContactRole?: ContactRole;
  observations: string;
}

export interface CoordinatorOutreachInput {
  presidentContacted?: boolean;
  whatsappSent?: boolean;
  interestedInDemo?: ScoutSubmission['coordinatorInterestedInDemo'];
  remarks?: string;
  logCallAttempt?: boolean;
  callOutcome?: string;
}

export interface FieldDemoBookingInput {
  buildingId: string;
  opportunityId?: string;
  submissionId?: string;
  contactName?: string;
  contactPhone?: string;
  attendeeRoles: ContactRole[];
  demoType: 'Physical' | 'Remote';
  dateStr: string;
  timeSlot: string;
  location: string;
  runById: string;
  notes?: string;
}

export interface FieldDemoOutcomeInput {
  outcomeLabel: DemoOutcomeLabel;
  attendeeRoles: ContactRole[];
  featuresShown: string[];
  objectionsRaised: string[];
  decisionTimeline: string;
  nextStep: string;
  followUpDate?: string;
  remarks?: string;
}

export interface SelfServiceConversionInput {
  sessionId?: string;
  visitorName: string;
  visitorPhone: string;
  buildingName: string;
  locality: TirupatiLocality;
  estimatedFlats: number;
  requestType: Exclude<SelfServiceRequestType, 'None'>;
  consentGranted: boolean;
  preferredSlotNote?: string;
  language: 'English' | 'Telugu' | 'Telugu + English';
  currentProcess: string;
  featuresExplored: SelfServiceDemoScreen[];
  questionsAsked: string[];
}

interface CrmContextValue {
  state: CrmState;
  currentUser: TeamMember;
  setCurrentUserId: (id: string) => void;
  activeSection: NavSection;
  setActiveSection: (sec: NavSection) => void;
  buildingsTab: 'crm' | 'discovery';
  setBuildingsTab: (tab: 'crm' | 'discovery') => void;
  openDiscoveryPool: () => void;
  selectedBuildingId: string | null;
  openBuilding: (id: string, tab?: string) => void;
  buildingDetailTab: string;
  setBuildingDetailTab: (tab: string) => void;
  buildingsFilterPreset: { stage?: string; disposition?: string; savedView?: string; locality?: string; source?: string; ownerId?: string } | null;
  navigateToBuildingsWithFilter: (preset: { stage?: string; disposition?: string; savedView?: string; locality?: string; source?: string; ownerId?: string }) => void;
  opportunitiesFilterPreset: OpportunitiesFilterPreset | null;
  navigateToPipelineWithFilter: (preset: OpportunitiesFilterPreset) => void;
  clearOpportunitiesFilterPreset: () => void;
  isAddBuildingOpen: boolean;
  setIsAddBuildingOpen: (open: boolean) => void;
  isGateScannerOpen: boolean;
  setIsGateScannerOpen: (open: boolean) => void;
  aiManagerOpen: boolean;
  setAiManagerOpen: (open: boolean) => void;
  pendingAiCommand: string | null;
  setPendingAiCommand: (cmd: string | null) => void;
  launchAiManagerWithCommand: (cmd?: string) => void;
  approvalCentreOpen: boolean;
  setApprovalCentreOpen: (open: boolean) => void;
  marketingStudioTabOverride: string | null;
  setMarketingStudioTabOverride: (tab: string | null) => void;
  openMarketingStudioTab: (tab: string) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;

  // Discovery Pool (Top-of-Funnel)
  addDiscoveryPoolItems: (
    items: DiscoveryPoolCandidateInput[],
    meta?: { source?: DiscoverySourceType; areasScanned?: string[]; notes?: string }
  ) => {
    addedCount: number;
    futureWatchCount: number;
    skippedCrmCount: number;
    skippedPoolCount: number;
    addedItems: DiscoveryPoolItem[];
  };
  recordDiscoveryRunLog: (log: Omit<DiscoveryRunLog, 'id' | 'runAt'>) => void;
  assignDiscoveryPoolItems: (ids: string[], executiveId: string) => void;
  activateFutureWatchItem: (id: string) => void;
  skipDiscoveryPoolItem: (id: string, reason?: string) => void;
  promoteDiscoveryItemToBuilding: (
    id: string,
    executiveId?: string
  ) => { building: Building; opportunity: Opportunity } | null;

  // Domain Mutations
  createBuildingRecord: (input: BuildingCaptureInput) => { building: Building; opportunity: Opportunity };
  updateBuilding: (buildingId: string, patch: Partial<Building>) => void;
  updateQualificationInputs: (buildingId: string, inputs: QualificationInputs) => void;
  updateStageFields: (opportunityId: string, patch: Partial<StageSpecificFields>) => void;
  overrideOutOfSegment: (opportunityId: string, reason: string) => void;
  addContactToBuilding: (
    buildingId: string,
    payload: {
      existingContactId?: string;
      fullName: string;
      phone: string;
      preferredLanguage: PreferredLanguage;
      preferredChannel: CommunicationChannel;
      role: ContactRole;
      roleOther?: string;
      isDecisionMaker: boolean;
      contactPurpose: BuildingContact['contactPurpose'];
      consentStatus: ConsentStatus;
      consentMethod: BuildingContact['consentMethod'];
    }
  ) => void;
  updateBuildingContactConsent: (buildingContactId: string, consentStatus: ConsentStatus, method?: BuildingContact['consentMethod']) => void;
  logActivity: (payload: {
    buildingId: string;
    contactId?: string;
    opportunityId?: string;
    subStage?: OpportunitySubStage;
    isTwoWayResponse?: boolean;
    visitKind?: 'New Lead' | 'Follow-up';
    type: ActivityType;
    outcome: string;
    notes: string;
    nextAction?: string;
    nextActionDate?: string;
    durationMinutes?: number;
  }) => Activity;
  createTask: (payload: {
    buildingId: string;
    opportunityId?: string;
    contactId?: string;
    title: string;
    type: TaskType;
    dueDate: string;
    assignedOwnerId: string;
    priority: Task['priority'];
    context: string;
    expectedOutcome: string;
  }) => Task;
  completeTask: (taskId: string, completionNote?: string) => void;
  scheduleDemo: (payload: {
    buildingId: string;
    opportunityId: string;
    scheduledAt: string;
    location: string;
    attendeeRoles: ContactRole[];
    runById: string;
  }) => DemoAppointment;
  recordDemoOutcome: (
    demoId: string,
    payload: {
      status: DemoAppointment['status'];
      attendeeRoles: ContactRole[];
      featuresShown: string[];
      objectionsRaised: string[];
      decisionTimeline: string;
      nextStep: string;
    }
  ) => void;
  advanceOpportunityStage: (payload: {
    opportunityId: string;
    toStage: OpportunityStage;
    reason: string;
    evidenceSummary: string;
    logEvidenceActivity?: boolean;
    evidenceType?: ActivityType;
    targetSubStage?: OpportunitySubStage;
    confirmTwoWayCommitteeResponse?: boolean;
    confirmCommitteeWillEvaluate?: boolean;
    skipDemoReason?: string;
    isManagerOverride?: boolean;
    overrideReason?: string;
  }) => { ok: boolean; error?: string };
  updateSubStageCheckpoint: (payload: {
    opportunityId: string;
    subStage: OpportunitySubStage;
    status: SubStageCheckpointStatus;
    skippedReason?: string;
    dueDate?: string;
    setAsCurrent?: boolean;
    note?: string;
  }) => { ok: boolean; error?: string };
  completeSubStageWithFields: (payload: {
    opportunityId: string;
    subStage: OpportunitySubStage;
    additionalSubStages?: OpportunitySubStage[];
    skipSubStages?: { subStage: OpportunitySubStage; reason: string }[];
    toastTitle?: string;
    buildingPatch?: Partial<Building>;
    qualificationInputs?: QualificationInputs;
    stageFieldsPatch?: Partial<StageSpecificFields>;
    nextAction?: string;
    nextActionDate?: string;
    inlineContact?: {
      fullName: string;
      phone: string;
      role: ContactRole;
      roleOther?: string;
      isDecisionMaker: boolean;
      preferredLanguage?: PreferredLanguage;
      preferredChannel?: CommunicationChannel;
      existingContactId?: string;
    };
    activityNote?: {
      type: ActivityType;
      outcome: string;
      isTwoWayResponse?: boolean;
    };
    saveOnly?: boolean;
  }) => { ok: boolean; missing?: string[] };
  setActiveSubStage: (opportunityId: string, subStage: OpportunitySubStage) => void;
  updateQualificationTemperature: (
    opportunityId: string,
    temperature?: QualificationTemperature
  ) => void;
  setOpportunityDisposition: (payload: {
    opportunityId: string;
    disposition: OpportunityDisposition;
    reason: string;
    otherText?: string;
    notes?: string;
    revisitDate?: string;
    attemptCount?: number;
  }) => void;
  reopenOpportunity: (opportunityId: string, reason: string) => void;
  createNewOpportunityForBuilding: (buildingId: string, leadSource: LeadSource, ownerId: string) => void;
  reassignOwner: (buildingId: string, newOwnerId: string, reassignOpenTasks: boolean, reason: string) => void;
  flagDuplicateBuilding: (buildingId: string, targetBuildingId: string) => void;
  mergeDuplicateBuilding: (duplicateBuildingId: string, canonicalBuildingId: string) => void;
  updateOnboardingChecks: (
    buildingId: string,
    checksPatch?: Partial<OnboardingRecord['checks']>,
    checklistPatch?: Partial<OnboardingRecord['checklist']>
  ) => void;
  verifyBuildingOnboarding: (buildingId: string) => void;
  updateAdoptionSnapshot: (buildingId: string, patch: Partial<AdoptionSnapshot>) => void;
  addTeamMember: (member: Omit<TeamMember, 'id'>) => void;
  updateTeamMemberQuotaAndBeats: (
    memberId: string,
    patch: {
      dailyQuota?: DailyRepQuota;
      incentiveRates?: IncentiveRateConfig;
      weeklyPocketBeats?: TeamMember['weeklyPocketBeats'];
      assignedLocalities?: TirupatiLocality[];
    }
  ) => void;
  updateMarketingAssetStatus: (assetId: string, status: MarketingAsset['status'], note?: string) => void;
  createMarketingAsset: (
    asset: Partial<MarketingAsset> &
      Pick<MarketingAsset, 'title' | 'headlineEn' | 'headlineTe' | 'bodyEn' | 'bodyTe' | 'backTranslation'>
  ) => MarketingAsset;
  updateMarketingAsset: (assetId: string, patch: Partial<MarketingAsset>) => void;
  duplicateMarketingAsset: (assetId: string) => MarketingAsset | null;
  shareAssetWithBuilding: (payload: {
    assetId: string;
    buildingId: string;
    contactId?: string;
    channel: AssetShareChannel;
    deliveryStatus?: AssetShareEvent['deliveryStatus'];
    nextAction?: string;
    notes?: string;
    isAutoPush?: boolean;
  }) => boolean;
  autoPushMissingAssets: (buildingIds?: string[]) => { pushed: number; skippedConsent: number };
  toggleAssetAutoPush: (assetId: string, enabled: boolean) => void;
  updateAssetTargetStages: (assetId: string, targetStages: MarketingEnablementStage[]) => void;
  toggleAutomationRule: (ruleId: string, active: boolean) => void;
  updateAutomationRule: (ruleId: string, patch: Partial<AutomationRule>) => void;
  createAssetBundle: (bundle: Omit<AssetBundle, 'id' | 'updatedAt'>) => void;
  addExpense: (expense: Omit<MarketingSalesExpense, 'id'>) => void;
  updateExpense: (id: string, patch: Partial<MarketingSalesExpense>) => void;
  deleteExpense: (id: string) => void;
  updateBrandKit: (patch: Partial<BrandKitConfig>) => void;
  resetBrandKit: () => void;
  createAdCampaign: (payload: {
    name: string;
    channel: ExternalAdChannel;
    assetId: string;
    objective: ExternalAdCampaign['objective'];
    targetLocalities: string[];
    dailyBudgetInr: number;
    utmUrl: string;
    status: ExternalCampaignStatus;
  }) => ExternalAdCampaign;
  updateAdCampaignStatus: (campaignId: string, status: ExternalCampaignStatus) => void;
  simulateInboundAdLead: (payload: {
    campaignId: string;
    buildingName: string;
    locality: TirupatiLocality;
    estimatedFlats: number;
    contactName: string;
    contactPhone: string;
    contactRole: ContactRole;
  }) => { building: Building; opportunity: Opportunity; assignedRep: TeamMember };

  // Growth OS v2 Workflows (Approvals, Calendar, Campaign Packages, AI Briefing, Discover Vendors)
  queueApprovalItem: (
    item: Omit<ApprovalItem, 'id' | 'status' | 'createdAt'>
  ) => ApprovalItem;
  approveApprovalItem: (id: string, note?: string) => void;
  rejectApprovalItem: (id: string, note?: string) => void;
  saveCampaignPackage: (
    pkg: Omit<CampaignPackageRecord, 'id' | 'createdAt' | 'status'> & {
      status?: CampaignPackageRecord['status'];
    }
  ) => CampaignPackageRecord;
  addCalendarEntry: (entry: Omit<MarketingCalendarEntry, 'id'>) => MarketingCalendarEntry;
  updateCalendarEntryStatus: (
    id: string,
    status: MarketingCalendarEntry['status']
  ) => void;
  importCampaignScheduleToCalendar: (pkg: CampaignPackageRecord) => number;
  saveAiDailyBriefing: (briefing: AiDailyBriefingCache) => void;
  addDiscoverVendor: (
    vendor: Omit<DiscoverVendorLead, 'id' | 'updatedAt'>
  ) => DiscoverVendorLead;
  updateDiscoverVendorStage: (
    id: string,
    stage: DiscoverVendorLead['stage']
  ) => void;

  // Field & Demo Operations Workflows
  submitScoutBuilding: (input: ScoutSubmissionInput) => ScoutSubmission;
  verifyScoutSubmissionAsNew: (submissionId: string) => { building: Building; opportunity: Opportunity } | null;
  mergeScoutSubmissionIntoExisting: (submissionId: string, targetBuildingId: string) => void;
  recordCoordinatorOutreach: (submissionId: string, input: CoordinatorOutreachInput) => void;
  bookFieldDemoAppointment: (
    input: FieldDemoBookingInput
  ) => { ok: boolean; error?: string; demo?: DemoAppointment };
  rescheduleOrUpdateDemo: (
    demoId: string,
    patch: {
      dateStr?: string;
      timeSlot?: string;
      runById?: string;
      demoType?: 'Physical' | 'Remote';
      location?: string;
      status?: DemoAppointment['status'];
      confirmationStatus?: DemoAppointment['confirmationStatus'];
      contactName?: string;
      contactPhone?: string;
      reason?: string;
    }
  ) => { ok: boolean; error?: string };
  recordFieldDemoOutcome: (demoId: string, input: FieldDemoOutcomeInput) => void;
  updateMemberOperationalConfig: (
    memberId: string,
    patch: {
      operationalRoles?: OperationalRole[];
      demoAvailability?: ExecutiveDemoAvailability;
    }
  ) => void;
  updateDemoReminderConfig: (patch: Partial<DemoReminderConfig>) => void;
  recordSelfServiceDemoSession: (
    session: Omit<SelfServiceDemoSession, 'id' | 'startedAt'> & { id?: string; startedAt?: string }
  ) => SelfServiceDemoSession;
  convertSelfServiceDemoToLead: (
    input: SelfServiceConversionInput
  ) => { building: Building; opportunity: Opportunity; session: SelfServiceDemoSession } | null;
}

const CrmContext = createContext<CrmContextValue | null>(null);

function normalizeLegacyAssetStatus(rawStatus: string): AssetStatus {
  if (rawStatus === 'Pending Approval') return 'Under Review';
  if (rawStatus === 'Paused') return 'Archived';
  const valid: AssetStatus[] = [
    'Required',
    'Draft',
    'AI Generated',
    'Under Review',
    'Approved',
    'Scheduled',
    'Published',
    'Rejected',
    'Archived',
  ];
  return valid.includes(rawStatus as AssetStatus)
    ? (rawStatus as AssetStatus)
    : 'Draft';
}

function runAutomatedSlaAndDeferredPass(inputState: CrmState): CrmState {
  const todayIso = `${PROTOTYPE_TODAY}T09:00:00+05:30`;
  const todayMs = new Date(todayIso).getTime();

  const existingAutoKeys = new Set(
    inputState.tasks.map((t) => t.automationKey).filter((k): k is string => Boolean(k))
  );

  let nextOpps = [...inputState.opportunities];
  const addedTasks: Task[] = [];
  const addedActivities: Activity[] = [];
  const addedTransitions: StageTransition[] = [];

  // 1. Idempotent Deferred Auto-Restoration on revisitDate <= PROTOTYPE_TODAY
  nextOpps = nextOpps.map((opp) => {
    if (opp.disposition !== 'DEFERRED' || !opp.revisitDate) return opp;
    if (opp.revisitDate > PROTOTYPE_TODAY) return opp;

    const restoredStage = opp.deferredSnapshot?.fromStage || opp.stage;
    const restoredSubStage = opp.deferredSnapshot?.fromSubStage || opp.subStage;
    const deferredAtMs = opp.deferredSnapshot?.deferredAt
      ? new Date(opp.deferredSnapshot.deferredAt).getTime()
      : todayMs;
    const additionalPausedMs = Math.max(0, todayMs - deferredAtMs);
    const totalPausedMs = (opp.pausedSlaDurationMs || 0) + additionalPausedMs;

    const building = inputState.buildings.find((b) => b.id === opp.buildingId);
    const autoKey = `deferred_restore_${opp.id}_${opp.revisitDate}`;
    const escalateNeeded = addWorkingDaysKolkata(opp.revisitDate, 1) < PROTOTYPE_TODAY;

    if (!existingAutoKeys.has(autoKey)) {
      existingAutoKeys.add(autoKey);
      addedTasks.push({
        id: `tsk_auto_${opp.id}_${opp.revisitDate}`,
        buildingId: opp.buildingId,
        opportunityId: opp.id,
        contactId: opp.primaryContactId,
        title: `Deferred Revisit Due — ${building?.name || 'Building'}`,
        type: 'Follow-up',
        dueDate: `${opp.revisitDate}T10:00:00`,
        assignedOwnerId: opp.ownerId,
        priority: 'High',
        context:
          opp.deferredSnapshot?.revisitReason ||
          opp.dispositionReason ||
          'Deferred revisit date reached; restored to exact previous stage and sub-stage.',
        expectedOutcome: 'Resume conversation & update next action',
        status: 'Open',
        automationKey: autoKey,
        escalatedToManager: escalateNeeded,
      });
    }

    addedActivities.push({
      id: `act_auto_restore_${opp.id}_${opp.revisitDate}`,
      buildingId: opp.buildingId,
      contactId: opp.primaryContactId,
      opportunityId: opp.id,
      subStage: restoredSubStage,
      executiveId: opp.ownerId,
      type: 'Reopened',
      timestamp: todayIso,
      outcome: `Auto-restored from Deferred on revisit date (${opp.revisitDate})`,
      notes: `Restored to exact stage ${getStageMeta(restoredStage).label} → ${getSubStageMeta(restoredSubStage).label}. SLA clock resumed.`,
      nextAction: `Follow up: ${opp.deferredSnapshot?.revisitReason || 'Deferred revisit'}`,
      nextActionDate: opp.revisitDate,
    });

    addedTransitions.push({
      id: `tr_auto_restore_${opp.id}_${opp.revisitDate}`,
      opportunityId: opp.id,
      buildingId: opp.buildingId,
      fromStage: opp.stage,
      toStage: restoredStage,
      fromSubStage: opp.subStage,
      toSubStage: restoredSubStage,
      fromDisposition: 'DEFERRED',
      toDisposition: 'OPEN',
      userId: opp.ownerId,
      timestamp: todayIso,
      reason: 'Automated deferred revisit restoration',
      evidenceSummary: `Restored exact stage/sub-stage on ${opp.revisitDate}; mandatory follow-up task created`,
    });

    return {
      ...opp,
      disposition: 'OPEN' as const,
      stage: restoredStage,
      subStage: restoredSubStage,
      pausedSlaDurationMs: totalPausedMs,
      deferredAutoRestoredAt: PROTOTYPE_TODAY,
      nextAction: opp.deferredSnapshot?.revisitReason
        ? `Deferred revisit: ${opp.deferredSnapshot.revisitReason}`
        : 'Mandatory revisit follow-up',
      nextActionDate: opp.revisitDate,
      updatedAt: todayIso,
    };
  });

  // 2. Demo day / 1-day-before reminders & missed demo next-working-day follow-up (idempotent)
  const tomorrowDate = addDaysToKolkataDate(PROTOTYPE_TODAY, 1);
  for (const demo of inputState.demos) {
    const opp = nextOpps.find((o) => o.id === demo.opportunityId);
    if (!opp || opp.disposition !== 'OPEN') continue;
    const building = inputState.buildings.find((b) => b.id === demo.buildingId);
    const demoDateStr = demo.scheduledAt.slice(0, 10);

    if (demo.status === 'Scheduled' && (demoDateStr === PROTOTYPE_TODAY || demoDateStr === tomorrowDate)) {
      const remKey = `demo_rem_${demo.id}_${demoDateStr}`;
      if (!existingAutoKeys.has(remKey)) {
        const alreadyHasOpenDemoTask = inputState.tasks.some(
          (t) =>
            t.buildingId === demo.buildingId &&
            t.status === 'Open' &&
            t.type === 'Demo' &&
            t.dueDate.slice(0, 10) === demoDateStr
        );
        if (!alreadyHasOpenDemoTask) {
          existingAutoKeys.add(remKey);
          addedTasks.push({
            id: `tsk_dem_${demo.id}_${demoDateStr}`,
            buildingId: demo.buildingId,
            opportunityId: demo.opportunityId,
            title:
              demoDateStr === PROTOTYPE_TODAY
                ? `Demo Today — ${building?.name || 'Building'}`
                : `Demo Tomorrow Reminder — ${building?.name || 'Building'}`,
            type: 'Demo',
            dueDate: demo.scheduledAt,
            assignedOwnerId: demo.runById,
            priority: 'High',
            context: `Confirm attendees & Telugu/English deck (${demo.location})`,
            expectedOutcome: 'Conduct demo and record outcome',
            status: 'Open',
            automationKey: remKey,
          });
        }
      }
    }

    if (
      demo.status === 'No-show' ||
      demo.status === 'Rescheduled' ||
      (demo.status === 'Scheduled' && demoDateStr < PROTOTYPE_TODAY)
    ) {
      const missedKey = `demo_missed_${demo.id}`;
      if (!existingAutoKeys.has(missedKey)) {
        existingAutoKeys.add(missedKey);
        const nextWorkDay = addWorkingDaysKolkata(demoDateStr, 1);
        addedTasks.push({
          id: `tsk_missed_${demo.id}`,
          buildingId: demo.buildingId,
          opportunityId: demo.opportunityId,
          title: `Reschedule Missed Demo — ${building?.name || 'Building'}`,
          type: 'Follow-up',
          dueDate: `${nextWorkDay}T10:00:00`,
          assignedOwnerId: opp.ownerId,
          priority: 'High',
          context: `Demo (${demoDateStr}) was ${demo.status}; next-working-day follow-up automated.`,
          expectedOutcome: 'Confirm new demo date/time',
          status: 'Open',
          automationKey: missedKey,
        });
      }
    }
  }

  // 3. Setup Pending > 1 day reminder & Decision Pending 3-day cadence
  for (const opp of nextOpps) {
    if (opp.disposition !== 'OPEN') continue;
    const building = inputState.buildings.find((b) => b.id === opp.buildingId);

    if (
      opp.stage === 'DECISION_ONBOARDING' &&
      (opp.subStage === 'DO_APPROVAL_RECEIVED' || opp.subStage === 'DO_SETUP_PENDING')
    ) {
      const subEntered = opp.subStageEnteredAt || opp.stageEnteredAt || opp.updatedAt;
      const daysSinceSub = Math.floor(
        (todayMs - new Date(subEntered).getTime()) / (1000 * 60 * 60 * 24)
      );
      const setupKey = `setup_rem_${opp.id}`;
      if (daysSinceSub >= 1 && !existingAutoKeys.has(setupKey)) {
        const hasOpenSetupTask = inputState.tasks.some(
          (t) => t.opportunityId === opp.id && t.status === 'Open' && t.type === 'Setup Assistance'
        );
        if (!hasOpenSetupTask) {
          existingAutoKeys.add(setupKey);
          addedTasks.push({
            id: `tsk_setup_${opp.id}`,
            buildingId: opp.buildingId,
            opportunityId: opp.id,
            title: `Setup Incomplete Reminder — ${building?.name || 'Building'}`,
            type: 'Setup Assistance',
            dueDate: `${PROTOTYPE_TODAY}T11:00:00`,
            assignedOwnerId: opp.ownerId,
            priority: 'High',
            context: 'Committee approved setup but configuration/resident invite remains incomplete.',
            expectedOutcome: 'Complete apartment setup & verify resident join',
            status: 'Open',
            automationKey: setupKey,
          });
        }
      }
    }

    if (
      opp.stage === 'DECISION_ONBOARDING' &&
      (opp.subStage === 'DO_COMMITTEE_DISCUSSION_PENDING' || opp.subStage === 'DO_DECISION_PENDING')
    ) {
      const confirmedFutureMeeting =
        opp.stageFields?.expectedDecisionDate &&
        opp.stageFields.expectedDecisionDate > PROTOTYPE_TODAY;
      const decKey = `decision_cadence_${opp.id}`;
      if (!confirmedFutureMeeting && !existingAutoKeys.has(decKey)) {
        const hasOpenDecisionTask = inputState.tasks.some(
          (t) =>
            t.opportunityId === opp.id &&
            t.status === 'Open' &&
            (t.type === 'Committee Decision' || t.type === 'Follow-up')
        );
        if (!hasOpenDecisionTask) {
          existingAutoKeys.add(decKey);
          const next3d = addDaysToKolkataDate(PROTOTYPE_TODAY, 3);
          addedTasks.push({
            id: `tsk_dec_${opp.id}`,
            buildingId: opp.buildingId,
            opportunityId: opp.id,
            title: `3-Day Committee Decision Follow-up — ${building?.name || 'Building'}`,
            type: 'Committee Decision',
            dueDate: `${next3d}T10:30:00`,
            assignedOwnerId: opp.ownerId,
            priority: 'Medium',
            context: 'Automated 3-day decision cadence while committee approval is pending.',
            expectedOutcome: 'Capture committee feedback or approval status',
            status: 'Open',
            automationKey: decKey,
          });
        }
      }
    }
  }

  if (addedTasks.length === 0 && addedActivities.length === 0 && addedTransitions.length === 0) {
    return { ...inputState, opportunities: nextOpps };
  }

  return {
    ...inputState,
    opportunities: nextOpps,
    tasks: [...addedTasks, ...inputState.tasks],
    activities: [...addedActivities, ...inputState.activities],
    stageTransitions: [...addedTransitions, ...inputState.stageTransitions],
  };
}

function loadInitialState(): CrmState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CrmState>;
      if (parsed && Array.isArray(parsed.buildings) && parsed.buildings.length > 0) {
        const seedById = new Map(SEED_CRM_DATA.marketingAssets.map((a) => [a.id, a]));
        const seedBldById = new Map(SEED_CRM_DATA.buildings.map((b) => [b.id, b]));
        const fallbackSeed = SEED_CRM_DATA.marketingAssets[0];
        const hydratedAssets: MarketingAsset[] = (parsed.marketingAssets || []).map((a) => {
          const seedMatch = seedById.get(a.id);
          const base = seedMatch || fallbackSeed;
          const normalizedStatus = normalizeLegacyAssetStatus(String(a.status || 'Draft'));
          const migratedCampaignName =
            a.campaignName === 'Tirupati Contacted Nurture'
              ? 'Tirupati 1.3 Outreach Nurture'
              : a.campaignName === 'Committee Qualification Kit'
                ? 'Committee 2. Engage Kit'
                : a.campaignName;
          return {
            ...base,
            ...a,
            campaignName: migratedCampaignName || seedMatch?.campaignName || 'General Library',
            status: normalizedStatus,
            description: a.description || seedMatch?.description || a.title,
            assetFormat: a.assetFormat || seedMatch?.assetFormat || 'WhatsApp text',
            mediaFormat: a.mediaFormat || seedMatch?.mediaFormat || 'WhatsApp Message',
            category: a.category || seedMatch?.category || 'Follow-up',
            purpose: a.purpose || seedMatch?.purpose || 'Stage-specific committee enablement',
            targetAudience: a.targetAudience || seedMatch?.targetAudience || 'Committee',
            primaryStage: a.primaryStage || seedMatch?.primaryStage || a.targetStages?.[0] || 'CONTACTED',
            secondaryStages: a.secondaryStages || seedMatch?.secondaryStages || [],
            targetStages: a.targetStages || seedMatch?.targetStages || ['CONTACTED'],
            situations: a.situations || seedMatch?.situations || ['General Outreach'],
            productFeature: a.productFeature || seedMatch?.productFeature || 'Core Platform',
            distributionChannels: a.distributionChannels || seedMatch?.distributionChannels || ['Rep WhatsApp'],
            autoPushOnStageEntry: a.autoPushOnStageEntry ?? seedMatch?.autoPushOnStageEntry ?? false,
            cta: a.cta || seedMatch?.cta || 'Reply for a 10-minute walkthrough',
            fileLocation: a.fileLocation || seedMatch?.fileLocation || `/library/${a.code || a.id}`,
            version: a.version || seedMatch?.version || 'v1.0',
            createdBy: a.createdBy || seedMatch?.createdBy || 'Vinay Ballipogala',
            updatedAt: a.updatedAt || seedMatch?.updatedAt || a.createdAt || new Date().toISOString(),
            performance: a.performance || seedMatch?.performance || {
              deliveryTracked: false,
              openTracked: false,
              clickTracked: false,
              enquiriesAttributed: a.leadsAttributed || 0,
              demosInfluenced: 0,
              setupStartsInfluenced: 0,
              verifiedInfluenced: 0,
            },
            approvalHistory: a.approvalHistory || seedMatch?.approvalHistory || [],
          } as MarketingAsset;
        });

        for (const seedAsset of SEED_CRM_DATA.marketingAssets) {
          if (!hydratedAssets.some((a) => a.id === seedAsset.id)) {
            hydratedAssets.push(seedAsset);
          }
        }

        const hydratedShares: AssetShareEvent[] = (
          Array.isArray(parsed.assetShares) ? parsed.assetShares : SEED_CRM_DATA.assetShares
        ).map((sh) => ({
          ...sh,
          deliveryStatus:
            sh.deliveryStatus ||
            (sh.channel === 'In-Person Showcase' ? 'Shown In-Person' : 'Sent'),
        }));

        const hydratedBuildings: Building[] = parsed.buildings.map((b) => {
          const seedBld = seedBldById.get(b.id);
          return {
            ...b,
            buildingSegment: computeSegment(b.estimatedFlats),
            prospectSource: normalizeLeadSource(String(b.prospectSource || '')),
            qualificationInputs: b.qualificationInputs || seedBld?.qualificationInputs,
          };
        });

        const hydratedOpps: Opportunity[] = (
          Array.isArray(parsed.opportunities) ? parsed.opportunities : SEED_CRM_DATA.opportunities
        ).map((o) => {
          const normalized = normalizeLegacyStage(String(o.stage || 'PROSPECTING'));
          const stage = normalized.stage;
          const validSub = ALL_SUB_STAGES.find(
            (s) => s.key === o.subStage && s.stage === stage
          );
          const subStage = validSub ? validSub.key : normalized.defaultSubStage;
          const hasValidCheckpoints =
            Array.isArray(o.checkpoints) && o.checkpoints.length === ALL_SUB_STAGES.length;
          return {
            ...o,
            stage,
            subStage,
            leadSource: normalizeLeadSource(String(o.leadSource || '')),
            stageEnteredAt: o.stageEnteredAt || o.updatedAt || o.createdAt,
            subStageEnteredAt: o.subStageEnteredAt || o.updatedAt || o.createdAt,
            pausedSlaDurationMs: o.pausedSlaDurationMs || 0,
            checkpoints: hasValidCheckpoints
              ? o.checkpoints
              : buildDefaultCheckpoints(subStage, o.updatedAt || o.createdAt, {
                  activeDueDate: o.nextActionDate,
                }),
          };
        });

        const baseActivities: Activity[] = (
          Array.isArray(parsed.activities) ? parsed.activities : SEED_CRM_DATA.activities
        ).map((a) => ({
          ...a,
          type: normalizeActivityType(String(a.type || 'Other')),
        }));
        const hydratedActivities: Activity[] =
          baseActivities.some((a) => a.id === 'act_38') &&
          !baseActivities.some((a) => a.id === 'act_39')
            ? [...baseActivities, ...SEED_CRM_DATA.activities.filter((a) => Number(a.id.replace('act_', '')) >= 39)]
            : baseActivities;

        const seedDemoById = new Map(SEED_CRM_DATA.demos.map((d) => [d.id, d]));
        const hydratedDemos: DemoAppointment[] = (
          Array.isArray(parsed.demos) ? parsed.demos : SEED_CRM_DATA.demos
        ).map((d) => {
          const seedDemo = seedDemoById.get(d.id);
          return {
            ...seedDemo,
            ...d,
            status: normalizeDemoStatus(String(d.status || 'Scheduled')),
            demoType: d.demoType || seedDemo?.demoType || 'Physical',
            confirmationStatus: d.confirmationStatus || seedDemo?.confirmationStatus || 'Confirmed',
          };
        });

        const seedTeamById = new Map(SEED_CRM_DATA.teamMembers.map((m) => [m.id, m]));
        const hydratedTeamMembers: TeamMember[] = (
          Array.isArray(parsed.teamMembers) && parsed.teamMembers.length > 0
            ? parsed.teamMembers
            : SEED_CRM_DATA.teamMembers
        ).map((m) => {
          const seedMem = seedTeamById.get(m.id);
          return {
            ...seedMem,
            ...m,
            operationalRoles: m.operationalRoles || seedMem?.operationalRoles,
            demoAvailability: m.demoAvailability || seedMem?.demoAvailability,
          };
        });

        const hydratedTransitions: StageTransition[] = (
          Array.isArray(parsed.stageTransitions)
            ? parsed.stageTransitions
            : SEED_CRM_DATA.stageTransitions
        ).map((t) => ({
          ...t,
          fromStage: t.fromStage ? normalizeLegacyStage(String(t.fromStage)).stage : null,
          toStage: normalizeLegacyStage(String(t.toStage || 'PROSPECTING')).stage,
        }));

        return runAutomatedSlaAndDeferredPass({
          ...(SEED_CRM_DATA as CrmState),
          ...(parsed as CrmState),
          teamMembers: hydratedTeamMembers,
          buildings: hydratedBuildings,
          opportunities: hydratedOpps,
          activities: hydratedActivities,
          demos: hydratedDemos,
          stageTransitions: hydratedTransitions,
          marketingAssets: hydratedAssets,
          assetShares: hydratedShares,
          assetBundles:
            Array.isArray(parsed.assetBundles) && parsed.assetBundles.length > 0
              ? parsed.assetBundles.map((b) => {
                  const seedBundle = SEED_CRM_DATA.assetBundles.find((sb) => sb.id === b.id);
                  return seedBundle
                    ? { ...b, name: seedBundle.name, description: seedBundle.description }
                    : b;
                })
              : SEED_CRM_DATA.assetBundles,
          automationRules:
            Array.isArray(parsed.automationRules) && parsed.automationRules.length > 0
              ? parsed.automationRules.map((r) => {
                  const seedRule = SEED_CRM_DATA.automationRules.find((sr) => sr.id === r.id);
                  return seedRule
                    ? {
                        ...seedRule,
                        active: r.active,
                      }
                    : r;
                })
              : SEED_CRM_DATA.automationRules,
          expenses: (() => {
            if (!Array.isArray(parsed.expenses) || parsed.expenses.length === 0) {
              return SEED_CRM_DATA.expenses;
            }
            const looksLikeOldSeed =
              parsed.expenses.length === 8 &&
              parsed.expenses.some((e) => e.id === 'exp_01' && e.amountInr === 44000);
            if (looksLikeOldSeed) {
              return SEED_CRM_DATA.expenses;
            }
            return parsed.expenses.map((e) => {
              const rawCat = String(e.category);
              const category =
                rawCat === 'Paid Ads & Campaigns' || rawCat === 'Print & Collateral'
                  ? ('Ads & Print' as const)
                  : rawCat === 'Referral & Misc'
                    ? ('Other / Misc' as const)
                    : e.category;
              return { ...e, category };
            });
          })(),
          brandKit: parsed.brandKit
            ? {
                ...DEFAULT_BRAND_KIT,
                ...parsed.brandKit,
                colors: {
                  ...DEFAULT_BRAND_KIT.colors,
                  ...(parsed.brandKit.colors || {}),
                },
                typography: {
                  ...DEFAULT_BRAND_KIT.typography,
                  ...(parsed.brandKit.typography || {}),
                },
                templates:
                  Array.isArray(parsed.brandKit.templates) && parsed.brandKit.templates.length > 0
                    ? parsed.brandKit.templates
                    : DEFAULT_BRAND_KIT.templates,
              }
            : DEFAULT_BRAND_KIT,
          adCampaigns:
            Array.isArray(parsed.adCampaigns) && parsed.adCampaigns.length > 0
              ? parsed.adCampaigns
              : SEED_CRM_DATA.adCampaigns,
          discoveryPool:
            Array.isArray(parsed.discoveryPool)
              ? parsed.discoveryPool
              : SEED_CRM_DATA.discoveryPool || [],
          approvalQueue:
            Array.isArray(parsed.approvalQueue)
              ? parsed.approvalQueue
              : SEED_CRM_DATA.approvalQueue || [],
          calendarEntries:
            Array.isArray(parsed.calendarEntries)
              ? parsed.calendarEntries
              : SEED_CRM_DATA.calendarEntries || [],
          campaignPackages:
            Array.isArray(parsed.campaignPackages)
              ? parsed.campaignPackages
              : SEED_CRM_DATA.campaignPackages || [],
          discoveryHistory:
            Array.isArray(parsed.discoveryHistory)
              ? parsed.discoveryHistory
              : SEED_CRM_DATA.discoveryHistory || [],
          discoverVendors:
            Array.isArray(parsed.discoverVendors)
              ? parsed.discoverVendors
              : SEED_CRM_DATA.discoverVendors || [],
          aiDailyBriefing: parsed.aiDailyBriefing || SEED_CRM_DATA.aiDailyBriefing,
          scoutSubmissions:
            Array.isArray(parsed.scoutSubmissions)
              ? parsed.scoutSubmissions
              : SEED_CRM_DATA.scoutSubmissions || [],
          selfServiceDemoSessions:
            Array.isArray(parsed.selfServiceDemoSessions)
              ? parsed.selfServiceDemoSessions
              : SEED_CRM_DATA.selfServiceDemoSessions || [],
          demoReminderConfig: parsed.demoReminderConfig
            ? {
                ...(SEED_CRM_DATA.demoReminderConfig as DemoReminderConfig),
                ...parsed.demoReminderConfig,
              }
            : SEED_CRM_DATA.demoReminderConfig,
        });
      }
    }
  } catch {
    // ignore storage errors
  }
  return runAutomatedSlaAndDeferredPass({
    ...SEED_CRM_DATA,
    brandKit: DEFAULT_BRAND_KIT,
    discoveryPool: SEED_CRM_DATA.discoveryPool || [],
    approvalQueue: SEED_CRM_DATA.approvalQueue || [],
    calendarEntries: SEED_CRM_DATA.calendarEntries || [],
    campaignPackages: SEED_CRM_DATA.campaignPackages || [],
    discoveryHistory: SEED_CRM_DATA.discoveryHistory || [],
    discoverVendors: SEED_CRM_DATA.discoverVendors || [],
    aiDailyBriefing: SEED_CRM_DATA.aiDailyBriefing,
    scoutSubmissions: SEED_CRM_DATA.scoutSubmissions || [],
    selfServiceDemoSessions: SEED_CRM_DATA.selfServiceDemoSessions || [],
    demoReminderConfig: SEED_CRM_DATA.demoReminderConfig,
  });
}

export const CrmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<CrmState>(loadInitialState);
  const [currentUserId, setCurrentUserId] = useState<string>('usr_vinay');
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [buildingsTab, setBuildingsTab] = useState<'crm' | 'discovery'>('crm');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [buildingDetailTab, setBuildingDetailTab] = useState<string>('overview');
  const [buildingsFilterPreset, setBuildingsFilterPreset] = useState<CrmContextValue['buildingsFilterPreset']>(null);
  const [opportunitiesFilterPreset, setOpportunitiesFilterPreset] = useState<OpportunitiesFilterPreset | null>(null);
  const [isAddBuildingOpen, setIsAddBuildingOpen] = useState(false);
  const [isGateScannerOpen, setIsGateScannerOpen] = useState(false);
  const [aiManagerOpen, setAiManagerOpen] = useState(false);
  const [pendingAiCommand, setPendingAiCommand] = useState<string | null>(null);
  const [approvalCentreOpen, setApprovalCentreOpen] = useState(false);
  const [marketingStudioTabOverride, setMarketingStudioTabOverride] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota issues
    }
  }, [state]);

  const currentUser =
    state.teamMembers.find((u) => u.id === currentUserId) || state.teamMembers[0];

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const openBuilding = (id: string, tab = 'overview') => {
    setBuildingsTab('crm');
    setSelectedBuildingId(id);
    setBuildingDetailTab(tab);
    setActiveSection('buildings');
  };

  const openDiscoveryPool = () => {
    setSelectedBuildingId(null);
    setBuildingsTab('discovery');
    setActiveSection('buildings');
  };

  const navigateToBuildingsWithFilter = (preset: NonNullable<CrmContextValue['buildingsFilterPreset']>) => {
    setSelectedBuildingId(null);
    setBuildingsTab('crm');
    setBuildingsFilterPreset(preset);
    setActiveSection('buildings');
  };

  const navigateToPipelineWithFilter = (preset: OpportunitiesFilterPreset) => {
    setSelectedBuildingId(null);
    setOpportunitiesFilterPreset(preset);
    setActiveSection('opportunities');
  };

  const clearOpportunitiesFilterPreset = () => {
    setOpportunitiesFilterPreset(null);
  };

  const launchAiManagerWithCommand = (cmd?: string) => {
    if (cmd) setPendingAiCommand(cmd);
    setAiManagerOpen(true);
  };

  const openMarketingStudioTab = (tab: string) => {
    setSelectedBuildingId(null);
    setMarketingStudioTabOverride(tab);
    setActiveSection('marketing');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(
      runAutomatedSlaAndDeferredPass({
        ...SEED_CRM_DATA,
        brandKit: DEFAULT_BRAND_KIT,
        discoveryPool: SEED_CRM_DATA.discoveryPool || [],
        approvalQueue: SEED_CRM_DATA.approvalQueue || [],
        calendarEntries: SEED_CRM_DATA.calendarEntries || [],
        campaignPackages: SEED_CRM_DATA.campaignPackages || [],
        discoveryHistory: SEED_CRM_DATA.discoveryHistory || [],
        discoverVendors: SEED_CRM_DATA.discoverVendors || [],
        aiDailyBriefing: SEED_CRM_DATA.aiDailyBriefing,
      })
    );
    setSelectedBuildingId(null);
    pushToast({
      type: 'info',
      title: 'Demonstration dataset restored',
      detail: 'All Tirupati sample records have been reset to defaults.',
    });
  };

  const createBuildingRecord = (input: BuildingCaptureInput) => {
    const now = new Date().toISOString();
    const buildingId = `bld_${Date.now()}`;
    const oppId = `opp_${Date.now()}`;
    const rawFlats = Number(input.estimatedFlats);
    const flats = Number.isFinite(rawFlats) && rawFlats > 0 ? Math.round(rawFlats) : 0;
    const segment: BuildingSegment = computeSegment(flats);
    const isOutOfSegment = isOutOfSegmentFlats(flats);

    const building: Building = {
      id: buildingId,
      publicRef: generatePublicRef(),
      name: input.name.trim(),
      aliases: [],
      address: input.address?.trim() || `${input.locality}, Tirupati`,
      locality: input.locality,
      zone: ZONE_BY_LOCALITY[input.locality] || 'Zone 1 · Tiruchanur Core',
      estimatedFlats: flats,
      flatCountConfidence:
        flats === 0
          ? 'Low'
          : input.flatCountSource === 'AP RERA'
            ? 'Verified'
            : input.contact?.role === 'Secretary' || input.contact?.role === 'President'
              ? 'High'
              : 'Medium',
      flatCountSource: input.flatCountSource || 'Physical Visit',
      buildingSegment: segment,
      buildingType: input.buildingType || 'Standalone Apartment',
      hasAssociation: input.hasAssociation ?? true,
      currentTools: input.currentTools?.length ? input.currentTools : ['WhatsApp group'],
      prospectSource: input.prospectSource,
      sourceCampaignOrReferral: input.sourceCampaignOrReferral?.trim() || input.prospectSource,
      assignedExecutiveId: input.assignedExecutiveId || currentUserId,
      gpsCoords: input.gpsCoords,
      mapPinUrl: input.mapPinUrl?.trim() || undefined,
      completionYear: input.completionYear,
      reraId: input.reraId?.trim() || undefined,
      qualificationInputs: input.qualificationInputs,
      notes: [
        input.notes?.trim(),
        input.discovery?.committeeProblem ? `Need: ${input.discovery.committeeProblem}` : '',
        input.isDraft ? '[Saved as field draft]' : '',
      ]
        .filter(Boolean)
        .join(' · '),
      createdAt: now,
      updatedAt: now,
      isDemoData: true,
    };

    let contactId: string | undefined;
    let newContact: Contact | undefined;
    let newBuildingContact: BuildingContact | undefined;

    if (input.contact && input.contact.fullName.trim()) {
      if (input.contact.existingContactId) {
        contactId = input.contact.existingContactId;
      } else {
        contactId = `cnt_${Date.now()}`;
        newContact = {
          id: contactId,
          fullName: input.contact.fullName.trim(),
          phone: input.contact.phone.trim() || '+91 00000 00000',
          preferredLanguage: input.contact.preferredLanguage,
          preferredChannel: input.contact.preferredChannel,
          notes: `Added during capture of ${building.name}`,
          createdAt: now,
        };
      }

      newBuildingContact = {
        id: `bc_${Date.now()}`,
        buildingId,
        contactId,
        role: input.contact.role,
        roleOther: input.contact.role === 'Other' ? input.contact.roleOther?.trim() : undefined,
        isDecisionMaker: input.contact.isDecisionMaker,
        contactPurpose: input.contact.contactPurpose,
        consentStatus: input.contact.consentStatus,
        consentMethod: input.contact.consentMethod,
        consentCapturedAt: input.contact.consentStatus === 'Granted' ? now : undefined,
        consentNoticeVersion: input.contact.consentStatus === 'Granted' ? 'B-1' : undefined,
        lastInteractionAt: now,
      };
    }

    const initialStage: OpportunityStage = 'PROSPECTING';
    const hasBasicDetailsFilled =
      flats > 0 &&
      Boolean(input.contact?.fullName?.trim()) &&
      (input.contact?.phone?.replace(/\D/g, '').length || 0) >= 8;

    const autoStartSubStage: OpportunitySubStage = hasBasicDetailsFilled
      ? 'PROSP_QUALIFICATION_COMPLETED'
      : 'PROSP_BASIC_DETAILS_CAPTURED';

    const requestedSubStage = input.discovery?.initialSubStage;
    const validProspectingSubStage =
      requestedSubStage &&
      SUB_STAGES_BY_STAGE.PROSPECTING.some((s) => s.key === requestedSubStage)
        ? requestedSubStage
        : autoStartSubStage;

    const initialCheckpoints = buildDefaultCheckpoints(validProspectingSubStage, now, {
      activeDueDate: input.nextAction?.dueDate,
    });

    const computedScore = computeQualificationScore(
      building,
      undefined,
      newBuildingContact ? [newBuildingContact] : []
    );

    const derivedTemp = computedScore.isSufficientlyComplete
      ? computedScore.temperature
      : input.discovery?.qualificationTemperature;

    const opportunity: Opportunity = {
      id: oppId,
      buildingId,
      primaryContactId: contactId,
      scope: 'core_app',
      stage: initialStage,
      subStage: validProspectingSubStage,
      stageEnteredAt: now,
      subStageEnteredAt: now,
      pausedSlaDurationMs: 0,
      qualificationTemperature: derivedTemp,
      stageFields: input.contact?.fullName?.trim()
        ? {
            initialInteractionPersonName: input.contact.fullName.trim(),
            initialInteractionPersonRole: input.contact.role,
            initialInteractionPersonRoleOther:
              input.contact.role === 'Other' ? input.contact.roleOther?.trim() : undefined,
          }
        : undefined,
      checkpoints: initialCheckpoints,
      disposition: isOutOfSegment ? 'OUT_OF_SEGMENT' : 'OPEN',
      dispositionReason: isOutOfSegment
        ? flats < 10
          ? 'Below 10 flats (<10 out-of-segment threshold)'
          : 'Above 100 flats (>100 out-of-segment threshold)'
        : undefined,
      ownerId: input.assignedExecutiveId || currentUserId,
      leadSource: input.prospectSource,
      qualificationStatus: computedScore.isSufficientlyComplete
        ? 'Qualified'
        : computedScore.answeredCount > 1 || contactId
          ? 'Partial'
          : 'Unqualified',
      committeeAccess:
        input.contact?.isDecisionMaker
          ? 'Direct Decision-Maker'
          : contactId
            ? 'Indirect'
            : 'None',
      mainObjection: input.discovery?.committeeProblem || 'None logged yet',
      decisionTiming: input.discovery?.decisionTiming || 'Unknown',
      nextAction:
        input.nextAction?.type && input.nextAction.type !== 'No immediate follow-up'
          ? input.nextAction.type
          : hasBasicDetailsFilled
            ? 'Complete qualification & committee outreach'
            : 'Capture flat count & primary contact details',
      nextActionDate: input.nextAction?.dueDate || PROTOTYPE_TODAY,
      createdAt: now,
      updatedAt: now,
      isAssisted: true,
    };

    const initialActivity: Activity = {
      id: `act_${Date.now()}`,
      buildingId,
      contactId,
      opportunityId: oppId,
      subStage: validProspectingSubStage,
      executiveId: input.assignedExecutiveId || currentUserId,
      type: input.prospectSource === 'Field Sweep' ? 'Field visit' : 'Other',
      visitKind: input.prospectSource === 'Field Sweep' ? 'New Lead' : undefined,
      timestamp: now,
      outcome: `Lead added (${flats > 0 ? `${flats} flats` : 'flats unknown'}, ${building.locality})`,
      notes: input.notes?.trim() || `Source: ${input.prospectSource}`,
      nextAction: opportunity.nextAction,
      nextActionDate: opportunity.nextActionDate,
    };

    const transition: StageTransition = {
      id: `tr_${Date.now()}`,
      opportunityId: oppId,
      buildingId,
      fromStage: null,
      toStage: initialStage,
      fromSubStage: null,
      toSubStage: validProspectingSubStage,
      fromDisposition: null,
      toDisposition: opportunity.disposition,
      userId: currentUserId,
      timestamp: now,
      reason: 'Initial building capture',
      evidenceActivityId: initialActivity.id,
      evidenceSummary: initialActivity.outcome,
    };

    let createdTask: Task | undefined;
    if (
      input.nextAction &&
      input.nextAction.type !== 'No immediate follow-up' &&
      input.nextAction.dueDate &&
      !isOutOfSegment
    ) {
      const taskTypeMap: Record<string, TaskType> = {
        'Schedule call': 'Follow-up',
        'Schedule visit': 'Scheduled Visit',
        'Schedule demo': 'Demo',
        'Await committee meeting': 'Committee Decision',
        'Send approved information': 'Follow-up',
      };
      createdTask = {
        id: `tsk_${Date.now()}`,
        buildingId,
        opportunityId: oppId,
        contactId,
        title: `${input.nextAction.type} — ${building.name}`,
        type: taskTypeMap[input.nextAction.type] || 'Follow-up',
        dueDate: `${input.nextAction.dueDate}T10:00:00`,
        assignedOwnerId: input.assignedExecutiveId || currentUserId,
        priority: 'Medium',
        context: input.nextAction.notes || `Captured via ${input.prospectSource}`,
        expectedOutcome: input.nextAction.type,
        status: 'Open',
      };
    }

    setState((prev) => ({
      ...prev,
      buildings: [building, ...prev.buildings],
      contacts: newContact ? [newContact, ...prev.contacts] : prev.contacts,
      buildingContacts: newBuildingContact ? [newBuildingContact, ...prev.buildingContacts] : prev.buildingContacts,
      opportunities: [opportunity, ...prev.opportunities],
      activities: [initialActivity, ...prev.activities],
      stageTransitions: [transition, ...prev.stageTransitions],
      tasks: createdTask ? [createdTask, ...prev.tasks] : prev.tasks,
    }));

    pushToast({
      type: 'success',
      title: `${building.name} added`,
      detail: isOutOfSegment
        ? `Flagged Out of Segment (${flats} flats). Manager override available.`
        : `Entered Prospecting → ${getSubStageMeta(validProspectingSubStage).label}`,
    });

    return { building, opportunity };
  };

  const updateBuilding = (buildingId: string, patch: Partial<Building>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b) => {
        if (b.id !== buildingId) return b;
        const nextFlats = patch.estimatedFlats ?? b.estimatedFlats;
        const nextLocality = patch.locality ?? b.locality;
        return {
          ...b,
          ...patch,
          buildingSegment: computeSegment(nextFlats),
          zone: ZONE_BY_LOCALITY[nextLocality] ?? b.zone,
          updatedAt: now,
        };
      }),
    }));
    pushToast({ type: 'success', title: 'Building profile updated' });
  };

  const updateQualificationInputs = (buildingId: string, inputs: QualificationInputs) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const nextBuildings = prev.buildings.map((b) =>
        b.id === buildingId ? { ...b, qualificationInputs: inputs, updatedAt: now } : b
      );
      const updatedBuilding = nextBuildings.find((b) => b.id === buildingId);
      const bContacts = prev.buildingContacts.filter((bc) => bc.buildingId === buildingId);
      const result = updatedBuilding
        ? computeQualificationScore(updatedBuilding, undefined, bContacts)
        : null;

      return {
        ...prev,
        buildings: nextBuildings,
        opportunities: prev.opportunities.map((o) => {
          if (o.buildingId !== buildingId || o.disposition !== 'OPEN') return o;
          return {
            ...o,
            qualificationTemperature: result?.isSufficientlyComplete
              ? result.temperature
              : o.qualificationTemperature,
            qualificationStatus: result?.isSufficientlyComplete
              ? ('Qualified' as const)
              : result && result.answeredCount > 1
                ? ('Partial' as const)
                : o.qualificationStatus,
            updatedAt: now,
          };
        }),
      };
    });
    pushToast({ type: 'success', title: 'Qualification score updated' });
  };

  const updateStageFields = (opportunityId: string, patch: Partial<StageSpecificFields>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === opportunityId
          ? {
              ...o,
              stageFields: { ...(o.stageFields || {}), ...patch },
              mainObjection:
                patch.mainProblemIdentified ||
                patch.decisionFeedback ||
                o.mainObjection,
              updatedAt: now,
            }
          : o
      ),
    }));
    pushToast({ type: 'success', title: 'Stage details saved' });
  };

  const overrideOutOfSegment = (opportunityId: string, reason: string) => {
    if (!reason.trim()) return;
    const now = new Date().toISOString();
    setState((prev) => {
      const opp = prev.opportunities.find((o) => o.id === opportunityId);
      if (!opp) return prev;
      const transition: StageTransition = {
        id: `tr_${Date.now()}`,
        opportunityId: opp.id,
        buildingId: opp.buildingId,
        fromStage: opp.stage,
        toStage: opp.stage,
        fromDisposition: opp.disposition,
        toDisposition: 'OPEN',
        userId: currentUserId,
        timestamp: now,
        reason: `Out-of-segment exception override: ${reason.trim()}`,
        evidenceSummary: 'Authorised manager override moved building into active pipeline',
        isManagerOverride: true,
        overrideReason: reason.trim(),
      };
      const act: Activity = {
        id: `act_${Date.now()}`,
        buildingId: opp.buildingId,
        opportunityId: opp.id,
        subStage: opp.subStage,
        executiveId: currentUserId,
        type: 'Reopened',
        timestamp: now,
        outcome: 'Manager Override: Out-of-Segment exception granted',
        notes: reason.trim(),
      };
      return {
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === opportunityId
            ? {
                ...o,
                disposition: 'OPEN',
                dispositionReason: undefined,
                outOfSegmentOverride: {
                  overridden: true,
                  reason: reason.trim(),
                  overriddenById: currentUserId,
                  timestamp: now,
                },
                nextAction: o.nextAction || 'Begin Prospecting outreach',
                nextActionDate: o.nextActionDate || PROTOTYPE_TODAY,
                updatedAt: now,
              }
            : o
        ),
        stageTransitions: [transition, ...prev.stageTransitions],
        activities: [act, ...prev.activities],
      };
    });
    pushToast({
      type: 'success',
      title: 'Out-of-Segment override approved',
      detail: 'Building moved into Active Pipeline with audit log.',
    });
  };

  const addContactToBuilding = (
    buildingId: string,
    payload: {
      existingContactId?: string;
      fullName: string;
      phone: string;
      preferredLanguage: PreferredLanguage;
      preferredChannel: CommunicationChannel;
      role: ContactRole;
      roleOther?: string;
      isDecisionMaker: boolean;
      contactPurpose: BuildingContact['contactPurpose'];
      consentStatus: ConsentStatus;
      consentMethod: BuildingContact['consentMethod'];
    }
  ) => {
    const now = new Date().toISOString();
    const contactId = payload.existingContactId || `cnt_${Date.now()}`;
    const newContact: Contact | null = payload.existingContactId
      ? null
      : {
          id: contactId,
          fullName: payload.fullName.trim(),
          phone: payload.phone.trim(),
          preferredLanguage: payload.preferredLanguage,
          preferredChannel: payload.preferredChannel,
          notes: '',
          createdAt: now,
        };

    const link: BuildingContact = {
      id: `bc_${Date.now()}`,
      buildingId,
      contactId,
      role: payload.role,
      roleOther: payload.role === 'Other' ? payload.roleOther?.trim() : undefined,
      isDecisionMaker: payload.isDecisionMaker,
      contactPurpose: payload.contactPurpose,
      consentStatus: payload.consentStatus,
      consentMethod: payload.consentMethod,
      consentCapturedAt: payload.consentStatus === 'Granted' ? now : undefined,
      consentNoticeVersion: payload.consentStatus === 'Granted' ? 'B-1' : undefined,
      lastInteractionAt: now,
    };

    setState((prev) => {
      const opp = getPrimaryOpportunity(prev.opportunities, buildingId);
      const updatedOpps = opp && !opp.primaryContactId
        ? prev.opportunities.map((o) =>
            o.id === opp.id
              ? {
                  ...o,
                  primaryContactId: contactId,
                  committeeAccess: payload.isDecisionMaker ? 'Direct Decision-Maker' : o.committeeAccess,
                  updatedAt: now,
                }
              : o
          )
        : prev.opportunities;

      return {
        ...prev,
        contacts: newContact ? [newContact, ...prev.contacts] : prev.contacts,
        buildingContacts: [link, ...prev.buildingContacts],
        opportunities: updatedOpps,
      };
    });

    pushToast({
      type: 'success',
      title: `${payload.fullName} linked`,
      detail: `Role: ${payload.role} · Consent: ${payload.consentStatus}`,
    });
  };

  const updateBuildingContactConsent = (
    buildingContactId: string,
    consentStatus: ConsentStatus,
    method: BuildingContact['consentMethod'] = 'Verbal in person'
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      buildingContacts: prev.buildingContacts.map((bc) =>
        bc.id === buildingContactId
          ? {
              ...bc,
              consentStatus,
              consentMethod: method,
              consentCapturedAt: consentStatus === 'Granted' ? now : bc.consentCapturedAt,
              consentNoticeVersion: 'B-1',
            }
          : bc
      ),
    }));
    pushToast({ type: 'info', title: `Consent updated to ${consentStatus}` });
  };

  const logActivity: CrmContextValue['logActivity'] = (payload) => {
    const now = new Date().toISOString();
    const matchedOpp = payload.opportunityId
      ? state.opportunities.find((o) => o.id === payload.opportunityId)
      : getPrimaryOpportunity(state.opportunities, payload.buildingId);
    const resolvedSubStage = payload.subStage || matchedOpp?.subStage;

    const act: Activity = {
      id: `act_${Date.now()}`,
      buildingId: payload.buildingId,
      contactId: payload.contactId,
      opportunityId: payload.opportunityId || matchedOpp?.id,
      subStage: resolvedSubStage,
      isTwoWayResponse: payload.isTwoWayResponse,
      visitKind: payload.visitKind,
      executiveId: currentUserId,
      type: payload.type,
      timestamp: now,
      outcome: payload.outcome,
      notes: payload.notes,
      nextAction: payload.nextAction,
      nextActionDate: payload.nextActionDate,
      durationMinutes: payload.durationMinutes,
    };

    setState((prev) => {
      const opp = payload.opportunityId
        ? prev.opportunities.find((o) => o.id === payload.opportunityId)
        : getPrimaryOpportunity(prev.opportunities, payload.buildingId);

      const updatedOpps = opp
        ? prev.opportunities.map((o) =>
            o.id === opp.id
              ? {
                  ...o,
                  nextAction: payload.nextAction || o.nextAction,
                  nextActionDate: payload.nextActionDate || o.nextActionDate,
                  updatedAt: now,
                }
              : o
          )
        : prev.opportunities;

      const updatedBuildingContacts = payload.contactId
        ? prev.buildingContacts.map((bc) =>
            bc.buildingId === payload.buildingId && bc.contactId === payload.contactId
              ? { ...bc, lastInteractionAt: now }
              : bc
          )
        : prev.buildingContacts;

      let newTask: Task | null = null;
      if (payload.nextAction && payload.nextActionDate) {
        const b = prev.buildings.find((bld) => bld.id === payload.buildingId);
        newTask = {
          id: `tsk_${Date.now()}`,
          buildingId: payload.buildingId,
          opportunityId: opp?.id,
          contactId: payload.contactId,
          title: `${payload.nextAction} — ${b?.name || 'Building'}`,
          type: 'Follow-up',
          dueDate: `${payload.nextActionDate}T10:00:00`,
          assignedOwnerId: opp?.ownerId || currentUserId,
          priority: 'Medium',
          context: payload.outcome,
          expectedOutcome: payload.nextAction,
          status: 'Open',
        };
      }

      return {
        ...prev,
        activities: [act, ...prev.activities],
        opportunities: updatedOpps,
        buildingContacts: updatedBuildingContacts,
        buildings: prev.buildings.map((b) =>
          b.id === payload.buildingId ? { ...b, updatedAt: now } : b
        ),
        tasks: newTask ? [newTask, ...prev.tasks] : prev.tasks,
      };
    });

    pushToast({
      type: 'success',
      title: `${payload.type} logged`,
      detail: payload.outcome,
    });
    return act;
  };

  const createTask: CrmContextValue['createTask'] = (payload) => {
    const tsk: Task = {
      id: `tsk_${Date.now()}`,
      ...payload,
      status: 'Open',
    };
    setState((prev) => ({
      ...prev,
      tasks: [tsk, ...prev.tasks],
    }));
    pushToast({ type: 'success', title: 'Follow-up scheduled', detail: payload.title });
    return tsk;
  };

  const completeTask = (taskId: string, completionNote?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      const nextTasks = prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: 'Completed' as const, completedAt: now } : t
      );
      let nextActivities = prev.activities;
      if (target) {
        const act: Activity = {
          id: `act_${Date.now()}`,
          buildingId: target.buildingId,
          opportunityId: target.opportunityId,
          contactId: target.contactId,
          executiveId: currentUserId,
          type: 'Follow-up',
          timestamp: now,
          outcome: `Completed task: ${target.title}`,
          notes: completionNote || target.expectedOutcome,
        };
        nextActivities = [act, ...prev.activities];
      }
      return { ...prev, tasks: nextTasks, activities: nextActivities };
    });
    pushToast({ type: 'success', title: 'Task marked complete' });
  };

  const scheduleDemo: CrmContextValue['scheduleDemo'] = (payload) => {
    const now = new Date().toISOString();
    const demo: DemoAppointment = {
      id: `dem_${Date.now()}`,
      buildingId: payload.buildingId,
      opportunityId: payload.opportunityId,
      scheduledAt: payload.scheduledAt,
      location: payload.location,
      status: 'Scheduled',
      attendeeRoles: payload.attendeeRoles,
      featuresShown: ['Money Ledger', 'Notices'],
      objectionsRaised: [],
      decisionTimeline: 'TBD',
      nextStep: 'Conduct demo & record outcome',
      runById: payload.runById,
    };

    setState((prev) => {
      const b = prev.buildings.find((x) => x.id === payload.buildingId);
      const task: Task = {
        id: `tsk_${Date.now()}`,
        buildingId: payload.buildingId,
        opportunityId: payload.opportunityId,
        title: `Demo at ${b?.name || 'Building'}`,
        type: 'Demo',
        dueDate: payload.scheduledAt,
        assignedOwnerId: payload.runById,
        priority: 'High',
        context: `Location: ${payload.location}`,
        expectedOutcome: 'Record attendees, objections & decision timeline',
        status: 'Open',
      };
      const act: Activity = {
        id: `act_${Date.now()}`,
        buildingId: payload.buildingId,
        opportunityId: payload.opportunityId,
        subStage: 'CE_DEMO_SCHEDULED',
        executiveId: currentUserId,
        type: 'Demo scheduled',
        timestamp: now,
        outcome: `Demo scheduled for ${new Date(payload.scheduledAt).toLocaleString('en-IN')}`,
        notes: `Location: ${payload.location}`,
      };
      const updatedOpps = prev.opportunities.map((o) => {
        if (o.id !== payload.opportunityId) return o;
        const nextCheckpoints = (o.checkpoints || []).map((cp) => {
          if (cp.subStage === 'CE_DEMO_SCHEDULED') {
            return { ...cp, status: 'completed' as const, completedAt: now, updatedById: currentUserId };
          }
          if (
            o.stage === 'COMMITTEE_ENGAGEMENT' &&
            cp.subStage === 'CE_DEMO_OFFERED' &&
            cp.status === 'pending'
          ) {
            return { ...cp, status: 'completed' as const, completedAt: now, updatedById: currentUserId };
          }
          return cp;
        });
        const earlyCeSubStages: OpportunitySubStage[] = [
          'CE_INITIAL_CONVERSATION',
          'CE_CURRENT_PROCESS_UNDERSTOOD',
          'CE_PRODUCT_INTRODUCTION',
          'CE_DEMO_OFFERED',
        ];
        const nextSubStage =
          o.stage === 'COMMITTEE_ENGAGEMENT' && earlyCeSubStages.includes(o.subStage)
            ? 'CE_DEMO_SCHEDULED'
            : o.subStage;
        return {
          ...o,
          subStage: nextSubStage,
          subStageEnteredAt: nextSubStage !== o.subStage ? now : o.subStageEnteredAt,
          stageFields: {
            ...(o.stageFields || {}),
            demoStatus: 'Scheduled' as const,
          },
          checkpoints: nextCheckpoints,
          nextAction: `Run demo on ${payload.scheduledAt.slice(0, 10)}`,
          nextActionDate: payload.scheduledAt.slice(0, 10),
          updatedAt: now,
        };
      });
      return {
        ...prev,
        demos: [demo, ...prev.demos],
        tasks: [task, ...prev.tasks],
        activities: [act, ...prev.activities],
        opportunities: updatedOpps,
      };
    });

    pushToast({ type: 'success', title: 'Demo scheduled & reminder task created' });
    return demo;
  };

  const recordDemoOutcome: CrmContextValue['recordDemoOutcome'] = (demoId, payload) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const demo = prev.demos.find((d) => d.id === demoId);
      if (!demo) return prev;
      const isCompleted = payload.status === 'Completed' || (payload.status as string) === 'Held';
      const normalizedStatus: DemoAppointment['status'] = isCompleted ? 'Completed' : payload.status;
      const updatedDemos = prev.demos.map((d) =>
        d.id === demoId ? { ...d, ...payload, status: normalizedStatus } : d
      );
      const act: Activity = {
        id: `act_${Date.now()}`,
        buildingId: demo.buildingId,
        opportunityId: demo.opportunityId,
        subStage: isCompleted ? 'CE_DEMO_COMPLETED' : 'CE_DEMO_SCHEDULED',
        isTwoWayResponse: isCompleted,
        executiveId: currentUserId,
        type: isCompleted ? 'Demo completed' : 'Follow-up',
        timestamp: now,
        outcome: `Demo ${normalizedStatus}: ${payload.attendeeRoles.join(', ')}`,
        notes: `Features: ${payload.featuresShown.join(', ')}. Objections: ${payload.objectionsRaised.join(', ') || 'None'}. Next: ${payload.nextStep}`,
      };

      const missedFollowUpTasks: Task[] = [];
      const b = prev.buildings.find((x) => x.id === demo.buildingId);
      const oppRef = prev.opportunities.find((o) => o.id === demo.opportunityId);
      const nextFollowDate = isCompleted
        ? addDaysToKolkataDate(PROTOTYPE_TODAY, 2)
        : addWorkingDaysKolkata(PROTOTYPE_TODAY, 1);

      if (!isCompleted && normalizedStatus !== 'Skipped') {
        missedFollowUpTasks.push({
          id: `tsk_dem_followup_${Date.now()}`,
          buildingId: demo.buildingId,
          opportunityId: demo.opportunityId,
          title: `Follow up after ${normalizedStatus} Demo — ${b?.name || 'Building'}`,
          type: 'Follow-up',
          dueDate: `${nextFollowDate}T10:00:00`,
          assignedOwnerId: oppRef?.ownerId || currentUserId,
          priority: 'High',
          context: `Automated next-working-day follow-up (${normalizedStatus} demo).`,
          expectedOutcome: 'Reschedule demo with committee',
          status: 'Open',
          automationKey: `demo_outcome_${demo.id}_${normalizedStatus}_${PROTOTYPE_TODAY}`,
        });
      }

      const updatedOpps = prev.opportunities.map((o) => {
        if (o.id !== demo.opportunityId) return o;
        let nextCheckpoints = o.checkpoints || [];
        let nextSubStage = o.subStage;
        if (isCompleted) {
          nextCheckpoints = nextCheckpoints.map((cp) =>
            cp.subStage === 'CE_DEMO_SCHEDULED' || cp.subStage === 'CE_DEMO_COMPLETED'
              ? { ...cp, status: 'completed' as const, completedAt: now, updatedById: currentUserId }
              : cp
          );
          if (o.stage === 'COMMITTEE_ENGAGEMENT') {
            nextSubStage = 'CE_DEMO_COMPLETED';
          }
        }
        return {
          ...o,
          subStage: nextSubStage,
          subStageEnteredAt: nextSubStage !== o.subStage ? now : o.subStageEnteredAt,
          stageFields: {
            ...(o.stageFields || {}),
            demoStatus:
              normalizedStatus === 'No-show'
                ? ('Rescheduled' as const)
                : (normalizedStatus as StageSpecificFields['demoStatus']),
          },
          checkpoints: nextCheckpoints,
          mainObjection: payload.objectionsRaised[0] || o.mainObjection,
          decisionTiming: payload.decisionTimeline || o.decisionTiming,
          nextAction: payload.nextStep || o.nextAction,
          nextActionDate: nextFollowDate,
          updatedAt: now,
        };
      });
      return {
        ...prev,
        demos: updatedDemos,
        tasks: [...missedFollowUpTasks, ...prev.tasks],
        activities: [act, ...prev.activities],
        opportunities: updatedOpps,
      };
    });
    pushToast({ type: 'success', title: 'Demo outcome recorded & follow-up scheduled' });
  };

  const updateSubStageCheckpoint: CrmContextValue['updateSubStageCheckpoint'] = ({
    opportunityId,
    subStage,
    status,
    skippedReason,
    dueDate,
    setAsCurrent = false,
    note,
  }) => {
    const opp = state.opportunities.find((o) => o.id === opportunityId);
    if (!opp) return { ok: false, error: 'Opportunity not found.' };

    const meta = getSubStageMeta(subStage);
    if (status === 'skipped' && !skippedReason?.trim()) {
      const err = 'A recorded reason is required when skipping a checkpoint.';
      pushToast({ type: 'error', title: 'Skip reason required', detail: err });
      return { ok: false, error: err };
    }

    const oppStageIdx = getStageIndex(opp.stage);
    const targetStageIdx = getStageIndex(meta.stage);
    if (targetStageIdx > oppStageIdx) {
      const err = `Advance horizontal stage to ${getStageMeta(meta.stage).label} first so stage exit rules are verified.`;
      pushToast({ type: 'error', title: 'Stage gate required', detail: err });
      return { ok: false, error: err };
    }

    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) => {
        if (o.id !== opportunityId) return o;
        const baseCheckpoints =
          o.checkpoints?.length === ALL_SUB_STAGES.length
            ? o.checkpoints
            : buildDefaultCheckpoints(o.subStage, o.updatedAt);

        const nextCheckpoints = baseCheckpoints.map((cp) => {
          if (cp.subStage !== subStage) return cp;
          return {
            ...cp,
            status,
            completedAt: status === 'pending' ? undefined : now,
            skippedReason: status === 'skipped' ? skippedReason?.trim() : undefined,
            dueDate: dueDate !== undefined ? dueDate : cp.dueDate,
            updatedById: currentUserId,
            note: note !== undefined ? note : cp.note,
          };
        });

        let nextSubStage = o.subStage;
        if (setAsCurrent && meta.stage === o.stage) {
          nextSubStage = subStage;
        } else if (status !== 'pending' && subStage === o.subStage) {
          const stageSubs = SUB_STAGES_BY_STAGE[o.stage];
          const currIdx = stageSubs.findIndex((s) => s.key === subStage);
          const nextPending = stageSubs
            .slice(currIdx + 1)
            .find((s) => nextCheckpoints.find((cp) => cp.subStage === s.key)?.status === 'pending');
          if (nextPending) {
            nextSubStage = nextPending.key;
          }
        }

        const subChanged = nextSubStage !== o.subStage;
        const prevSubMs = subChanged
          ? Math.max(0, Date.now() - new Date(o.subStageEnteredAt || o.stageEnteredAt || o.updatedAt).getTime())
          : 0;
        return {
          ...o,
          subStage: nextSubStage,
          subStageEnteredAt: subChanged ? now : o.subStageEnteredAt,
          subStageDurationsMs: subChanged
            ? {
                ...(o.subStageDurationsMs || {}),
                [o.subStage]: (o.subStageDurationsMs?.[o.subStage] || 0) + prevSubMs,
              }
            : o.subStageDurationsMs,
          checkpoints: nextCheckpoints,
          updatedAt: now,
        };
      }),
    }));

    pushToast({
      type: 'success',
      title: `${meta.label} marked ${status}`,
      detail: skippedReason?.trim() ? `Reason: ${skippedReason.trim()}` : undefined,
    });
    return { ok: true };
  };

  const completeSubStageWithFields: CrmContextValue['completeSubStageWithFields'] = ({
    opportunityId,
    subStage,
    additionalSubStages = [],
    skipSubStages = [],
    toastTitle,
    buildingPatch,
    qualificationInputs,
    stageFieldsPatch,
    nextAction,
    nextActionDate,
    inlineContact,
    activityNote,
    saveOnly = false,
  }) => {
    const opp = state.opportunities.find((o) => o.id === opportunityId);
    const existingBuilding = opp
      ? state.buildings.find((b) => b.id === opp.buildingId)
      : undefined;
    if (!opp || !existingBuilding) {
      return { ok: false, missing: ['Building record not found'] };
    }

    const now = new Date().toISOString();
    const meta = getSubStageMeta(subStage);
    const stepLabel = toastTitle || meta.label;
    const targetSubStages = Array.from(new Set<OpportunitySubStage>([subStage, ...additionalSubStages]));
    const skipMap = new Map<OpportunitySubStage, string>(
      skipSubStages.map((s) => [s.subStage, s.reason])
    );

    // Compute candidate updated building
    const nextFlats =
      buildingPatch?.estimatedFlats !== undefined
        ? buildingPatch.estimatedFlats
        : existingBuilding.estimatedFlats;
    const nextLocality = buildingPatch?.locality ?? existingBuilding.locality;
    const candidateBuilding: Building = {
      ...existingBuilding,
      ...(buildingPatch || {}),
      buildingSegment: computeSegment(nextFlats),
      zone: ZONE_BY_LOCALITY[nextLocality] ?? existingBuilding.zone,
      qualificationInputs: qualificationInputs ?? existingBuilding.qualificationInputs,
      updatedAt: now,
    };

    // Candidate inline contact
    let newContact: Contact | null = null;
    let newBuildingContact: BuildingContact | null = null;
    let resolvedContactId: string | undefined = opp.primaryContactId;

    if (inlineContact && inlineContact.fullName.trim()) {
      const contactId = inlineContact.existingContactId || `cnt_${Date.now()}`;
      resolvedContactId = contactId;
      if (!inlineContact.existingContactId) {
        newContact = {
          id: contactId,
          fullName: inlineContact.fullName.trim(),
          phone: inlineContact.phone.trim(),
          preferredLanguage: inlineContact.preferredLanguage || 'Telugu',
          preferredChannel: inlineContact.preferredChannel || 'WhatsApp',
          notes: `Added in ${stepLabel}`,
          createdAt: now,
        };
      }
      newBuildingContact = {
        id: `bc_${Date.now()}`,
        buildingId: existingBuilding.id,
        contactId,
        role: inlineContact.role,
        roleOther:
          inlineContact.role === 'Other' ? inlineContact.roleOther?.trim() : undefined,
        isDecisionMaker: inlineContact.isDecisionMaker,
        contactPurpose: 'Committee coordination',
        consentStatus: 'Granted',
        consentMethod: 'Verbal in person',
        consentCapturedAt: now,
        consentNoticeVersion: 'B-1',
        lastInteractionAt: now,
      };
    }

    const nextContacts = newContact ? [newContact, ...state.contacts] : state.contacts;
    const nextBuildingContacts = newBuildingContact
      ? [newBuildingContact, ...state.buildingContacts]
      : state.buildingContacts;

    const mergedStageFields: StageSpecificFields = {
      ...(opp.stageFields || {}),
      ...(stageFieldsPatch || {}),
    };

    const qualScore = computeQualificationScore(
      candidateBuilding,
      opp,
      nextBuildingContacts.filter((bc) => bc.buildingId === existingBuilding.id)
    );

    const candidateOpp: Opportunity = {
      ...opp,
      primaryContactId: opp.primaryContactId || resolvedContactId,
      stageFields: mergedStageFields,
      nextAction: nextAction !== undefined ? nextAction.trim() || opp.nextAction : opp.nextAction,
      nextActionDate: nextActionDate !== undefined ? nextActionDate || opp.nextActionDate : opp.nextActionDate,
      qualificationTemperature: qualScore.isSufficientlyComplete
        ? qualScore.temperature
        : opp.qualificationTemperature,
      qualificationStatus: qualScore.isSufficientlyComplete
        ? ('Qualified' as const)
        : qualScore.answeredCount > 1 || nextBuildingContacts.some((bc) => bc.buildingId === existingBuilding.id)
          ? ('Partial' as const)
          : opp.qualificationStatus,
      committeeAccess:
        nextBuildingContacts.some(
          (bc) =>
            bc.buildingId === existingBuilding.id &&
            (bc.isDecisionMaker || COMMITTEE_ROLES.has(bc.role))
        )
          ? 'Direct Decision-Maker'
          : opp.committeeAccess,
      updatedAt: now,
    };

    const existingOnboarding = state.onboardingRecords.find(
      (r) => r.buildingId === existingBuilding.id
    );
    const existingAdoption = state.adoptionSnapshots.find(
      (a) => a.buildingId === existingBuilding.id
    );

    if (!saveOnly) {
      const missingSet = new Set<string>();
      for (const s of targetSubStages) {
        if (skipMap.has(s)) continue;
        const check = validateSubStageCompletion({
          subStage: s,
          building: candidateBuilding,
          opp: candidateOpp,
          buildingContacts: nextBuildingContacts,
          contacts: nextContacts,
          demos: state.demos,
          onboarding: existingOnboarding,
          adoption: existingAdoption,
        });
        if (!check.allowed) {
          check.missing.forEach((m) => missingSet.add(m));
        }
      }

      if (missingSet.size > 0) {
        const missingArr = Array.from(missingSet);
        pushToast({
          type: 'error',
          title: `Complete required details for ${stepLabel}`,
          detail: missingArr.join(', '),
        });
        return { ok: false, missing: missingArr };
      }
    }

    const baseCheckpoints =
      candidateOpp.checkpoints?.length === ALL_SUB_STAGES.length
        ? candidateOpp.checkpoints
        : buildDefaultCheckpoints(candidateOpp.subStage, candidateOpp.updatedAt);

    const completedSet = new Set<OpportunitySubStage>(targetSubStages);
    const nextCheckpoints = saveOnly
      ? baseCheckpoints
      : baseCheckpoints.map((cp) => {
          if (skipMap.has(cp.subStage)) {
            return {
              ...cp,
              status: 'skipped' as const,
              completedAt: now,
              skippedReason: skipMap.get(cp.subStage),
              updatedById: currentUserId,
            };
          }
          if (completedSet.has(cp.subStage)) {
            return {
              ...cp,
              status: 'completed' as const,
              completedAt: now,
              updatedById: currentUserId,
            };
          }
          return cp;
        });

    let nextSubStage = candidateOpp.subStage;
    if (!saveOnly) {
      const stageSubs = SUB_STAGES_BY_STAGE[candidateOpp.stage];
      const maxIdx = Math.max(
        ...targetSubStages.map((s) => stageSubs.findIndex((st) => st.key === s)),
        stageSubs.findIndex((st) => st.key === subStage)
      );
      const nextPending = stageSubs
        .slice(maxIdx + 1)
        .find((s) => nextCheckpoints.find((cp) => cp.subStage === s.key)?.status === 'pending');
      if (nextPending) {
        nextSubStage = nextPending.key;
      } else {
        const anyPending = stageSubs.find(
          (s) => nextCheckpoints.find((cp) => cp.subStage === s.key)?.status === 'pending'
        );
        if (anyPending) nextSubStage = anyPending.key;
      }
    }

    const subChanged = nextSubStage !== opp.subStage;
    const prevSubMs = subChanged
      ? Math.max(
          0,
          Date.now() -
            new Date(opp.subStageEnteredAt || opp.stageEnteredAt || opp.updatedAt).getTime()
        )
      : 0;

    let loggedAct: Activity | null = null;
    if (activityNote && activityNote.outcome.trim()) {
      loggedAct = {
        id: `act_${Date.now()}`,
        buildingId: existingBuilding.id,
        contactId: candidateOpp.primaryContactId,
        opportunityId: opp.id,
        subStage,
        isTwoWayResponse:
          activityNote.isTwoWayResponse ||
          Boolean(mergedStageFields.twoWayConversationConfirmed),
        executiveId: currentUserId,
        type: activityNote.type,
        timestamp: now,
        outcome: activityNote.outcome.trim(),
        notes: activityNote.outcome.trim(),
        nextAction: candidateOpp.nextAction,
        nextActionDate: candidateOpp.nextActionDate,
      };
    }

    // Create OnboardingRecord automatically when Approval is received or Setup Initiated
    const touchedSet = new Set<OpportunitySubStage>([...targetSubStages, nextSubStage]);
    const shouldCreateOnboarding =
      !existingOnboarding &&
      (touchedSet.has('DO_APPROVAL_RECEIVED') || touchedSet.has('DO_SETUP_INITIATED'));

    const createdOnboarding: OnboardingRecord | null = shouldCreateOnboarding
      ? {
          id: `onb_${Date.now()}`,
          buildingId: existingBuilding.id,
          opportunityId: opp.id,
          productCommunityId: `prod_comm_${Math.floor(500 + Math.random() * 400)}`,
          launchOwnerId: currentUserId,
          championContactId: candidateOpp.primaryContactId,
          selectedWorkflow: 'Money Ledger',
          setupStartedAt: now,
          checks: {
            communityLinked: false,
            committeeOwnerVerified: false,
            flatsConfigured: false,
            invitePathTested: false,
          },
          checklist: {
            firstNoticePosted: false,
            ledgerOpened: false,
            documentUploaded: false,
            inviteKitShared: false,
          },
        }
      : null;

    setState((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b) =>
        b.id === existingBuilding.id ? candidateBuilding : b
      ),
      contacts: nextContacts,
      buildingContacts: nextBuildingContacts,
      opportunities: prev.opportunities.map((o) =>
        o.id === opportunityId
          ? {
              ...candidateOpp,
              mainObjection:
                mergedStageFields.mainProblemIdentified ||
                mergedStageFields.decisionFeedback ||
                candidateOpp.mainObjection,
              subStage: nextSubStage,
              subStageEnteredAt: subChanged ? now : o.subStageEnteredAt,
              subStageDurationsMs: subChanged
                ? {
                    ...(o.subStageDurationsMs || {}),
                    [o.subStage]: (o.subStageDurationsMs?.[o.subStage] || 0) + prevSubMs,
                  }
                : o.subStageDurationsMs,
              checkpoints: nextCheckpoints,
            }
          : o
      ),
      activities: loggedAct ? [loggedAct, ...prev.activities] : prev.activities,
      onboardingRecords: createdOnboarding
        ? [createdOnboarding, ...prev.onboardingRecords]
        : prev.onboardingRecords,
    }));

    pushToast({
      type: 'success',
      title: saveOnly ? `${stepLabel} saved` : `${stepLabel} done`,
      detail:
        !saveOnly && subChanged
          ? `Next step: ${getSubStageMeta(nextSubStage).label}`
          : undefined,
    });
    return { ok: true };
  };

  const setActiveSubStage: CrmContextValue['setActiveSubStage'] = (
    opportunityId,
    subStage
  ) => {
    const opp = state.opportunities.find((o) => o.id === opportunityId);
    if (!opp) return;
    const meta = getSubStageMeta(subStage);
    if (meta.stage !== opp.stage) {
      pushToast({
        type: 'info',
        title: `Use Advance Stage to move to ${getStageMeta(meta.stage).label}`,
        detail: 'Horizontal stage transitions enforce verified exit conditions.',
      });
      return;
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) => {
        if (o.id !== opportunityId) return o;
        const prevSubMs = Math.max(
          0,
          Date.now() - new Date(o.subStageEnteredAt || o.stageEnteredAt || o.updatedAt).getTime()
        );
        return {
          ...o,
          subStage,
          subStageEnteredAt: now,
          subStageDurationsMs: {
            ...(o.subStageDurationsMs || {}),
            [o.subStage]: (o.subStageDurationsMs?.[o.subStage] || 0) + prevSubMs,
          },
          updatedAt: now,
        };
      }),
    }));
  };

  const updateQualificationTemperature: CrmContextValue['updateQualificationTemperature'] = (
    opportunityId,
    temperature
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === opportunityId
          ? {
              ...o,
              qualificationTemperature: temperature,
              qualificationStatus: temperature ? 'Qualified' : o.qualificationStatus,
              updatedAt: now,
            }
          : o
      ),
    }));
    pushToast({
      type: 'success',
      title: temperature ? `Qualification temperature: ${temperature}` : 'Temperature cleared',
    });
  };

  const advanceOpportunityStage: CrmContextValue['advanceOpportunityStage'] = ({
    opportunityId,
    toStage,
    reason,
    evidenceSummary,
    logEvidenceActivity = true,
    evidenceType = 'Other',
    targetSubStage,
    confirmTwoWayCommitteeResponse,
    confirmCommitteeWillEvaluate,
    skipDemoReason,
    isManagerOverride,
    overrideReason,
  }) => {
    const opp = state.opportunities.find((o) => o.id === opportunityId);
    if (!opp) return { ok: false, error: 'Opportunity not found.' };

    const onboarding = state.onboardingRecords.find((r) => r.buildingId === opp.buildingId);
    const adoption = state.adoptionSnapshots.find((a) => a.buildingId === opp.buildingId);

    const validation = validateStageTransition({
      opp,
      toStage,
      buildingContacts: state.buildingContacts,
      activities: state.activities,
      demos: state.demos,
      onboarding,
      adoption,
      evidenceSummary,
      confirmTwoWayCommitteeResponse,
      confirmCommitteeWillEvaluate,
      skipDemoReason,
      isManagerOverride,
      overrideReason,
    });

    if (!validation.allowed) {
      const msg = validation.blockers.join(' ');
      pushToast({
        type: 'error',
        title: `Cannot advance to ${getStageMeta(toStage).label}`,
        detail: validation.blockers[0],
      });
      return { ok: false, error: msg };
    }

    const now = new Date().toISOString();
    const resolvedSubStage =
      targetSubStage && getSubStageMeta(targetSubStage).stage === toStage
        ? targetSubStage
        : getDefaultSubStageForStage(toStage);

    setState((prev) => {
      const currentOpp = prev.opportunities.find((o) => o.id === opportunityId);
      if (!currentOpp) return prev;
      const building = prev.buildings.find((b) => b.id === currentOpp.buildingId);

      let evidenceActivityId: string | undefined;
      let nextActivities = prev.activities;

      if (logEvidenceActivity) {
        const act: Activity = {
          id: `act_${Date.now()}`,
          buildingId: currentOpp.buildingId,
          contactId: currentOpp.primaryContactId,
          opportunityId: currentOpp.id,
          subStage: resolvedSubStage,
          isTwoWayResponse:
            confirmTwoWayCommitteeResponse ||
            evidenceType === 'Conversation' ||
            evidenceType === 'Product introduction' ||
            evidenceType === 'Demo completed' ||
            evidenceType === 'Committee meeting' ||
            evidenceType === 'Decision received',
          executiveId: currentUserId,
          type: evidenceType,
          timestamp: now,
          outcome: `Stage → ${getStageMeta(toStage).label} (${getSubStageMeta(resolvedSubStage).label}): ${evidenceSummary}`,
          notes: isManagerOverride ? `[Manager Override: ${overrideReason}] ${reason}` : reason,
        };
        evidenceActivityId = act.id;
        nextActivities = [act, ...prev.activities];
      }

      const transition: StageTransition = {
        id: `tr_${Date.now()}`,
        opportunityId: currentOpp.id,
        buildingId: currentOpp.buildingId,
        fromStage: currentOpp.stage,
        toStage,
        fromSubStage: currentOpp.subStage,
        toSubStage: resolvedSubStage,
        fromDisposition: currentOpp.disposition,
        toDisposition: currentOpp.disposition,
        userId: currentUserId,
        timestamp: now,
        reason,
        evidenceActivityId,
        evidenceSummary,
        isManagerOverride,
        overrideReason: isManagerOverride ? overrideReason : undefined,
      };

      const targetSubIdx = ALL_SUB_STAGES.findIndex((s) => s.key === resolvedSubStage);
      const baseCheckpoints =
        currentOpp.checkpoints?.length === ALL_SUB_STAGES.length
          ? currentOpp.checkpoints
          : buildDefaultCheckpoints(currentOpp.subStage, currentOpp.updatedAt);

      const updatedCheckpoints = baseCheckpoints.map((cp) => {
        const cpIdx = ALL_SUB_STAGES.findIndex((s) => s.key === cp.subStage);
        if (cpIdx >= targetSubIdx) return cp;
        if (
          skipDemoReason?.trim() &&
          (cp.subStage === 'CE_DEMO_OFFERED' ||
            cp.subStage === 'CE_DEMO_SCHEDULED' ||
            cp.subStage === 'CE_DEMO_COMPLETED') &&
          cp.status !== 'completed'
        ) {
          return {
            ...cp,
            status: 'skipped' as const,
            completedAt: now,
            skippedReason: skipDemoReason.trim(),
            updatedById: currentUserId,
          };
        }
        if (cp.status === 'pending') {
          return {
            ...cp,
            status: 'completed' as const,
            completedAt: now,
            updatedById: currentUserId,
          };
        }
        return cp;
      });

      const prevStageMs =
        currentOpp.stage !== toStage
          ? Math.max(
              0,
              Date.now() - new Date(currentOpp.stageEnteredAt || currentOpp.updatedAt).getTime()
            )
          : 0;
      const prevSubMs = Math.max(
        0,
        Date.now() -
          new Date(
            currentOpp.subStageEnteredAt || currentOpp.stageEnteredAt || currentOpp.updatedAt
          ).getTime()
      );

      const nextOpps = prev.opportunities.map((o) =>
        o.id === currentOpp.id
          ? {
              ...o,
              stage: toStage,
              subStage: resolvedSubStage,
              stageEnteredAt: currentOpp.stage !== toStage ? now : o.stageEnteredAt,
              subStageEnteredAt: now,
              stageDurationsMs:
                currentOpp.stage !== toStage
                  ? {
                      ...(o.stageDurationsMs || {}),
                      [currentOpp.stage]:
                        (o.stageDurationsMs?.[currentOpp.stage] || 0) + prevStageMs,
                    }
                  : o.stageDurationsMs,
              subStageDurationsMs: {
                ...(o.subStageDurationsMs || {}),
                [currentOpp.subStage]:
                  (o.subStageDurationsMs?.[currentOpp.subStage] || 0) + prevSubMs,
              },
              checkpoints: updatedCheckpoints,
              qualificationStatus:
                getStageIndex(toStage) >= 1 ? ('Qualified' as const) : o.qualificationStatus,
              updatedAt: now,
            }
          : o
      );

      let nextOnboarding = prev.onboardingRecords;
      let nextAdoption = prev.adoptionSnapshots;
      const shouldCreateOnboarding =
        toStage === 'VERIFIED_ONBOARDED' ||
        (toStage === 'DECISION_ONBOARDING' &&
          [
            'DO_APPROVAL_RECEIVED',
            'DO_SETUP_INITIATED',
            'DO_SETUP_PENDING',
            'DO_SETUP_COMPLETED',
          ].includes(resolvedSubStage));

      if (shouldCreateOnboarding) {
        const existingOnb = prev.onboardingRecords.find(
          (r) => r.buildingId === currentOpp.buildingId
        );
        const prodCommId =
          existingOnb?.productCommunityId ||
          `prod_comm_${Math.floor(500 + Math.random() * 400)}`;
        const isVerified = toStage === 'VERIFIED_ONBOARDED';

        if (!existingOnb) {
          nextOnboarding = [
            {
              id: `onb_${Date.now()}`,
              buildingId: currentOpp.buildingId,
              opportunityId: currentOpp.id,
              productCommunityId: prodCommId,
              launchOwnerId: currentOpp.ownerId,
              championContactId: currentOpp.primaryContactId,
              selectedWorkflow: 'Money Ledger',
              setupStartedAt: now,
              verifiedAt: isVerified ? now : undefined,
              checks: {
                communityLinked: true,
                committeeOwnerVerified: isVerified,
                flatsConfigured: isVerified,
                invitePathTested: isVerified,
              },
              checklist: {
                firstNoticePosted: false,
                ledgerOpened: isVerified,
                documentUploaded: false,
                inviteKitShared: false,
              },
            },
            ...prev.onboardingRecords,
          ];
        } else if (isVerified) {
          nextOnboarding = prev.onboardingRecords.map((r) =>
            r.buildingId === currentOpp.buildingId
              ? {
                  ...r,
                  verifiedAt: r.verifiedAt || now,
                  checks: {
                    communityLinked: true,
                    committeeOwnerVerified: true,
                    flatsConfigured: true,
                    invitePathTested: true,
                  },
                }
              : r
          );
        }

        if (!prev.adoptionSnapshots.some((a) => a.buildingId === currentOpp.buildingId)) {
          nextAdoption = [
            {
              id: `adp_${Date.now()}`,
              buildingId: currentOpp.buildingId,
              productCommunityId: prodCommId,
              expectedResidentDenominator: building?.estimatedFlats || 30,
              inviteMode: 'Not Started',
              residentsJoined: 0,
              firstMeaningfulActionCount: 0,
              sevenDayActivatedCount: 0,
              returningResidentsCount: 0,
              weeklyActiveResidents: 0,
              notices30d: 0,
              ledgerEntries30d: 0,
              lastSyncAt: now,
              dataFreshness: 'Complete',
              isDormant: false,
              adoptionProblems: ['Setup initiated — awaiting first resident invites'],
              supportRequired: 'Send personalised invite kit to champion',
            },
            ...prev.adoptionSnapshots,
          ];
        }
      }

      // Governed auto-push on stage entry (maps 4 pipeline stages to Marketing Studio enablement stages)
      let nextAssetShares = prev.assetShares;
      let nextAssets = prev.marketingAssets;

      if (currentOpp.disposition === 'OPEN') {
        const primaryBc =
          prev.buildingContacts.find(
            (bc) =>
              bc.buildingId === currentOpp.buildingId &&
              bc.contactId === currentOpp.primaryContactId
          ) ||
          prev.buildingContacts.find(
            (bc) => bc.buildingId === currentOpp.buildingId && bc.consentStatus === 'Granted'
          );

        if (primaryBc && primaryBc.consentStatus === 'Granted') {
          const alreadySharedIds = new Set(
            prev.assetShares
              .filter((s) => s.buildingId === currentOpp.buildingId)
              .map((s) => s.assetId)
          );
          const enablementStages = mapPipelineToEnablementStages(toStage, resolvedSubStage);
          const stageRule = prev.automationRules.find((r) =>
            enablementStages.includes(r.triggerStage)
          );
          const allowAutoFromRule =
            !stageRule || (stageRule.active && !stageRule.humanApprovalRequired);

          if (allowAutoFromRule) {
            const eligibleAutoAssets = prev.marketingAssets.filter(
              (a) =>
                isAssetDistributionReady(a.status) &&
                a.autoPushOnStageEntry &&
                (a.targetStages || []).some((ts) => enablementStages.includes(ts)) &&
                !a.distributionChannels?.includes('Internal Only') &&
                !alreadySharedIds.has(a.id)
            );

            eligibleAutoAssets.forEach((asset, idx) => {
              const shareEvt: AssetShareEvent = {
                id: `sh_${Date.now()}_${idx}`,
                assetId: asset.id,
                buildingId: currentOpp.buildingId,
                opportunityId: currentOpp.id,
                contactId: primaryBc.contactId,
                stageAtShare: toStage,
                channel: 'CRM WhatsApp Campaign',
                status: 'Auto-Pushed',
                deliveryStatus: 'Sent',
                openObserved: false,
                clickObserved: false,
                nextAction: 'Await reply before next touch',
                sentById: currentUserId,
                timestamp: now,
                notes: `Auto-pushed ${asset.code} on entry to ${getStageMeta(toStage).label}`,
              };
              const act: Activity = {
                id: `act_${Date.now()}_auto_${idx}`,
                buildingId: currentOpp.buildingId,
                contactId: primaryBc.contactId,
                opportunityId: currentOpp.id,
                subStage: resolvedSubStage,
                executiveId: currentUserId,
                type: 'WhatsApp message',
                timestamp: now,
                outcome: `Auto-pushed ${asset.code} (${asset.assetFormat}) via CRM WhatsApp`,
                notes: asset.title,
              };
              nextAssetShares = [shareEvt, ...nextAssetShares];
              nextActivities = [act, ...nextActivities];
              nextAssets = nextAssets.map((a) =>
                a.id === asset.id
                  ? {
                      ...a,
                      performance: {
                        ...a.performance,
                        deliveredCount: (a.performance?.deliveredCount || 0) + 1,
                      },
                    }
                  : a
              );
            });
          }
        }
      }

      return {
        ...prev,
        opportunities: nextOpps,
        stageTransitions: [transition, ...prev.stageTransitions],
        activities: nextActivities,
        onboardingRecords: nextOnboarding,
        adoptionSnapshots: nextAdoption,
        assetShares: nextAssetShares,
        marketingAssets: nextAssets,
      };
    });

    pushToast({
      type: 'success',
      title: `Moved to ${getStageMeta(toStage).label}`,
      detail: `${getSubStageMeta(resolvedSubStage).label} · ${evidenceSummary}`,
    });
    return { ok: true };
  };

  const setOpportunityDisposition: CrmContextValue['setOpportunityDisposition'] = ({
    opportunityId,
    disposition,
    reason,
    otherText,
    notes,
    revisitDate,
    attemptCount,
  }) => {
    const now = new Date().toISOString();
    const refMs = new Date(`${PROTOTYPE_TODAY}T23:59:59+05:30`).getTime();
    setState((prev) => {
      const opp = prev.opportunities.find((o) => o.id === opportunityId);
      if (!opp) return prev;

      const createdMs = new Date(opp.createdAt).getTime();
      const stageMs = new Date(opp.stageEnteredAt || opp.updatedAt || opp.createdAt).getTime();
      const pausedMs = opp.pausedSlaDurationMs || 0;

      const deferredSnapshot =
        disposition === 'DEFERRED'
          ? {
              fromStage: opp.stage,
              fromSubStage: opp.subStage,
              deferredAt: now,
              elapsedActiveCycleMs: Math.max(0, refMs - createdMs - pausedMs),
              elapsedStageMs: Math.max(0, refMs - stageMs - pausedMs),
              revisitReason: otherText ? `${reason}: ${otherText}` : reason,
            }
          : opp.deferredSnapshot;

      const fullReason = otherText?.trim() ? `${reason} (${otherText.trim()})` : reason;

      const transition: StageTransition = {
        id: `tr_${Date.now()}`,
        opportunityId: opp.id,
        buildingId: opp.buildingId,
        fromStage: opp.stage,
        toStage: opp.stage,
        fromSubStage: opp.subStage,
        toSubStage: opp.subStage,
        fromDisposition: opp.disposition,
        toDisposition: disposition,
        userId: currentUserId,
        timestamp: now,
        reason: fullReason,
        evidenceSummary: `Disposition set to ${disposition}${revisitDate ? ` (Revisit ${revisitDate})` : ''}`,
      };

      const actType: ActivityType =
        disposition === 'DEFERRED' ? 'Deferred' : disposition === 'LOST' ? 'Lost' : 'Other';

      const act: Activity = {
        id: `act_${Date.now()}`,
        buildingId: opp.buildingId,
        opportunityId: opp.id,
        subStage: opp.subStage,
        executiveId: currentUserId,
        type: actType,
        timestamp: now,
        outcome: `Opportunity marked ${disposition} — ${fullReason}`,
        notes: notes?.trim() || fullReason,
        nextActionDate: revisitDate,
      };

      return {
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === opportunityId
            ? {
                ...o,
                disposition,
                dispositionReason: fullReason,
                dispositionOtherText: otherText?.trim(),
                unreachableAttemptCount:
                  disposition === 'UNREACHABLE' ? attemptCount : o.unreachableAttemptCount,
                revisitDate: disposition === 'DEFERRED' ? revisitDate : o.revisitDate,
                deferredSnapshot,
                closedAt: disposition === 'OPEN' ? undefined : now,
                updatedAt: now,
              }
            : o
        ),
        stageTransitions: [transition, ...prev.stageTransitions],
        activities: [act, ...prev.activities],
      };
    });

    pushToast({
      type: 'info',
      title: `Opportunity marked ${disposition}`,
      detail:
        disposition === 'DEFERRED'
          ? `SLA clock paused; auto-restores exact stage & sub-stage on ${revisitDate}.`
          : reason,
    });
  };

  const reopenOpportunity = (opportunityId: string, reason: string) => {
    const now = new Date().toISOString();
    const todayMs = new Date(`${PROTOTYPE_TODAY}T09:00:00+05:30`).getTime();
    setState((prev) => {
      const opp = prev.opportunities.find((o) => o.id === opportunityId);
      if (!opp) return prev;
      const wasDeferred = opp.disposition === 'DEFERRED';
      const restoredStage = wasDeferred
        ? opp.deferredSnapshot?.fromStage || opp.stage
        : opp.stage;
      const restoredSubStage = wasDeferred
        ? opp.deferredSnapshot?.fromSubStage || opp.subStage
        : opp.subStage;
      const deferredAtMs = opp.deferredSnapshot?.deferredAt
        ? new Date(opp.deferredSnapshot.deferredAt).getTime()
        : todayMs;
      const addedPause = wasDeferred ? Math.max(0, todayMs - deferredAtMs) : 0;

      const transition: StageTransition = {
        id: `tr_${Date.now()}`,
        opportunityId: opp.id,
        buildingId: opp.buildingId,
        fromStage: opp.stage,
        toStage: restoredStage,
        fromSubStage: opp.subStage,
        toSubStage: restoredSubStage,
        fromDisposition: opp.disposition,
        toDisposition: 'OPEN',
        userId: currentUserId,
        timestamp: now,
        reason,
        evidenceSummary: wasDeferred
          ? `Restored exact previous stage (${getStageMeta(restoredStage).label}) & resumed SLA clock`
          : 'Reopened closed/deferred opportunity',
      };
      const act: Activity = {
        id: `act_${Date.now()}`,
        buildingId: opp.buildingId,
        opportunityId: opp.id,
        subStage: restoredSubStage,
        executiveId: currentUserId,
        type: 'Reopened',
        timestamp: now,
        outcome: `Opportunity reopened from ${opp.disposition}`,
        notes: reason,
      };
      return {
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === opportunityId
            ? {
                ...o,
                disposition: 'OPEN',
                stage: restoredStage,
                subStage: restoredSubStage,
                pausedSlaDurationMs: (o.pausedSlaDurationMs || 0) + addedPause,
                dispositionReason: undefined,
                closedAt: undefined,
                updatedAt: now,
              }
            : o
        ),
        stageTransitions: [transition, ...prev.stageTransitions],
        activities: [act, ...prev.activities],
      };
    });
    pushToast({ type: 'success', title: 'Opportunity reopened & SLA clock active' });
  };

  const createNewOpportunityForBuilding = (
    buildingId: string,
    leadSource: LeadSource,
    ownerId: string
  ) => {
    const now = new Date().toISOString();
    const hasOpen = state.opportunities.some(
      (o) => o.buildingId === buildingId && o.disposition === 'OPEN'
    );
    if (hasOpen) {
      pushToast({
        type: 'error',
        title: 'Open opportunity already exists',
        detail: 'A building can have at most one open acquisition opportunity per scope.',
      });
      return;
    }

    const initialSubStage: OpportunitySubStage = 'PROSP_BUILDING_IDENTIFIED';
    const opp: Opportunity = {
      id: `opp_${Date.now()}`,
      buildingId,
      scope: 'core_app',
      stage: 'PROSPECTING',
      subStage: initialSubStage,
      stageEnteredAt: now,
      subStageEnteredAt: now,
      pausedSlaDurationMs: 0,
      checkpoints: buildDefaultCheckpoints(initialSubStage, now),
      disposition: 'OPEN',
      ownerId,
      leadSource,
      qualificationStatus: 'Unqualified',
      committeeAccess: 'None',
      mainObjection: 'None logged yet',
      decisionTiming: 'Unknown',
      nextAction: 'Follow up with committee contact',
      nextActionDate: PROTOTYPE_TODAY,
      createdAt: now,
      updatedAt: now,
      isAssisted: true,
    };

    const act: Activity = {
      id: `act_${Date.now()}`,
      buildingId,
      opportunityId: opp.id,
      subStage: initialSubStage,
      executiveId: currentUserId,
      type: 'Reopened',
      timestamp: now,
      outcome: `New acquisition opportunity opened in Prospecting (${leadSource})`,
      notes: 'Historical closed opportunities preserved on timeline.',
    };

    setState((prev) => ({
      ...prev,
      opportunities: [opp, ...prev.opportunities],
      activities: [act, ...prev.activities],
    }));
    pushToast({ type: 'success', title: 'New opportunity created in Prospecting' });
  };

  const reassignOwner = (
    buildingId: string,
    newOwnerId: string,
    reassignOpenTasks: boolean,
    reason: string
  ) => {
    const now = new Date().toISOString();
    const newOwner = state.teamMembers.find((u) => u.id === newOwnerId);
    setState((prev) => {
      const act: Activity = {
        id: `act_${Date.now()}`,
        buildingId,
        executiveId: currentUserId,
        type: 'Other',
        timestamp: now,
        outcome: `Ownership reassigned to ${newOwner?.name || newOwnerId}`,
        notes: reason || 'Historical activities preserved.',
      };
      return {
        ...prev,
        buildings: prev.buildings.map((b) =>
          b.id === buildingId ? { ...b, assignedExecutiveId: newOwnerId, updatedAt: now } : b
        ),
        opportunities: prev.opportunities.map((o) =>
          o.buildingId === buildingId && o.disposition === 'OPEN'
            ? { ...o, ownerId: newOwnerId, updatedAt: now }
            : o
        ),
        tasks: reassignOpenTasks
          ? prev.tasks.map((t) =>
              t.buildingId === buildingId && t.status === 'Open'
                ? { ...t, assignedOwnerId: newOwnerId }
                : t
            )
          : prev.tasks,
        activities: [act, ...prev.activities],
      };
    });
    pushToast({
      type: 'success',
      title: `Reassigned to ${newOwner?.name || 'executive'}`,
      detail: 'Historical activities and audit history preserved.',
    });
  };

  const flagDuplicateBuilding = (buildingId: string, targetBuildingId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b) =>
        b.id === buildingId
          ? { ...b, duplicateFlaggedWithId: targetBuildingId, updatedAt: now }
          : b
      ),
    }));
    pushToast({
      type: 'info',
      title: 'Flagged for duplicate review',
      detail: 'Record preserved without automatic merging.',
    });
  };

  const mergeDuplicateBuilding = (duplicateBuildingId: string, canonicalBuildingId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const dupOpp = prev.opportunities.find(
        (o) => o.buildingId === duplicateBuildingId && o.disposition === 'OPEN'
      );
      const act: Activity = {
        id: `act_${Date.now()}`,
        buildingId: canonicalBuildingId,
        executiveId: currentUserId,
        type: 'Other',
        timestamp: now,
        outcome: `Merged duplicate building record (${duplicateBuildingId})`,
        notes: 'Original contacts, consent history, and source attribution preserved.',
      };
      // Move building contacts that don't duplicate contactId on canonical
      const existingContactIds = new Set(
        prev.buildingContacts
          .filter((bc) => bc.buildingId === canonicalBuildingId)
          .map((bc) => bc.contactId)
      );
      const nextBuildingContacts = prev.buildingContacts.map((bc) => {
        if (bc.buildingId === duplicateBuildingId && !existingContactIds.has(bc.contactId)) {
          return { ...bc, buildingId: canonicalBuildingId };
        }
        return bc;
      });
      const nextOpps = prev.opportunities.map((o) =>
        o.id === dupOpp?.id
          ? {
              ...o,
              disposition: 'MERGED' as const,
              dispositionReason: `Merged into canonical building ${canonicalBuildingId}`,
              mergedIntoBuildingId: canonicalBuildingId,
              closedAt: now,
              updatedAt: now,
            }
          : o
      );

      return {
        ...prev,
        buildingContacts: nextBuildingContacts,
        opportunities: nextOpps,
        activities: [act, ...prev.activities],
        buildings: prev.buildings.map((b) =>
          b.id === duplicateBuildingId ? { ...b, duplicateFlaggedWithId: undefined, updatedAt: now } : b
        ),
      };
    });
    pushToast({
      type: 'success',
      title: 'Duplicate resolved & merged',
      detail: 'Contacts and source attribution preserved on canonical building.',
    });
  };

  const updateOnboardingChecks: CrmContextValue['updateOnboardingChecks'] = (
    buildingId,
    checksPatch,
    checklistPatch
  ) => {
    setState((prev) => ({
      ...prev,
      onboardingRecords: prev.onboardingRecords.map((r) =>
        r.buildingId === buildingId
          ? {
              ...r,
              checks: checksPatch ? { ...r.checks, ...checksPatch } : r.checks,
              checklist: checklistPatch ? { ...r.checklist, ...checklistPatch } : r.checklist,
            }
          : r
      ),
    }));
  };

  const verifyBuildingOnboarding = (buildingId: string) => {
    const opp = getPrimaryOpportunity(state.opportunities, buildingId);
    const onboarding = state.onboardingRecords.find((r) => r.buildingId === buildingId);
    const adoption = state.adoptionSnapshots.find((a) => a.buildingId === buildingId);
    if (!opp || !onboarding) return;

    const all4 =
      onboarding.checks.communityLinked &&
      onboarding.checks.committeeOwnerVerified &&
      onboarding.checks.flatsConfigured &&
      onboarding.checks.invitePathTested;

    if (!all4) {
      pushToast({
        type: 'error',
        title: 'Complete all 4 setup checks first',
        detail: 'Apartment workspace linked, committee owner verified, flats configured, and invite path tested are required.',
      });
      return;
    }

    const hasMonth1Trigger =
      onboarding.checklist.firstNoticePosted || onboarding.checklist.ledgerOpened;

    if (!hasMonth1Trigger) {
      pushToast({
        type: 'error',
        title: 'Post 1st Bill or Welcome Notice before finishing',
        detail:
          'Month-1 Trigger: Residents only install when a real maintenance due or official notice is already live inside Ivakus.',
      });
      return;
    }

    const now = new Date().toISOString();
    const joined = adoption?.residentsJoined ?? 0;

    if (joined < 1) {
      // Mark DO_SETUP_COMPLETED and ensure AdoptionSnapshot exists, but enforce >= 1 resident before VERIFIED_ONBOARDED
      setState((prev) => {
        const hasAdoption = prev.adoptionSnapshots.some((a) => a.buildingId === buildingId);
        const building = prev.buildings.find((b) => b.id === buildingId);
        return {
          ...prev,
          opportunities: prev.opportunities.map((o) =>
            o.id === opp.id
              ? {
                  ...o,
                  subStage:
                    o.stage === 'DECISION_ONBOARDING' ? 'DO_SETUP_COMPLETED' : o.subStage,
                  checkpoints: (o.checkpoints || []).map((cp) =>
                    cp.subStage === 'DO_SETUP_INITIATED' ||
                    cp.subStage === 'DO_SETUP_PENDING' ||
                    cp.subStage === 'DO_SETUP_COMPLETED'
                      ? { ...cp, status: 'completed' as const, completedAt: now, updatedById: currentUserId }
                      : cp
                  ),
                  nextAction: 'Get first resident to join via invite link/QR',
                  updatedAt: now,
                }
              : o
          ),
          adoptionSnapshots: hasAdoption
            ? prev.adoptionSnapshots
            : [
                {
                  id: `adp_${Date.now()}`,
                  buildingId,
                  productCommunityId: onboarding.productCommunityId,
                  expectedResidentDenominator: building?.estimatedFlats || 30,
                  inviteMode: 'Not Started',
                  residentsJoined: 0,
                  firstMeaningfulActionCount: 0,
                  sevenDayActivatedCount: 0,
                  returningResidentsCount: 0,
                  weeklyActiveResidents: 0,
                  notices30d: 0,
                  ledgerEntries30d: 0,
                  lastSyncAt: now,
                  dataFreshness: 'Complete',
                  isDormant: false,
                  adoptionProblems: ['Setup completed — awaiting first resident join'],
                  supportRequired: 'Share resident invite QR with committee champion',
                },
                ...prev.adoptionSnapshots,
              ],
        };
      });
      pushToast({
        type: 'info',
        title: 'Setup Completed — Awaiting 1st Resident',
        detail:
          '4/4 setup checks saved. At least 1 resident must join before moving to Onboarded.',
      });
      return;
    }

    advanceOpportunityStage({
      opportunityId: opp.id,
      toStage: 'VERIFIED_ONBOARDED',
      targetSubStage: 'VO_RESIDENT_ADOPTION_VERIFIED',
      reason: '4-point setup verified and resident adoption confirmed (>= 1 resident joined)',
      evidenceSummary: `Apartment workspace ${onboarding.productCommunityId} verified with ${joined} residents joined`,
      logEvidenceActivity: true,
      evidenceType: 'Setup completed',
    });
  };

  const updateAdoptionSnapshot = (buildingId: string, patch: Partial<AdoptionSnapshot>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      adoptionSnapshots: prev.adoptionSnapshots.map((a) =>
        a.buildingId === buildingId ? { ...a, ...patch, lastSyncAt: now } : a
      ),
    }));
    pushToast({ type: 'success', title: 'Adoption telemetry updated' });
  };

  const addTeamMember = (member: Omit<TeamMember, 'id'>) => {
    const newMember: TeamMember = {
      ...member,
      id: `usr_${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      teamMembers: [...prev.teamMembers, newMember],
    }));
    pushToast({ type: 'success', title: `${newMember.name} added to team` });
  };

  const updateTeamMemberQuotaAndBeats: CrmContextValue['updateTeamMemberQuotaAndBeats'] = (
    memberId,
    patch
  ) => {
    setState((prev) => ({
      ...prev,
      teamMembers: prev.teamMembers.map((m) =>
        m.id === memberId
          ? {
              ...m,
              dailyQuota: patch.dailyQuota ?? m.dailyQuota,
              incentiveRates: patch.incentiveRates ?? m.incentiveRates,
              weeklyPocketBeats: patch.weeklyPocketBeats ?? m.weeklyPocketBeats,
              assignedLocalities: patch.assignedLocalities ?? m.assignedLocalities,
            }
          : m
      ),
    }));
    pushToast({
      type: 'success',
      title: 'Daily targets, incentives & beat updated',
    });
  };

  const updateMarketingAssetStatus = (
    assetId: string,
    status: MarketingAsset['status'],
    note?: string
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      marketingAssets: prev.marketingAssets.map((a) => {
        if (a.id !== assetId) return a;
        const nextVersion =
          (a.status === 'Rejected' || a.status === 'Draft' || a.status === 'AI Generated') &&
          status === 'Under Review'
            ? `v${(parseFloat((a.version || 'v1.0').replace(/^v/, '')) + 0.1).toFixed(1)}`
            : a.version || 'v1.0';
        return {
          ...a,
          status,
          version: nextVersion,
          updatedAt: now,
          approvedBy: isAssetDistributionReady(status) ? currentUser.name : a.approvedBy,
          approvalHistory: [
            {
              version: nextVersion,
              status,
              by: currentUser.name,
              timestamp: now,
              note: note || `Status changed to ${status}`,
            },
            ...(a.approvalHistory || []),
          ],
        };
      }),
    }));
    pushToast({ type: 'success', title: `Asset status updated to ${status}` });
  };

  const createMarketingAsset: CrmContextValue['createMarketingAsset'] = (asset) => {
    const now = new Date().toISOString();
    const nextNum = 700 + state.marketingAssets.length;
    const primaryStage: MarketingEnablementStage =
      asset.primaryStage || asset.targetStages?.[0] || 'CONTACTED';
    const secondaryStages = asset.secondaryStages || [];
    const targetStages = Array.from(
      new Set<MarketingEnablementStage>([
        primaryStage,
        ...(asset.targetStages || []),
        ...secondaryStages.map((s) => s.stage),
      ])
    );
    const status: AssetStatus = asset.status || 'Under Review';

    const item: MarketingAsset = {
      id: `mkt_${Date.now()}`,
      code: asset.code || `IVK-${nextNum}`,
      title: asset.title.trim(),
      description: asset.description || asset.purpose || asset.title.trim(),
      assetType: asset.assetType || 'WhatsApp Message',
      assetFormat: asset.assetFormat || 'WhatsApp text',
      mediaFormat: asset.mediaFormat || 'WhatsApp Message',
      category: asset.category || 'Follow-up',
      objective: asset.objective || 'Acquisition',
      purpose: asset.purpose || 'Educate committee and progress acquisition stage',
      targetAudience: asset.targetAudience || 'Committee',
      language: asset.language || 'Telugu + English',
      primaryStage,
      secondaryStages,
      targetStages,
      situations: asset.situations?.length ? asset.situations : ['General Outreach'],
      productFeature: asset.productFeature || 'Core Platform',
      distributionChannels: asset.distributionChannels?.length
        ? asset.distributionChannels
        : ['Rep WhatsApp', 'CRM WhatsApp Campaign'],
      autoPushOnStageEntry: asset.autoPushOnStageEntry ?? false,
      durationOrSpec: asset.durationOrSpec || asset.assetFormat || 'Bilingual Asset',
      videoChapters: asset.videoChapters,
      contentBrief: asset.contentBrief,
      visualDirection: asset.visualDirection,
      aiGenerationPrompt: asset.aiGenerationPrompt,
      cta: asset.cta || 'Reply to schedule a 10-minute walkthrough',
      fileLocation: asset.fileLocation || `/library/custom/IVK-${nextNum}`,
      version: 'v1.0',
      createdBy: currentUser.name,
      updatedAt: now,
      headlineEn: asset.headlineEn,
      headlineTe: asset.headlineTe,
      bodyEn: asset.bodyEn,
      bodyTe: asset.bodyTe,
      backTranslation: asset.backTranslation,
      status,
      linkedBuildingId: asset.linkedBuildingId,
      campaignName: asset.campaignName || 'Tirupati Q4 Field Kit',
      qrCodeRef: asset.qrCodeRef || `qr_custom_${nextNum}`,
      scansCount: 0,
      leadsAttributed: 0,
      performance: asset.performance || {
        deliveryTracked: false,
        openTracked: false,
        clickTracked: false,
        enquiriesAttributed: 0,
        demosInfluenced: 0,
        setupStartsInfluenced: 0,
        verifiedInfluenced: 0,
      },
      approvalHistory: [
        {
          version: 'v1.0',
          status,
          by: currentUser.name,
          timestamp: now,
          note:
            status === 'AI Generated'
              ? 'Generated with Gemini AI — awaiting human Telugu & accuracy review'
              : 'Created in Marketing Studio',
        },
      ],
      createdAt: now,
      approvedBy: isAssetDistributionReady(status) ? currentUser.name : undefined,
      objectionCategory: asset.objectionCategory,
    };

    setState((prev) => ({
      ...prev,
      marketingAssets: [item, ...prev.marketingAssets],
    }));
    pushToast({ type: 'success', title: `${item.code} saved (${status})`, detail: item.title });
    return item;
  };

  const updateMarketingAsset = (assetId: string, patch: Partial<MarketingAsset>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      marketingAssets: prev.marketingAssets.map((a) => {
        if (a.id !== assetId) return a;
        const nextPrimary = patch.primaryStage || a.primaryStage;
        const nextSecondary = patch.secondaryStages || a.secondaryStages || [];
        const nextTargets = patch.targetStages
          ? patch.targetStages
          : Array.from(
              new Set<MarketingEnablementStage>([
                nextPrimary,
                ...nextSecondary.map((s) => s.stage),
              ])
            );
        return {
          ...a,
          ...patch,
          primaryStage: nextPrimary,
          secondaryStages: nextSecondary,
          targetStages: nextTargets,
          updatedAt: now,
        };
      }),
    }));
    pushToast({ type: 'success', title: 'Asset updated' });
  };

  const duplicateMarketingAsset = (assetId: string): MarketingAsset | null => {
    const src = state.marketingAssets.find((a) => a.id === assetId);
    if (!src) return null;
    return createMarketingAsset({
      ...src,
      code: undefined,
      title: `${src.title} (Copy)`,
      status: 'Draft',
      linkedBuildingId: undefined,
      qrCodeRef: `${src.qrCodeRef}_copy_${Math.floor(10 + Math.random() * 89)}`,
    });
  };

  const shareAssetWithBuilding: CrmContextValue['shareAssetWithBuilding'] = ({
    assetId,
    buildingId,
    contactId,
    channel,
    deliveryStatus,
    nextAction,
    notes,
    isAutoPush = false,
  }) => {
    const asset = state.marketingAssets.find((a) => a.id === assetId);
    const building = state.buildings.find((b) => b.id === buildingId);
    if (!asset || !building) return false;

    const opp = getPrimaryOpportunity(state.opportunities, buildingId);
    const stageAtShare: OpportunityStage = opp?.stage || 'PROSPECTING';

    const resolvedContactId = contactId || opp?.primaryContactId;
    const contactLink = resolvedContactId
      ? state.buildingContacts.find(
          (bc) => bc.buildingId === buildingId && bc.contactId === resolvedContactId
        )
      : state.buildingContacts.find((bc) => bc.buildingId === buildingId);

    if (
      asset.distributionChannels?.includes('Internal Only') &&
      channel !== 'In-Person Showcase'
    ) {
      pushToast({
        type: 'error',
        title: `${asset.code} is Internal Only`,
        detail: 'Internal scripts and checklists cannot be sent externally to customers.',
      });
      return false;
    }

    if (channel !== 'In-Person Showcase' && !isAssetDistributionReady(asset.status)) {
      pushToast({
        type: 'error',
        title: `${asset.code} requires approval first`,
        detail: `Current status is "${asset.status}". Approve it in the Approval Queue before external distribution.`,
      });
      return false;
    }

    if (channel === 'CRM WhatsApp Campaign' && contactLink?.consentStatus === 'Withdrawn') {
      pushToast({
        type: 'error',
        title: 'WhatsApp Campaign Blocked (Consent Withdrawn)',
        detail: `${building.name} contact has opted out. Only in-person showcase is permitted.`,
      });
      return false;
    }

    const now = new Date().toISOString();
    const shareStatus: AssetShareEvent['status'] = isAutoPush
      ? 'Auto-Pushed'
      : channel === 'In-Person Showcase'
        ? 'Shown In-Person'
        : 'Sent';

    const resolvedDelivery: AssetShareEvent['deliveryStatus'] =
      deliveryStatus ||
      (channel === 'In-Person Showcase'
        ? 'Shown In-Person'
        : isAutoPush
          ? 'Auto-Pushed'
          : 'Sent');

    const shareEvent: AssetShareEvent = {
      id: `sh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      assetId: asset.id,
      buildingId,
      opportunityId: opp?.id,
      contactId: contactLink?.contactId || resolvedContactId,
      stageAtShare,
      channel,
      status: shareStatus,
      deliveryStatus: resolvedDelivery,
      openObserved: channel === 'In-Person Showcase',
      clickObserved: false,
      nextAction: nextAction?.trim() || opp?.nextAction,
      sentById: currentUserId,
      timestamp: now,
      notes: notes || `${asset.code} shared via ${channel}`,
    };

    const act: Activity = {
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      buildingId,
      contactId: contactLink?.contactId || resolvedContactId,
      opportunityId: opp?.id,
      executiveId: currentUserId,
      type: channel === 'In-Person Showcase' ? 'Field visit' : 'WhatsApp message',
      timestamp: now,
      outcome:
        channel === 'In-Person Showcase'
          ? `Showed ${asset.code} (${asset.assetFormat}) in person`
          : `${isAutoPush ? 'Auto-pushed' : 'Sent'} ${asset.code} via ${channel}`,
      notes: notes || asset.title,
      nextAction: nextAction?.trim() || undefined,
    };

    setState((prev) => ({
      ...prev,
      assetShares: [shareEvent, ...prev.assetShares],
      activities: [act, ...prev.activities],
      marketingAssets: prev.marketingAssets.map((a) =>
        a.id === asset.id
          ? {
              ...a,
              performance: {
                ...a.performance,
                deliveredCount:
                  channel === 'CRM WhatsApp Campaign'
                    ? (a.performance?.deliveredCount || 0) + 1
                    : a.performance?.deliveredCount,
              },
            }
          : a
      ),
      buildings: prev.buildings.map((b) =>
        b.id === buildingId ? { ...b, updatedAt: now } : b
      ),
    }));

    pushToast({
      type: 'success',
      title:
        channel === 'In-Person Showcase'
          ? `Shown ${asset.code} at ${building.name}`
          : `${asset.code} sent to ${building.name}`,
      detail: `Via ${channel} · Status: ${resolvedDelivery}`,
    });
    return true;
  };

  const autoPushMissingAssets: CrmContextValue['autoPushMissingAssets'] = (buildingIds) => {
    const now = new Date().toISOString();
    let pushed = 0;
    let skippedConsent = 0;

    const newShares: AssetShareEvent[] = [];
    const newActivities: Activity[] = [];
    const assetDeliveredIncrements = new Map<string, number>();

    const targetBuildings = state.buildings.filter((b) => {
      if (buildingIds && !buildingIds.includes(b.id)) return false;
      const opp = getPrimaryOpportunity(state.opportunities, b.id);
      return opp && opp.disposition === 'OPEN';
    });

    for (const b of targetBuildings) {
      const opp = getPrimaryOpportunity(state.opportunities, b.id);
      if (!opp) continue;
      const adoption = state.adoptionSnapshots.find((a) => a.buildingId === b.id);
      const playbook = getStageAssetStatus(
        b,
        opp,
        state.marketingAssets,
        state.assetShares,
        adoption
      );

      const onboarding = state.onboardingRecords.find((r) => r.buildingId === b.id);
      const autoAssets = playbook.missingApprovedAssets.filter((a) => {
        if (!a.autoPushOnStageEntry) return false;
        const linkedRule = state.automationRules.find((r) => r.assetId === a.id);
        if (linkedRule && !linkedRule.active) return false;
        // Never auto-push resident invite kits if building lacks verified communityId
        if (a.category === 'Resident Launch' && !onboarding?.productCommunityId) {
          return false;
        }
        return true;
      });
      if (autoAssets.length === 0) continue;

      const grantedLink =
        state.buildingContacts.find(
          (bc) => bc.buildingId === b.id && bc.contactId === opp.primaryContactId && bc.consentStatus === 'Granted'
        ) ||
        state.buildingContacts.find(
          (bc) => bc.buildingId === b.id && bc.consentStatus === 'Granted'
        );

      if (!grantedLink) {
        skippedConsent += 1;
        continue;
      }

      autoAssets.forEach((asset, idx) => {
        const uid = `${Date.now()}_${pushed}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
        newShares.push({
          id: `sh_${uid}`,
          assetId: asset.id,
          buildingId: b.id,
          opportunityId: opp.id,
          contactId: grantedLink.contactId,
          stageAtShare: opp.stage,
          channel: 'CRM WhatsApp Campaign',
          status: 'Auto-Pushed',
          deliveryStatus: 'Sent',
          openObserved: false,
          clickObserved: false,
          nextAction: opp.nextAction,
          sentById: currentUserId,
          timestamp: now,
          notes: `Governed stage push for ${opp.stage.replace(/_/g, ' ')}`,
        });
        newActivities.push({
          id: `act_${uid}`,
          buildingId: b.id,
          contactId: grantedLink.contactId,
          opportunityId: opp.id,
          executiveId: currentUserId,
          type: 'WhatsApp message',
          timestamp: now,
          outcome: `Auto-pushed ${asset.code} (${asset.assetFormat}) via CRM WhatsApp Campaign`,
          notes: `${asset.title} · Stage: ${opp.stage.replace(/_/g, ' ')}`,
        });
        assetDeliveredIncrements.set(asset.id, (assetDeliveredIncrements.get(asset.id) || 0) + 1);
        pushed += 1;
      });
    }

    if (pushed > 0) {
      setState((prev) => ({
        ...prev,
        assetShares: [...newShares, ...prev.assetShares],
        activities: [...newActivities, ...prev.activities],
        marketingAssets: prev.marketingAssets.map((a) => ({
          ...a,
          performance: {
            ...a.performance,
            deliveredCount:
              (a.performance?.deliveredCount || 0) + (assetDeliveredIncrements.get(a.id) || 0),
          },
        })),
      }));
    }

    pushToast({
      type: pushed > 0 ? 'success' : 'info',
      title:
        pushed > 0
          ? `Pushed ${pushed} governed stage asset${pushed === 1 ? '' : 's'} via CRM WhatsApp`
          : 'No eligible buildings ready for stage push',
      detail:
        skippedConsent > 0
          ? `${skippedConsent} building${skippedConsent === 1 ? '' : 's'} skipped (awaiting WhatsApp consent)`
          : undefined,
    });

    return { pushed, skippedConsent };
  };

  const toggleAssetAutoPush = (assetId: string, enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      marketingAssets: prev.marketingAssets.map((a) =>
        a.id === assetId ? { ...a, autoPushOnStageEntry: enabled } : a
      ),
    }));
    pushToast({
      type: 'info',
      title: enabled ? 'Stage Auto-Push enabled' : 'Stage Auto-Push paused',
    });
  };

  const updateAssetTargetStages = (
    assetId: string,
    targetStages: MarketingEnablementStage[]
  ) => {
    setState((prev) => ({
      ...prev,
      marketingAssets: prev.marketingAssets.map((a) =>
        a.id === assetId ? { ...a, targetStages } : a
      ),
    }));
  };

  const toggleAutomationRule = (ruleId: string, active: boolean) => {
    setState((prev) => ({
      ...prev,
      automationRules: prev.automationRules.map((r) =>
        r.id === ruleId ? { ...r, active } : r
      ),
    }));
    pushToast({
      type: 'info',
      title: active ? 'Automation rule enabled' : 'Automation rule paused',
    });
  };

  const updateAutomationRule = (ruleId: string, patch: Partial<AutomationRule>) => {
    setState((prev) => ({
      ...prev,
      automationRules: prev.automationRules.map((r) =>
        r.id === ruleId ? { ...r, ...patch } : r
      ),
    }));
  };

  const createAssetBundle = (bundle: Omit<AssetBundle, 'id' | 'updatedAt'>) => {
    const newBundle: AssetBundle = {
      ...bundle,
      id: `bnd_${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      assetBundles: [newBundle, ...prev.assetBundles],
    }));
    pushToast({ type: 'success', title: `Stage bundle "${newBundle.name}" saved` });
  };

  const addExpense = (expense: Omit<MarketingSalesExpense, 'id'>) => {
    const newExpense: MarketingSalesExpense = {
      ...expense,
      id: `exp_${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      expenses: [newExpense, ...(prev.expenses || [])],
    }));
    pushToast({ type: 'success', title: 'Expense logged', detail: newExpense.title });
  };

  const updateExpense = (id: string, patch: Partial<MarketingSalesExpense>) => {
    setState((prev) => ({
      ...prev,
      expenses: (prev.expenses || []).map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
    pushToast({ type: 'success', title: 'Expense updated' });
  };

  const deleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: (prev.expenses || []).filter((e) => e.id !== id),
    }));
    pushToast({ type: 'info', title: 'Expense removed' });
  };

  const updateBrandKit = (patch: Partial<BrandKitConfig>) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const current = prev.brandKit || DEFAULT_BRAND_KIT;
      return {
        ...prev,
        brandKit: {
          ...current,
          ...patch,
          colors: patch.colors ? { ...current.colors, ...patch.colors } : current.colors,
          typography: patch.typography
            ? { ...current.typography, ...patch.typography }
            : current.typography,
          updatedAt: now,
        },
      };
    });
    pushToast({ type: 'success', title: 'Brand Kit saved' });
  };

  const resetBrandKit = () => {
    setState((prev) => ({
      ...prev,
      brandKit: DEFAULT_BRAND_KIT,
    }));
    pushToast({ type: 'info', title: 'Brand Kit restored to core Ivakus defaults' });
  };

  const createAdCampaign: CrmContextValue['createAdCampaign'] = (payload) => {
    const now = new Date().toISOString();
    const newCampaign: ExternalAdCampaign = {
      id: `adcmp_${Date.now()}`,
      name: payload.name.trim(),
      channel: payload.channel,
      assetId: payload.assetId,
      objective: payload.objective,
      targetLocalities: payload.targetLocalities.length > 0 ? payload.targetLocalities : ['Tiruchanur'],
      dailyBudgetInr: Math.max(100, Math.round(payload.dailyBudgetInr || 300)),
      utmUrl: payload.utmUrl.trim(),
      status: payload.status,
      spendInr: 0,
      clicks: 0,
      leadsCaptured: 0,
      demosBooked: 0,
      onboardedCount: 0,
      createdAt: now,
    };

    setState((prev) => ({
      ...prev,
      adCampaigns: [newCampaign, ...(prev.adCampaigns || [])],
    }));

    pushToast({
      type: 'success',
      title:
        payload.status === 'Queued for Publish'
          ? `Queued "${newCampaign.name}" for ${newCampaign.channel}`
          : `Saved draft campaign "${newCampaign.name}"`,
      detail:
        payload.status === 'Queued for Publish'
          ? 'Ready for Meta / YouTube / WhatsApp Cloud API worker sync.'
          : undefined,
    });

    return newCampaign;
  };

  const updateAdCampaignStatus: CrmContextValue['updateAdCampaignStatus'] = (campaignId, status) => {
    setState((prev) => ({
      ...prev,
      adCampaigns: (prev.adCampaigns || []).map((c) =>
        c.id === campaignId ? { ...c, status } : c
      ),
    }));
    pushToast({
      type: 'info',
      title: `Campaign marked "${status}"`,
    });
  };

  const simulateInboundAdLead: CrmContextValue['simulateInboundAdLead'] = ({
    campaignId,
    buildingName,
    locality,
    estimatedFlats,
    contactName,
    contactPhone,
    contactRole,
  }) => {
    const now = new Date().toISOString();
    const campaign = (state.adCampaigns || []).find((c) => c.id === campaignId);
    const assignedRep =
      state.teamMembers.find(
        (m) => m.active && m.role === 'Field Executive' && m.assignedLocalities.includes(locality)
      ) ||
      state.teamMembers.find((m) => m.active && m.role === 'Field Executive') ||
      state.teamMembers.find((m) => m.active) ||
      currentUser;

    const leadSource: LeadSource =
      campaign?.channel === 'Meta (Instagram + Facebook)'
        ? 'Meta'
        : campaign?.channel === 'WhatsApp Business Broadcast'
          ? 'WhatsApp'
          : 'Website';

    const buildingId = `bld_${Date.now()}`;
    const contactId = `cnt_${Date.now()}`;
    const oppId = `opp_${Date.now()}`;
    const flats = Math.max(10, Math.round(estimatedFlats || 24));
    const segment = computeSegment(flats);
    const isOutOfSegment = isOutOfSegmentFlats(flats);
    const isDecisionMaker = COMMITTEE_ROLES.has(contactRole) || contactRole === 'Champion';

    const building: Building = {
      id: buildingId,
      publicRef: generatePublicRef(),
      name: buildingName.trim(),
      aliases: [],
      address: `${locality}, Tirupati`,
      locality,
      zone: ZONE_BY_LOCALITY[locality] || 'Zone 1 · Tiruchanur Core',
      estimatedFlats: flats,
      flatCountConfidence: 'Medium',
      flatCountSource: contactRole === 'Secretary' || contactRole === 'President' ? 'Secretary' : 'Physical Visit',
      buildingSegment: segment,
      buildingType: 'Standalone Apartment',
      hasAssociation: true,
      currentTools: ['WhatsApp group'],
      prospectSource: leadSource,
      sourceCampaignOrReferral: campaign ? campaign.name : 'Inbound Ad Webhook',
      assignedExecutiveId: assignedRep.id,
      notes: `Auto-captured via ${campaign?.channel || 'Inbound Campaign'} (${campaign?.utmUrl || 'ivakus.in/tirupati-enquiry'})`,
      createdAt: now,
      updatedAt: now,
      isDemoData: true,
    };

    const contact: Contact = {
      id: contactId,
      fullName: contactName.trim(),
      phone: contactPhone.trim() || '+91 98480 00000',
      preferredLanguage: 'Mixed',
      preferredChannel: 'WhatsApp',
      notes: `Inbound ad enquiry from ${campaign?.name || 'Campaign'}`,
      createdAt: now,
    };

    const buildingContact: BuildingContact = {
      id: `bc_${Date.now()}`,
      buildingId,
      contactId,
      role: contactRole,
      isDecisionMaker,
      contactPurpose: 'Sales follow-up',
      consentStatus: 'Granted',
      consentMethod: campaign?.channel === 'WhatsApp Business Broadcast' ? 'WhatsApp reply' : 'Web form',
      consentCapturedAt: now,
      consentNoticeVersion: 'B-1',
      lastInteractionAt: now,
    };

    const subStage: OpportunitySubStage = 'PROSP_QUALIFICATION_COMPLETED';
    const opportunity: Opportunity = {
      id: oppId,
      buildingId,
      primaryContactId: contactId,
      scope: 'core_app',
      stage: 'PROSPECTING',
      subStage,
      stageEnteredAt: now,
      subStageEnteredAt: now,
      pausedSlaDurationMs: 0,
      qualificationTemperature: isDecisionMaker ? 'Hot' : 'Warm',
      stageFields: {
        initialInteractionPersonName: contact.fullName,
        initialInteractionPersonRole: contactRole,
      },
      checkpoints: buildDefaultCheckpoints(subStage, now, { activeDueDate: PROTOTYPE_TODAY }),
      disposition: isOutOfSegment ? 'OUT_OF_SEGMENT' : 'OPEN',
      ownerId: assignedRep.id,
      leadSource,
      qualificationStatus: 'Partial',
      committeeAccess: isDecisionMaker ? 'Direct Decision-Maker' : 'Indirect',
      mainObjection: 'Inbound ad enquiry — clarify need & book demo',
      decisionTiming: 'This month',
      nextAction: 'Call within 2h — Inbound ad enquiry',
      nextActionDate: PROTOTYPE_TODAY,
      createdAt: now,
      updatedAt: now,
      isAssisted: true,
    };

    const task: Task = {
      id: `tsk_${Date.now()}`,
      buildingId,
      opportunityId: oppId,
      contactId,
      title: `Inbound Ad Lead: Call ${building.name} (${locality}) within 2h`,
      type: 'Inbound Enquiry',
      dueDate: `${PROTOTYPE_TODAY}T18:00:00`,
      assignedOwnerId: assignedRep.id,
      priority: 'High',
      context: `Auto-routed by zone (${locality}) from ${campaign?.name || leadSource}. Contact: ${contact.fullName} (${contactRole}, ${contact.phone}).`,
      expectedOutcome: 'Qualify apartment & schedule 10-min committee demo',
      status: 'Open',
      automationKey: `inbound_ad_${campaignId}_${buildingId}`,
    };

    const activity: Activity = {
      id: `act_${Date.now()}`,
      buildingId,
      contactId,
      opportunityId: oppId,
      subStage,
      executiveId: assignedRep.id,
      type: 'WhatsApp message',
      timestamp: now,
      outcome: `Inbound lead captured via ${campaign?.name || leadSource} & assigned to ${assignedRep.name}`,
      notes: `${flats} flats · ${contact.fullName} (${contactRole}) · Zone auto-routing matched ${locality}`,
      nextAction: opportunity.nextAction,
      nextActionDate: opportunity.nextActionDate,
    };

    const transition: StageTransition = {
      id: `tr_${Date.now()}`,
      opportunityId: oppId,
      buildingId,
      fromStage: null,
      toStage: 'PROSPECTING',
      fromSubStage: null,
      toSubStage: subStage,
      fromDisposition: null,
      toDisposition: opportunity.disposition,
      userId: assignedRep.id,
      timestamp: now,
      reason: `Inbound ad webhook (${campaign?.channel || leadSource})`,
      evidenceActivityId: activity.id,
      evidenceSummary: activity.outcome,
    };

    setState((prev) => ({
      ...prev,
      buildings: [building, ...prev.buildings],
      contacts: [contact, ...prev.contacts],
      buildingContacts: [buildingContact, ...prev.buildingContacts],
      opportunities: [opportunity, ...prev.opportunities],
      tasks: [task, ...prev.tasks],
      activities: [activity, ...prev.activities],
      stageTransitions: [transition, ...prev.stageTransitions],
      adCampaigns: (prev.adCampaigns || []).map((c) =>
        c.id === campaignId
          ? {
              ...c,
              clicks: c.clicks + 1,
              leadsCaptured: c.leadsCaptured + 1,
              lastLeadAt: now,
            }
          : c
      ),
      marketingAssets: prev.marketingAssets.map((a) =>
        campaign && a.id === campaign.assetId
          ? {
              ...a,
              leadsAttributed: (a.leadsAttributed || 0) + 1,
              performance: {
                ...a.performance,
                enquiriesAttributed: (a.performance?.enquiriesAttributed || 0) + 1,
              },
            }
          : a
      ),
    }));

    pushToast({
      type: 'success',
      title: `Inbound Lead Captured: ${building.name}`,
      detail: `Auto-routed to ${assignedRep.name} (${locality}) with urgent 2h call task.`,
    });

    return { building, opportunity, assignedRep };
  };

  const recordDiscoveryRunLog: CrmContextValue['recordDiscoveryRunLog'] = (log) => {
    const entry: DiscoveryRunLog = {
      ...log,
      id: `dlog_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      runAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      discoveryHistory: [entry, ...(prev.discoveryHistory || [])].slice(0, 40),
    }));
  };

  const addDiscoveryPoolItems: CrmContextValue['addDiscoveryPoolItems'] = (candidates, meta) => {
    const now = new Date().toISOString();
    const currentPool = state.discoveryPool || [];
    const addedItems: DiscoveryPoolItem[] = [];
    let skippedCrmCount = 0;
    let skippedPoolCount = 0;
    let futureWatchCount = 0;

    const workingPool = [...currentPool];

    candidates.forEach((raw, idx) => {
      const cleanName = (raw.name || '').trim();
      if (!cleanName) return;

      const dup = matchDiscoveryDuplicate(
        {
          name: cleanName,
          locality: raw.locality,
          reraId: raw.reraId,
          placeId: raw.placeId,
          gpsCoords: raw.gpsCoords,
        },
        state.buildings,
        workingPool
      );

      if (dup.isDuplicate) {
        if (dup.matchType === 'crm') skippedCrmCount += 1;
        else skippedPoolCount += 1;
        return;
      }

      const estimatedFlats =
        typeof raw.estimatedFlats === 'number' && Number.isFinite(raw.estimatedFlats) && raw.estimatedFlats > 0
          ? Math.round(raw.estimatedFlats)
          : null;
      const buildingType = raw.buildingType || 'Standalone Apartment';
      const isUnderConstruction =
        !raw.skipFutureQuarantine &&
        (raw.readinessStatus === 'Under Construction' ||
          (raw.readinessStatus !== 'Occupied / Ready' &&
            isFutureConstruction(raw.completionYear, raw.notes)));

      const readinessStatus: 'Occupied / Ready' | 'Under Construction' = isUnderConstruction
        ? 'Under Construction'
        : 'Occupied / Ready';

      const scored = computeDiscoveryPriorityScore({
        name: cleanName,
        estimatedFlats,
        buildingType,
        source: raw.source,
        completionYear: raw.completionYear,
        readinessStatus,
        notes: raw.notes,
      });

      if (isUnderConstruction) {
        futureWatchCount += 1;
      }

      const item: DiscoveryPoolItem = {
        id: `pool_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
        name: cleanName,
        locality: raw.locality,
        address: raw.address?.trim() || `${raw.locality}, Tirupati`,
        estimatedFlats,
        completionYear: raw.completionYear,
        reraId: raw.reraId?.trim() || undefined,
        buildingType,
        source: raw.source,
        searchKeyword: raw.searchKeyword,
        gpsCoords: raw.gpsCoords,
        mapsUri: raw.mapsUri,
        sourceUrls: raw.sourceUrls,
        placeId: raw.placeId,
        gatePhone: raw.gatePhone?.trim() || undefined,
        watchmanName: raw.watchmanName?.trim() || undefined,
        readinessStatus,
        priorityTier: scored.tier,
        priorityScore: scored.score,
        priorityReason: scored.reason,
        status: isUnderConstruction ? 'Future Watch' : 'Unscouted',
        discoveredAt: now,
        notes: raw.notes?.trim() || undefined,
      };

      addedItems.push(item);
      workingPool.unshift(item);
    });

    const totalSkipped = skippedCrmCount + skippedPoolCount;
    const inferredSource = meta?.source || candidates[0]?.source || 'Web Directory Search';
    const inferredAreas =
      meta?.areasScanned && meta.areasScanned.length > 0
        ? meta.areasScanned
        : Array.from(new Set(candidates.map((c) => c.locality))).slice(0, 6);

    const runLogEntry: DiscoveryRunLog = {
      id: `dlog_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      source: inferredSource,
      areasScanned: inferredAreas.length > 0 ? inferredAreas : ['Tirupati'],
      addedCount: addedItems.length,
      futureWatchCount,
      dedupSkippedCount: totalSkipped,
      runAt: now,
      runBy: currentUser.name,
      notes:
        meta?.notes ||
        `Captured ${addedItems.length} new records (${totalSkipped} deduplicated).`,
    };

    setState((prev) => ({
      ...prev,
      discoveryPool:
        addedItems.length > 0
          ? [...addedItems, ...(prev.discoveryPool || [])]
          : prev.discoveryPool || [],
      discoveryHistory: [runLogEntry, ...(prev.discoveryHistory || [])].slice(0, 40),
    }));

    const detailParts: string[] = [];
    if (futureWatchCount > 0) {
      detailParts.push(`${futureWatchCount} under-construction parked in Future Watch`);
    }
    if (totalSkipped > 0) {
      detailParts.push(`Deduplicated ${skippedCrmCount} CRM · ${skippedPoolCount} Pool`);
    }

    pushToast({
      type: addedItems.length > 0 ? 'success' : 'info',
      title:
        addedItems.length > 0
          ? `Added ${addedItems.length} building${addedItems.length === 1 ? '' : 's'} to Discovery Pool`
          : 'No new unique buildings added',
      detail: detailParts.length > 0 ? detailParts.join(' · ') : undefined,
    });

    return {
      addedCount: addedItems.length,
      futureWatchCount,
      skippedCrmCount,
      skippedPoolCount,
      addedItems,
    };
  };

  const assignDiscoveryPoolItems: CrmContextValue['assignDiscoveryPoolItems'] = (
    ids,
    executiveId
  ) => {
    const idSet = new Set(ids);
    const rep = state.teamMembers.find((m) => m.id === executiveId);
    setState((prev) => ({
      ...prev,
      discoveryPool: (prev.discoveryPool || []).map((item) =>
        idSet.has(item.id) && item.status !== 'Promoted'
          ? {
              ...item,
              status: 'Assigned',
              assignedExecutiveId: executiveId,
            }
          : item
      ),
    }));
    pushToast({
      type: 'success',
      title: `Assigned ${ids.length} pool building${ids.length === 1 ? '' : 's'} to ${
        rep?.name.split(' ')[0] || 'rep'
      }`,
    });
  };

  const activateFutureWatchItem: CrmContextValue['activateFutureWatchItem'] = (id) => {
    setState((prev) => ({
      ...prev,
      discoveryPool: (prev.discoveryPool || []).map((item) => {
        if (item.id !== id) return item;
        const rescored = computeDiscoveryPriorityScore({
          name: item.name,
          estimatedFlats: item.estimatedFlats,
          buildingType: item.buildingType,
          source: item.source,
          completionYear: item.completionYear,
          readinessStatus: 'Occupied / Ready',
        });
        return {
          ...item,
          status: 'Unscouted',
          readinessStatus: 'Occupied / Ready',
          priorityTier: rescored.tier,
          priorityScore: rescored.score,
          priorityReason: rescored.reason,
          notes: [item.notes, 'Handover confirmed — moved from Future Watch to Active Pool']
            .filter(Boolean)
            .join(' · '),
        };
      }),
    }));
    pushToast({
      type: 'success',
      title: 'Moved to Active Scout Pool',
      detail: 'Building re-scored by flat count and unlocked for rep routes.',
    });
  };

  const skipDiscoveryPoolItem: CrmContextValue['skipDiscoveryPoolItem'] = (id, reason) => {
    setState((prev) => ({
      ...prev,
      discoveryPool: (prev.discoveryPool || []).map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'Skipped',
              notes: reason
                ? [item.notes, `Skipped: ${reason}`].filter(Boolean).join(' · ')
                : item.notes,
            }
          : item
      ),
    }));
    pushToast({ type: 'info', title: 'Removed from active scout pool' });
  };

  const promoteDiscoveryItemToBuilding: CrmContextValue['promoteDiscoveryItemToBuilding'] = (
    id,
    executiveId
  ) => {
    const pool = state.discoveryPool || [];
    const item = pool.find((p) => p.id === id);
    if (!item) return null;

    if (item.promotedBuildingId) {
      const existingBld = state.buildings.find((b) => b.id === item.promotedBuildingId);
      const existingOpp = existingBld
        ? getPrimaryOpportunity(state.opportunities, existingBld.id)
        : undefined;
      if (existingBld && existingOpp) {
        return { building: existingBld, opportunity: existingOpp };
      }
    }

    const now = new Date().toISOString();
    const targetExecId =
      executiveId ||
      item.assignedExecutiveId ||
      state.teamMembers.find(
        (m) =>
          m.active &&
          m.role === 'Field Executive' &&
          m.assignedLocalities.includes(item.locality)
      )?.id ||
      currentUserId;

    const flats = item.estimatedFlats && item.estimatedFlats > 0 ? item.estimatedFlats : 0;
    const buildingId = `bld_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const oppId = `opp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const isOutOfSegment = isOutOfSegmentFlats(flats);

    const flatCountSource: Building['flatCountSource'] =
      item.source === 'AP RERA Import'
        ? 'AP RERA'
        : item.source === 'Gate Photo Scan'
          ? 'Name Board'
          : 'Physical Visit';

    const building: Building = {
      id: buildingId,
      publicRef: generatePublicRef(),
      name: item.name,
      aliases: [],
      address: item.address || `${item.locality}, Tirupati`,
      locality: item.locality,
      zone: ZONE_BY_LOCALITY[item.locality] || 'Zone 1 · Tiruchanur Core',
      estimatedFlats: flats,
      flatCountConfidence:
        item.source === 'AP RERA Import'
          ? 'Verified'
          : flats > 0
            ? 'Medium'
            : 'Low',
      flatCountSource,
      buildingSegment: computeSegment(flats),
      buildingType: item.buildingType || 'Standalone Apartment',
      hasAssociation: true,
      currentTools: ['WhatsApp group'],
      prospectSource: item.source === 'Gate Photo Scan' ? 'Field Sweep' : 'Other',
      sourceCampaignOrReferral: item.reraId
        ? `${item.source} (${item.reraId})`
        : item.source,
      assignedExecutiveId: targetExecId,
      gpsCoords: item.gpsCoords,
      mapPinUrl: item.mapsUri,
      completionYear: item.completionYear,
      reraId: item.reraId,
      notes: [
        item.notes,
        `Pool Priority ${item.priorityTier} (${item.priorityScore}/100): ${item.priorityReason}`,
      ]
        .filter(Boolean)
        .join(' · '),
      createdAt: now,
      updatedAt: now,
      isDemoData: true,
    };

    let contactId: string | undefined;
    let newContact: Contact | undefined;
    let newBuildingContact: BuildingContact | undefined;

    if (item.gatePhone || item.watchmanName) {
      contactId = `cnt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      newContact = {
        id: contactId,
        fullName: item.watchmanName || `${item.name} Gate`,
        phone: item.gatePhone || '+91 00000 00000',
        preferredLanguage: 'Telugu',
        preferredChannel: 'Phone',
        notes: `Gate contact captured via ${item.source}`,
        createdAt: now,
      };
      newBuildingContact = {
        id: `bc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        buildingId,
        contactId,
        role: 'Watchman',
        isDecisionMaker: false,
        contactPurpose: 'General enquiry',
        consentStatus: 'Pending',
        consentMethod: 'Not yet asked',
        lastInteractionAt: now,
      };
    }

    const startSubStage: OpportunitySubStage =
      flats > 0 && item.gatePhone
        ? 'PROSP_BASIC_DETAILS_CAPTURED'
        : 'PROSP_BUILDING_IDENTIFIED';

    const opportunity: Opportunity = {
      id: oppId,
      buildingId,
      primaryContactId: contactId,
      scope: 'core_app',
      stage: 'PROSPECTING',
      subStage: startSubStage,
      stageEnteredAt: now,
      subStageEnteredAt: now,
      pausedSlaDurationMs: 0,
      qualificationTemperature: item.priorityTier === 'A' ? 'Warm' : undefined,
      checkpoints: buildDefaultCheckpoints(startSubStage, now, {
        activeDueDate: PROTOTYPE_TODAY,
      }),
      disposition: isOutOfSegment ? 'OUT_OF_SEGMENT' : 'OPEN',
      dispositionReason: isOutOfSegment
        ? flats < 10
          ? 'Below 10 flats (<10 out-of-segment threshold)'
          : 'Above 100 flats (>100 out-of-segment threshold)'
        : undefined,
      ownerId: targetExecId,
      leadSource: building.prospectSource,
      qualificationStatus: flats > 0 ? 'Partial' : 'Unqualified',
      committeeAccess: 'None',
      mainObjection: 'None logged yet',
      decisionTiming: 'Unknown',
      nextAction: 'Scout gate & capture committee contact',
      nextActionDate: PROTOTYPE_TODAY,
      createdAt: now,
      updatedAt: now,
      isAssisted: true,
    };

    const isPhysicalGateScan = item.source === 'Gate Photo Scan';
    const activity: Activity = {
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      buildingId,
      contactId,
      opportunityId: oppId,
      subStage: startSubStage,
      executiveId: targetExecId,
      type: isPhysicalGateScan ? 'Field visit' : 'Other',
      visitKind: isPhysicalGateScan ? 'New Lead' : undefined,
      timestamp: now,
      outcome: `Promoted from Discovery Pool (${item.source} · Tier ${item.priorityTier})`,
      notes: item.priorityReason,
      nextAction: opportunity.nextAction,
      nextActionDate: opportunity.nextActionDate,
    };

    const transition: StageTransition = {
      id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      opportunityId: oppId,
      buildingId,
      fromStage: null,
      toStage: 'PROSPECTING',
      fromSubStage: null,
      toSubStage: startSubStage,
      fromDisposition: null,
      toDisposition: opportunity.disposition,
      userId: currentUserId,
      timestamp: now,
      reason: `Promoted from Discovery Pool (${item.source})`,
      evidenceActivityId: activity.id,
      evidenceSummary: activity.outcome,
    };

    setState((prev) => ({
      ...prev,
      buildings: [building, ...prev.buildings],
      contacts: newContact ? [newContact, ...prev.contacts] : prev.contacts,
      buildingContacts: newBuildingContact
        ? [newBuildingContact, ...prev.buildingContacts]
        : prev.buildingContacts,
      opportunities: [opportunity, ...prev.opportunities],
      activities: [activity, ...prev.activities],
      stageTransitions: [transition, ...prev.stageTransitions],
      discoveryPool: (prev.discoveryPool || []).map((p) =>
        p.id === id
          ? {
              ...p,
              status: 'Promoted',
              assignedExecutiveId: targetExecId,
              promotedBuildingId: buildingId,
            }
          : p
      ),
    }));

    pushToast({
      type: 'success',
      title: `${building.name} promoted to CRM Prospecting`,
      detail: `Priority ${item.priorityTier} · Assigned to ${
        state.teamMembers.find((m) => m.id === targetExecId)?.name.split(' ')[0] || 'rep'
      }`,
    });

    return { building, opportunity };
  };

  const queueApprovalItem: CrmContextValue['queueApprovalItem'] = (input) => {
    const now = new Date().toISOString();
    const item: ApprovalItem = {
      ...input,
      id: `apq_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      status: 'Pending',
      createdAt: now,
    };
    setState((prev) => ({
      ...prev,
      approvalQueue: [item, ...(prev.approvalQueue || [])],
    }));
    pushToast({
      type: 'info',
      title: `Queued for Human Approval: ${item.title}`,
      detail: `Channel: ${item.channel}`,
    });
    return item;
  };

  const approveApprovalItem: CrmContextValue['approveApprovalItem'] = (id, note) => {
    const now = new Date().toISOString();
    const target = (state.approvalQueue || []).find((a) => a.id === id);
    if (!target) return;

    setState((prev) => {
      const nextQueue = (prev.approvalQueue || []).map((a) =>
        a.id === id
          ? {
              ...a,
              status: 'Approved' as const,
              decidedAt: now,
              decidedBy: currentUser.name,
              decisionNote: note?.trim() || 'Approved in Growth OS Approval Centre',
            }
          : a
      );

      let nextCampaigns = prev.adCampaigns || [];
      if (target.relatedCampaignId) {
        nextCampaigns = nextCampaigns.map((c) =>
          c.id === target.relatedCampaignId ? { ...c, status: 'Queued for Publish' } : c
        );
      }

      let nextPackages = prev.campaignPackages || [];
      if (target.itemType === 'CAMPAIGN_LAUNCH') {
        nextPackages = nextPackages.map((p) =>
          p.packageName === target.title ? { ...p, status: 'Approved' as const } : p
        );
      }

      let nextAssets = prev.marketingAssets;
      if (target.relatedAssetId) {
        nextAssets = nextAssets.map((a) =>
          a.id === target.relatedAssetId
            ? {
                ...a,
                status: 'Approved' as const,
                approvedBy: currentUser.name,
                updatedAt: now,
              }
            : a
        );
      }

      const addedActivities: Activity[] = [];
      if (
        (target.itemType === 'LEAD_FOLLOWUP' || target.itemType === 'WHATSAPP_BATCH') &&
        target.targetBuildingIds &&
        target.targetBuildingIds.length > 0
      ) {
        target.targetBuildingIds.forEach((bId, idx) => {
          const opp = getPrimaryOpportunity(prev.opportunities, bId);
          addedActivities.push({
            id: `act_apq_${Date.now()}_${idx}`,
            buildingId: bId,
            opportunityId: opp?.id,
            contactId: opp?.primaryContactId,
            executiveId: currentUserId,
            type: 'WhatsApp message',
            timestamp: now,
            outcome: `Approved Follow-Up Prepared (Ready to Copy / Send via ${target.channel}): ${target.title}`,
            notes: target.previewEn || target.summary,
          });
        });
      }

      return {
        ...prev,
        approvalQueue: nextQueue,
        adCampaigns: nextCampaigns,
        campaignPackages: nextPackages,
        marketingAssets: nextAssets,
        activities: [...addedActivities, ...prev.activities],
      };
    });

    pushToast({
      type: 'success',
      title: `Approved: ${target.title}`,
      detail:
        target.itemType === 'CAMPAIGN_LAUNCH'
          ? 'Queued cleanly for external channel sync (external ad API remains disconnected).'
          : 'Decision logged in Approval Centre.',
    });
  };

  const rejectApprovalItem: CrmContextValue['rejectApprovalItem'] = (id, note) => {
    const now = new Date().toISOString();
    const target = (state.approvalQueue || []).find((a) => a.id === id);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      approvalQueue: (prev.approvalQueue || []).map((a) =>
        a.id === id
          ? {
              ...a,
              status: 'Rejected' as const,
              decidedAt: now,
              decidedBy: currentUser.name,
              decisionNote: note?.trim() || 'Rejected in Approval Centre',
            }
          : a
      ),
    }));
    pushToast({ type: 'info', title: `Rejected: ${target.title}` });
  };

  const saveCampaignPackage: CrmContextValue['saveCampaignPackage'] = (pkg) => {
    const now = new Date().toISOString();
    const record: CampaignPackageRecord = {
      ...pkg,
      id: `cpkg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      status: pkg.status || 'Draft',
      createdAt: now,
    };
    setState((prev) => ({
      ...prev,
      campaignPackages: [record, ...(prev.campaignPackages || [])],
    }));
    pushToast({
      type: 'success',
      title: `Campaign Package saved: ${record.packageName}`,
    });
    return record;
  };

  const addCalendarEntry: CrmContextValue['addCalendarEntry'] = (entry) => {
    const item: MarketingCalendarEntry = {
      ...entry,
      id: `cal_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    };
    setState((prev) => ({
      ...prev,
      calendarEntries: [...(prev.calendarEntries || []), item].sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    }));
    pushToast({
      type: 'success',
      title: `Added to Campaign Calendar (${item.date})`,
      detail: item.title,
    });
    return item;
  };

  const updateCalendarEntryStatus: CrmContextValue['updateCalendarEntryStatus'] = (id, status) => {
    setState((prev) => ({
      ...prev,
      calendarEntries: (prev.calendarEntries || []).map((c) =>
        c.id === id ? { ...c, status } : c
      ),
    }));
    pushToast({ type: 'info', title: `Calendar slot marked ${status}` });
  };

  const importCampaignScheduleToCalendar: CrmContextValue['importCampaignScheduleToCalendar'] = (
    pkg
  ) => {
    const entries: MarketingCalendarEntry[] = (pkg.distributionSchedule || []).map((slot, idx) => ({
      id: `cal_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      date: addDaysToKolkataDate(PROTOTYPE_TODAY, idx + 1),
      timeSlot: idx % 2 === 0 ? '10:00 AM' : '05:30 PM',
      title: `${pkg.packageName} — ${slot.contentTitle}`,
      channel: slot.channel,
      localityFocus: pkg.localities.join(', ') || 'Tirupati',
      language: 'Telugu + English',
      status: 'Pending Approval',
      notes: `${slot.dayLabel}: ${slot.notes}`,
    }));

    if (entries.length === 0) return 0;
    setState((prev) => ({
      ...prev,
      calendarEntries: [...(prev.calendarEntries || []), ...entries].sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    }));
    pushToast({
      type: 'success',
      title: `Added ${entries.length} scheduled posts to Campaign Calendar`,
    });
    return entries.length;
  };

  const saveAiDailyBriefing: CrmContextValue['saveAiDailyBriefing'] = (briefing) => {
    setState((prev) => ({
      ...prev,
      aiDailyBriefing: briefing,
    }));
  };

  const addDiscoverVendor: CrmContextValue['addDiscoverVendor'] = (vendor) => {
    const now = new Date().toISOString();
    const record: DiscoverVendorLead = {
      ...vendor,
      id: `vnd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      discoverVendors: [record, ...(prev.discoverVendors || [])],
    }));
    pushToast({
      type: 'success',
      title: `Discover Partner added: ${record.businessName}`,
      detail: `${record.category} · ${record.clusterLocality}`,
    });
    return record;
  };

  const updateDiscoverVendorStage: CrmContextValue['updateDiscoverVendorStage'] = (id, stage) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      discoverVendors: (prev.discoverVendors || []).map((v) =>
        v.id === id ? { ...v, stage, updatedAt: now } : v
      ),
    }));
    pushToast({ type: 'success', title: `Discover partner moved to ${stage}` });
  };

  // ---------------------------------------------------------------------------
  // Field & Demo Operations Workflows
  // ---------------------------------------------------------------------------
  const getDefaultCoordinatorId = (members: TeamMember[]) => {
    const coordinator =
      members.find(
        (m) =>
          m.active &&
          (m.operationalRoles?.includes('Appointment Coordinator') || m.role === 'Founder')
      ) || members[0];
    return coordinator?.id || 'usr_vinay';
  };

  const buildCrmFromScoutSubmission = (
    submission: ScoutSubmission,
    prevState: CrmState,
    now: string
  ): {
    building: Building;
    opportunity: Opportunity;
    newContacts: Contact[];
    newBuildingContacts: BuildingContact[];
    activity: Activity;
    transition: StageTransition;
    coordinatorTask: Task;
  } => {
    const coordinatorId = submission.coordinatorId || getDefaultCoordinatorId(prevState.teamMembers);
    const flats = submission.estimatedFlats && submission.estimatedFlats > 0 ? Math.round(submission.estimatedFlats) : 0;
    const outOfSeg = isOutOfSegmentFlats(flats);
    const buildingId = `bld_sct_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const oppId = `opp_sct_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;

    const building: Building = {
      id: buildingId,
      publicRef: generatePublicRef(),
      name: submission.buildingName.trim() || `Unnamed Apartment (${submission.locality})`,
      aliases: [],
      address: submission.address.trim() || `${submission.locality}, Tirupati`,
      locality: submission.locality,
      zone: ZONE_BY_LOCALITY[submission.locality] || 'Zone 1 · Tiruchanur Core',
      estimatedFlats: flats,
      flatCountConfidence: flats > 0 ? 'Medium' : 'Low',
      flatCountSource: 'Physical Visit',
      buildingSegment: computeSegment(flats),
      buildingType: 'Standalone Apartment',
      hasAssociation: true,
      currentTools: ['WhatsApp group'],
      prospectSource: 'Field Sweep',
      sourceCampaignOrReferral: `Field Scout · ${submission.scoutName}`,
      assignedExecutiveId: coordinatorId,
      gpsCoords: submission.gpsCoords,
      notes: `Scouted by ${submission.scoutName}: ${submission.observations}`,
      createdAt: now,
      updatedAt: now,
      isDemoData: true,
    };

    const newContacts: Contact[] = [];
    const newBuildingContacts: BuildingContact[] = [];

    if (submission.committeeContactName?.trim() || submission.committeeContactPhone?.trim()) {
      const cid = `cnt_sct_c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      newContacts.push({
        id: cid,
        fullName: submission.committeeContactName?.trim() || 'Committee Contact',
        phone: submission.committeeContactPhone?.trim() || '+91 00000 00000',
        preferredLanguage: 'Telugu',
        preferredChannel: 'Phone',
        notes: `Captured during field scout of ${building.name}`,
        createdAt: now,
      });
      newBuildingContacts.push({
        id: `bc_sct_c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        buildingId,
        contactId: cid,
        role: submission.committeeContactRole || 'President',
        isDecisionMaker: true,
        contactPurpose: 'Committee coordination',
        consentStatus: 'Pending',
        consentMethod: 'Not yet asked',
        lastInteractionAt: now,
      });
    }

    if (submission.watchmanName?.trim() || submission.watchmanPhone?.trim()) {
      const wid = `cnt_sct_w_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      newContacts.push({
        id: wid,
        fullName: submission.watchmanName?.trim() || 'Gate Watchman',
        phone: submission.watchmanPhone?.trim() || '+91 00000 00000',
        preferredLanguage: 'Telugu',
        preferredChannel: 'In-person',
        notes: `Gate contact captured by ${submission.scoutName}`,
        createdAt: now,
      });
      newBuildingContacts.push({
        id: `bc_sct_w_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        buildingId,
        contactId: wid,
        role: 'Watchman',
        isDecisionMaker: false,
        contactPurpose: 'Sales follow-up',
        consentStatus: 'Pending',
        consentMethod: 'Not yet asked',
        lastInteractionAt: now,
      });
    }

    const primaryCid = newBuildingContacts[0]?.contactId;
    const subStage: OpportunitySubStage = newBuildingContacts.some((bc) => COMMITTEE_ROLES.has(bc.role))
      ? 'PROSP_COMMITTEE_CONTACT_IDENTIFIED'
      : 'PROSP_BASIC_DETAILS_CAPTURED';

    const opportunity: Opportunity = {
      id: oppId,
      buildingId,
      primaryContactId: primaryCid,
      scope: 'core_app',
      stage: 'PROSPECTING',
      subStage,
      stageEnteredAt: now,
      subStageEnteredAt: now,
      pausedSlaDurationMs: 0,
      checkpoints: buildDefaultCheckpoints(subStage, now, { activeDueDate: PROTOTYPE_TODAY }),
      disposition: outOfSeg ? 'OUT_OF_SEGMENT' : 'OPEN',
      dispositionReason: outOfSeg
        ? flats < 10
          ? 'Below 10 flats (<10 out-of-segment threshold)'
          : 'Above 100 flats (>100 out-of-segment threshold)'
        : undefined,
      ownerId: coordinatorId,
      leadSource: 'Field Sweep',
      qualificationStatus: submission.qualificationStatus,
      committeeAccess: newBuildingContacts.some((bc) => bc.isDecisionMaker)
        ? 'Direct Decision-Maker'
        : newBuildingContacts.length > 0
          ? 'Indirect'
          : 'None',
      mainObjection: 'Awaiting coordinator discovery call',
      decisionTiming: 'Unknown',
      nextAction: 'Coordinator call to President / Committee & book demo',
      nextActionDate: PROTOTYPE_TODAY,
      createdAt: now,
      updatedAt: now,
      isAssisted: true,
    };

    const activity: Activity = {
      id: `act_sct_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      buildingId,
      contactId: primaryCid,
      opportunityId: oppId,
      subStage,
      executiveId: submission.scoutId,
      type: 'Field visit',
      visitKind: 'New Lead',
      timestamp: now,
      outcome: `Field Scout captured ${building.name} (${flats > 0 ? `${flats} flats` : 'flats unknown'}, ${building.locality})`,
      notes: submission.observations,
      nextAction: 'Coordinator outreach to schedule product demo',
      nextActionDate: PROTOTYPE_TODAY,
    };

    const transition: StageTransition = {
      id: `tr_sct_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      opportunityId: oppId,
      buildingId,
      fromStage: null,
      toStage: 'PROSPECTING',
      fromSubStage: null,
      toSubStage: subStage,
      fromDisposition: null,
      toDisposition: opportunity.disposition,
      userId: submission.scoutId,
      timestamp: now,
      reason: 'Field scout capture verified',
      evidenceActivityId: activity.id,
      evidenceSummary: activity.outcome,
    };

    const coordinatorTask: Task = {
      id: `tsk_coord_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      buildingId,
      opportunityId: oppId,
      contactId: primaryCid,
      title: `Call President & book demo — ${building.name}`,
      type: 'Follow-up',
      dueDate: `${PROTOTYPE_TODAY}T17:00:00`,
      assignedOwnerId: coordinatorId,
      priority: 'High',
      context: `Scouted by ${submission.scoutName}. ${submission.observations}`,
      expectedOutcome: 'Explain Ivakus & schedule Physical/Remote demo with Sales Executive',
      status: 'Open',
    };

    return {
      building,
      opportunity,
      newContacts,
      newBuildingContacts,
      activity,
      transition,
      coordinatorTask,
    };
  };

  const submitScoutBuilding: CrmContextValue['submitScoutBuilding'] = (input) => {
    const now = new Date().toISOString();
    const resolvedName = input.buildingName?.trim() || `Unnamed Apartment (${input.locality})`;
    const flags = checkScoutDuplicates({
      buildingName: resolvedName,
      locality: input.locality,
      gpsCoords: input.gpsCoords,
      phones: [input.watchmanPhone || '', input.committeeContactPhone || ''],
      buildings: state.buildings,
      discoveryPool: state.discoveryPool || [],
      contacts: state.contacts,
      buildingContacts: state.buildingContacts,
    });

    const hasCommittee = Boolean(input.committeeContactPhone?.trim() && input.committeeContactName?.trim());
    const hasFlats = Boolean(input.estimatedFlats && input.estimatedFlats > 0);
    const qualStatus: ScoutSubmission['qualificationStatus'] =
      hasFlats && (hasCommittee || Boolean(input.watchmanPhone?.trim()))
        ? 'Qualified'
        : hasFlats || input.watchmanPhone?.trim() || input.committeeContactPhone?.trim()
          ? 'Partial'
          : 'Unqualified';

    const coordinatorId = getDefaultCoordinatorId(state.teamMembers);
    const baseSubmission: ScoutSubmission = {
      id: `sct_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      scoutId: currentUserId,
      scoutName: currentUser.name,
      submittedAt: now,
      buildingName: resolvedName,
      estimatedFlats: input.estimatedFlats && input.estimatedFlats > 0 ? Math.round(input.estimatedFlats) : null,
      locality: input.locality,
      address: input.address.trim() || `${input.locality}, Tirupati`,
      gpsCoords: input.gpsCoords,
      photoDataUrl: input.photoDataUrl,
      watchmanName: input.watchmanName?.trim() || undefined,
      watchmanPhone: input.watchmanPhone?.trim() || undefined,
      committeeContactName: input.committeeContactName?.trim() || undefined,
      committeeContactPhone: input.committeeContactPhone?.trim() || undefined,
      committeeContactRole: input.committeeContactRole || 'President',
      observations: input.observations.trim() || 'Field scout observation captured.',
      verificationStatus: flags.length > 0 ? 'Duplicate Flagged' : 'Valid Prospect',
      qualificationStatus: qualStatus,
      duplicateFlags: flags,
      coordinatorId,
      coordinatorCallCount: 0,
      coordinatorPresidentContacted: false,
      coordinatorWhatsappSent: false,
      coordinatorInterestedInDemo: 'Pending',
    };

    if (flags.length > 0) {
      setState((prev) => ({
        ...prev,
        scoutSubmissions: [baseSubmission, ...(prev.scoutSubmissions || [])],
      }));
      pushToast({
        type: 'info',
        title: `Possible duplicate flagged (${flags.length})`,
        detail: `${resolvedName} saved in Scout Log for Coordinator verification without overwriting existing CRM records.`,
      });
      return baseSubmission;
    }

    let finalSubmission = baseSubmission;
    setState((prev) => {
      const crmRecords = buildCrmFromScoutSubmission(baseSubmission, prev, now);
      finalSubmission = {
        ...baseSubmission,
        linkedBuildingId: crmRecords.building.id,
        linkedOpportunityId: crmRecords.opportunity.id,
      };
      return {
        ...prev,
        buildings: [crmRecords.building, ...prev.buildings],
        contacts: [...crmRecords.newContacts, ...prev.contacts],
        buildingContacts: [...crmRecords.newBuildingContacts, ...prev.buildingContacts],
        opportunities: [crmRecords.opportunity, ...prev.opportunities],
        activities: [crmRecords.activity, ...prev.activities],
        stageTransitions: [crmRecords.transition, ...prev.stageTransitions],
        tasks: [crmRecords.coordinatorTask, ...prev.tasks],
        scoutSubmissions: [finalSubmission, ...(prev.scoutSubmissions || [])],
      };
    });

    pushToast({
      type: 'success',
      title: `Prospect submitted: ${resolvedName}`,
      detail: 'Added to CRM & queued for Appointment Coordinator call.',
    });
    return finalSubmission;
  };

  const verifyScoutSubmissionAsNew: CrmContextValue['verifyScoutSubmissionAsNew'] = (submissionId) => {
    const existing = (state.scoutSubmissions || []).find((s) => s.id === submissionId);
    if (!existing) return null;
    if (existing.linkedBuildingId) {
      const b = state.buildings.find((x) => x.id === existing.linkedBuildingId);
      const o = state.opportunities.find((x) => x.id === existing.linkedOpportunityId);
      if (b && o) return { building: b, opportunity: o };
    }
    const now = new Date().toISOString();
    const crmRecords = buildCrmFromScoutSubmission(existing, state, now);
    setState((prev) => ({
      ...prev,
      buildings: [crmRecords.building, ...prev.buildings],
      contacts: [...crmRecords.newContacts, ...prev.contacts],
      buildingContacts: [...crmRecords.newBuildingContacts, ...prev.buildingContacts],
      opportunities: [crmRecords.opportunity, ...prev.opportunities],
      activities: [crmRecords.activity, ...prev.activities],
      stageTransitions: [crmRecords.transition, ...prev.stageTransitions],
      tasks: [crmRecords.coordinatorTask, ...prev.tasks],
      scoutSubmissions: (prev.scoutSubmissions || []).map((s) =>
        s.id === submissionId
          ? {
              ...s,
              verificationStatus: 'Verified & Linked',
              linkedBuildingId: crmRecords.building.id,
              linkedOpportunityId: crmRecords.opportunity.id,
            }
          : s
      ),
    }));
    pushToast({
      type: 'success',
      title: `Verified as new CRM building: ${crmRecords.building.name}`,
      detail: 'Original scout record preserved and linked.',
    });
    return { building: crmRecords.building, opportunity: crmRecords.opportunity };
  };

  const mergeScoutSubmissionIntoExisting: CrmContextValue['mergeScoutSubmissionIntoExisting'] = (
    submissionId,
    targetBuildingId
  ) => {
    const submission = (state.scoutSubmissions || []).find((s) => s.id === submissionId);
    const targetBld = state.buildings.find((b) => b.id === targetBuildingId);
    if (!submission || !targetBld) return;

    const now = new Date().toISOString();
    const targetOpp = getPrimaryOpportunity(state.opportunities, targetBld.id);

    setState((prev) => {
      const addedContacts: Contact[] = [];
      const addedLinks: BuildingContact[] = [];

      const maybeAttachPhone = (nameStr?: string, phoneStr?: string, role: ContactRole = 'President', isDm = true) => {
        if (!phoneStr?.trim()) return;
        const digits = phoneStr.replace(/\D/g, '').slice(-10);
        const already = prev.contacts.some((c) => c.phone.replace(/\D/g, '').slice(-10) === digits);
        if (already) return;
        const cid = `cnt_mrg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        addedContacts.push({
          id: cid,
          fullName: nameStr?.trim() || `${role} (${targetBld.name})`,
          phone: phoneStr.trim(),
          preferredLanguage: 'Telugu',
          preferredChannel: 'Phone',
          notes: `Merged from scout submission (${submission.scoutName})`,
          createdAt: now,
        });
        addedLinks.push({
          id: `bc_mrg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          buildingId: targetBld.id,
          contactId: cid,
          role,
          isDecisionMaker: isDm,
          contactPurpose: isDm ? 'Committee coordination' : 'Sales follow-up',
          consentStatus: 'Pending',
          consentMethod: 'Not yet asked',
          lastInteractionAt: now,
        });
      };

      maybeAttachPhone(
        submission.committeeContactName,
        submission.committeeContactPhone,
        submission.committeeContactRole || 'President',
        true
      );
      maybeAttachPhone(submission.watchmanName, submission.watchmanPhone, 'Watchman', false);

      const act: Activity = {
        id: `act_sct_mrg_${Date.now()}`,
        buildingId: targetBld.id,
        opportunityId: targetOpp?.id,
        executiveId: currentUserId,
        type: 'Field visit',
        visitKind: 'Follow-up',
        timestamp: now,
        outcome: `Merged duplicate scout capture from ${submission.scoutName}`,
        notes: submission.observations,
      };

      return {
        ...prev,
        contacts: [...addedContacts, ...prev.contacts],
        buildingContacts: [...addedLinks, ...prev.buildingContacts],
        activities: [act, ...prev.activities],
        scoutSubmissions: (prev.scoutSubmissions || []).map((s) =>
          s.id === submissionId
            ? {
                ...s,
                verificationStatus: 'Merged',
                linkedBuildingId: targetBld.id,
                linkedOpportunityId: targetOpp?.id,
                coordinatorRemarks: `${s.coordinatorRemarks ? `${s.coordinatorRemarks} · ` : ''}Merged into ${targetBld.name}`,
              }
            : s
        ),
      };
    });

    pushToast({
      type: 'success',
      title: `Merged scout notes into ${targetBld.name}`,
      detail: 'Original scout submission preserved for audit.',
    });
  };

  const recordCoordinatorOutreach: CrmContextValue['recordCoordinatorOutreach'] = (
    submissionId,
    input
  ) => {
    const submission = (state.scoutSubmissions || []).find((s) => s.id === submissionId);
    if (!submission) return;
    const now = new Date().toISOString();

    setState((prev) => {
      const nextSubmissions = (prev.scoutSubmissions || []).map((s) => {
        if (s.id !== submissionId) return s;
        return {
          ...s,
          coordinatorId: currentUserId,
          coordinatorCallCount: (s.coordinatorCallCount || 0) + (input.logCallAttempt ? 1 : 0),
          lastCoordinatorCallAt: input.logCallAttempt ? now : s.lastCoordinatorCallAt,
          coordinatorPresidentContacted:
            input.presidentContacted ?? s.coordinatorPresidentContacted,
          coordinatorWhatsappSent: input.whatsappSent ?? s.coordinatorWhatsappSent,
          coordinatorInterestedInDemo:
            input.interestedInDemo ?? s.coordinatorInterestedInDemo,
          coordinatorRemarks:
            input.remarks !== undefined ? input.remarks : s.coordinatorRemarks,
        };
      });

      const extraActivities: Activity[] = [];
      if (submission.linkedBuildingId && (input.logCallAttempt || input.remarks || input.whatsappSent)) {
        extraActivities.push({
          id: `act_coord_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          buildingId: submission.linkedBuildingId,
          opportunityId: submission.linkedOpportunityId,
          executiveId: currentUserId,
          type: input.whatsappSent && !input.logCallAttempt ? 'WhatsApp message' : 'Call',
          isTwoWayResponse: Boolean(input.presidentContacted || input.interestedInDemo === 'Interested'),
          timestamp: now,
          outcome:
            input.callOutcome ||
            (input.interestedInDemo === 'Interested'
              ? 'President/Committee interested in Ivakus demo'
              : input.presidentContacted
                ? 'Spoke with President/Committee'
                : 'Coordinator outreach attempt logged'),
          notes: input.remarks || submission.coordinatorRemarks || 'Appointment coordination call.',
        });
      }

      const nextOpps = prev.opportunities.map((o) => {
        if (o.id !== submission.linkedOpportunityId) return o;
        if (input.interestedInDemo === 'Interested' && o.stage === 'PROSPECTING') {
          return {
            ...o,
            stage: 'COMMITTEE_ENGAGEMENT' as OpportunityStage,
            subStage: 'CE_DEMO_OFFERED' as OpportunitySubStage,
            stageEnteredAt: now,
            subStageEnteredAt: now,
            nextAction: 'Assign Sales Executive & book demo slot',
            updatedAt: now,
          };
        }
        return {
          ...o,
          nextAction: input.remarks ? `Coordinator: ${input.remarks.slice(0, 65)}` : o.nextAction,
          updatedAt: now,
        };
      });

      return {
        ...prev,
        scoutSubmissions: nextSubmissions,
        activities: [...extraActivities, ...prev.activities],
        opportunities: nextOpps,
      };
    });

    pushToast({
      type: 'success',
      title: 'Coordinator outreach saved',
      detail: submission.buildingName,
    });
  };

  const bookFieldDemoAppointment: CrmContextValue['bookFieldDemoAppointment'] = (input) => {
    const executive = state.teamMembers.find((m) => m.id === input.runById);
    if (!executive) {
      return { ok: false, error: 'Selected Sales Executive not found.' };
    }

    const slotCheck = checkExecutiveSlotAvailability({
      executive,
      dateStr: input.dateStr,
      timeSlot: input.timeSlot,
      demos: state.demos,
    });
    if (!slotCheck.available) {
      pushToast({
        type: 'error',
        title: 'Slot conflict / unavailable',
        detail: slotCheck.reason,
      });
      return { ok: false, error: slotCheck.reason || 'Executive unavailable for this slot.' };
    }

    const building = state.buildings.find((b) => b.id === input.buildingId);
    const linkedOpp =
      (input.opportunityId
        ? state.opportunities.find((o) => o.id === input.opportunityId)
        : undefined) || getPrimaryOpportunity(state.opportunities, input.buildingId);

    if (!building || !linkedOpp) {
      return { ok: false, error: 'Building or CRM opportunity not found.' };
    }

    const now = new Date().toISOString();
    const scheduledAt = `${input.dateStr}T${input.timeSlot}:00+05:30`;
    const reminderCfg = state.demoReminderConfig || {
      defaultReminderMinutes: 120 as const,
      autoQueueConfirmationOnBooking: true,
      autoQueueReminderBeforeDemo: true,
    };

    const demo: DemoAppointment = {
      id: `dem_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      buildingId: building.id,
      opportunityId: linkedOpp.id,
      scheduledAt,
      location:
        input.location.trim() ||
        (input.demoType === 'Remote'
          ? 'Google Meet / WhatsApp Video Demo'
          : `${building.name} Lobby / Association Room, ${building.locality}`),
      status: 'Scheduled',
      demoType: input.demoType,
      confirmationStatus: 'Confirmed',
      contactName: input.contactName?.trim() || undefined,
      contactPhone: input.contactPhone?.trim() || undefined,
      coordinatorId: currentUserId,
      attendeeRoles: input.attendeeRoles.length > 0 ? input.attendeeRoles : ['President'],
      featuresShown: ['Money Ledger', 'Notices'],
      objectionsRaised: [],
      decisionTimeline: 'TBD',
      nextStep: input.notes?.trim() || `Conduct ${input.demoType.toLowerCase()} demo & capture decision`,
      runById: executive.id,
      reminderMinutesBefore: reminderCfg.defaultReminderMinutes,
      confirmationMessageQueued: reminderCfg.autoQueueConfirmationOnBooking,
      reminderQueued: reminderCfg.autoQueueReminderBeforeDemo,
      updatedAt: now,
    };

    const newApprovals: ApprovalItem[] = [];
    const dateFriendly = `${input.dateStr} at ${input.timeSlot}`;
    const contactGreeting = input.contactName?.trim() ? ` ${input.contactName.trim()}` : '';

    if (reminderCfg.autoQueueConfirmationOnBooking) {
      newApprovals.push({
        id: `apr_demo_conf_${demo.id}`,
        itemType: 'WHATSAPP_BATCH',
        title: `Demo Confirmation · ${building.name} (${input.demoType})`,
        summary: `Prepare WhatsApp confirmation to${contactGreeting || ' Committee'} for ${dateFriendly} with ${executive.name}. Review & approve before sending (WhatsApp Cloud pending setup).`,
        channel: 'WhatsApp Business Cloud',
        proposedBy: `${currentUser.name} (Coordinator)`,
        status: 'Pending',
        impactSummary: `${building.name} · ${input.demoType} Demo · ${dateFriendly}`,
        previewEn: `Namaste${contactGreeting}! Your Ivakus ${input.demoType.toLowerCase()} walkthrough for ${building.name} (${building.estimatedFlats} flats) is scheduled on ${dateFriendly} with ${executive.name} (${executive.phone}). Ivakus core apartment app is free forever. Reply to reschedule.`,
        previewTe: `నమస్కారం${contactGreeting}! ${building.name} (${building.estimatedFlats} ఫ్లాట్లు) కోసం మీ Ivakus ${input.demoType === 'Remote' ? 'ఆన్‌లైన్' : 'ప్రత్యక్ష'} డెమో ${dateFriendly} న ${executive.name} (${executive.phone}) గారితో నిర్ణయించబడింది. మార్పులు ఉంటే తెలియజేయండి.`,
        targetLocalities: [building.locality],
        targetBuildingIds: [building.id],
        createdAt: now,
      });
    }

    if (reminderCfg.autoQueueReminderBeforeDemo) {
      const remLabel =
        reminderCfg.defaultReminderMinutes >= 1440
          ? '24 hours'
          : reminderCfg.defaultReminderMinutes >= 120
            ? `${reminderCfg.defaultReminderMinutes / 60} hours`
            : `${reminderCfg.defaultReminderMinutes} mins`;
      newApprovals.push({
        id: `apr_demo_rem_${demo.id}`,
        itemType: 'LEAD_FOLLOWUP',
        title: `Pre-Demo Reminder (${remLabel} before) · ${building.name}`,
        summary: `Scheduled reminder draft ${remLabel} prior to ${dateFriendly} demo.`,
        channel: 'WhatsApp Business Cloud',
        proposedBy: 'Ivakus Demo Scheduler (Rule RUL-08)',
        status: 'Pending',
        impactSummary: `Nudge ${building.name} ${remLabel} before ${input.timeSlot} slot`,
        previewEn: `Reminder: ${executive.name} from Ivakus will connect for ${building.name}'s ${input.demoType.toLowerCase()} demo in ${remLabel} (${input.timeSlot}).`,
        previewTe: `గుర్తుచేయుట: ${building.name} డెమో కోసం Ivakus నుండి ${executive.name} గారు ${remLabel} లో (${input.timeSlot}) కలుస్తారు.`,
        targetLocalities: [building.locality],
        targetBuildingIds: [building.id],
        createdAt: now,
      });
    }

    setState((prev) => {
      const execTask: Task = {
        id: `tsk_demo_${demo.id}`,
        buildingId: building.id,
        opportunityId: linkedOpp.id,
        title: `${input.demoType} Demo at ${building.name}`,
        type: 'Demo',
        dueDate: `${input.dateStr}T${input.timeSlot}:00`,
        assignedOwnerId: executive.id,
        priority: 'High',
        context: `Booked by Coordinator (${currentUser.name}). Contact: ${input.contactName || 'Committee'} (${input.contactPhone || 'see CRM'}). ${demo.location}`,
        expectedOutcome: 'Conduct demo & record outcome in Sales Exec Workspace',
        status: 'Open',
      };

      const act: Activity = {
        id: `act_demo_${demo.id}`,
        buildingId: building.id,
        opportunityId: linkedOpp.id,
        subStage: 'CE_DEMO_SCHEDULED',
        executiveId: currentUserId,
        type: 'Demo scheduled',
        isTwoWayResponse: true,
        timestamp: now,
        outcome: `${input.demoType} Demo booked for ${dateFriendly} (${executive.name})`,
        notes: `${demo.location}${input.notes ? ` · ${input.notes}` : ''}`,
        nextAction: `Complete ${input.demoType} demo on ${input.dateStr}`,
        nextActionDate: input.dateStr,
      };

      const updatedOpps = prev.opportunities.map((o) => {
        if (o.id !== linkedOpp.id) return o;
        const nextCheckpoints = (o.checkpoints || []).map((cp) => {
          if (cp.subStage === 'CE_DEMO_SCHEDULED' || cp.subStage === 'CE_DEMO_OFFERED') {
            return { ...cp, status: 'completed' as const, completedAt: now, updatedById: currentUserId };
          }
          return cp;
        });
        const nextStage: OpportunityStage =
          o.stage === 'PROSPECTING' ? 'COMMITTEE_ENGAGEMENT' : o.stage;
        const nextSubStage: OpportunitySubStage =
          nextStage === 'COMMITTEE_ENGAGEMENT' ? 'CE_DEMO_SCHEDULED' : o.subStage;
        return {
          ...o,
          stage: nextStage,
          subStage: nextSubStage,
          stageEnteredAt: nextStage !== o.stage ? now : o.stageEnteredAt,
          subStageEnteredAt: nextSubStage !== o.subStage ? now : o.subStageEnteredAt,
          ownerId: executive.id,
          stageFields: {
            ...(o.stageFields || {}),
            demoStatus: 'Scheduled' as const,
            twoWayConversationConfirmed: true,
          },
          checkpoints: nextCheckpoints,
          nextAction: `${input.demoType} demo with ${executive.name} on ${dateFriendly}`,
          nextActionDate: input.dateStr,
          updatedAt: now,
        };
      });

      const updatedSubmissions = input.submissionId
        ? (prev.scoutSubmissions || []).map((s) =>
            s.id === input.submissionId
              ? {
                  ...s,
                  coordinatorPresidentContacted: true,
                  coordinatorInterestedInDemo: 'Interested' as const,
                  coordinatorRemarks:
                    s.coordinatorRemarks || `Booked ${input.demoType} demo (${dateFriendly}) with ${executive.name}.`,
                }
              : s
          )
        : prev.scoutSubmissions || [];

      return {
        ...prev,
        demos: [demo, ...prev.demos],
        tasks: [execTask, ...prev.tasks],
        activities: [act, ...prev.activities],
        opportunities: updatedOpps,
        scoutSubmissions: updatedSubmissions,
        approvalQueue: [...newApprovals, ...(prev.approvalQueue || [])],
      };
    });

    pushToast({
      type: 'success',
      title: `${input.demoType} demo booked for ${building.name}`,
      detail: `${executive.name} · ${dateFriendly}${newApprovals.length > 0 ? ' · WhatsApp confirmation queued in Approval Centre' : ''}`,
    });

    return { ok: true, demo };
  };

  const rescheduleOrUpdateDemo: CrmContextValue['rescheduleOrUpdateDemo'] = (demoId, patch) => {
    const existing = state.demos.find((d) => d.id === demoId);
    if (!existing) return { ok: false, error: 'Demo appointment not found.' };

    const nextDate = patch.dateStr || existing.scheduledAt.slice(0, 10);
    const nextSlot = patch.timeSlot || existing.scheduledAt.slice(11, 16);
    const nextExecId = patch.runById || existing.runById;
    const isCancelled = patch.status === 'Cancelled';

    if (!isCancelled && (patch.dateStr || patch.timeSlot || patch.runById)) {
      const exec = state.teamMembers.find((m) => m.id === nextExecId);
      if (!exec) return { ok: false, error: 'Sales Executive not found.' };
      const check = checkExecutiveSlotAvailability({
        executive: exec,
        dateStr: nextDate,
        timeSlot: nextSlot,
        demos: state.demos,
        excludeDemoId: demoId,
      });
      if (!check.available) {
        pushToast({ type: 'error', title: 'Reschedule conflict', detail: check.reason });
        return { ok: false, error: check.reason };
      }
    }

    const now = new Date().toISOString();
    const nextScheduledAt = `${nextDate}T${nextSlot}:00+05:30`;
    const isTimeChanged = nextScheduledAt !== existing.scheduledAt || nextExecId !== existing.runById;
    const building = state.buildings.find((b) => b.id === existing.buildingId);

    setState((prev) => {
      const updatedDemos = prev.demos.map((d) =>
        d.id === demoId
          ? {
              ...d,
              scheduledAt: nextScheduledAt,
              runById: nextExecId,
              demoType: patch.demoType ?? d.demoType,
              location: patch.location ?? d.location,
              status:
                patch.status ??
                (isTimeChanged && d.status === 'Scheduled' ? ('Rescheduled' as const) : d.status),
              confirmationStatus: patch.confirmationStatus ?? d.confirmationStatus,
              contactName: patch.contactName ?? d.contactName,
              contactPhone: patch.contactPhone ?? d.contactPhone,
              rescheduledFrom: isTimeChanged ? existing.scheduledAt : d.rescheduledFrom,
              updatedAt: now,
            }
          : d
      );

      const act: Activity = {
        id: `act_dem_upd_${Date.now()}`,
        buildingId: existing.buildingId,
        opportunityId: existing.opportunityId,
        executiveId: currentUserId,
        type: 'Demo scheduled',
        timestamp: now,
        outcome: isCancelled
          ? `Demo cancelled (${patch.reason || 'Coordinator updated'})`
          : isTimeChanged
            ? `Demo rescheduled to ${nextDate} ${nextSlot}`
            : `Demo confirmation updated: ${patch.confirmationStatus || patch.status || 'Updated'}`,
        notes: patch.reason || `Location: ${patch.location || existing.location}`,
      };

      const queuedReschedule: ApprovalItem[] =
        isTimeChanged && !isCancelled && building
          ? [
              {
                id: `apr_resched_${Date.now()}`,
                itemType: 'WHATSAPP_BATCH',
                title: `Rescheduled Demo Notice · ${building.name}`,
                summary: `Updated demo timing to ${nextDate} at ${nextSlot}. Approve before sending externally.`,
                channel: 'WhatsApp Business Cloud',
                proposedBy: currentUser.name,
                status: 'Pending',
                impactSummary: `${building.name} · New slot ${nextDate} ${nextSlot}`,
                previewEn: `Namaste! Your Ivakus demo for ${building.name} has been updated to ${nextDate} at ${nextSlot}.`,
                previewTe: `నమస్కారం! ${building.name} కోసం మీ Ivakus డెమో సమయం ${nextDate}న ${nextSlot}కు మార్చబడింది.`,
                targetBuildingIds: [building.id],
                createdAt: now,
              },
            ]
          : [];

      return {
        ...prev,
        demos: updatedDemos,
        activities: [act, ...prev.activities],
        approvalQueue: [...queuedReschedule, ...(prev.approvalQueue || [])],
      };
    });

    pushToast({
      type: 'success',
      title: isCancelled ? 'Demo cancelled' : isTimeChanged ? 'Demo rescheduled' : 'Demo appointment updated',
    });
    return { ok: true };
  };

  const recordFieldDemoOutcome: CrmContextValue['recordFieldDemoOutcome'] = (demoId, input) => {
    const demo = state.demos.find((d) => d.id === demoId);
    if (!demo) return;
    const now = new Date().toISOString();

    const statusMap: Record<DemoOutcomeLabel, DemoAppointment['status']> = {
      'Demo completed': 'Completed',
      'Interested': 'Completed',
      'Committee discussion required': 'Completed',
      'Not interested': 'Completed',
      'Customer unavailable': 'Rescheduled',
      'No-show': 'No-show',
      'Rescheduled': 'Rescheduled',
    };

    const mappedStatus = statusMap[input.outcomeLabel];
    const isCompleted = mappedStatus === 'Completed';
    const nextDate =
      input.followUpDate ||
      (isCompleted ? addDaysToKolkataDate(PROTOTYPE_TODAY, 2) : addWorkingDaysKolkata(PROTOTYPE_TODAY, 1));

    setState((prev) => {
      const building = prev.buildings.find((b) => b.id === demo.buildingId);
      const updatedDemos = prev.demos.map((d) =>
        d.id === demoId
          ? {
              ...d,
              status: mappedStatus,
              outcomeLabel: input.outcomeLabel,
              outcomeNotes: input.remarks?.trim() || undefined,
              attendeeRoles: input.attendeeRoles.length > 0 ? input.attendeeRoles : d.attendeeRoles,
              featuresShown: input.featuresShown,
              objectionsRaised: input.objectionsRaised,
              decisionTimeline: input.decisionTimeline,
              nextStep: input.nextStep,
              updatedAt: now,
            }
          : d
      );

      const act: Activity = {
        id: `act_dem_out_${Date.now()}`,
        buildingId: demo.buildingId,
        opportunityId: demo.opportunityId,
        subStage: isCompleted ? 'CE_DEMO_COMPLETED' : 'CE_DEMO_SCHEDULED',
        isTwoWayResponse: isCompleted,
        executiveId: currentUserId,
        type: isCompleted ? 'Demo completed' : 'Follow-up',
        timestamp: now,
        outcome: `${input.outcomeLabel} (${demo.demoType || 'Physical'} Demo)`,
        notes: [
          input.remarks?.trim(),
          input.featuresShown.length ? `Features: ${input.featuresShown.join(', ')}` : '',
          input.objectionsRaised.length ? `Objections: ${input.objectionsRaised.join(', ')}` : '',
          `Next: ${input.nextStep}`,
        ]
          .filter(Boolean)
          .join(' · '),
        nextAction: input.nextStep,
        nextActionDate: nextDate,
      };

      const nextTask: Task = {
        id: `tsk_dem_out_${Date.now()}`,
        buildingId: demo.buildingId,
        opportunityId: demo.opportunityId,
        title: `${input.nextStep} — ${building?.name || 'Building'}`,
        type:
          input.outcomeLabel === 'Committee discussion required'
            ? 'Committee Decision'
            : 'Follow-up',
        dueDate: `${nextDate}T11:00:00`,
        assignedOwnerId:
          input.outcomeLabel === 'Customer unavailable' ||
          input.outcomeLabel === 'No-show' ||
          input.outcomeLabel === 'Rescheduled'
            ? demo.coordinatorId || demo.runById
            : demo.runById,
        priority: input.outcomeLabel === 'Not interested' ? 'Low' : 'High',
        context: `Outcome: ${input.outcomeLabel}. ${input.remarks || ''}`,
        expectedOutcome: input.nextStep,
        status: 'Open',
      };

      const updatedOpps = prev.opportunities.map((o) => {
        if (o.id !== demo.opportunityId) return o;
        let nextStage = o.stage;
        let nextSubStage = o.subStage;
        let nextDisp = o.disposition;
        let nextDispReason = o.dispositionReason;
        let checkpoints = o.checkpoints || [];

        if (isCompleted) {
          checkpoints = checkpoints.map((cp) =>
            cp.subStage === 'CE_DEMO_SCHEDULED' || cp.subStage === 'CE_DEMO_COMPLETED'
              ? { ...cp, status: 'completed' as const, completedAt: now, updatedById: currentUserId }
              : cp
          );
          if (input.outcomeLabel === 'Interested' || input.outcomeLabel === 'Committee discussion required') {
            nextStage = 'DECISION_ONBOARDING';
            nextSubStage = 'DO_COMMITTEE_DISCUSSION_PENDING';
            checkpoints = checkpoints.map((cp) =>
              cp.subStage === 'CE_FOLLOWUP_INTEREST_CONFIRMATION'
                ? { ...cp, status: 'completed' as const, completedAt: now, updatedById: currentUserId }
                : cp
            );
          } else if (input.outcomeLabel === 'Not interested') {
            nextDisp = 'LOST';
            nextDispReason = input.remarks?.trim() || 'Committee decided not to proceed after demo';
          } else if (o.stage === 'COMMITTEE_ENGAGEMENT') {
            nextSubStage = 'CE_DEMO_COMPLETED';
          }
        }

        return {
          ...o,
          stage: nextStage,
          subStage: nextSubStage,
          stageEnteredAt: nextStage !== o.stage ? now : o.stageEnteredAt,
          subStageEnteredAt: nextSubStage !== o.subStage ? now : o.subStageEnteredAt,
          disposition: nextDisp,
          dispositionReason: nextDispReason,
          checkpoints,
          stageFields: {
            ...(o.stageFields || {}),
            demoStatus:
              mappedStatus === 'No-show'
                ? ('Rescheduled' as const)
                : (mappedStatus as StageSpecificFields['demoStatus']),
          },
          mainObjection: input.objectionsRaised[0] || o.mainObjection,
          decisionTiming: input.decisionTimeline || o.decisionTiming,
          nextAction: input.nextStep,
          nextActionDate: nextDate,
          updatedAt: now,
        };
      });

      const updatedTasks = prev.tasks.map((t) =>
        t.buildingId === demo.buildingId && t.type === 'Demo' && t.status === 'Open'
          ? { ...t, status: 'Completed' as const, completedAt: now, expectedOutcome: input.outcomeLabel }
          : t
      );

      return {
        ...prev,
        demos: updatedDemos,
        activities: [act, ...prev.activities],
        tasks: [nextTask, ...updatedTasks],
        opportunities: updatedOpps,
      };
    });

    pushToast({
      type: 'success',
      title: `Demo outcome saved: ${input.outcomeLabel}`,
      detail: `CRM pipeline & follow-up task updated (${nextDate}).`,
    });
  };

  const updateMemberOperationalConfig: CrmContextValue['updateMemberOperationalConfig'] = (
    memberId,
    patch
  ) => {
    setState((prev) => ({
      ...prev,
      teamMembers: prev.teamMembers.map((m) =>
        m.id === memberId
          ? {
              ...m,
              operationalRoles: patch.operationalRoles ?? m.operationalRoles,
              demoAvailability: patch.demoAvailability ?? m.demoAvailability,
            }
          : m
      ),
    }));
    pushToast({ type: 'success', title: 'Operational role & demo availability updated' });
  };

  const updateDemoReminderConfig: CrmContextValue['updateDemoReminderConfig'] = (patch) => {
    setState((prev) => ({
      ...prev,
      demoReminderConfig: {
        ...(prev.demoReminderConfig || {
          defaultReminderMinutes: 120,
          autoQueueConfirmationOnBooking: true,
          autoQueueReminderBeforeDemo: true,
        }),
        ...patch,
      },
    }));
    pushToast({ type: 'success', title: 'Demo reminder cadence saved' });
  };

  const recordSelfServiceDemoSession: CrmContextValue['recordSelfServiceDemoSession'] = (
    sessionInput
  ) => {
    const now = new Date().toISOString();
    const id = sessionInput.id || `ssd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const record: SelfServiceDemoSession = {
      ...sessionInput,
      id,
      startedAt: sessionInput.startedAt || now,
    };

    setState((prev) => {
      const exists = (prev.selfServiceDemoSessions || []).some((s) => s.id === id);
      return {
        ...prev,
        selfServiceDemoSessions: exists
          ? (prev.selfServiceDemoSessions || []).map((s) => (s.id === id ? { ...s, ...record } : s))
          : [record, ...(prev.selfServiceDemoSessions || [])],
      };
    });
    return record;
  };

  const convertSelfServiceDemoToLead: CrmContextValue['convertSelfServiceDemoToLead'] = (
    input
  ) => {
    if (!input.consentGranted) {
      pushToast({
        type: 'error',
        title: 'Consent required',
        detail: 'Visitor must confirm consent before saving details to CRM.',
      });
      return null;
    }

    const now = new Date().toISOString();
    const flats = input.estimatedFlats > 0 ? Math.round(input.estimatedFlats) : 25;
    const coordinatorId = getDefaultCoordinatorId(state.teamMembers);

    // Check if phone or building already exists in CRM
    const existingFlags = checkScoutDuplicates({
      buildingName: input.buildingName,
      locality: input.locality,
      phones: [input.visitorPhone],
      buildings: state.buildings,
      discoveryPool: state.discoveryPool || [],
      contacts: state.contacts,
      buildingContacts: state.buildingContacts,
    });
    const existingCrmFlag = existingFlags.find((f) => f.targetType === 'CRM Building');

    let finalBuilding: Building;
    let finalOpp: Opportunity;
    let finalSession: SelfServiceDemoSession;

    if (existingCrmFlag) {
      const matchedBld = state.buildings.find((b) => b.id === existingCrmFlag.targetId)!;
      const matchedOpp =
        getPrimaryOpportunity(state.opportunities, matchedBld.id) || state.opportunities[0];
      finalBuilding = matchedBld;
      finalOpp = matchedOpp;

      finalSession = {
        id: input.sessionId || `ssd_${Date.now()}`,
        startedAt: now,
        completedAt: now,
        visitorName: input.visitorName.trim(),
        visitorPhone: input.visitorPhone.trim(),
        buildingName: input.buildingName.trim(),
        locality: input.locality,
        estimatedFlats: flats,
        language: input.language,
        currentProcess: input.currentProcess,
        featuresExplored: input.featuresExplored,
        questionsAsked: input.questionsAsked,
        outcome: 'Converted to CRM Lead',
        requestType: input.requestType,
        consentGranted: true,
        linkedBuildingId: matchedBld.id,
        linkedOpportunityId: matchedOpp.id,
        isSimulatedData: true,
      };

      setState((prev) => {
        const act: Activity = {
          id: `act_ssd_${Date.now()}`,
          buildingId: matchedBld.id,
          opportunityId: matchedOpp.id,
          executiveId: coordinatorId,
          type: 'Product introduction',
          isTwoWayResponse: true,
          timestamp: now,
          outcome: `Website Self-Service Demo completed (${input.requestType} requested)`,
          notes: `Visitor ${input.visitorName} (${input.visitorPhone}) explored ${input.featuresExplored.join(', ')}. Current process: ${input.currentProcess}. ${input.preferredSlotNote || ''}`,
        };
        const task: Task = {
          id: `tsk_ssd_${Date.now()}`,
          buildingId: matchedBld.id,
          opportunityId: matchedOpp.id,
          title: `Self-Service Demo ${input.requestType} — ${matchedBld.name}`,
          type: input.requestType.includes('Demo') ? 'Demo' : 'Follow-up',
          dueDate: `${PROTOTYPE_TODAY}T17:30:00`,
          assignedOwnerId: coordinatorId,
          priority: 'High',
          context: `Consented website interactive demo request (${input.requestType}). ${input.preferredSlotNote || ''}`,
          expectedOutcome: 'Confirm slot & assign Sales Executive',
          status: 'Open',
        };
        const exists = (prev.selfServiceDemoSessions || []).some((s) => s.id === finalSession.id);
        return {
          ...prev,
          activities: [act, ...prev.activities],
          tasks: [task, ...prev.tasks],
          selfServiceDemoSessions: exists
            ? (prev.selfServiceDemoSessions || []).map((s) => (s.id === finalSession.id ? finalSession : s))
            : [finalSession, ...(prev.selfServiceDemoSessions || [])],
        };
      });
    } else {
      const buildingId = `bld_ssd_${Date.now()}`;
      const oppId = `opp_ssd_${Date.now()}`;
      const contactId = `cnt_ssd_${Date.now()}`;
      const outOfSeg = isOutOfSegmentFlats(flats);

      finalBuilding = {
        id: buildingId,
        publicRef: generatePublicRef(),
        name: input.buildingName.trim() || `${input.visitorName}'s Apartment`,
        aliases: [],
        address: `${input.locality}, Tirupati`,
        locality: input.locality,
        zone: ZONE_BY_LOCALITY[input.locality] || 'Zone 1 · Tiruchanur Core',
        estimatedFlats: flats,
        flatCountConfidence: 'Medium',
        flatCountSource: 'Secretary',
        buildingSegment: computeSegment(flats),
        buildingType: 'Standalone Apartment',
        hasAssociation: true,
        currentTools: [input.currentProcess || 'WhatsApp group'],
        prospectSource: 'Website',
        sourceCampaignOrReferral: 'Self-Service AI Interactive Demo',
        assignedExecutiveId: coordinatorId,
        notes: `Self-service interactive demo request: ${input.requestType}. Explored: ${input.featuresExplored.join(', ')}.`,
        createdAt: now,
        updatedAt: now,
        isDemoData: true,
      };

      const newContact: Contact = {
        id: contactId,
        fullName: input.visitorName.trim(),
        phone: input.visitorPhone.trim(),
        preferredLanguage: input.language === 'Telugu' ? 'Telugu' : input.language === 'English' ? 'English' : 'Mixed',
        preferredChannel: 'WhatsApp',
        notes: 'Submitted consented follow-up request from Self-Service Interactive Demo.',
        createdAt: now,
      };

      const newBc: BuildingContact = {
        id: `bc_ssd_${Date.now()}`,
        buildingId,
        contactId,
        role: 'President',
        isDecisionMaker: true,
        contactPurpose: 'Committee coordination',
        consentStatus: 'Granted',
        consentMethod: 'Web form',
        consentCapturedAt: now,
        consentNoticeVersion: 'WEB-DEMO-1',
        lastInteractionAt: now,
      };

      const subStage: OpportunitySubStage = 'CE_DEMO_OFFERED';
      finalOpp = {
        id: oppId,
        buildingId,
        primaryContactId: contactId,
        scope: 'core_app',
        stage: 'COMMITTEE_ENGAGEMENT',
        subStage,
        stageEnteredAt: now,
        subStageEnteredAt: now,
        pausedSlaDurationMs: 0,
        qualificationTemperature: 'Hot',
        checkpoints: buildDefaultCheckpoints(subStage, now, { activeDueDate: PROTOTYPE_TODAY }),
        disposition: outOfSeg ? 'OUT_OF_SEGMENT' : 'OPEN',
        ownerId: coordinatorId,
        leadSource: 'Website',
        qualificationStatus: 'Qualified',
        committeeAccess: 'Direct Decision-Maker',
        mainObjection: 'None — completed interactive demo',
        decisionTiming: 'This week',
        nextAction: `Coordinator confirm ${input.requestType} (${input.preferredSlotNote || 'contact visitor'})`,
        nextActionDate: PROTOTYPE_TODAY,
        stageFields: {
          twoWayConversationConfirmed: true,
          initialConversationSummary: input.currentProcess,
          demoOffered: 'Yes',
        },
        createdAt: now,
        updatedAt: now,
        isAssisted: true,
      };

      finalSession = {
        id: input.sessionId || `ssd_${Date.now()}`,
        startedAt: now,
        completedAt: now,
        visitorName: input.visitorName.trim(),
        visitorPhone: input.visitorPhone.trim(),
        buildingName: finalBuilding.name,
        locality: input.locality,
        estimatedFlats: flats,
        language: input.language,
        currentProcess: input.currentProcess,
        featuresExplored: input.featuresExplored,
        questionsAsked: input.questionsAsked,
        outcome: 'Converted to CRM Lead',
        requestType: input.requestType,
        consentGranted: true,
        linkedBuildingId: buildingId,
        linkedOpportunityId: oppId,
        isSimulatedData: true,
      };

      const act: Activity = {
        id: `act_ssd_${Date.now()}`,
        buildingId,
        contactId,
        opportunityId: oppId,
        subStage,
        executiveId: coordinatorId,
        type: 'Product introduction',
        isTwoWayResponse: true,
        timestamp: now,
        outcome: `Website AI Interactive Demo → Requested ${input.requestType}`,
        notes: `Explored: ${input.featuresExplored.join(', ')}. Questions: ${input.questionsAsked.join(' | ') || 'None'}. Preferred timing: ${input.preferredSlotNote || 'Flexible'}.`,
      };

      const task: Task = {
        id: `tsk_ssd_${Date.now()}`,
        buildingId,
        opportunityId: oppId,
        contactId,
        title: `Confirm ${input.requestType} — ${finalBuilding.name}`,
        type: input.requestType.includes('Demo') ? 'Demo' : 'Follow-up',
        dueDate: `${PROTOTYPE_TODAY}T17:00:00`,
        assignedOwnerId: coordinatorId,
        priority: 'High',
        context: `Consented self-service demo request by ${input.visitorName} (${input.visitorPhone}).`,
        expectedOutcome: 'Call prospect & book Sales Executive slot',
        status: 'Open',
      };

      setState((prev) => {
        const exists = (prev.selfServiceDemoSessions || []).some((s) => s.id === finalSession.id);
        return {
          ...prev,
          buildings: [finalBuilding, ...prev.buildings],
          contacts: [newContact, ...prev.contacts],
          buildingContacts: [newBc, ...prev.buildingContacts],
          opportunities: [finalOpp, ...prev.opportunities],
          activities: [act, ...prev.activities],
          tasks: [task, ...prev.tasks],
          selfServiceDemoSessions: exists
            ? (prev.selfServiceDemoSessions || []).map((s) => (s.id === finalSession.id ? finalSession : s))
            : [finalSession, ...(prev.selfServiceDemoSessions || [])],
        };
      });
    }

    pushToast({
      type: 'success',
      title: `${input.requestType} request saved to CRM`,
      detail: `${finalBuilding.name} assigned to Coordinator for human confirmation (no external message auto-sent).`,
    });

    return { building: finalBuilding, opportunity: finalOpp, session: finalSession };
  };

  return (
    <CrmContext.Provider
      value={{
        state,
        currentUser,
        setCurrentUserId,
        activeSection,
        setActiveSection,
        buildingsTab,
        setBuildingsTab,
        openDiscoveryPool,
        selectedBuildingId,
        openBuilding,
        buildingDetailTab,
        setBuildingDetailTab,
        buildingsFilterPreset,
        navigateToBuildingsWithFilter,
        opportunitiesFilterPreset,
        navigateToPipelineWithFilter,
        clearOpportunitiesFilterPreset,
        isAddBuildingOpen,
        setIsAddBuildingOpen,
        isGateScannerOpen,
        setIsGateScannerOpen,
        aiManagerOpen,
        setAiManagerOpen,
        pendingAiCommand,
        setPendingAiCommand,
        launchAiManagerWithCommand,
        approvalCentreOpen,
        setApprovalCentreOpen,
        marketingStudioTabOverride,
        setMarketingStudioTabOverride,
        openMarketingStudioTab,
        toasts,
        pushToast,
        dismissToast,
        resetDemoData,
        addDiscoveryPoolItems,
        recordDiscoveryRunLog,
        assignDiscoveryPoolItems,
        activateFutureWatchItem,
        skipDiscoveryPoolItem,
        promoteDiscoveryItemToBuilding,
        createBuildingRecord,
        updateBuilding,
        updateQualificationInputs,
        updateStageFields,
        overrideOutOfSegment,
        addContactToBuilding,
        updateBuildingContactConsent,
        logActivity,
        createTask,
        completeTask,
        scheduleDemo,
        recordDemoOutcome,
        advanceOpportunityStage,
        updateSubStageCheckpoint,
        completeSubStageWithFields,
        setActiveSubStage,
        updateQualificationTemperature,
        setOpportunityDisposition,
        reopenOpportunity,
        createNewOpportunityForBuilding,
        reassignOwner,
        flagDuplicateBuilding,
        mergeDuplicateBuilding,
        updateOnboardingChecks,
        verifyBuildingOnboarding,
        updateAdoptionSnapshot,
        addTeamMember,
        updateTeamMemberQuotaAndBeats,
        updateMarketingAssetStatus,
        createMarketingAsset,
        updateMarketingAsset,
        duplicateMarketingAsset,
        shareAssetWithBuilding,
        autoPushMissingAssets,
        toggleAssetAutoPush,
        updateAssetTargetStages,
        toggleAutomationRule,
        updateAutomationRule,
        createAssetBundle,
        addExpense,
        updateExpense,
        deleteExpense,
        updateBrandKit,
        resetBrandKit,
        createAdCampaign,
        updateAdCampaignStatus,
        simulateInboundAdLead,
        queueApprovalItem,
        approveApprovalItem,
        rejectApprovalItem,
        saveCampaignPackage,
        addCalendarEntry,
        updateCalendarEntryStatus,
        importCampaignScheduleToCalendar,
        saveAiDailyBriefing,
        addDiscoverVendor,
        updateDiscoverVendorStage,
        submitScoutBuilding,
        verifyScoutSubmissionAsNew,
        mergeScoutSubmissionIntoExisting,
        recordCoordinatorOutreach,
        bookFieldDemoAppointment,
        rescheduleOrUpdateDemo,
        recordFieldDemoOutcome,
        updateMemberOperationalConfig,
        updateDemoReminderConfig,
        recordSelfServiceDemoSession,
        convertSelfServiceDemoToLead,
      }}
    >
      {children}
    </CrmContext.Provider>
  );
};

export function useCrm(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) {
    throw new Error('useCrm must be used within CrmProvider');
  }
  return ctx;
}
