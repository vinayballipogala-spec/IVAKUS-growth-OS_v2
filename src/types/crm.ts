export type OpportunityStage =
  | 'PROSPECTING'
  | 'COMMITTEE_ENGAGEMENT'
  | 'DECISION_ONBOARDING'
  | 'VERIFIED_ONBOARDED';

export type MarketingEnablementStage =
  | 'IDENTIFIED'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'EVALUATING'
  | 'SETUP_IN_PROGRESS'
  | 'VERIFIED_ONBOARDED';

export type OpportunitySubStage =
  // Prospecting (7)
  | 'PROSP_BUILDING_IDENTIFIED'
  | 'PROSP_BASIC_DETAILS_CAPTURED'
  | 'PROSP_QUALIFICATION_COMPLETED'
  | 'PROSP_INITIAL_INTERACTION'
  | 'PROSP_COMMITTEE_CONTACT_IDENTIFIED'
  | 'PROSP_COMMITTEE_OUTREACH'
  | 'PROSP_AWAITING_RESPONSE'
  // Committee Engagement (7)
  | 'CE_INITIAL_CONVERSATION'
  | 'CE_CURRENT_PROCESS_UNDERSTOOD'
  | 'CE_PRODUCT_INTRODUCTION'
  | 'CE_DEMO_OFFERED'
  | 'CE_DEMO_SCHEDULED'
  | 'CE_DEMO_COMPLETED'
  | 'CE_FOLLOWUP_INTEREST_CONFIRMATION'
  // Decision & Onboarding (8)
  | 'DO_COMMITTEE_DISCUSSION_PENDING'
  | 'DO_COMMITTEE_FEEDBACK_RECEIVED'
  | 'DO_OBJECTIONS_RESOLUTION'
  | 'DO_DECISION_PENDING'
  | 'DO_APPROVAL_RECEIVED'
  | 'DO_SETUP_INITIATED'
  | 'DO_SETUP_PENDING'
  | 'DO_SETUP_COMPLETED'
  // Verified Onboarded (4)
  | 'VO_APARTMENT_VERIFIED'
  | 'VO_COMMITTEE_ACCESS_VERIFIED'
  | 'VO_RESIDENT_ADOPTION_VERIFIED'
  | 'VO_ACQUISITION_COMPLETED';

export type SubStageCheckpointStatus = 'completed' | 'pending' | 'skipped';

export interface SubStageCheckpointRecord {
  subStage: OpportunitySubStage;
  status: SubStageCheckpointStatus;
  completedAt?: string;
  dueDate?: string;
  skippedReason?: string;
  updatedById?: string;
  note?: string;
}

export type QualificationTemperature = 'Hot' | 'Warm' | 'Cold';

export type TriStateAnswer = 'Yes' | 'No' | 'Unknown';

export interface QualificationInputs {
  watchmanAvailable: TriStateAnswer;
  monthlyMaintenance: number | null;
  monthlyMaintenanceUnknown?: boolean;
  whatsappUsage: TriStateAnswer;
  moneyDisputes: TriStateAnswer;
  committeeContactIdentified?: TriStateAnswer;
}

export interface QualificationScoreFactor {
  key: string;
  label: string;
  weight: number;
  earned: number;
  status: 'answered' | 'unknown';
  valueLabel: string;
}

export interface QualificationScoreResult {
  score: number;
  answeredWeight: number;
  completenessPct: number;
  answeredCount: number;
  totalFactors: number;
  isProvisional: boolean;
  isSufficientlyComplete: boolean;
  temperature: QualificationTemperature;
  displayLabel: QualificationTemperature | 'Incomplete Qualification';
  isOutOfSegment: boolean;
  factors: QualificationScoreFactor[];
}

export type SlaState =
  | 'On Track'
  | 'Target Exceeded'
  | 'SLA Breached'
  | 'Paused (Deferred)'
  | 'Completed'
  | 'Closed';

export interface SlaEvaluation {
  state: SlaState;
  stageDaysElapsed: number;
  subStageDaysElapsed: number;
  activeCycleDaysElapsed: number;
  targetDays: number;
  maxDays: number;
  isAtRisk: boolean;
  isBreached: boolean;
}

export type OpportunityDisposition =
  | 'OPEN'
  | 'LOST'
  | 'DEFERRED'
  | 'UNREACHABLE'
  | 'INVALID'
  | 'MERGED'
  | 'OUT_OF_SEGMENT';

export type ContactRole =
  | 'President'
  | 'Secretary'
  | 'Treasurer'
  | 'Committee member'
  | 'Resident'
  | 'Watchman'
  | 'Building manager'
  | 'Champion'
  | 'Other';

export type PreferredLanguage = 'Telugu' | 'English' | 'Mixed';
export type CommunicationChannel = 'WhatsApp' | 'Phone' | 'In-person';
export type ConsentStatus = 'Granted' | 'Pending' | 'Withdrawn';

export type ActivityType =
  | 'Field visit'
  | 'Call'
  | 'WhatsApp message'
  | 'Conversation'
  | 'Watchman interaction'
  | 'Resident interaction'
  | 'Committee contact identified'
  | 'Product introduction'
  | 'Demo offered'
  | 'Demo scheduled'
  | 'Demo completed'
  | 'Follow-up'
  | 'Committee meeting'
  | 'Decision received'
  | 'Setup initiated'
  | 'Setup completed'
  | 'Resident invited'
  | 'Resident joined'
  | 'Deferred'
  | 'Reopened'
  | 'Lost'
  | 'Other';

export type TaskType =
  | 'Scheduled Visit'
  | 'Follow-up'
  | 'Inbound Enquiry'
  | 'Help Request'
  | 'Committee Decision'
  | 'Setup Assistance'
  | 'Demo';

export type LeadSource =
  | 'Field Sweep'
  | 'Meta'
  | 'Website'
  | 'WhatsApp'
  | 'Referral'
  | 'Other';

export type TirupatiLocality =
  | 'Tiruchanur'
  | 'Padmavathi Puram'
  | 'Air Bypass Road'
  | 'Avilala'
  | 'MR Palli'
  | 'Tata Nagar'
  | 'Balaji Colony'
  | 'Prakasam Nagar'
  | 'SV University Area'
  | 'Peruru'
  | 'Korlagunta'
  | 'Renigunta Road'
  | 'Karakambadi'
  | 'Settipalli'
  | 'SV Nagar'
  | 'KT Road'
  | 'Alipiri Road'
  | 'Bhavani Nagar'
  | 'Ashok Nagar'
  | 'NGO Colony'
  | 'Leela Mahal Circle'
  | 'Chandragiri Road';

export type BuildingSegment =
  | 'Unknown'
  | '<10 flats (Out of segment)'
  | '10–15 flats'
  | '16–30 flats'
  | '31–50 flats'
  | '51–75 flats'
  | '76–100 flats'
  | '>100 flats (Out of segment)';

export type BeatDayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface DailyRepQuota {
  newScoutsPerDay: number;
  followUpsPerDay: number;
  demosPerDay: number;
}

export interface IncentiveRateConfig {
  extraScoutBonusInr: number;
  demoCompletedBonusInr: number;
  onboardingClosureBonusInr: number;
  residentActivationBonusInr?: number;
  activationThresholdPct?: number;
}

export type OperationalRole =
  | 'Scout'
  | 'Appointment Coordinator'
  | 'Sales Executive'
  | 'Management / Admin';

export interface ExecutiveDemoAvailability {
  workingDays: BeatDayKey[];
  startTime: string; // HH:mm e.g. '09:30'
  endTime: string; // HH:mm e.g. '19:00'
  slotDurationMinutes: number;
}

export interface TeamMember {
  id: string;
  name: string;
  title: string;
  role: 'Founder' | 'Field Executive' | 'Technical Lead';
  operationalRoles?: OperationalRole[];
  demoAvailability?: ExecutiveDemoAvailability;
  assignedLocalities: TirupatiLocality[];
  weeklyCapacityHours: number;
  dailyQuota?: DailyRepQuota;
  incentiveRates?: IncentiveRateConfig;
  weeklyPocketBeats?: Partial<Record<BeatDayKey, TirupatiLocality[]>>;
  active: boolean;
  email: string;
  phone: string;
}

export interface Building {
  id: string;
  publicRef: string;
  name: string;
  aliases: string[];
  address: string;
  locality: TirupatiLocality;
  zone: string;
  estimatedFlats: number;
  flatCountConfidence: 'Low' | 'Medium' | 'High' | 'Verified';
  flatCountSource: 'Watchman' | 'Secretary' | 'Name Board' | 'AP RERA' | 'Physical Visit';
  buildingSegment: BuildingSegment;
  buildingType: 'Standalone Apartment' | 'Multi-block Apartment' | 'Builder Floor Society';
  hasAssociation: boolean;
  currentTools: string[];
  prospectSource: LeadSource;
  sourceCampaignOrReferral: string;
  assignedExecutiveId: string;
  gpsCoords?: { lat: number; lng: number };
  mapPinUrl?: string;
  completionYear?: number;
  reraId?: string;
  qualificationInputs?: QualificationInputs;
  notes: string;
  duplicateFlaggedWithId?: string;
  createdAt: string;
  updatedAt: string;
  isDemoData: true;
}

export interface Contact {
  id: string;
  fullName: string;
  phone: string;
  preferredLanguage: PreferredLanguage;
  preferredChannel: CommunicationChannel;
  notes: string;
  createdAt: string;
}

export interface BuildingContact {
  id: string;
  buildingId: string;
  contactId: string;
  role: ContactRole;
  roleOther?: string;
  isDecisionMaker: boolean;
  contactPurpose: 'Sales follow-up' | 'Committee coordination' | 'Onboarding & launch' | 'General enquiry';
  consentStatus: ConsentStatus;
  consentMethod: 'Verbal in person' | 'WhatsApp reply' | 'Web form' | 'QR inbound' | 'Not yet asked';
  consentCapturedAt?: string;
  consentNoticeVersion?: string;
  lastInteractionAt?: string;
}

export type InitialOutreachOutcome =
  | 'No answer'
  | 'Message sent'
  | 'Response received'
  | 'Conversation established'
  | 'Other';

export type MoneyTrackingMethod =
  | 'Notebook/register'
  | 'Excel'
  | 'Existing software/app'
  | 'WhatsApp/manual'
  | 'Other'
  | 'Unknown';

export type MainProblemIdentified =
  | 'Maintenance collection tracking'
  | 'Expense transparency'
  | 'Communication gaps'
  | 'Disputes/misunderstandings'
  | 'Record keeping'
  | 'No major problem identified'
  | 'Other';

export type InterestLevel = 'Interested' | 'Unsure' | 'Not interested';

export type DemoStatus =
  | 'Not scheduled'
  | 'Scheduled'
  | 'Completed'
  | 'Rescheduled'
  | 'Cancelled'
  | 'Skipped';

export type DecisionStatus = 'Pending' | 'Approved' | 'Rejected';

export type SetupPendingReason =
  | 'Committee representative unavailable'
  | 'Technical issue'
  | 'Apartment details pending'
  | 'Committee access pending'
  | 'Other';

export interface StageSpecificFields {
  // Stage 1: Prospecting
  initialOutreachOutcome?: InitialOutreachOutcome;
  initialOutreachOutcomeOther?: string;
  initialInteractionPersonName?: string;
  initialInteractionPersonRole?: ContactRole;
  initialInteractionPersonRoleOther?: string;
  initialInteractionNotes?: string;
  twoWayConversationConfirmed?: boolean;

  // Stage 2: Committee Engagement
  initialConversationSummary?: string;
  currentMoneyTrackingMethod?: MoneyTrackingMethod;
  currentMoneyTrackingMethodOther?: string;
  mainProblemIdentified?: MainProblemIdentified;
  mainProblemIdentifiedOther?: string;
  ivakusIntroduced?: boolean;
  interestLevel?: InterestLevel;
  presidentActivelyManagesFunds?: TriStateAnswer;
  demoOffered?: TriStateAnswer;
  demoStatus?: DemoStatus;
  demoSkippedReason?: string;
  questionsObjections?: string;

  // Stage 3: Decision & Onboarding
  decisionStatus?: DecisionStatus;
  expectedDecisionDate?: string;
  decisionFeedback?: string;
  objectionResolutionNotes?: string;
  approvalContactName?: string;
  setupPendingReason?: SetupPendingReason;
  setupPendingReasonOther?: string;
}

export interface DeferredSnapshot {
  fromStage: OpportunityStage;
  fromSubStage: OpportunitySubStage;
  deferredAt: string;
  elapsedActiveCycleMs: number;
  elapsedStageMs: number;
  revisitReason: string;
}

export interface OutOfSegmentOverride {
  overridden: boolean;
  reason: string;
  overriddenById: string;
  timestamp: string;
}

export interface Opportunity {
  id: string;
  buildingId: string;
  primaryContactId?: string;
  scope: 'core_app';
  stage: OpportunityStage;
  subStage: OpportunitySubStage;
  stageEnteredAt: string;
  subStageEnteredAt?: string;
  stageDurationsMs?: Partial<Record<OpportunityStage, number>>;
  subStageDurationsMs?: Partial<Record<OpportunitySubStage, number>>;
  pausedSlaDurationMs?: number;
  qualificationTemperature?: QualificationTemperature;
  stageFields?: StageSpecificFields;
  checkpoints: SubStageCheckpointRecord[];
  disposition: OpportunityDisposition;
  dispositionReason?: string;
  dispositionOtherText?: string;
  unreachableAttemptCount?: number;
  revisitDate?: string;
  deferredSnapshot?: DeferredSnapshot;
  deferredAutoRestoredAt?: string;
  outOfSegmentOverride?: OutOfSegmentOverride;
  ownerId: string;
  leadSource: LeadSource;
  qualificationStatus: 'Unqualified' | 'Partial' | 'Qualified';
  committeeAccess: 'None' | 'Indirect' | 'Direct Decision-Maker';
  mainObjection: string;
  decisionTiming: string;
  nextAction: string;
  nextActionDate?: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  mergedIntoBuildingId?: string;
  isAssisted: boolean;
}

export interface StageTransition {
  id: string;
  opportunityId: string;
  buildingId: string;
  fromStage: OpportunityStage | null;
  toStage: OpportunityStage;
  fromSubStage?: OpportunitySubStage | null;
  toSubStage?: OpportunitySubStage;
  fromDisposition: OpportunityDisposition | null;
  toDisposition: OpportunityDisposition;
  userId: string;
  timestamp: string;
  reason: string;
  evidenceActivityId?: string;
  evidenceSummary: string;
  isManagerOverride?: boolean;
  overrideReason?: string;
}

export interface Activity {
  id: string;
  buildingId: string;
  contactId?: string;
  opportunityId?: string;
  subStage?: OpportunitySubStage;
  isTwoWayResponse?: boolean;
  visitKind?: 'New Lead' | 'Follow-up';
  executiveId: string;
  type: ActivityType;
  timestamp: string;
  outcome: string;
  notes: string;
  nextAction?: string;
  nextActionDate?: string;
  durationMinutes?: number;
}

export interface Task {
  id: string;
  buildingId: string;
  opportunityId?: string;
  contactId?: string;
  title: string;
  type: TaskType;
  dueDate: string;
  assignedOwnerId: string;
  priority: 'High' | 'Medium' | 'Low';
  context: string;
  expectedOutcome: string;
  status: 'Open' | 'Completed' | 'Cancelled';
  completedAt?: string;
  automationKey?: string;
  escalatedToManager?: boolean;
}

export type DemoOutcomeLabel =
  | 'Demo completed'
  | 'Customer unavailable'
  | 'No-show'
  | 'Rescheduled'
  | 'Interested'
  | 'Committee discussion required'
  | 'Not interested';

export interface DemoAppointment {
  id: string;
  buildingId: string;
  opportunityId: string;
  scheduledAt: string;
  location: string;
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled' | 'Skipped' | 'No-show';
  attendeeRoles: ContactRole[];
  featuresShown: string[];
  objectionsRaised: string[];
  decisionTimeline: string;
  nextStep: string;
  runById: string;
  demoType?: 'Physical' | 'Remote';
  confirmationStatus?: 'Pending Confirmation' | 'Confirmed' | 'WhatsApp Queued' | 'Declined';
  contactName?: string;
  contactPhone?: string;
  coordinatorId?: string;
  outcomeLabel?: DemoOutcomeLabel;
  outcomeNotes?: string;
  reminderMinutesBefore?: number;
  confirmationMessageQueued?: boolean;
  reminderQueued?: boolean;
  rescheduledFrom?: string;
  updatedAt?: string;
}

export interface OnboardingRecord {
  id: string;
  buildingId: string;
  opportunityId: string;
  productCommunityId: string;
  launchOwnerId: string;
  championContactId?: string;
  selectedWorkflow: 'Money Ledger' | 'Notices' | 'Resident Chat';
  setupStartedAt: string;
  verifiedAt?: string;
  checks: {
    communityLinked: boolean;
    committeeOwnerVerified: boolean;
    flatsConfigured: boolean;
    invitePathTested: boolean;
  };
  checklist: {
    firstNoticePosted: boolean;
    ledgerOpened: boolean;
    documentUploaded: boolean;
    inviteKitShared: boolean;
  };
}

export interface AdoptionSnapshot {
  id: string;
  buildingId: string;
  productCommunityId: string;
  expectedResidentDenominator: number;
  inviteMode: 'Champion WhatsApp Group' | 'Printed Notice Board QR' | 'Individual Invite Link' | 'Not Started';
  residentsJoined: number;
  firstMeaningfulActionCount: number;
  sevenDayActivatedCount: number;
  returningResidentsCount: number;
  weeklyActiveResidents: number;
  notices30d: number;
  ledgerEntries30d: number;
  lastSyncAt: string;
  dataFreshness: 'Complete' | 'Partial' | 'Stale';
  isDormant: boolean;
  adoptionProblems: string[];
  supportRequired: string;
}

export type MediaFormat = 'Video Explainer' | 'Creative Poster' | 'WhatsApp Message' | 'Invite Kit';

export type AssetFormatType =
  | 'WhatsApp text'
  | 'Poster/image'
  | 'Video'
  | 'Reel'
  | 'PDF'
  | 'Presentation'
  | 'Audio'
  | 'QR code'
  | 'Landing page'
  | 'Checklist'
  | 'Sales script'
  | 'Product tutorial'
  | 'Internal sales material';

export type AssetCategory =
  | 'Introduction'
  | 'Follow-up'
  | 'Role Pitch'
  | 'Product Walkthrough'
  | 'Comparison'
  | 'Objection Handling'
  | 'Setup & Verification'
  | 'Resident Launch'
  | 'Dormancy Recovery'
  | 'Sales Enablement';

export type TargetAudience =
  | 'Watchman / Gate'
  | 'President'
  | 'Secretary'
  | 'Treasurer'
  | 'Committee'
  | 'All Residents'
  | 'Senior Citizens'
  | 'Internal Field Rep';

export type ProductFeatureRef =
  | 'Core Platform'
  | 'Money Ledger'
  | 'Payment Proof'
  | 'Notices & Voting'
  | 'Documents Vault'
  | 'Resident Chat'
  | 'Setup & Invite';

export type DistributionChannel =
  | 'CRM WhatsApp Campaign'
  | 'Rep WhatsApp'
  | 'In-Person Showcase'
  | 'Print / Lobby QR'
  | 'Email / PDF'
  | 'Internal Only';

export type AssetShareChannel =
  | 'CRM WhatsApp Campaign'
  | 'Rep WhatsApp'
  | 'In-Person Showcase'
  | 'Print / Lobby QR'
  | 'Email / PDF';

export type AssetStatus =
  | 'Required'
  | 'Draft'
  | 'AI Generated'
  | 'Under Review'
  | 'Approved'
  | 'Scheduled'
  | 'Published'
  | 'Rejected'
  | 'Archived';

export interface SecondaryStageMapping {
  stage: MarketingEnablementStage;
  reason: string;
}

export interface ApprovalHistoryEntry {
  version: string;
  status: AssetStatus;
  by: string;
  timestamp: string;
  note?: string;
}

export interface VideoChapter {
  time: string;
  title: string;
  visualSummary: string;
}

export interface AssetPerformanceMetrics {
  deliveredCount?: number;
  deliveryTracked: boolean;
  opensCount?: number;
  openTracked: boolean;
  clicksCount?: number;
  clickTracked: boolean;
  enquiriesAttributed: number;
  demosInfluenced: number;
  setupStartsInfluenced: number;
  verifiedInfluenced: number;
}

export type SimplifiedStepId =
  | 'P1_BUILDING_GATE'
  | 'P2_COMMITTEE_CONTACT'
  | 'P3_OUTREACH_REPLY'
  | 'C1_PAIN_AND_PITCH'
  | 'C2_DEMO'
  | 'C3_INTEREST'
  | 'D1_FEEDBACK_DOUBTS'
  | 'D2_APPROVAL'
  | 'D3_LIVE_SETUP'
  | 'V1_VERIFIED_ONBOARDED';

export interface BrandTemplateDef {
  id: string;
  name: string;
  description: string;
  salesStepId: SimplifiedStepId;
  format: AssetFormatType;
  audience: TargetAudience;
  channel: DistributionChannel;
  productFeature: ProductFeatureRef;
  layoutStyle: 'gate-card' | 'whatsapp-pitch' | 'lobby-poster' | 'objection-card';
  sampleHeadlineEn: string;
  sampleHeadlineTe: string;
  sampleBodyEn: string;
  sampleCta: string;
  visualGuidelines: string;
}

export interface BrandKitConfig {
  brandName: string;
  tagline: string;
  cityAnchor: string;
  footerSignature: string;
  colors: {
    primaryHex: string;
    deepHex: string;
    softTintHex: string;
    inkHex: string;
    canvasHex: string;
  };
  typography: {
    displayFont: string;
    teluguFont: string;
    monoFont: string;
  };
  voiceTone: string;
  verifiedPromises: string[];
  forbiddenClaims: string[];
  templates: BrandTemplateDef[];
  updatedAt: string;
}

export interface MarketingAsset {
  id: string;
  code: string;
  title: string;
  description: string;
  assetType: 'WhatsApp Message' | 'Notice Board Poster' | 'Explainer Script' | 'Invite Kit' | 'Social Post';
  assetFormat: AssetFormatType;
  mediaFormat: MediaFormat;
  category: AssetCategory;
  objective: 'Acquisition' | 'Onboarding Education' | 'Retention' | 'Referral';
  purpose: string;
  targetAudience: TargetAudience;
  language: 'Telugu + English' | 'Telugu' | 'English';
  primaryStage: MarketingEnablementStage;
  salesStepId?: SimplifiedStepId;
  templateId?: string;
  secondaryStages: SecondaryStageMapping[];
  targetStages: MarketingEnablementStage[];
  situations: string[];
  productFeature: ProductFeatureRef;
  distributionChannels: DistributionChannel[];
  autoPushOnStageEntry: boolean;
  durationOrSpec?: string;
  videoChapters?: VideoChapter[];
  contentBrief?: string;
  visualDirection?: string;
  aiGenerationPrompt?: string;
  cta: string;
  fileLocation: string;
  version: string;
  createdBy: string;
  updatedAt: string;
  headlineEn: string;
  headlineTe: string;
  bodyEn: string;
  bodyTe: string;
  backTranslation: string;
  status: AssetStatus;
  linkedBuildingId?: string;
  campaignName: string;
  qrCodeRef: string;
  scansCount: number;
  leadsAttributed: number;
  performance: AssetPerformanceMetrics;
  approvalHistory: ApprovalHistoryEntry[];
  createdAt: string;
  approvedBy?: string;
  objectionCategory?: string;
}

export interface AssetBundle {
  id: string;
  name: string;
  stage: MarketingEnablementStage;
  description: string;
  assetIds: string[];
  createdBy: string;
  updatedAt: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  triggerStage: MarketingEnablementStage;
  triggerEvent: string;
  eligibleAudience: string;
  assetId: string;
  channel: AssetShareChannel;
  communicationPermission: string;
  delayLabel: string;
  frequencyCap: string;
  exclusionConditions: string[];
  humanApprovalRequired: boolean;
  stopConditions: string[];
  active: boolean;
}

export interface AssetShareEvent {
  id: string;
  assetId: string;
  buildingId: string;
  opportunityId?: string;
  contactId?: string;
  stageAtShare: OpportunityStage | MarketingEnablementStage;
  channel: AssetShareChannel;
  status: 'Sent' | 'Auto-Pushed' | 'Shown In-Person';
  deliveryStatus: 'Sent' | 'Delivered' | 'Shown In-Person' | 'Auto-Pushed' | 'Not Tracked';
  openObserved?: boolean;
  clickObserved?: boolean;
  nextAction?: string;
  sentById: string;
  timestamp: string;
  notes?: string;
}

export type SpendCategory =
  | 'Executive Salaries'
  | 'Ads & Print'
  | 'Content Production & Editing'
  | 'Field Ops & Travel'
  | 'Other / Misc';

export interface MarketingSalesExpense {
  id: string;
  title: string;
  category: SpendCategory;
  amountInr: number;
  date: string; // YYYY-MM-DD
  leadSourceTag?: LeadSource;
  notes?: string;
}

export type ExternalAdChannel =
  | 'Meta (Instagram + Facebook)'
  | 'YouTube Ads'
  | 'WhatsApp Business Broadcast';

export type ExternalCampaignStatus =
  | 'Draft'
  | 'Queued for Publish'
  | 'Paused';

export interface ExternalAdCampaign {
  id: string;
  name: string;
  channel: ExternalAdChannel;
  assetId: string;
  objective: 'Apartment Lead Form' | 'WhatsApp Click-to-Chat' | 'Landing / QR Enquiry';
  targetLocalities: string[];
  dailyBudgetInr: number;
  utmUrl: string;
  status: ExternalCampaignStatus;
  spendInr: number;
  clicks: number;
  leadsCaptured: number;
  demosBooked: number;
  onboardedCount: number;
  createdAt: string;
  lastLeadAt?: string;
}

export type PriorityTier = 'A' | 'B' | 'C';

export type DiscoverySourceType =
  | 'Google Maps Scan'
  | 'OpenStreetMap Overpass'
  | 'Web Directory Search'
  | 'AP RERA Import'
  | 'Municipal / Geo CSV'
  | 'Gate Photo Scan';

export type DiscoveryPoolStatus =
  | 'Unscouted'
  | 'Assigned'
  | 'Future Watch'
  | 'Promoted'
  | 'Skipped';

export interface DiscoveryPoolItem {
  id: string;
  name: string;
  locality: TirupatiLocality;
  address: string;
  estimatedFlats: number | null;
  completionYear?: number;
  reraId?: string;
  buildingType: Building['buildingType'];
  source: DiscoverySourceType;
  searchKeyword?: string;
  gpsCoords?: { lat: number; lng: number };
  mapsUri?: string;
  sourceUrls?: Array<{ title: string; uri: string }>;
  placeId?: string;
  gatePhone?: string;
  watchmanName?: string;
  readinessStatus?: 'Occupied / Ready' | 'Under Construction';
  priorityTier: PriorityTier;
  priorityScore: number;
  priorityReason: string;
  status: DiscoveryPoolStatus;
  assignedExecutiveId?: string;
  promotedBuildingId?: string;
  discoveredAt: string;
  notes?: string;
}

export type ApprovalItemType =
  | 'CAMPAIGN_LAUNCH'
  | 'WHATSAPP_BATCH'
  | 'CALENDAR_POST'
  | 'ASSET_PUBLISH'
  | 'LEAD_FOLLOWUP';

export type ApprovalDecisionStatus = 'Pending' | 'Approved' | 'Rejected' | 'Executed';

export interface ApprovalItem {
  id: string;
  itemType: ApprovalItemType;
  title: string;
  summary: string;
  channel: string;
  proposedBy: string;
  status: ApprovalDecisionStatus;
  impactSummary: string;
  previewEn?: string;
  previewTe?: string;
  targetLocalities?: string[];
  targetBuildingIds?: string[];
  budgetInr?: number;
  relatedAssetId?: string;
  relatedCampaignId?: string;
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
  decisionNote?: string;
}

export type ConnectionReadinessState =
  | 'Connected'
  | 'Configured, Not Connected'
  | 'Demo / Simulated'
  | 'Requires Developer Implementation';

export interface MarketingCalendarEntry {
  id: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  title: string;
  channel: string;
  localityFocus: string;
  language: 'Telugu + English' | 'Telugu' | 'English';
  status: 'Planned' | 'Pending Approval' | 'Approved' | 'Scheduled' | 'Completed';
  linkedAssetId?: string;
  notes?: string;
}

export interface CampaignPackageRecord {
  id: string;
  packageName: string;
  brief: string;
  localities: string[];
  strategy: string;
  targetAudience: string;
  keyMessaging: string[];
  creativeConcepts: string[];
  englishHeadline: string;
  englishBody: string;
  englishCta: string;
  teluguHeadline: string;
  teluguBody: string;
  teluguBackTranslation: string;
  teluguCta: string;
  posterRequirements: string;
  videoScript: string;
  whatsappCommunication: string;
  landingPageCopy: string;
  distributionSchedule: Array<{
    dayLabel: string;
    channel: string;
    contentTitle: string;
    notes: string;
  }>;
  successMetrics: string[];
  brandConsistencyCheck: string;
  status: 'Draft' | 'Pending Approval' | 'Approved';
  createdAt: string;
}

export interface DiscoveryRunLog {
  id: string;
  source: DiscoverySourceType | 'Seed Catalog';
  areasScanned: string[];
  addedCount: number;
  futureWatchCount: number;
  dedupSkippedCount: number;
  runAt: string;
  runBy: string;
  notes?: string;
}

export type DiscoverVendorCategory =
  | 'Plumbing & Electrical'
  | 'Water & Milk Delivery'
  | 'Home Services & Repair'
  | 'Pest Control & Cleaning'
  | 'Local Grocery & Essentials'
  | 'Local Services & Maintenance';

export interface DiscoverVendorLead {
  id: string;
  businessName: string;
  category: DiscoverVendorCategory;
  clusterLocality: TirupatiLocality;
  phone: string;
  stage: 'Identified' | 'Contacted' | 'Verified Partner' | 'Active Listing';
  monetisationModel: 'Free Launch Pilot' | 'Featured Listing Fee' | 'Per-Booking Lead Fee';
  estimatedMonthlyArpuInr: number;
  notes?: string;
  updatedAt: string;
}

export interface AiDailyBriefingCache {
  generatedAt: string;
  model: string;
  headline: string;
  whatHappened: string[];
  requiresAttention: string[];
  opportunities: string[];
  nextActions: Array<{
    label: string;
    reason: string;
    targetSection: string;
  }>;
}

export interface ScoutDuplicateFlag {
  targetType: 'CRM Building' | 'Discovery Pool' | 'Contact Phone';
  targetId: string;
  targetName: string;
  reason: string;
}

export interface ScoutSubmission {
  id: string;
  scoutId: string;
  scoutName: string;
  submittedAt: string;
  buildingName: string;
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
  verificationStatus:
    | 'Valid Prospect'
    | 'Duplicate Flagged'
    | 'Verified & Linked'
    | 'Merged';
  qualificationStatus: 'Qualified' | 'Partial' | 'Unqualified';
  duplicateFlags: ScoutDuplicateFlag[];
  linkedBuildingId?: string;
  linkedOpportunityId?: string;
  linkedPoolId?: string;
  // Appointment Coordinator tracking linked directly to this prospect
  coordinatorId?: string;
  coordinatorCallCount?: number;
  lastCoordinatorCallAt?: string;
  coordinatorPresidentContacted?: boolean;
  coordinatorWhatsappSent?: boolean;
  coordinatorInterestedInDemo?: 'Pending' | 'Interested' | 'Callback Later' | 'Not Interested';
  coordinatorRemarks?: string;
}

export type SelfServiceDemoScreen =
  | 'overview'
  | 'ledger'
  | 'notices'
  | 'complaints'
  | 'documents';

export type SelfServiceRequestType =
  | 'Physical Demo'
  | 'Remote Demo'
  | 'Callback'
  | 'Team Follow-up'
  | 'None';

export interface SelfServiceDemoSession {
  id: string;
  startedAt: string;
  completedAt?: string;
  visitorName: string;
  visitorPhone?: string;
  buildingName?: string;
  locality?: TirupatiLocality;
  estimatedFlats?: number;
  language: 'English' | 'Telugu' | 'Telugu + English';
  currentProcess: string;
  featuresExplored: SelfServiceDemoScreen[];
  questionsAsked: string[];
  outcome: 'Active' | 'Completed' | 'Converted to CRM Lead' | 'Abandoned';
  requestType: SelfServiceRequestType;
  consentGranted: boolean;
  linkedBuildingId?: string;
  linkedOpportunityId?: string;
  isSimulatedData?: boolean;
}

export interface DemoReminderConfig {
  defaultReminderMinutes: 30 | 60 | 120 | 1440;
  autoQueueConfirmationOnBooking: boolean;
  autoQueueReminderBeforeDemo: boolean;
}

export interface CrmState {
  teamMembers: TeamMember[];
  buildings: Building[];
  contacts: Contact[];
  buildingContacts: BuildingContact[];
  opportunities: Opportunity[];
  stageTransitions: StageTransition[];
  activities: Activity[];
  tasks: Task[];
  demos: DemoAppointment[];
  onboardingRecords: OnboardingRecord[];
  adoptionSnapshots: AdoptionSnapshot[];
  marketingAssets: MarketingAsset[];
  assetShares: AssetShareEvent[];
  assetBundles: AssetBundle[];
  automationRules: AutomationRule[];
  expenses: MarketingSalesExpense[];
  adCampaigns?: ExternalAdCampaign[];
  brandKit?: BrandKitConfig;
  discoveryPool?: DiscoveryPoolItem[];
  approvalQueue?: ApprovalItem[];
  calendarEntries?: MarketingCalendarEntry[];
  campaignPackages?: CampaignPackageRecord[];
  discoveryHistory?: DiscoveryRunLog[];
  discoverVendors?: DiscoverVendorLead[];
  aiDailyBriefing?: AiDailyBriefingCache;
  scoutSubmissions?: ScoutSubmission[];
  selfServiceDemoSessions?: SelfServiceDemoSession[];
  demoReminderConfig?: DemoReminderConfig;
}

export type NavSection =
  | 'overview'
  | 'my_work'
  | 'field_demo'
  | 'buildings'
  | 'opportunities'
  | 'sales_kit'
  | 'activities'
  | 'team'
  | 'reports'
  | 'adoption'
  | 'adoption_kit'
  | 'marketing';
