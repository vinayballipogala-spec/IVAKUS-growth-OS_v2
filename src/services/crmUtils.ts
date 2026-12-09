import {
  Activity,
  ActivityType,
  AdoptionSnapshot,
  AssetFormatType,
  AssetShareEvent,
  AutomationRule,
  BeatDayKey,
  BrandKitConfig,
  Building,
  BuildingContact,
  BuildingSegment,
  Contact,
  ContactRole,
  DailyRepQuota,
  DecisionStatus,
  DemoAppointment,
  DemoStatus,
  DiscoveryPoolItem,
  DiscoverySourceType,
  IncentiveRateConfig,
  InitialOutreachOutcome,
  InterestLevel,
  LeadSource,
  MainProblemIdentified,
  MarketingAsset,
  MarketingEnablementStage,
  MoneyTrackingMethod,
  OnboardingRecord,
  Opportunity,
  OpportunityDisposition,
  OpportunityStage,
  OpportunitySubStage,
  PriorityTier,
  QualificationScoreFactor,
  QualificationScoreResult,
  QualificationTemperature,
  SetupPendingReason,
  SimplifiedStepId,
  SlaEvaluation,
  SubStageCheckpointRecord,
  Task,
  TeamMember,
  TirupatiLocality,
} from '../types/crm';

export const PIPELINE_STAGES: {
  key: OpportunityStage;
  label: string;
  shortLabel: string;
  description: string;
  exitCondition: string;
  evidenceHint: string;
}[] = [
  {
    key: 'PROSPECTING',
    label: 'Prospecting',
    shortLabel: 'Prospect',
    description:
      'Building identified, details captured, qualified, committee contact found, and initial outreach sent.',
    exitCondition:
      'Building identity & locality established, qualification checkpoints completed, committee contact identified, and two-way conversation about Ivakus started.',
    evidenceHint: 'Committee member responded & two-way conversation started',
  },
  {
    key: 'COMMITTEE_ENGAGEMENT',
    label: 'Committee Engagement',
    shortLabel: 'Engage',
    description:
      'Two-way discovery, product introduction, demo scheduling/delivery (or skip with reason), and interest confirmation.',
    exitCondition:
      'The committee indicates it will evaluate adoption or is ready to proceed.',
    evidenceHint: 'Demo completed (or skipped with reason) & committee ready to evaluate/proceed',
  },
  {
    key: 'DECISION_ONBOARDING',
    label: 'Decision & Onboarding',
    shortLabel: 'Decision',
    description:
      'Committee discussion, feedback, objections resolution, approval, and Ivakus apartment setup.',
    exitCondition:
      'Apartment configuration is verified and at least one resident has joined.',
    evidenceHint: '4-point setup verified AND >= 1 resident joined',
  },
  {
    key: 'VERIFIED_ONBOARDED',
    label: 'Onboarded',
    shortLabel: 'Onboarded',
    description:
      'Apartment verified, committee access verified, resident adoption verified, and acquisition completed.',
    exitCondition: 'Acquisition completed and handed over to steady-state adoption.',
    evidenceHint: 'Verified apartment, committee access & resident adoption active',
  },
];

export interface SubStageMeta {
  key: OpportunitySubStage;
  stage: OpportunityStage;
  order: number;
  label: string;
  description: string;
  isDemoCheckpoint?: boolean;
  isSkippableDemo?: boolean;
}

export const SUB_STAGES_BY_STAGE: Record<OpportunityStage, SubStageMeta[]> = {
  PROSPECTING: [
    {
      key: 'PROSP_BUILDING_IDENTIFIED',
      stage: 'PROSPECTING',
      order: 1,
      label: 'Building Identified',
      description: 'Physical apartment building captured in unified prospecting queue.',
    },
    {
      key: 'PROSP_BASIC_DETAILS_CAPTURED',
      stage: 'PROSPECTING',
      order: 2,
      label: 'Basic Details Captured',
      description: 'Flat count, locality, address/landmark, map pin, and contact recorded.',
    },
    {
      key: 'PROSP_QUALIFICATION_COMPLETED',
      stage: 'PROSPECTING',
      order: 3,
      label: 'Qualification Completed',
      description: 'Qualification inputs captured, score calculated, Unknown stays Unknown.',
    },
    {
      key: 'PROSP_INITIAL_INTERACTION',
      stage: 'PROSPECTING',
      order: 4,
      label: 'Initial Interaction',
      description: 'Interaction with watchman, resident, referrer, or enquirer logged.',
    },
    {
      key: 'PROSP_COMMITTEE_CONTACT_IDENTIFIED',
      stage: 'PROSPECTING',
      order: 5,
      label: 'Committee Contact Identified',
      description: 'President, Secretary, Treasurer, or committee member contact recorded.',
    },
    {
      key: 'PROSP_COMMITTEE_OUTREACH',
      stage: 'PROSPECTING',
      order: 6,
      label: 'Committee Outreach',
      description: 'Initial call or WhatsApp outreach logged with outcome and follow-up.',
    },
    {
      key: 'PROSP_AWAITING_RESPONSE',
      stage: 'PROSPECTING',
      order: 7,
      label: 'Awaiting Response',
      description: 'Waiting for relevant committee reply; unanswered outreach cannot advance.',
    },
  ],
  COMMITTEE_ENGAGEMENT: [
    {
      key: 'CE_INITIAL_CONVERSATION',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 1,
      label: 'Initial Conversation',
      description: 'Two-way conversation started with a relevant committee member.',
    },
    {
      key: 'CE_CURRENT_PROCESS_UNDERSTOOD',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 2,
      label: 'Current Process Understood',
      description: 'Money tracking method, main problems, and communication habits captured.',
    },
    {
      key: 'CE_PRODUCT_INTRODUCTION',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 3,
      label: 'Product Introduction',
      description: 'Relevant Ivakus features introduced and recorded.',
    },
    {
      key: 'CE_DEMO_OFFERED',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 4,
      label: 'Demo Offered',
      description: 'Live demo offered; record committee response or skip reason.',
      isDemoCheckpoint: true,
      isSkippableDemo: true,
    },
    {
      key: 'CE_DEMO_SCHEDULED',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 5,
      label: 'Demo Scheduled',
      description: 'Date, time, location, attendees confirmed with automatic reminder.',
      isDemoCheckpoint: true,
      isSkippableDemo: true,
    },
    {
      key: 'CE_DEMO_COMPLETED',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 6,
      label: 'Demo Completed',
      description: 'Demo completion, features shown, questions & outcome recorded.',
      isDemoCheckpoint: true,
      isSkippableDemo: true,
    },
    {
      key: 'CE_FOLLOWUP_INTEREST_CONFIRMATION',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 7,
      label: 'Follow-up / Interest Confirmation',
      description: 'Committee interest level, concerns, and next action date confirmed.',
    },
  ],
  DECISION_ONBOARDING: [
    {
      key: 'DO_COMMITTEE_DISCUSSION_PENDING',
      stage: 'DECISION_ONBOARDING',
      order: 1,
      label: 'Committee Discussion Pending',
      description: 'Committee considering Ivakus; expected decision date & follow-up set.',
    },
    {
      key: 'DO_COMMITTEE_FEEDBACK_RECEIVED',
      stage: 'DECISION_ONBOARDING',
      order: 2,
      label: 'Committee Feedback Received',
      description: 'Committee feedback, concerns, and objections captured.',
    },
    {
      key: 'DO_OBJECTIONS_RESOLUTION',
      stage: 'DECISION_ONBOARDING',
      order: 3,
      label: 'Objections Resolution',
      description: 'Outstanding concerns addressed and resolution status recorded.',
    },
    {
      key: 'DO_DECISION_PENDING',
      stage: 'DECISION_ONBOARDING',
      order: 4,
      label: 'Decision Pending',
      description: 'Final committee sign-off pending with 3-day follow-up cadence.',
    },
    {
      key: 'DO_APPROVAL_RECEIVED',
      stage: 'DECISION_ONBOARDING',
      order: 5,
      label: 'Approval Received',
      description: 'Committee approval & approval contact recorded; setup ready to begin.',
    },
    {
      key: 'DO_SETUP_INITIATED',
      stage: 'DECISION_ONBOARDING',
      order: 6,
      label: 'Setup Initiated',
      description: 'Apartment setup started; app database events tracked where integrated.',
    },
    {
      key: 'DO_SETUP_PENDING',
      stage: 'DECISION_ONBOARDING',
      order: 7,
      label: 'Setup Pending',
      description: 'Setup interrupted/incomplete; pending reason and follow-up assigned.',
    },
    {
      key: 'DO_SETUP_COMPLETED',
      stage: 'DECISION_ONBOARDING',
      order: 8,
      label: 'Setup Completed',
      description: 'Apartment configured, committee access verified & ≥1 resident joined.',
    },
  ],
  VERIFIED_ONBOARDED: [
    {
      key: 'VO_APARTMENT_VERIFIED',
      stage: 'VERIFIED_ONBOARDED',
      order: 1,
      label: 'Apartment Verified',
      description: 'Apartment configuration verified (awaiting Supabase event hook).',
    },
    {
      key: 'VO_COMMITTEE_ACCESS_VERIFIED',
      stage: 'VERIFIED_ONBOARDED',
      order: 2,
      label: 'Committee Access Verified',
      description: 'Committee admin login and workspace permissions confirmed.',
    },
    {
      key: 'VO_RESIDENT_ADOPTION_VERIFIED',
      stage: 'VERIFIED_ONBOARDED',
      order: 3,
      label: 'Resident Adoption Verified',
      description: 'At least one resident has joined and invite flow is active.',
    },
    {
      key: 'VO_ACQUISITION_COMPLETED',
      stage: 'VERIFIED_ONBOARDED',
      order: 4,
      label: 'Acquisition Completed',
      description: 'Acquisition timestamp & owner recorded; counts as a verified onboarded building.',
    },
  ],
};

export const ALL_SUB_STAGES: SubStageMeta[] = [
  ...SUB_STAGES_BY_STAGE.PROSPECTING,
  ...SUB_STAGES_BY_STAGE.COMMITTEE_ENGAGEMENT,
  ...SUB_STAGES_BY_STAGE.DECISION_ONBOARDING,
  ...SUB_STAGES_BY_STAGE.VERIFIED_ONBOARDED,
];

export const STAGE_SLA_CONFIG: Record<
  OpportunityStage,
  { targetDays: number; maxDays: number; label: string }
> = {
  PROSPECTING: { targetDays: 3, maxDays: 5, label: 'Target 3d · Max 5d' },
  COMMITTEE_ENGAGEMENT: { targetDays: 5, maxDays: 7, label: 'Target 5d · Max 7d' },
  DECISION_ONBOARDING: { targetDays: 5, maxDays: 9, label: 'Target 5d · Max 9d' },
  VERIFIED_ONBOARDED: { targetDays: 0, maxDays: 0, label: 'Immediate · Onboarded' },
};

export const ACTIVE_CYCLE_TARGET_DAYS = 21;

export const MARKETING_STAGES: {
  key: MarketingEnablementStage;
  label: string;
  shortLabel: string;
  description: string;
  evidenceHint: string;
}[] = [
  {
    key: 'IDENTIFIED',
    label: 'Identified',
    shortLabel: 'Identified',
    description: 'Physical apartment building captured with locality and source.',
    evidenceHint: 'Building record with locality & source',
  },
  {
    key: 'CONTACTED',
    label: 'Contacted',
    shortLabel: 'Contacted',
    description: 'Genuine two-way conversation or inbound response recorded.',
    evidenceHint: 'Two-way call, visit, or WhatsApp reply linked',
  },
  {
    key: 'QUALIFIED',
    label: 'Qualified',
    shortLabel: 'Qualified',
    description: 'Fits 10–100 flat segment, real need exists, committee access established.',
    evidenceHint: 'Committee role & fit confirmed',
  },
  {
    key: 'EVALUATING',
    label: 'Evaluating',
    shortLabel: 'Evaluating',
    description: 'Committee attended demo or requested formal decision discussion.',
    evidenceHint: 'Completed demo or committee decision meeting',
  },
  {
    key: 'SETUP_IN_PROGRESS',
    label: 'Setup in Progress',
    shortLabel: 'Setup',
    description: 'Real apartment workspace is being created and configured in Ivakus.',
    evidenceHint: 'Committee approval + apartment workspace link started',
  },
  {
    key: 'VERIFIED_ONBOARDED',
    label: 'Onboarded',
    shortLabel: 'Onboarded',
    description: 'Apartment configuration verified and at least one resident joined.',
    evidenceHint: 'Verified setup + >= 1 resident joined',
  },
];

export const DISPOSITIONS: { key: OpportunityDisposition; label: string }[] = [
  { key: 'OPEN', label: 'Open' },
  { key: 'DEFERRED', label: 'Deferred' },
  { key: 'LOST', label: 'Lost' },
  { key: 'UNREACHABLE', label: 'Unreachable' },
  { key: 'INVALID', label: 'Invalid' },
  { key: 'OUT_OF_SEGMENT', label: 'Out of Segment' },
  { key: 'MERGED', label: 'Merged' },
];

export const CONTACT_ROLES: ContactRole[] = [
  'President',
  'Secretary',
  'Treasurer',
  'Committee member',
  'Resident',
  'Watchman',
  'Building manager',
  'Champion',
  'Other',
];

export const INITIAL_OUTREACH_OUTCOMES: InitialOutreachOutcome[] = [
  'No answer',
  'Message sent',
  'Response received',
  'Conversation established',
  'Other',
];

export const MONEY_TRACKING_METHODS: MoneyTrackingMethod[] = [
  'Notebook/register',
  'Excel',
  'Existing software/app',
  'WhatsApp/manual',
  'Other',
  'Unknown',
];

export const MAIN_PROBLEMS_IDENTIFIED: MainProblemIdentified[] = [
  'Maintenance collection tracking',
  'Expense transparency',
  'Communication gaps',
  'Disputes/misunderstandings',
  'Record keeping',
  'No major problem identified',
  'Other',
];

export const INTEREST_LEVELS: InterestLevel[] = [
  'Interested',
  'Unsure',
  'Not interested',
];

export const DEMO_STATUS_OPTIONS: DemoStatus[] = [
  'Not scheduled',
  'Scheduled',
  'Completed',
  'Rescheduled',
  'Cancelled',
  'Skipped',
];

export const DECISION_STATUS_OPTIONS: DecisionStatus[] = [
  'Pending',
  'Approved',
  'Rejected',
];

export const SETUP_PENDING_REASONS: SetupPendingReason[] = [
  'Committee representative unavailable',
  'Technical issue',
  'Apartment details pending',
  'Committee access pending',
  'Other',
];

export const DEFERRED_REASON_OPTIONS = [
  'Committee meeting pending',
  'President unavailable',
  'Revisit later',
  'Committee change',
  'Other',
];

export const LOST_REASON_OPTIONS = [
  'Not interested',
  'Existing solution sufficient',
  'Committee rejected',
  'Competitor chosen',
  'Other',
];

export const UNREACHABLE_REASON_OPTIONS = [
  'Calls unanswered',
  'WhatsApp unanswered',
  'Decision-maker unavailable',
  'Incorrect number',
  'Other',
];

export const INVALID_REASON_OPTIONS = [
  'Duplicate building',
  'Non-existent building',
  'Wrong enquiry',
  'Irrelevant enquiry',
  'Other',
];

export const ACTIVITY_TYPES_22: ActivityType[] = [
  'Field visit',
  'Call',
  'WhatsApp message',
  'Conversation',
  'Watchman interaction',
  'Resident interaction',
  'Committee contact identified',
  'Product introduction',
  'Demo offered',
  'Demo scheduled',
  'Demo completed',
  'Follow-up',
  'Committee meeting',
  'Decision received',
  'Setup initiated',
  'Setup completed',
  'Resident invited',
  'Resident joined',
  'Deferred',
  'Reopened',
  'Lost',
  'Other',
];

export function normalizeActivityType(raw: string): ActivityType {
  if ((ACTIVITY_TYPES_22 as string[]).includes(raw)) {
    return raw as ActivityType;
  }
  switch (raw) {
    case 'Physical visit':
      return 'Field visit';
    case 'WhatsApp':
      return 'WhatsApp message';
    case 'Demo':
      return 'Demo completed';
    case 'Meeting':
      return 'Committee meeting';
    case 'Onboarding assistance':
      return 'Setup initiated';
    case 'Email':
    case 'Note':
    default:
      return 'Other';
  }
}

export function normalizeDemoStatus(raw: string): DemoAppointment['status'] {
  if (raw === 'Held') return 'Completed';
  if (
    raw === 'Scheduled' ||
    raw === 'Completed' ||
    raw === 'Rescheduled' ||
    raw === 'Cancelled' ||
    raw === 'Skipped' ||
    raw === 'No-show'
  ) {
    return raw;
  }
  return 'Scheduled';
}

export const TIRUPATI_LOCALITIES: TirupatiLocality[] = [
  'Tiruchanur',
  'Padmavathi Puram',
  'Air Bypass Road',
  'Avilala',
  'MR Palli',
  'Tata Nagar',
  'Balaji Colony',
  'Prakasam Nagar',
  'SV University Area',
  'Peruru',
  'Korlagunta',
  'Renigunta Road',
  'Karakambadi',
  'Settipalli',
  'SV Nagar',
  'KT Road',
  'Alipiri Road',
  'Bhavani Nagar',
  'Ashok Nagar',
  'NGO Colony',
  'Leela Mahal Circle',
  'Chandragiri Road',
];

export const LEAD_SOURCES: LeadSource[] = [
  'Field Sweep',
  'Meta',
  'Website',
  'WhatsApp',
  'Referral',
  'Other',
];

export const SOURCE_PROSPECTING_GUIDES: Record<
  LeadSource,
  {
    title: string;
    workflowHint: string;
    recommendedStartingSubStage: OpportunitySubStage;
    checklist: string[];
  }
> = {
  'Field Sweep': {
    title: 'Field Sweep Prospecting Flow',
    workflowHint:
      'Discover apartment, capture basic details, complete qualification inputs, log watchman/resident interaction, identify committee contact, and follow up until a two-way conversation starts.',
    recommendedStartingSubStage: 'PROSP_BUILDING_IDENTIFIED',
    checklist: [
      'Confirm building name, locality & flat count (10–100 eligible; 16–75 ideal)',
      'Record watchman/resident interaction & capture qualification answers',
      'Identify committee contact & start two-way conversation',
    ],
  },
  Meta: {
    title: 'Meta Ad Lead Prospecting Flow',
    workflowHint:
      'Enters unified Prospecting queue; inbound leads can enter with incomplete info while executive calls enquirer within 15 min, completes missing details, and identifies committee decision-maker.',
    recommendedStartingSubStage: 'PROSP_BASIC_DETAILS_CAPTURED',
    checklist: [
      'First contact attempt within 15 minutes during working hours',
      'Collect missing flat count, maintenance & WhatsApp usage (Unknown stays Unknown)',
      'Identify committee contact & establish two-way conversation',
    ],
  },
  Website: {
    title: 'Website Enquiry Prospecting Flow',
    workflowHint:
      'Assign executive immediately, contact enquirer within 15 minutes, complete building qualification inputs, and verify committee decision-maker access.',
    recommendedStartingSubStage: 'PROSP_BASIC_DETAILS_CAPTURED',
    checklist: [
      'Contact enquirer promptly & verify building & flat count',
      'Complete qualification inputs & record committee contact',
      'Start two-way committee conversation to enter Engagement',
    ],
  },
  WhatsApp: {
    title: 'WhatsApp Inbound Prospecting Flow',
    workflowHint:
      'Qualify incoming WhatsApp message, collect missing details progressively, and confirm two-way committee discussion before advancing.',
    recommendedStartingSubStage: 'PROSP_INITIAL_INTERACTION',
    checklist: [
      'Reply promptly in Telugu/English & capture flat count',
      'Identify President/Secretary/Treasurer contact',
      'Confirm two-way committee reply before moving stage',
    ],
  },
  Referral: {
    title: 'Referral Prospecting Flow',
    workflowHint:
      'Leverage referring society champion to connect directly with target committee and verify building qualification score.',
    recommendedStartingSubStage: 'PROSP_COMMITTEE_CONTACT_IDENTIFIED',
    checklist: [
      'Record referring building/champion in source details',
      'Capture qualification inputs & get warm intro to Secretary/Treasurer',
      'Confirm two-way committee response before Engagement',
    ],
  },
  Other: {
    title: 'Other Source (RERA / QR / Builder) Prospecting Flow',
    workflowHint:
      'Capture available building details, locate an active committee contact, and run outreach inside the unified Prospecting pipeline.',
    recommendedStartingSubStage: 'PROSP_BUILDING_IDENTIFIED',
    checklist: [
      'Verify physical building occupancy & flat count',
      'Identify active association committee contact',
      'Log outreach and track response in Awaiting Response',
    ],
  },
};

export const ZONE_BY_LOCALITY: Record<TirupatiLocality, string> = {
  Tiruchanur: 'Zone 1 · Tiruchanur & South',
  'Padmavathi Puram': 'Zone 1 · Tiruchanur & South',
  'Air Bypass Road': 'Zone 1 · Tiruchanur & South',
  Avilala: 'Zone 1 · Tiruchanur & South',
  'MR Palli': 'Zone 2 · MR Palli & West',
  'Tata Nagar': 'Zone 2 · MR Palli & West',
  'Balaji Colony': 'Zone 2 · MR Palli & West',
  'Prakasam Nagar': 'Zone 2 · MR Palli & West',
  'SV University Area': 'Zone 2 · MR Palli & West',
  Peruru: 'Zone 2 · MR Palli & West',
  'Chandragiri Road': 'Zone 2 · MR Palli & West',
  Korlagunta: 'Zone 3 · Korlagunta & Renigunta Rd',
  'Renigunta Road': 'Zone 3 · Korlagunta & Renigunta Rd',
  Karakambadi: 'Zone 3 · Korlagunta & Renigunta Rd',
  Settipalli: 'Zone 3 · Korlagunta & Renigunta Rd',
  'SV Nagar': 'Zone 4 · North & Central Tirupati',
  'KT Road': 'Zone 4 · North & Central Tirupati',
  'Alipiri Road': 'Zone 4 · North & Central Tirupati',
  'Bhavani Nagar': 'Zone 4 · North & Central Tirupati',
  'Ashok Nagar': 'Zone 4 · North & Central Tirupati',
  'NGO Colony': 'Zone 4 · North & Central Tirupati',
  'Leela Mahal Circle': 'Zone 4 · North & Central Tirupati',
};

export function isOutOfSegmentFlats(flats: number): boolean {
  return flats > 0 && (flats < 10 || flats > 100);
}

export function computeSegment(flats: number): BuildingSegment {
  if (!flats || flats <= 0) return 'Unknown';
  if (flats < 10) return '<10 flats (Out of segment)';
  if (flats <= 15) return '10–15 flats';
  if (flats <= 30) return '16–30 flats';
  if (flats <= 50) return '31–50 flats';
  if (flats <= 75) return '51–75 flats';
  if (flats <= 100) return '76–100 flats';
  return '>100 flats (Out of segment)';
}

export const COMMITTEE_ROLES = new Set<string>([
  'President',
  'Secretary',
  'Treasurer',
  'Committee member',
  'Building manager',
  'Champion',
]);

/**
 * Automatic Qualification Scoring (0-100) per Section 4:
 * Weights:
 * - Number of flats: 25 (16-75 => 25, 76-100 => 15, 10-15 => 10, <10 or >100 => 0 + Out-of-Segment flag)
 * - Monthly maintenance per flat: 20 (>= 2000 => 20, 1000-1999 => 10, < 1000 => 0)
 * - WhatsApp usage: 15 (Yes => 15, No => 0)
 * - Watchman available: 10 (Yes => 10, No => 0)
 * - Money-related disputes: 15 (Yes => 15, No => 0)
 * - Committee contact identified: 15 (Yes or linked committee contact => 15, No => 0)
 *
 * Unknown MUST NOT be treated as No.
 * Excluded: maintenance tracking difficulty & president fund-management behavior.
 */
export function computeQualificationScore(
  building: Building,
  _opp?: Opportunity,
  buildingContacts: BuildingContact[] = []
): QualificationScoreResult {
  const qi = building.qualificationInputs;
  const factors: QualificationScoreFactor[] = [];

  let score = 0;
  let answeredWeight = 0;
  let answeredCount = 0;

  // 1. Number of flats (25)
  const flats = building.estimatedFlats || 0;
  const outOfSeg = isOutOfSegmentFlats(flats);
  if (flats > 0) {
    let earned = 0;
    if (flats >= 16 && flats <= 75) earned = 25;
    else if (flats >= 76 && flats <= 100) earned = 15;
    else if (flats >= 10 && flats <= 15) earned = 10;
    else earned = 0;
    score += earned;
    answeredWeight += 25;
    answeredCount += 1;
    factors.push({
      key: 'flats',
      label: 'Number of flats',
      weight: 25,
      earned,
      status: 'answered',
      valueLabel: `${flats} flats${outOfSeg ? ' (Out of segment)' : ''}`,
    });
  } else {
    factors.push({
      key: 'flats',
      label: 'Number of flats',
      weight: 25,
      earned: 0,
      status: 'unknown',
      valueLabel: 'Unknown',
    });
  }

  // 2. Monthly maintenance per flat (20)
  const maint = qi?.monthlyMaintenance;
  if (maint !== null && maint !== undefined && !qi?.monthlyMaintenanceUnknown) {
    const earned = maint >= 2000 ? 20 : maint >= 1000 ? 10 : 0;
    score += earned;
    answeredWeight += 20;
    answeredCount += 1;
    factors.push({
      key: 'maintenance',
      label: 'Monthly maintenance / flat',
      weight: 20,
      earned,
      status: 'answered',
      valueLabel: `₹${maint.toLocaleString('en-IN')}/mo`,
    });
  } else {
    factors.push({
      key: 'maintenance',
      label: 'Monthly maintenance / flat',
      weight: 20,
      earned: 0,
      status: 'unknown',
      valueLabel: 'Unknown',
    });
  }

  // 3. WhatsApp usage (15)
  const wa = qi?.whatsappUsage ?? 'Unknown';
  if (wa === 'Yes' || wa === 'No') {
    const earned = wa === 'Yes' ? 15 : 0;
    score += earned;
    answeredWeight += 15;
    answeredCount += 1;
    factors.push({
      key: 'whatsapp',
      label: 'WhatsApp usage',
      weight: 15,
      earned,
      status: 'answered',
      valueLabel: wa,
    });
  } else {
    factors.push({
      key: 'whatsapp',
      label: 'WhatsApp usage',
      weight: 15,
      earned: 0,
      status: 'unknown',
      valueLabel: 'Unknown',
    });
  }

  // 4. Watchman available (10)
  const watchman = qi?.watchmanAvailable ?? 'Unknown';
  if (watchman === 'Yes' || watchman === 'No') {
    const earned = watchman === 'Yes' ? 10 : 0;
    score += earned;
    answeredWeight += 10;
    answeredCount += 1;
    factors.push({
      key: 'watchman',
      label: 'Watchman available',
      weight: 10,
      earned,
      status: 'answered',
      valueLabel: watchman,
    });
  } else {
    factors.push({
      key: 'watchman',
      label: 'Watchman available',
      weight: 10,
      earned: 0,
      status: 'unknown',
      valueLabel: 'Unknown',
    });
  }

  // 5. Money-related disputes (15)
  const disputes = qi?.moneyDisputes ?? 'Unknown';
  if (disputes === 'Yes' || disputes === 'No') {
    const earned = disputes === 'Yes' ? 15 : 0;
    score += earned;
    answeredWeight += 15;
    answeredCount += 1;
    factors.push({
      key: 'disputes',
      label: 'Money-related disputes',
      weight: 15,
      earned,
      status: 'answered',
      valueLabel: disputes,
    });
  } else {
    factors.push({
      key: 'disputes',
      label: 'Money-related disputes',
      weight: 15,
      earned: 0,
      status: 'unknown',
      valueLabel: 'Unknown',
    });
  }

  // 6. Committee contact identified (15)
  const hasLinkedCommittee = buildingContacts.some(
    (bc) => bc.buildingId === building.id && COMMITTEE_ROLES.has(bc.role)
  );
  const committeeAns = hasLinkedCommittee
    ? 'Yes'
    : qi?.committeeContactIdentified ?? 'Unknown';

  if (committeeAns === 'Yes' || committeeAns === 'No') {
    const earned = committeeAns === 'Yes' ? 15 : 0;
    score += earned;
    answeredWeight += 15;
    answeredCount += 1;
    factors.push({
      key: 'committee',
      label: 'Committee contact identified',
      weight: 15,
      earned,
      status: 'answered',
      valueLabel: hasLinkedCommittee ? 'Yes (Linked)' : committeeAns,
    });
  } else {
    factors.push({
      key: 'committee',
      label: 'Committee contact identified',
      weight: 15,
      earned: 0,
      status: 'unknown',
      valueLabel: 'Unknown',
    });
  }

  const completenessPct = answeredWeight;
  const isSufficientlyComplete = answeredCount >= 4 && answeredWeight >= 65;
  const isProvisional = completenessPct < 100;
  const temperature: QualificationTemperature =
    score >= 75 ? 'Hot' : score >= 50 ? 'Warm' : 'Cold';

  return {
    score,
    answeredWeight,
    completenessPct,
    answeredCount,
    totalFactors: 6,
    isProvisional,
    isSufficientlyComplete,
    temperature,
    displayLabel: isSufficientlyComplete ? temperature : 'Incomplete Qualification',
    isOutOfSegment: outOfSeg,
    factors,
  };
}

export function getStageMeta(stage: OpportunityStage) {
  return PIPELINE_STAGES.find((s) => s.key === stage) ?? PIPELINE_STAGES[0];
}

export function getStageIndex(stage: OpportunityStage): number {
  return PIPELINE_STAGES.findIndex((s) => s.key === stage);
}

export function getSubStageMeta(subStage: OpportunitySubStage): SubStageMeta {
  return ALL_SUB_STAGES.find((s) => s.key === subStage) ?? ALL_SUB_STAGES[0];
}

export function getDefaultSubStageForStage(stage: OpportunityStage): OpportunitySubStage {
  return SUB_STAGES_BY_STAGE[stage][0].key;
}

export type { SimplifiedStepId };

export interface SimplifiedStepDef {
  id: SimplifiedStepId;
  stage: OpportunityStage;
  order: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  primarySubStage: OpportunitySubStage;
  subStages: OpportunitySubStage[];
}

export const SIMPLIFIED_STEPS_BY_STAGE: Record<OpportunityStage, SimplifiedStepDef[]> = {
  PROSPECTING: [
    {
      id: 'P1_BUILDING_GATE',
      stage: 'PROSPECTING',
      order: 1,
      shortTitle: 'Building',
      title: 'Building & Gate Check',
      subtitle: 'Flats count, watchman, WhatsApp & maintenance',
      primarySubStage: 'PROSP_QUALIFICATION_COMPLETED',
      subStages: [
        'PROSP_BUILDING_IDENTIFIED',
        'PROSP_BASIC_DETAILS_CAPTURED',
        'PROSP_QUALIFICATION_COMPLETED',
      ],
    },
    {
      id: 'P2_COMMITTEE_CONTACT',
      stage: 'PROSPECTING',
      order: 2,
      shortTitle: 'Committee',
      title: 'Find Committee Contact',
      subtitle: 'Who you met + President / Secretary / Treasurer phone',
      primarySubStage: 'PROSP_COMMITTEE_CONTACT_IDENTIFIED',
      subStages: ['PROSP_INITIAL_INTERACTION', 'PROSP_COMMITTEE_CONTACT_IDENTIFIED'],
    },
    {
      id: 'P3_OUTREACH_REPLY',
      stage: 'PROSPECTING',
      order: 3,
      shortTitle: 'Outreach',
      title: 'First Call / WhatsApp',
      subtitle: 'Did the committee pick up or reply?',
      primarySubStage: 'PROSP_AWAITING_RESPONSE',
      subStages: ['PROSP_COMMITTEE_OUTREACH', 'PROSP_AWAITING_RESPONSE'],
    },
  ],
  COMMITTEE_ENGAGEMENT: [
    {
      id: 'C1_PAIN_AND_PITCH',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 1,
      shortTitle: 'Pitch',
      title: 'Understand & Explain Ivakus',
      subtitle: 'How they manage money today & what problem they face',
      primarySubStage: 'CE_PRODUCT_INTRODUCTION',
      subStages: [
        'CE_INITIAL_CONVERSATION',
        'CE_CURRENT_PROCESS_UNDERSTOOD',
        'CE_PRODUCT_INTRODUCTION',
      ],
    },
    {
      id: 'C2_DEMO',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 2,
      shortTitle: 'Demo',
      title: 'App Demo',
      subtitle: 'Fix demo date, mark done, or skip with reason',
      primarySubStage: 'CE_DEMO_COMPLETED',
      subStages: ['CE_DEMO_OFFERED', 'CE_DEMO_SCHEDULED', 'CE_DEMO_COMPLETED'],
    },
    {
      id: 'C3_INTEREST',
      stage: 'COMMITTEE_ENGAGEMENT',
      order: 3,
      shortTitle: 'Interest',
      title: 'Check Interest',
      subtitle: 'Are they interested to try Ivakus?',
      primarySubStage: 'CE_FOLLOWUP_INTEREST_CONFIRMATION',
      subStages: ['CE_FOLLOWUP_INTEREST_CONFIRMATION'],
    },
  ],
  DECISION_ONBOARDING: [
    {
      id: 'D1_FEEDBACK_DOUBTS',
      stage: 'DECISION_ONBOARDING',
      order: 1,
      shortTitle: 'Doubts',
      title: 'Committee Talk & Doubts',
      subtitle: 'Meeting status, questions raised & your answer',
      primarySubStage: 'DO_DECISION_PENDING',
      subStages: [
        'DO_COMMITTEE_DISCUSSION_PENDING',
        'DO_COMMITTEE_FEEDBACK_RECEIVED',
        'DO_OBJECTIONS_RESOLUTION',
        'DO_DECISION_PENDING',
      ],
    },
    {
      id: 'D2_APPROVAL',
      stage: 'DECISION_ONBOARDING',
      order: 2,
      shortTitle: 'Approval',
      title: 'Committee Said Yes',
      subtitle: 'Note who agreed so setup can start',
      primarySubStage: 'DO_APPROVAL_RECEIVED',
      subStages: ['DO_APPROVAL_RECEIVED'],
    },
    {
      id: 'D3_LIVE_SETUP',
      stage: 'DECISION_ONBOARDING',
      order: 3,
      shortTitle: 'Setup',
      title: 'App Setup & First Resident',
      subtitle: 'Complete 4 setup checks + at least 1 resident joins',
      primarySubStage: 'DO_SETUP_COMPLETED',
      subStages: ['DO_SETUP_INITIATED', 'DO_SETUP_PENDING', 'DO_SETUP_COMPLETED'],
    },
  ],
  VERIFIED_ONBOARDED: [
    {
      id: 'V1_VERIFIED_ONBOARDED',
      stage: 'VERIFIED_ONBOARDED',
      order: 1,
      shortTitle: 'Onboarded',
      title: 'Verified Live Building',
      subtitle: 'Setup, committee access & resident usage verified',
      primarySubStage: 'VO_ACQUISITION_COMPLETED',
      subStages: [
        'VO_APARTMENT_VERIFIED',
        'VO_COMMITTEE_ACCESS_VERIFIED',
        'VO_RESIDENT_ADOPTION_VERIFIED',
        'VO_ACQUISITION_COMPLETED',
      ],
    },
  ],
};

export function mapSubStageToStepId(subStage: OpportunitySubStage): SimplifiedStepId {
  for (const stage of Object.keys(SIMPLIFIED_STEPS_BY_STAGE) as OpportunityStage[]) {
    const match = SIMPLIFIED_STEPS_BY_STAGE[stage].find((step) =>
      step.subStages.includes(subStage)
    );
    if (match) return match.id;
  }
  return 'P1_BUILDING_GATE';
}

export function getSimplifiedStepDef(
  stage: OpportunityStage,
  subStage: OpportunitySubStage
): SimplifiedStepDef {
  const steps = SIMPLIFIED_STEPS_BY_STAGE[stage];
  const stepId = mapSubStageToStepId(subStage);
  return steps.find((s) => s.id === stepId) || steps[0];
}

export function getStepStatus(
  step: SimplifiedStepDef,
  checkpointMap: Map<OpportunitySubStage, SubStageCheckpointRecord>,
  opp: Opportunity
): 'completed' | 'skipped' | 'overdue' | 'in_progress' | 'pending' {
  const coreSubs =
    step.id === 'D3_LIVE_SETUP'
      ? (['DO_SETUP_INITIATED', 'DO_SETUP_COMPLETED'] as OpportunitySubStage[])
      : step.subStages;

  const cps = coreSubs.map(
    (s) => checkpointMap.get(s) || { subStage: s, status: 'pending' as const }
  );
  const allDone = cps.every((c) => c.status === 'completed');
  if (allDone) return 'completed';

  const allSkippedOrDone = cps.every((c) => c.status === 'skipped' || c.status === 'completed');
  if (allSkippedOrDone) return 'skipped';

  if (cps.some((c) => isCheckpointOverdue(c, opp))) return 'overdue';
  if (cps.some((c) => c.status === 'completed' || c.status === 'skipped')) return 'in_progress';
  return 'pending';
}

export function getStageStepSummary(opp: Opportunity) {
  const steps = SIMPLIFIED_STEPS_BY_STAGE[opp.stage];
  const cpMap = new Map<OpportunitySubStage, SubStageCheckpointRecord>();
  const cps = opp.checkpoints?.length
    ? opp.checkpoints
    : buildDefaultCheckpoints(opp.subStage || getDefaultSubStageForStage(opp.stage), opp.updatedAt);
  for (const cp of cps) {
    cpMap.set(cp.subStage, cp);
  }
  const doneCount = steps.filter((step) => {
    const status = getStepStatus(step, cpMap, opp);
    return status === 'completed' || status === 'skipped';
  }).length;
  const activeStep = getSimplifiedStepDef(opp.stage, opp.subStage);
  return {
    activeStep,
    doneCount,
    totalCount: steps.length,
  };
}

export function isActivePipeline(opp?: Opportunity): boolean {
  return Boolean(opp && opp.disposition === 'OPEN' && opp.stage !== 'VERIFIED_ONBOARDED');
}

export function getMarketingStageMeta(stage: MarketingEnablementStage | OpportunityStage) {
  const mkt = MARKETING_STAGES.find((s) => s.key === stage);
  if (mkt) return mkt;
  const pipe = PIPELINE_STAGES.find((s) => s.key === stage);
  if (pipe) {
    return {
      key: 'IDENTIFIED' as MarketingEnablementStage,
      label: pipe.label,
      shortLabel: pipe.shortLabel,
      description: pipe.description,
      evidenceHint: pipe.evidenceHint,
    };
  }
  return MARKETING_STAGES[0];
}

export function normalizeLegacyStage(rawStage: string): {
  stage: OpportunityStage;
  defaultSubStage: OpportunitySubStage;
} {
  switch (rawStage) {
    case 'PROSPECTING':
    case 'IDENTIFIED':
      return { stage: 'PROSPECTING', defaultSubStage: 'PROSP_BUILDING_IDENTIFIED' };
    case 'COMMITTEE_ENGAGEMENT':
    case 'CONTACTED':
      return { stage: 'COMMITTEE_ENGAGEMENT', defaultSubStage: 'CE_INITIAL_CONVERSATION' };
    case 'QUALIFIED':
      return {
        stage: 'COMMITTEE_ENGAGEMENT',
        defaultSubStage: 'CE_FOLLOWUP_INTEREST_CONFIRMATION',
      };
    case 'DECISION_ONBOARDING':
    case 'EVALUATING':
      return {
        stage: 'DECISION_ONBOARDING',
        defaultSubStage: 'DO_COMMITTEE_DISCUSSION_PENDING',
      };
    case 'SETUP_IN_PROGRESS':
      return { stage: 'DECISION_ONBOARDING', defaultSubStage: 'DO_SETUP_INITIATED' };
    case 'VERIFIED_ONBOARDED':
      return { stage: 'VERIFIED_ONBOARDED', defaultSubStage: 'VO_APARTMENT_VERIFIED' };
    default:
      return { stage: 'PROSPECTING', defaultSubStage: 'PROSP_BUILDING_IDENTIFIED' };
  }
}

export function normalizeLeadSource(rawSource?: string): LeadSource {
  if (!rawSource) return 'Other';
  if (rawSource === 'Field Sweep' || rawSource === 'Field Zone Sweep') return 'Field Sweep';
  if (rawSource === 'Meta' || rawSource.includes('Meta')) return 'Meta';
  if (rawSource === 'Website' || rawSource.includes('Website')) return 'Website';
  if (rawSource === 'WhatsApp' || rawSource.includes('WhatsApp')) return 'WhatsApp';
  if (
    rawSource === 'Referral' ||
    rawSource === 'Apartment Referral' ||
    rawSource.includes('Referral')
  ) {
    return 'Referral';
  }
  return 'Other';
}

export function buildDefaultCheckpoints(
  activeSubStage: OpportunitySubStage,
  referenceTimestamp: string,
  options?: {
    markActiveCompleted?: boolean;
    skippedDemoReason?: string;
    activeDueDate?: string;
  }
): SubStageCheckpointRecord[] {
  const activeIdx = ALL_SUB_STAGES.findIndex((s) => s.key === activeSubStage);
  const resolvedActiveIdx = activeIdx >= 0 ? activeIdx : 0;

  return ALL_SUB_STAGES.map((meta, idx) => {
    if (
      idx < resolvedActiveIdx &&
      options?.skippedDemoReason &&
      (meta.key === 'CE_DEMO_OFFERED' ||
        meta.key === 'CE_DEMO_SCHEDULED' ||
        meta.key === 'CE_DEMO_COMPLETED')
    ) {
      return {
        subStage: meta.key,
        status: 'skipped',
        completedAt: referenceTimestamp,
        skippedReason: options.skippedDemoReason,
      };
    }
    if (idx < resolvedActiveIdx || (idx === resolvedActiveIdx && options?.markActiveCompleted)) {
      return {
        subStage: meta.key,
        status: 'completed',
        completedAt: referenceTimestamp,
      };
    }
    return {
      subStage: meta.key,
      status: 'pending',
      dueDate: idx === resolvedActiveIdx ? options?.activeDueDate : undefined,
    };
  });
}

// Reference "today" anchored to 2026-12-05 in Asia/Kolkata for consistent prototype demonstration
export const PROTOTYPE_TODAY = '2026-12-05';
export const IST_TIMEZONE = 'Asia/Kolkata';

export function getAsiaKolkataDateStr(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function addDaysToKolkataDate(baseDateStr: string, days: number): string {
  const base = new Date(`${baseDateStr.slice(0, 10)}T09:00:00+05:30`);
  base.setDate(base.getDate() + days);
  return getAsiaKolkataDateStr(base);
}

export function addWorkingDaysKolkata(baseDateStr: string, workingDays: number): string {
  const d = new Date(`${baseDateStr.slice(0, 10)}T09:00:00+05:30`);
  let added = 0;
  while (added < workingDays) {
    d.setDate(d.getDate() + 1);
    const dayOfWeek = d.getDay();
    if (dayOfWeek !== 0) {
      // Sunday skipped as non-working day in Indian field sales; Saturday is working
      added += 1;
    }
  }
  return getAsiaKolkataDateStr(d);
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
  });
}

export function formatFullDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isOverdue(dateStr?: string): boolean {
  if (!dateStr) return false;
  const day = dateStr.slice(0, 10);
  return day < PROTOTYPE_TODAY;
}

export function isToday(dateStr?: string): boolean {
  if (!dateStr) return false;
  return dateStr.slice(0, 10) === PROTOTYPE_TODAY;
}

export function isWithinDays(iso: string, days: number): boolean {
  const ref = new Date(`${PROTOTYPE_TODAY}T23:59:59+05:30`).getTime();
  const ts = new Date(iso).getTime();
  const diffDays = (ref - ts) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
}

export function isCheckpointOverdue(
  checkpoint: SubStageCheckpointRecord,
  opp: Opportunity
): boolean {
  if (checkpoint.status !== 'pending') return false;
  if (checkpoint.dueDate) return isOverdue(checkpoint.dueDate);
  if (checkpoint.subStage === opp.subStage && opp.nextActionDate && opp.disposition === 'OPEN') {
    return isOverdue(opp.nextActionDate);
  }
  return false;
}

export function getCheckpointCounts(opp: Opportunity) {
  const checkpoints = opp.checkpoints?.length
    ? opp.checkpoints
    : buildDefaultCheckpoints(opp.subStage || getDefaultSubStageForStage(opp.stage), opp.updatedAt);

  let completed = 0;
  let pending = 0;
  let skipped = 0;
  let overdue = 0;

  let stageCompleted = 0;
  let stagePending = 0;
  let stageSkipped = 0;
  let stageOverdue = 0;

  const currentStageKeys = new Set(SUB_STAGES_BY_STAGE[opp.stage].map((s) => s.key));

  for (const cp of checkpoints) {
    const inCurrentStage = currentStageKeys.has(cp.subStage);
    const cpOverdue = isCheckpointOverdue(cp, opp);

    if (cp.status === 'completed') {
      completed += 1;
      if (inCurrentStage) stageCompleted += 1;
    } else if (cp.status === 'skipped') {
      skipped += 1;
      if (inCurrentStage) stageSkipped += 1;
    } else {
      pending += 1;
      if (inCurrentStage) stagePending += 1;
      if (cpOverdue) {
        overdue += 1;
        if (inCurrentStage) stageOverdue += 1;
      }
    }
  }

  return {
    total: checkpoints.length,
    completed,
    pending,
    skipped,
    overdue,
    stageCompleted,
    stagePending,
    stageSkipped,
    stageOverdue,
  };
}

export function getDaysInCurrentStage(opp: Opportunity): number {
  const refMs = new Date(`${PROTOTYPE_TODAY}T23:59:59+05:30`).getTime();
  const enteredMs = new Date(opp.stageEnteredAt || opp.updatedAt || opp.createdAt).getTime();
  if (Number.isNaN(enteredMs)) return 0;
  const pausedMs = opp.pausedSlaDurationMs || 0;
  return Math.max(0, Math.floor((refMs - enteredMs - pausedMs) / (1000 * 60 * 60 * 24)));
}

export function getDaysInCurrentSubStage(opp: Opportunity): number {
  const refMs = new Date(`${PROTOTYPE_TODAY}T23:59:59+05:30`).getTime();
  const enteredMs = new Date(
    opp.subStageEnteredAt || opp.stageEnteredAt || opp.updatedAt || opp.createdAt
  ).getTime();
  if (Number.isNaN(enteredMs)) return 0;
  return Math.max(0, Math.floor((refMs - enteredMs) / (1000 * 60 * 60 * 24)));
}

export function computeSlaStatus(opp: Opportunity): SlaEvaluation {
  const cfg = STAGE_SLA_CONFIG[opp.stage];
  const refMs = new Date(`${PROTOTYPE_TODAY}T23:59:59+05:30`).getTime();
  const createdMs = new Date(opp.createdAt).getTime();
  const pausedMs = opp.pausedSlaDurationMs || 0;

  const activeCycleDaysElapsed = Number.isNaN(createdMs)
    ? 0
    : Math.max(0, Math.floor((refMs - createdMs - pausedMs) / (1000 * 60 * 60 * 24)));

  const stageDaysElapsed = getDaysInCurrentStage(opp);
  const subStageDaysElapsed = getDaysInCurrentSubStage(opp);

  if (opp.disposition === 'DEFERRED') {
    return {
      state: 'Paused (Deferred)',
      stageDaysElapsed: opp.deferredSnapshot
        ? Math.floor(opp.deferredSnapshot.elapsedStageMs / (1000 * 60 * 60 * 24))
        : stageDaysElapsed,
      subStageDaysElapsed,
      activeCycleDaysElapsed: opp.deferredSnapshot
        ? Math.floor(opp.deferredSnapshot.elapsedActiveCycleMs / (1000 * 60 * 60 * 24))
        : activeCycleDaysElapsed,
      targetDays: cfg.targetDays,
      maxDays: cfg.maxDays,
      isAtRisk: false,
      isBreached: false,
    };
  }

  if (opp.stage === 'VERIFIED_ONBOARDED') {
    return {
      state: 'Completed',
      stageDaysElapsed,
      subStageDaysElapsed,
      activeCycleDaysElapsed,
      targetDays: cfg.targetDays,
      maxDays: cfg.maxDays,
      isAtRisk: false,
      isBreached: false,
    };
  }

  if (opp.disposition !== 'OPEN') {
    return {
      state: 'Closed',
      stageDaysElapsed,
      subStageDaysElapsed,
      activeCycleDaysElapsed,
      targetDays: cfg.targetDays,
      maxDays: cfg.maxDays,
      isAtRisk: false,
      isBreached: false,
    };
  }

  if (cfg.maxDays > 0 && stageDaysElapsed > cfg.maxDays) {
    return {
      state: 'SLA Breached',
      stageDaysElapsed,
      subStageDaysElapsed,
      activeCycleDaysElapsed,
      targetDays: cfg.targetDays,
      maxDays: cfg.maxDays,
      isAtRisk: true,
      isBreached: true,
    };
  }

  if (cfg.targetDays > 0 && stageDaysElapsed > cfg.targetDays) {
    return {
      state: 'Target Exceeded',
      stageDaysElapsed,
      subStageDaysElapsed,
      activeCycleDaysElapsed,
      targetDays: cfg.targetDays,
      maxDays: cfg.maxDays,
      isAtRisk: true,
      isBreached: false,
    };
  }

  return {
    state: 'On Track',
    stageDaysElapsed,
    subStageDaysElapsed,
    activeCycleDaysElapsed,
    targetDays: cfg.targetDays,
    maxDays: cfg.maxDays,
    isAtRisk: false,
    isBreached: false,
  };
}

const NON_ENGAGEMENT_EVIDENCE_RE =
  /\b(no answer|unanswered|didn'?t pick|not reachable|switched off|missed call|left card|left brochure|phone number only|obtained phone|got phone|got number|watchman only|no reply|pending reply)\b/i;

const TWO_WAY_ACTIVITY_TYPES = new Set<ActivityType>([
  'Conversation',
  'Product introduction',
  'Demo completed',
  'Committee meeting',
  'Decision received',
  'Setup initiated',
  'Setup completed',
]);

export function validateStageTransition(params: {
  opp: Opportunity;
  toStage: OpportunityStage;
  buildingContacts: BuildingContact[];
  activities: Activity[];
  demos: DemoAppointment[];
  onboarding?: OnboardingRecord;
  adoption?: AdoptionSnapshot;
  evidenceSummary?: string;
  confirmTwoWayCommitteeResponse?: boolean;
  confirmCommitteeWillEvaluate?: boolean;
  skipDemoReason?: string;
  isManagerOverride?: boolean;
  overrideReason?: string;
}): { allowed: boolean; blockers: string[]; warnings: string[] } {
  const {
    opp,
    toStage,
    buildingContacts,
    activities,
    demos,
    onboarding,
    adoption,
    evidenceSummary = '',
    confirmTwoWayCommitteeResponse,
    confirmCommitteeWillEvaluate,
    skipDemoReason,
    isManagerOverride,
    overrideReason,
  } = params;

  const blockers: string[] = [];
  const warnings: string[] = [];

  if (opp.stage === toStage) {
    return { allowed: true, blockers: [], warnings: [] };
  }

  if (isManagerOverride) {
    if (!overrideReason?.trim()) {
      blockers.push('Manager override requires a mandatory audit reason.');
    }
    return {
      allowed: blockers.length === 0,
      blockers,
      warnings: ['Mandatory stage exit conditions overridden by authorised manager.'],
    };
  }

  const targetIdx = getStageIndex(toStage);

  // Rule 1: Leaving Prospecting -> Committee Engagement (or any higher stage)
  if (targetIdx >= 1) {
    const hasCommitteeContact = buildingContacts.some(
      (bc) => bc.buildingId === opp.buildingId && COMMITTEE_ROLES.has(bc.role)
    );
    if (!hasCommitteeContact) {
      blockers.push(
        'Identify and link at least one committee contact (President, Secretary, Treasurer, Committee member, Manager, or Champion).'
      );
    }

    if (NON_ENGAGEMENT_EVIDENCE_RE.test(evidenceSummary)) {
      blockers.push(
        'Unanswered messages, watchman drop-offs, or obtained phone numbers alone do not count as Committee Engagement.'
      );
    }

    const hasLoggedTwoWayActivity = activities.some(
      (a) =>
        a.buildingId === opp.buildingId &&
        (a.isTwoWayResponse ||
          TWO_WAY_ACTIVITY_TYPES.has(a.type) ||
          (a.subStage && a.subStage.startsWith('CE_'))) &&
        !NON_ENGAGEMENT_EVIDENCE_RE.test(`${a.outcome} ${a.notes}`)
    );

    const hasConfirmedTwoWay =
      Boolean(opp.stageFields?.twoWayConversationConfirmed) ||
      opp.stageFields?.initialOutreachOutcome === 'Conversation established';

    if (!hasLoggedTwoWayActivity && !confirmTwoWayCommitteeResponse && !hasConfirmedTwoWay) {
      blockers.push(
        'Confirm that a relevant committee member has responded and a two-way conversation about Ivakus has started.'
      );
    }
  }

  // Rule 2: Leaving Committee Engagement -> Decision & Onboarding (or Verified Onboarded)
  if (targetIdx >= 2) {
    const checkpoints = opp.checkpoints || [];
    const demoCompletedCp = checkpoints.find((c) => c.subStage === 'CE_DEMO_COMPLETED');
    const demoScheduledCp = checkpoints.find((c) => c.subStage === 'CE_DEMO_SCHEDULED');
    const hasCompletedDemo = demos.some(
      (d) =>
        d.buildingId === opp.buildingId &&
        (d.status === 'Completed' || (d.status as string) === 'Held')
    );
    const demoDoneOrSkipped =
      hasCompletedDemo ||
      demoCompletedCp?.status === 'completed' ||
      (demoCompletedCp?.status === 'skipped' && Boolean(demoCompletedCp.skippedReason)) ||
      (demoScheduledCp?.status === 'skipped' && Boolean(demoScheduledCp.skippedReason)) ||
      Boolean(skipDemoReason?.trim());

    if (!demoDoneOrSkipped) {
      blockers.push(
        'Complete a Demo or explicitly skip the Demo checkpoints with a recorded reason (committee ready to proceed without demo).'
      );
    }

    const interestCp = checkpoints.find(
      (c) => c.subStage === 'CE_FOLLOWUP_INTEREST_CONFIRMATION'
    );
    if (
      opp.stage === 'COMMITTEE_ENGAGEMENT' &&
      interestCp?.status !== 'completed' &&
      !confirmCommitteeWillEvaluate
    ) {
      blockers.push(
        'Confirm that the committee has indicated it will evaluate adoption or is ready to proceed.'
      );
    }
  }

  // Rule 3: Entering Verified Onboarded
  if (toStage === 'VERIFIED_ONBOARDED') {
    const allChecks =
      onboarding &&
      onboarding.checks.communityLinked &&
      onboarding.checks.committeeOwnerVerified &&
      onboarding.checks.flatsConfigured &&
      onboarding.checks.invitePathTested;

    if (!allChecks) {
      blockers.push(
        'Apartment configuration must pass all 4 verification checks (apartment workspace linked, owner verified, flats configured, invite path tested).'
      );
    }

    const joinedCount = adoption?.residentsJoined ?? 0;
    if (joinedCount < 1) {
      blockers.push(
        `At least 1 resident must have joined Ivakus before entering Onboarded (currently ${joinedCount} residents joined).`
      );
    }
  }

  return {
    allowed: blockers.length === 0,
    blockers,
    warnings,
  };
}

export function getNextStageKey(stage: OpportunityStage): OpportunityStage | null {
  const idx = getStageIndex(stage);
  if (idx < 0 || idx >= PIPELINE_STAGES.length - 1) return null;
  return PIPELINE_STAGES[idx + 1].key;
}

export function getStageExitBlockerSummary(params: {
  opp: Opportunity;
  buildingContacts: BuildingContact[];
  activities: Activity[];
  demos: DemoAppointment[];
  onboarding?: OnboardingRecord;
  adoption?: AdoptionSnapshot;
}): {
  nextStage: OpportunityStage | null;
  readyToAdvance: boolean;
  blockers: string[];
  blockingSubStageLabel: string;
} {
  const nextStage = getNextStageKey(params.opp.stage);
  if (!nextStage) {
    return {
      nextStage: null,
      readyToAdvance: false,
      blockers: [],
      blockingSubStageLabel: 'Onboarded',
    };
  }
  const validation = validateStageTransition({
    ...params,
    toStage: nextStage,
  });
  const currentSubLabel = getSubStageMeta(params.opp.subStage).label;
  return {
    nextStage,
    readyToAdvance: validation.allowed,
    blockers: validation.blockers,
    blockingSubStageLabel: currentSubLabel,
  };
}

export function mapPipelineToEnablementStages(
  stage: OpportunityStage,
  subStage?: OpportunitySubStage
): MarketingEnablementStage[] {
  if (stage === 'PROSPECTING') {
    if (
      subStage === 'PROSP_INITIAL_INTERACTION' ||
      subStage === 'PROSP_COMMITTEE_CONTACT_IDENTIFIED' ||
      subStage === 'PROSP_COMMITTEE_OUTREACH' ||
      subStage === 'PROSP_AWAITING_RESPONSE'
    ) {
      return ['IDENTIFIED', 'CONTACTED'];
    }
    return ['IDENTIFIED'];
  }
  if (stage === 'COMMITTEE_ENGAGEMENT') {
    if (
      subStage === 'CE_DEMO_OFFERED' ||
      subStage === 'CE_DEMO_SCHEDULED' ||
      subStage === 'CE_DEMO_COMPLETED' ||
      subStage === 'CE_FOLLOWUP_INTEREST_CONFIRMATION'
    ) {
      return ['QUALIFIED', 'EVALUATING'];
    }
    return ['CONTACTED', 'QUALIFIED'];
  }
  if (stage === 'DECISION_ONBOARDING') {
    if (
      subStage === 'DO_APPROVAL_RECEIVED' ||
      subStage === 'DO_SETUP_INITIATED' ||
      subStage === 'DO_SETUP_PENDING' ||
      subStage === 'DO_SETUP_COMPLETED'
    ) {
      return ['SETUP_IN_PROGRESS'];
    }
    return ['EVALUATING'];
  }
  return ['VERIFIED_ONBOARDED'];
}

export function getPrimaryOpportunity(
  opportunities: Opportunity[],
  buildingId: string
): Opportunity | undefined {
  const forBuilding = opportunities.filter((o) => o.buildingId === buildingId);
  if (forBuilding.length === 0) return undefined;
  const openOne = forBuilding.find((o) => o.disposition === 'OPEN');
  if (openOne) return openOne;
  return [...forBuilding].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  )[0];
}

export function findDuplicateCandidates(
  buildings: Building[],
  name: string,
  locality: string,
  excludeBuildingId?: string
): { building: Building; reason: string }[] {
  const clean = name.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  if (clean.length < 3) return [];
  const words = clean
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 2 &&
        ![
          'residency',
          'apartments',
          'apts',
          'heights',
          'towers',
          'enclave',
          'nilayam',
        ].includes(w)
    );

  const matches: { building: Building; reason: string }[] = [];
  for (const b of buildings) {
    if (b.id === excludeBuildingId) continue;
    const bClean = b.name.toLowerCase().replace(/[^a-z0-9\s]/g, '');
    const sameLocality = b.locality.toLowerCase() === locality.toLowerCase();
    const sharedWord = words.some((w) => bClean.includes(w));
    const exactOrSub = bClean.includes(clean) || clean.includes(bClean);

    if (exactOrSub) {
      matches.push({ building: b, reason: `Very similar building name in ${b.locality}` });
    } else if (sameLocality && sharedWord) {
      matches.push({
        building: b,
        reason: `Matching keyword & same locality (${b.locality})`,
      });
    }
  }
  return matches;
}

export function findContactByPhone(contacts: Contact[], phone: string): Contact | undefined {
  const digits = phone.replace(/\D/g, '').slice(-10);
  if (digits.length < 8) return undefined;
  return contacts.find((c) => c.phone.replace(/\D/g, '').slice(-10) === digits);
}

export function generatePublicRef(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `apt_${suffix}`;
}

export function isAssetDistributionReady(status: MarketingAsset['status']): boolean {
  return status === 'Approved' || status === 'Published';
}

export function isAssetPendingApproval(status: MarketingAsset['status']): boolean {
  return status === 'Under Review' || status === 'AI Generated';
}

export interface StageAssetPlaybookContext {
  contactRole?: string;
  preferredLanguage?: 'Telugu' | 'English' | 'Mixed';
  recentDemoObjections?: string[];
  hasScheduledDemo?: boolean;
}

export interface StageAssetPlaybookStatus {
  recommendedAssets: MarketingAsset[];
  approvedRecommended: MarketingAsset[];
  internalGuidanceAssets: MarketingAsset[];
  sharedAssetIds: Set<string>;
  sharedStageAssets: MarketingAsset[];
  missingApprovedAssets: MarketingAsset[];
  pendingApprovalAssets: MarketingAsset[];
  requiredCreationAssets: MarketingAsset[];
  recommendationReasons: Record<string, string[]>;
  buildingShares: AssetShareEvent[];
  lastShare?: AssetShareEvent;
  primaryMissingAsset?: MarketingAsset;
}

export function getStageAssetStatus(
  building: Building,
  opp: Opportunity | undefined,
  assets: MarketingAsset[],
  assetShares: AssetShareEvent[],
  adoption?: AdoptionSnapshot,
  context?: StageAssetPlaybookContext
): StageAssetPlaybookStatus {
  const stage: OpportunityStage = opp?.stage ?? 'PROSPECTING';
  const mappedEnablementStages = mapPipelineToEnablementStages(stage, opp?.subStage);
  const primaryEnablementStage = mappedEnablementStages[mappedEnablementStages.length - 1];

  const buildingShares = assetShares
    .filter((s) => s.buildingId === building.id)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const sharedAssetIds = new Set(buildingShares.map((s) => s.assetId));

  const objectionParts = [
    opp?.mainObjection || '',
    ...(context?.recentDemoObjections || []),
  ];
  const objectionLower = objectionParts.join(' ').toLowerCase();
  const roleLower = (context?.contactRole || '').toLowerCase();
  const prefLang = context?.preferredLanguage;
  const isZeroJoined = adoption ? adoption.residentsJoined === 0 : false;
  const isDormant = adoption ? adoption.isDormant : false;

  const isInternalOnly = (a: MarketingAsset) =>
    a.distributionChannels?.includes('Internal Only') ||
    a.targetAudience === 'Internal Field Rep';

  const stageMatchingAll = assets.filter(
    (a) =>
      a.status !== 'Archived' &&
      a.status !== 'Rejected' &&
      (a.linkedBuildingId === building.id ||
        mappedEnablementStages.includes(a.primaryStage) ||
        (a.targetStages || []).some((ts) => mappedEnablementStages.includes(ts)))
  );

  const internalGuidanceAssets = stageMatchingAll.filter(
    (a) => isInternalOnly(a) && isAssetDistributionReady(a.status)
  );
  const candidates = stageMatchingAll.filter((a) => !isInternalOnly(a));

  const recommendationReasons: Record<string, string[]> = {};

  const scoreAsset = (a: MarketingAsset): number => {
    let score = 0;
    const reasons: string[] = [];

    if (a.linkedBuildingId === building.id) {
      score += 60;
      reasons.push(`Customised for ${building.name}`);
    }
    if (a.primaryStage === primaryEnablementStage) {
      score += 25;
      reasons.push(`Primary ${getStageMeta(stage).shortLabel} stage asset`);
    } else {
      reasons.push(`Fit for ${getStageMeta(stage).shortLabel}`);
    }
    if (isAssetDistributionReady(a.status)) score += 20;

    if (roleLower && a.targetAudience.toLowerCase().includes(roleLower)) {
      score += 35;
      reasons.push(`Matches ${context?.contactRole} role`);
    }
    if (prefLang === 'Telugu' && a.language === 'Telugu') {
      score += 20;
      reasons.push('Telugu version preferred');
    } else if (prefLang === 'English' && a.language === 'English') {
      score += 20;
      reasons.push('English version preferred');
    } else if (a.language === 'Telugu + English') {
      score += 8;
    }

    if (
      context?.hasScheduledDemo &&
      a.situations.some((s) => s.toLowerCase().includes('demo'))
    ) {
      score += 25;
      reasons.push('Upcoming demo scheduled');
    }

    const situationsStr = `${(a.situations || []).join(' ')} ${a.objectionCategory || ''}`.toLowerCase();
    if (objectionLower.includes('elderly') && situationsStr.includes('elderly')) {
      score += 40;
      reasons.push('Addresses elderly residents objection');
    }
    if (objectionLower.includes('privacy') && situationsStr.includes('privacy')) {
      score += 40;
      reasons.push('Addresses financial privacy objection');
    }
    if (
      (objectionLower.includes('bookkeeping') ||
        objectionLower.includes('excel') ||
        objectionLower.includes('balance')) &&
      (situationsStr.includes('excel') || situationsStr.includes('bookkeeping'))
    ) {
      score += 35;
      reasons.push('Addresses Excel / bookkeeping objection');
    }
    if (objectionLower.includes('whatsapp') && situationsStr.includes('whatsapp')) {
      score += 35;
      reasons.push('Addresses WhatsApp vs Ivakus objection');
    }
    if (objectionLower.includes('free') && situationsStr.includes('free')) {
      score += 35;
      reasons.push('Clarifies free-forever model');
    }
    if (
      (isZeroJoined || isDormant) &&
      (situationsStr.includes('zero') || situationsStr.includes('dormancy'))
    ) {
      score += 40;
      reasons.push(isZeroJoined ? '0 residents joined recovery' : 'Dormant apartment recovery');
    }

    if (a.mediaFormat === 'Video Explainer' || a.mediaFormat === 'Invite Kit') score += 8;

    recommendationReasons[a.id] = reasons;
    return score;
  };

  const recommendedAssets = [...candidates].sort((a, b) => scoreAsset(b) - scoreAsset(a));
  const approvedRecommended = recommendedAssets.filter((a) =>
    isAssetDistributionReady(a.status)
  );
  const sharedStageAssets = approvedRecommended.filter((a) => sharedAssetIds.has(a.id));
  const missingApprovedAssets = approvedRecommended.filter(
    (a) => !sharedAssetIds.has(a.id)
  );
  const pendingApprovalAssets = recommendedAssets.filter((a) =>
    isAssetPendingApproval(a.status)
  );
  const requiredCreationAssets = recommendedAssets.filter(
    (a) => a.status === 'Required' || a.status === 'Draft'
  );

  return {
    recommendedAssets,
    approvedRecommended,
    internalGuidanceAssets,
    sharedAssetIds,
    sharedStageAssets,
    missingApprovedAssets,
    pendingApprovalAssets,
    requiredCreationAssets,
    recommendationReasons,
    buildingShares,
    lastShare: buildingShares[0],
    primaryMissingAsset: missingApprovedAssets[0] || pendingApprovalAssets[0],
  };
}

export function canGenerateResidentInviteQr(
  building: Building | undefined,
  opp: Opportunity | undefined,
  onboarding:
    | { productCommunityId?: string; checks?: { communityLinked?: boolean; invitePathTested?: boolean } }
    | undefined
): { allowed: boolean; reason: string; productCommunityId?: string } {
  if (!building) {
    return { allowed: false, reason: 'Select a building first.' };
  }
  if (!onboarding || !onboarding.productCommunityId) {
    return {
      allowed: false,
      reason:
        'Resident Invite QR blocked: Building must initiate Setup in Decision & Onboarding and receive a verified productCommunityId first. Use Public Enquiry QR (IVK-109) or Feature Demo QR (IVK-312) for earlier stages.',
    };
  }
  if (
    opp &&
    opp.stage !== 'DECISION_ONBOARDING' &&
    opp.stage !== 'VERIFIED_ONBOARDED'
  ) {
    return {
      allowed: false,
      reason:
        'Resident Invite QR is restricted to Decision & Onboarding (Setup) or Onboarded buildings.',
    };
  }
  if (!onboarding.checks?.communityLinked) {
    return {
      allowed: false,
      reason: 'Apartment workspace link check is not yet verified in Onboarding.',
    };
  }
  return {
    allowed: true,
    reason: `Verified destination: apartment workspace ${onboarding.productCommunityId}`,
    productCommunityId: onboarding.productCommunityId,
  };
}

export function buildPersonalizedAssetMessage(
  asset: MarketingAsset,
  building: Building,
  contact?: Contact
): string {
  const greetingName = contact?.fullName ? ` ${contact.fullName}` : '';
  const assetLink = `https://ivakus.in/kit/${asset.qrCodeRef}?b=${building.publicRef}`;
  const preferEnglish =
    contact?.preferredLanguage === 'English' || asset.language === 'English';
  const preferTeluguOnly =
    contact?.preferredLanguage === 'Telugu' && asset.language !== 'English';

  if (preferEnglish) {
    return `Namaste${greetingName}! Regarding ${building.name} (${building.estimatedFlats} flats, ${building.locality}):\n\n*${asset.headlineEn}*\n${asset.bodyEn}\n\nOpen Material: ${assetLink}\n\n— Ivakus Tirupati Team (Core app is 100% free forever for standalone apartments)`;
  }

  if (preferTeluguOnly) {
    return `నమస్కారం${greetingName}! ${building.name} (${building.estimatedFlats} ఫ్లాట్లు, ${building.locality}) కోసం:\n\n*${asset.headlineTe}*\n${asset.bodyTe}\n\nలింక్: ${assetLink}\n\n— Ivakus తిరుపతి టీమ్`;
  }

  return `నమస్కారం${greetingName}! ${building.name} (${building.estimatedFlats} ఫ్లాట్లు, ${building.locality}) కోసం:\n\n*${asset.headlineTe}*\n${asset.bodyTe}\n\n${asset.headlineEn}\n${asset.bodyEn}\n\nOpen / Watch: ${assetLink}\n\n— Ivakus Tirupati Team`;
}

export const SPEND_CATEGORIES = [
  'Executive Salaries',
  'Ads & Print',
  'Content Production & Editing',
  'Field Ops & Travel',
  'Other / Misc',
] as const;

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function isPhysicalVisitActivity(a: Activity): boolean {
  return a.type === 'Field visit' || a.type === 'Watchman interaction';
}

export function classifyVisitKind(
  activity: Activity,
  allActivitiesForBuilding: Activity[]
): 'New Lead' | 'Follow-up' {
  if (activity.visitKind) return activity.visitKind;
  if (
    activity.subStage === 'PROSP_BUILDING_IDENTIFIED' ||
    activity.subStage === 'PROSP_BASIC_DETAILS_CAPTURED' ||
    activity.subStage === 'PROSP_INITIAL_INTERACTION'
  ) {
    return 'New Lead';
  }
  const physicalSorted = allActivitiesForBuilding
    .filter(isPhysicalVisitActivity)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  if (physicalSorted[0]?.id === activity.id) {
    return 'New Lead';
  }
  return 'Follow-up';
}

export function countWorkingDaysInWindow(
  startDateStr: string,
  endDateStr: string
): number {
  const start = new Date(`${startDateStr.slice(0, 10)}T09:00:00+05:30`);
  const end = new Date(`${endDateStr.slice(0, 10)}T09:00:00+05:30`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 1;
  }
  let count = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    if (cursor.getDay() !== 0) count += 1; // Mon-Sat working days
    cursor.setDate(cursor.getDate() + 1);
  }
  return Math.max(1, count);
}

export interface SubStageFieldSummary {
  mandatory: number;
  optional: number;
  conditional: number;
  system: number;
}

export const SUB_STAGE_FIELD_COUNTS: Record<OpportunitySubStage, SubStageFieldSummary> = {
  // Stage 1 — Prospecting
  PROSP_BUILDING_IDENTIFIED: { mandatory: 3, optional: 1, conditional: 0, system: 0 },
  PROSP_BASIC_DETAILS_CAPTURED: { mandatory: 4, optional: 2, conditional: 0, system: 0 },
  PROSP_QUALIFICATION_COMPLETED: { mandatory: 2, optional: 2, conditional: 0, system: 1 },
  PROSP_INITIAL_INTERACTION: { mandatory: 2, optional: 1, conditional: 0, system: 0 },
  PROSP_COMMITTEE_CONTACT_IDENTIFIED: { mandatory: 1, optional: 0, conditional: 0, system: 0 },
  PROSP_COMMITTEE_OUTREACH: { mandatory: 2, optional: 0, conditional: 0, system: 0 },
  PROSP_AWAITING_RESPONSE: { mandatory: 2, optional: 0, conditional: 0, system: 0 },
  // Stage 2 — Committee Engagement
  CE_INITIAL_CONVERSATION: { mandatory: 2, optional: 0, conditional: 0, system: 0 },
  CE_CURRENT_PROCESS_UNDERSTOOD: { mandatory: 2, optional: 1, conditional: 0, system: 0 },
  CE_PRODUCT_INTRODUCTION: { mandatory: 1, optional: 1, conditional: 0, system: 0 },
  CE_DEMO_OFFERED: { mandatory: 1, optional: 1, conditional: 1, system: 0 },
  CE_DEMO_SCHEDULED: { mandatory: 0, optional: 1, conditional: 2, system: 0 },
  CE_DEMO_COMPLETED: { mandatory: 0, optional: 1, conditional: 1, system: 0 },
  CE_FOLLOWUP_INTEREST_CONFIRMATION: { mandatory: 2, optional: 1, conditional: 0, system: 0 },
  // Stage 3 — Decision & Onboarding
  DO_COMMITTEE_DISCUSSION_PENDING: { mandatory: 2, optional: 0, conditional: 0, system: 0 },
  DO_COMMITTEE_FEEDBACK_RECEIVED: { mandatory: 1, optional: 1, conditional: 0, system: 0 },
  DO_OBJECTIONS_RESOLUTION: { mandatory: 1, optional: 2, conditional: 0, system: 0 },
  DO_DECISION_PENDING: { mandatory: 2, optional: 0, conditional: 0, system: 0 },
  DO_APPROVAL_RECEIVED: { mandatory: 1, optional: 1, conditional: 0, system: 0 },
  DO_SETUP_INITIATED: { mandatory: 1, optional: 0, conditional: 0, system: 5 },
  DO_SETUP_PENDING: { mandatory: 0, optional: 0, conditional: 2, system: 0 },
  DO_SETUP_COMPLETED: { mandatory: 0, optional: 0, conditional: 0, system: 7 },
  // Stage 4 — Verified Onboarded
  VO_APARTMENT_VERIFIED: { mandatory: 0, optional: 0, conditional: 0, system: 2 },
  VO_COMMITTEE_ACCESS_VERIFIED: { mandatory: 0, optional: 0, conditional: 0, system: 2 },
  VO_RESIDENT_ADOPTION_VERIFIED: { mandatory: 0, optional: 0, conditional: 0, system: 2 },
  VO_ACQUISITION_COMPLETED: { mandatory: 0, optional: 0, conditional: 0, system: 3 },
};

export function validateSubStageCompletion(params: {
  subStage: OpportunitySubStage;
  building: Building;
  opp: Opportunity;
  buildingContacts: BuildingContact[];
  contacts: Contact[];
  demos: DemoAppointment[];
  onboarding?: OnboardingRecord;
  adoption?: AdoptionSnapshot;
}): { allowed: boolean; missing: string[] } {
  const { subStage, building, opp, buildingContacts, contacts, demos, onboarding, adoption } =
    params;
  const missing: string[] = [];
  const sf = opp.stageFields || {};
  const qi = building.qualificationInputs;
  const linkedContacts = buildingContacts
    .filter((bc) => bc.buildingId === building.id)
    .map((bc) => ({
      link: bc,
      contact: contacts.find((c) => c.id === bc.contactId),
    }));
  const hasCommitteeContact = linkedContacts.some(
    (x) =>
      COMMITTEE_ROLES.has(x.link.role) &&
      Boolean(x.contact?.phone && !x.contact.phone.includes('00000'))
  );

  switch (subStage) {
    case 'PROSP_BUILDING_IDENTIFIED': {
      if (!building.name.trim()) missing.push('Building name');
      if (!building.locality) missing.push('Locality');
      if (!building.prospectSource) missing.push('Lead source');
      break;
    }
    case 'PROSP_BASIC_DETAILS_CAPTURED': {
      if (!building.estimatedFlats || building.estimatedFlats <= 0) {
        missing.push('Number of flats');
      }
      const primary = linkedContacts[0];
      if (!primary?.contact?.fullName?.trim()) {
        missing.push('Contact name');
      }
      if (!primary?.link?.role) {
        missing.push('Contact role');
      } else if (primary.link.role === 'Other' && !primary.link.roleOther?.trim()) {
        missing.push('Specify Other contact role');
      }
      const rawPhone = primary?.contact?.phone?.replace(/\D/g, '') || '';
      if (!rawPhone || /^0+$/.test(rawPhone) || rawPhone.length < 8) {
        missing.push('Valid contact phone');
      }
      break;
    }
    case 'PROSP_QUALIFICATION_COMPLETED': {
      if (!qi?.watchmanAvailable) {
        missing.push('Watchman available (Yes/No/Unknown)');
      }
      if (!qi?.whatsappUsage) {
        missing.push('WhatsApp usage (Yes/No/Unknown)');
      }
      break;
    }
    case 'PROSP_INITIAL_INTERACTION': {
      const hasPerson =
        Boolean(sf.initialInteractionPersonName?.trim()) || linkedContacts.length > 0;
      if (!hasPerson) missing.push('Person met / contact name');
      if (
        sf.initialInteractionPersonRole === 'Other' &&
        !sf.initialInteractionPersonRoleOther?.trim()
      ) {
        missing.push('Specify contact role');
      }
      break;
    }
    case 'PROSP_COMMITTEE_CONTACT_IDENTIFIED': {
      if (!hasCommitteeContact) {
        missing.push('Linked committee contact (President, Secretary, Treasurer, or Member) with phone');
      }
      break;
    }
    case 'PROSP_COMMITTEE_OUTREACH': {
      if (!sf.initialOutreachOutcome) {
        missing.push('Initial outreach outcome');
      } else if (
        sf.initialOutreachOutcome === 'Other' &&
        !sf.initialOutreachOutcomeOther?.trim()
      ) {
        missing.push('Specify Other outreach outcome');
      }
      if (!opp.nextAction?.trim() || !opp.nextActionDate) {
        missing.push('Next action and due date');
      }
      break;
    }
    case 'PROSP_AWAITING_RESPONSE': {
      if (
        sf.initialOutreachOutcome === 'No answer' ||
        sf.initialOutreachOutcome === 'Message sent'
      ) {
        if (!sf.twoWayConversationConfirmed) {
          missing.push('Two-way committee response confirmed (unanswered message cannot advance)');
        }
      } else if (!sf.twoWayConversationConfirmed && sf.initialOutreachOutcome !== 'Conversation established') {
        missing.push('Confirm two-way committee conversation has started');
      }
      if (!opp.nextAction?.trim() || !opp.nextActionDate) {
        missing.push('Next action and due date');
      }
      break;
    }
    case 'CE_INITIAL_CONVERSATION': {
      if (!sf.initialConversationSummary?.trim()) {
        missing.push('Conversation summary');
      }
      if (!opp.nextAction?.trim() || !opp.nextActionDate) {
        missing.push('Next action and due date');
      }
      break;
    }
    case 'CE_CURRENT_PROCESS_UNDERSTOOD': {
      if (!sf.currentMoneyTrackingMethod) {
        missing.push('Current money tracking method');
      } else if (
        sf.currentMoneyTrackingMethod === 'Other' &&
        !sf.currentMoneyTrackingMethodOther?.trim()
      ) {
        missing.push('Specify Other tracking method');
      }
      if (!sf.mainProblemIdentified) {
        missing.push('Main problem identified');
      } else if (
        sf.mainProblemIdentified === 'Other' &&
        !sf.mainProblemIdentifiedOther?.trim()
      ) {
        missing.push('Specify Other problem');
      }
      break;
    }
    case 'CE_PRODUCT_INTRODUCTION': {
      if (!sf.ivakusIntroduced) {
        missing.push('Confirm Ivakus features introduced');
      }
      break;
    }
    case 'CE_DEMO_OFFERED': {
      if (!opp.nextAction?.trim() || !opp.nextActionDate) {
        missing.push('Next action and due date');
      }
      break;
    }
    case 'CE_DEMO_SCHEDULED': {
      const hasDemo = demos.some(
        (d) =>
          d.buildingId === building.id &&
          (d.status === 'Scheduled' || d.status === 'Completed' || d.status === 'Rescheduled')
      );
      if (!hasDemo && sf.demoStatus !== 'Skipped' && sf.demoStatus !== 'Scheduled' && sf.demoStatus !== 'Completed') {
        missing.push('Demo date/time scheduled (or skip demo with reason)');
      }
      break;
    }
    case 'CE_DEMO_COMPLETED': {
      const hasCompletedDemo = demos.some(
        (d) => d.buildingId === building.id && (d.status === 'Completed' || (d.status as string) === 'Held')
      );
      if (!hasCompletedDemo && sf.demoStatus !== 'Completed' && sf.demoStatus !== 'Skipped') {
        missing.push('Record completed demo outcome (or skip demo with reason)');
      }
      break;
    }
    case 'CE_FOLLOWUP_INTEREST_CONFIRMATION': {
      if (!sf.interestLevel) {
        missing.push('Committee interest level');
      }
      if (!opp.nextAction?.trim() || !opp.nextActionDate) {
        missing.push('Next action and due date');
      }
      break;
    }
    case 'DO_COMMITTEE_DISCUSSION_PENDING':
    case 'DO_DECISION_PENDING': {
      if (!sf.decisionStatus) {
        missing.push('Decision status');
      }
      if (sf.decisionStatus !== 'Approved' && sf.decisionStatus !== 'Rejected' && !sf.expectedDecisionDate) {
        missing.push('Expected decision / follow-up date');
      }
      if (!opp.nextAction?.trim() || !opp.nextActionDate) {
        missing.push('Next action and due date');
      }
      break;
    }
    case 'DO_COMMITTEE_FEEDBACK_RECEIVED': {
      if (!sf.decisionStatus) {
        missing.push('Decision status');
      }
      break;
    }
    case 'DO_OBJECTIONS_RESOLUTION': {
      if (!opp.nextAction?.trim() || !opp.nextActionDate) {
        missing.push('Next action and due date');
      }
      break;
    }
    case 'DO_APPROVAL_RECEIVED': {
      if (sf.decisionStatus !== 'Approved') {
        missing.push('Decision status must be set to Approved');
      }
      break;
    }
    case 'DO_SETUP_INITIATED': {
      if (!opp.nextAction?.trim() || !opp.nextActionDate) {
        missing.push('Next action and due date');
      }
      break;
    }
    case 'DO_SETUP_PENDING': {
      if (sf.setupPendingReason === 'Other' && !sf.setupPendingReasonOther?.trim()) {
        missing.push('Specify Other setup pending reason');
      }
      break;
    }
    case 'DO_SETUP_COMPLETED': {
      const checksDone =
        onboarding &&
        onboarding.checks.communityLinked &&
        onboarding.checks.committeeOwnerVerified &&
        onboarding.checks.flatsConfigured &&
        onboarding.checks.invitePathTested;
      if (!checksDone) missing.push('4-point apartment configuration verification');
      if ((adoption?.residentsJoined ?? 0) < 1) {
        missing.push('At least 1 resident joined');
      }
      break;
    }
    default:
      break;
  }

  return { allowed: missing.length === 0, missing };
}

export const PIPELINE_STAGE_ORDER: Record<OpportunityStage, number> = {
  PROSPECTING: 1,
  COMMITTEE_ENGAGEMENT: 2,
  DECISION_ONBOARDING: 3,
  VERIFIED_ONBOARDED: 4,
};

export interface PipelineStepCatalogItem {
  stage: OpportunityStage;
  stageOrder: number;
  stageLabel: string;
  stageShortLabel: string;
  stepId: SimplifiedStepId;
  stepOrder: number;
  stepNumberLabel: string;
  stepShortTitle: string;
  stepTitle: string;
  stepSubtitle: string;
  defaultEnablementStage: MarketingEnablementStage;
}

export function mapSimplifiedStepToEnablementStage(
  stepId: SimplifiedStepId
): MarketingEnablementStage {
  switch (stepId) {
    case 'P1_BUILDING_GATE':
    case 'P2_COMMITTEE_CONTACT':
      return 'IDENTIFIED';
    case 'P3_OUTREACH_REPLY':
      return 'CONTACTED';
    case 'C1_PAIN_AND_PITCH':
    case 'C3_INTEREST':
      return 'QUALIFIED';
    case 'C2_DEMO':
    case 'D1_FEEDBACK_DOUBTS':
    case 'D2_APPROVAL':
      return 'EVALUATING';
    case 'D3_LIVE_SETUP':
      return 'SETUP_IN_PROGRESS';
    case 'V1_VERIFIED_ONBOARDED':
      return 'VERIFIED_ONBOARDED';
  }
}

export function mapEnablementStageToPipelineStage(
  stage: MarketingEnablementStage | OpportunityStage
): OpportunityStage {
  if (
    stage === 'PROSPECTING' ||
    stage === 'COMMITTEE_ENGAGEMENT' ||
    stage === 'DECISION_ONBOARDING' ||
    stage === 'VERIFIED_ONBOARDED'
  ) {
    return stage;
  }
  switch (stage) {
    case 'IDENTIFIED':
    case 'CONTACTED':
      return 'PROSPECTING';
    case 'QUALIFIED':
      return 'COMMITTEE_ENGAGEMENT';
    case 'EVALUATING':
    case 'SETUP_IN_PROGRESS':
      return 'DECISION_ONBOARDING';
  }
}

export const ALL_PIPELINE_STEPS_FLAT: PipelineStepCatalogItem[] = PIPELINE_STAGES.flatMap((ps) => {
  const stageOrder = PIPELINE_STAGE_ORDER[ps.key];
  const steps = SIMPLIFIED_STEPS_BY_STAGE[ps.key] || [];
  return steps.map((st) => ({
    stage: ps.key,
    stageOrder,
    stageLabel: `${stageOrder}. ${ps.shortLabel}`,
    stageShortLabel: ps.shortLabel,
    stepId: st.id,
    stepOrder: st.order,
    stepNumberLabel: `${stageOrder}.${st.order} ${st.shortTitle}`,
    stepShortTitle: st.shortTitle,
    stepTitle: st.title,
    stepSubtitle: st.subtitle,
    defaultEnablementStage: mapSimplifiedStepToEnablementStage(st.id),
  }));
});

export function getPipelineStepCatalogItem(stepId: SimplifiedStepId): PipelineStepCatalogItem {
  return (
    ALL_PIPELINE_STEPS_FLAT.find((item) => item.stepId === stepId) || ALL_PIPELINE_STEPS_FLAT[0]
  );
}

export interface AssetPipelineMapping {
  stage: OpportunityStage;
  stageOrder: number;
  stageShortLabel: string;
  stageNumberLabel: string;
  stepId: SimplifiedStepId;
  stepOrder: number;
  stepNumberLabel: string;
  stepShortTitle: string;
  stepTitle: string;
  sortRank: number;
}

export function inferStepIdForMarketingAsset(asset: MarketingAsset): SimplifiedStepId {
  if (asset.salesStepId) return asset.salesStepId;
  const titleLower = `${asset.title} ${asset.purpose || ''} ${asset.category}`.toLowerCase();

  switch (asset.primaryStage) {
    case 'IDENTIFIED':
      if (
        asset.targetAudience === 'Internal Field Rep' ||
        /committee|contact|finder|directory|decision maker|president|secretary|treasurer/.test(
          titleLower
        )
      ) {
        return 'P2_COMMITTEE_CONTACT';
      }
      return 'P1_BUILDING_GATE';

    case 'CONTACTED':
      if (
        asset.category === 'Role Pitch' &&
        (asset.targetAudience === 'President' ||
          asset.targetAudience === 'Secretary' ||
          asset.targetAudience === 'Treasurer')
      ) {
        return 'C1_PAIN_AND_PITCH';
      }
      return 'P3_OUTREACH_REPLY';

    case 'QUALIFIED':
      if (
        asset.assetFormat === 'Video' ||
        asset.assetFormat === 'Presentation' ||
        asset.assetFormat === 'Product tutorial' ||
        /demo|walkthrough/.test(titleLower)
      ) {
        return 'C2_DEMO';
      }
      if (asset.category === 'Follow-up' || /follow|interest|senior|elderly/.test(titleLower)) {
        return 'C3_INTEREST';
      }
      return 'C1_PAIN_AND_PITCH';

    case 'EVALUATING':
      if (
        asset.category === 'Objection Handling' ||
        asset.category === 'Comparison' ||
        /objection|doubt|whatsapp|excel|privacy|elderly|free|faq/.test(titleLower)
      ) {
        return 'D1_FEEDBACK_DOUBTS';
      }
      if (
        asset.assetFormat === 'Video' ||
        asset.assetFormat === 'Presentation' ||
        asset.assetFormat === 'Product tutorial' ||
        asset.assetFormat === 'QR code' ||
        /demo/.test(titleLower)
      ) {
        return 'C2_DEMO';
      }
      if (/approv|handover|decision|committee yes|meeting agenda/.test(titleLower)) {
        return 'D2_APPROVAL';
      }
      return 'D1_FEEDBACK_DOUBTS';

    case 'SETUP_IN_PROGRESS':
      if (/approv|permission|consent|committee yes/.test(titleLower) && !/setup|check|migrat|ledger/.test(titleLower)) {
        return 'D2_APPROVAL';
      }
      return 'D3_LIVE_SETUP';

    case 'VERIFIED_ONBOARDED':
      return 'V1_VERIFIED_ONBOARDED';
  }
}

export function getAssetPipelineMapping(asset: MarketingAsset): AssetPipelineMapping {
  const stepId = inferStepIdForMarketingAsset(asset);
  const item = getPipelineStepCatalogItem(stepId);
  return {
    stage: item.stage,
    stageOrder: item.stageOrder,
    stageShortLabel: item.stageShortLabel,
    stageNumberLabel: item.stageLabel,
    stepId: item.stepId,
    stepOrder: item.stepOrder,
    stepNumberLabel: item.stepNumberLabel,
    stepShortTitle: item.stepShortTitle,
    stepTitle: item.stepTitle,
    sortRank: item.stageOrder * 100 + item.stepOrder,
  };
}

export function sortAssetsByPipelineStep(assets: MarketingAsset[]): MarketingAsset[] {
  return [...assets].sort((a, b) => {
    const ma = getAssetPipelineMapping(a);
    const mb = getAssetPipelineMapping(b);
    if (ma.sortRank !== mb.sortRank) return ma.sortRank - mb.sortRank;
    return a.code.localeCompare(b.code);
  });
}

export function getStageSharePipelineStage(
  stageAtShare: AssetShareEvent['stageAtShare']
): OpportunityStage {
  return mapEnablementStageToPipelineStage(stageAtShare);
}

export const DEFAULT_BRAND_KIT: BrandKitConfig = {
  brandName: 'Ivakus',
  tagline: '100% Free Forever for 15–75 Flat Apartments',
  cityAnchor: 'Tirupati · Andhra Pradesh',
  footerSignature: 'Ivakus · Built for Tirupati Apartment Committees · 100% Free Forever',
  colors: {
    primaryHex: '#7C1D2E',
    deepHex: '#4C0D1A',
    softTintHex: '#FDF5F7',
    inkHex: '#18181B',
    canvasHex: '#FAFAFA',
  },
  typography: {
    displayFont: 'Plus Jakarta Sans',
    teluguFont: 'Noto Sans Telugu',
    monoFont: 'IBM Plex Mono',
  },
  voiceTone:
    'Warm, respectful Tirupati conversational Telugu & simple plain English. Easy for watchmen, trustworthy for Treasurers, large-print friendly for senior citizens.',
  verifiedPromises: [
    '100% Free Forever for standalone 15–75 flat apartments (zero hidden society fee)',
    'Money Ledger with resident UPI screenshot upload & Treasurer one-tap approval',
    'Official Notices & Voting separated from noisy society WhatsApp forwards',
    'Documents Vault for society bylaws, audit records, and Excel ledger export',
    'Individual flat dues remain private to flat owners and authorised committee roles',
  ],
  forbiddenClaims: [
    'Never claim boom barriers, RFID tags, CCTV hardware, or biometric gate locks',
    'Never claim paid monthly software trials or per-flat charges for core features',
    'Never invent built-in payment gateway auto-settlement (uses UPI proof verification)',
  ],
  templates: [
    {
      id: 'tpl_gate_card',
      name: 'Gate & Watchman Quick Card',
      description: 'Pocket flyer or first WhatsApp card to turn gate visits into committee contacts.',
      salesStepId: 'P1_BUILDING_GATE',
      format: 'Poster/image',
      audience: 'Watchman / Gate',
      channel: 'In-Person Showcase',
      productFeature: 'Core Platform',
      layoutStyle: 'gate-card',
      sampleHeadlineEn: 'Clean Maintenance & Notices for Standalone Tirupati Apartments',
      sampleHeadlineTe: 'మీ అపార్ట్‌మెంట్ లెక్కలు & నోటీసులు — 100% ఉచితంగా',
      sampleBodyEn:
        'Built for 15–75 flat apartments. Share this card with your Secretary or President for a free 10-minute demo.',
      sampleCta: 'Scan QR or call our Tirupati field coordinator',
      visualGuidelines:
        'Deep Burgundy (#7C1D2E) top band, crisp white card body, Plus Jakarta Sans + Telugu headings, building flat-count badge and footer signature.',
    },
    {
      id: 'tpl_committee_wa',
      name: 'Committee Role WhatsApp Pitch',
      description: 'Clean bilingual message card tailored for President, Secretary, or Treasurer.',
      salesStepId: 'C1_PAIN_AND_PITCH',
      format: 'WhatsApp text',
      audience: 'Treasurer',
      channel: 'Rep WhatsApp',
      productFeature: 'Money Ledger',
      layoutStyle: 'whatsapp-pitch',
      sampleHeadlineEn: 'Stop Hunting UPI Screenshots in WhatsApp Groups',
      sampleHeadlineTe: 'వాట్సాప్‌లో రసీదులు వెతకడం ఆపండి — Ivakus తో ఒక్క ట్యాప్‌తో ఆమోదం',
      sampleBodyEn:
        'Residents upload monthly maintenance screenshots to their flat row. You tap once to approve and export to Excel anytime.',
      sampleCta: 'Reply YES for a 10-minute walkthrough at your apartment',
      visualGuidelines:
        'WhatsApp-ready compact bullet hierarchy, Telugu headline first for warmth, monochrome reference tag, zero hype claims.',
    },
    {
      id: 'tpl_doubt_card',
      name: 'Committee Doubt & Trust Explainer',
      description: 'Visual comparison card solving Excel, WhatsApp, or privacy objections before vote.',
      salesStepId: 'D1_FEEDBACK_DOUBTS',
      format: 'PDF',
      audience: 'Committee',
      channel: 'CRM WhatsApp Campaign',
      productFeature: 'Payment Proof',
      layoutStyle: 'objection-card',
      sampleHeadlineEn: 'Keep Your Excel Habit — Remove Manual Screenshot Work',
      sampleHeadlineTe: 'ఎక్సెల్ వదులుకోనక్కర్లేదు — ప్రైవసీ & పూర్తి పారదర్శకతతో',
      sampleBodyEn:
        'Only verified flat residents & authorised committee members view dues. Export complete monthly sheets back to Excel in 1 click.',
      sampleCta: 'Share with committee before this weekend association meeting',
      visualGuidelines:
        'Soft rose highlight block (#FDF5F7) for verified truth, clear side-by-side Before/After comparison strip, IBM Plex Mono stat callouts.',
    },
    {
      id: 'tpl_notice_qr',
      name: 'Lobby Notice Board QR Poster',
      description: 'Printable A4 lobby poster once building setup is verified and ready for residents.',
      salesStepId: 'V1_VERIFIED_ONBOARDED',
      format: 'QR code',
      audience: 'All Residents',
      channel: 'Print / Lobby QR',
      productFeature: 'Setup & Invite',
      layoutStyle: 'lobby-poster',
      sampleHeadlineEn: 'Our Apartment is Now Live on Ivakus',
      sampleHeadlineTe: 'మన అపార్ట్‌మెంట్ ఇప్పుడు Ivakus లో లైవ్‌లో ఉంది',
      sampleBodyEn:
        'Scan the verified building QR below in 30 seconds to see official notices, documents, and your flat maintenance receipts.',
      sampleCta: 'Scan Verified Building QR · 100% Free for All Flats',
      visualGuidelines:
        'High-contrast Burgundy (#4C0D1A) header, large centered QR frame with publicRef ID below, large Telugu & English 3-step join guide.',
    },
  ],
  updatedAt: '2026-12-05T10:00:00+05:30',
};

export function buildWorkflowPromptPackage(params: {
  brandKit: BrandKitConfig;
  stepItem: PipelineStepCatalogItem;
  audience: string;
  format: string;
  productFeature: string;
  language: string;
  objective: string;
  customContext?: string;
}): string {
  const { brandKit, stepItem, audience, format, productFeature, language, objective, customContext } =
    params;
  return [
    `=== IVAKUS CREATIVE & WORKFLOW BRIEF ===`,
    `Brand: ${brandKit.brandName} — ${brandKit.tagline}`,
    `Market Anchor: ${brandKit.cityAnchor}`,
    `Pipeline Stage & Sales Step: ${stepItem.stageLabel} → ${stepItem.stepNumberLabel} (${stepItem.stepTitle})`,
    `Target Audience: ${audience} | Format: ${format} | Channel / Feature: ${productFeature}`,
    `Language: ${language}`,
    `Goal: ${objective}`,
    customContext ? `Field Context / Objection: ${customContext}` : '',
    ``,
    `--- BRAND VISUAL & TYPOGRAPHY SYSTEM ---`,
    `• Primary Color: ${brandKit.colors.primaryHex} | Deep Accent: ${brandKit.colors.deepHex} | Soft Surface: ${brandKit.colors.softTintHex} | Ink: ${brandKit.colors.inkHex}`,
    `• Fonts: ${brandKit.typography.displayFont} (English UI), ${brandKit.typography.teluguFont} (Telugu), ${brandKit.typography.monoFont} (Codes & Numbers)`,
    `• Footer Signature: "${brandKit.footerSignature}"`,
    `• Voice & Tone: ${brandKit.voiceTone}`,
    ``,
    `--- VERIFIED PRODUCT TRUTHS (MUST INCLUDE ACCURATELY) ---`,
    ...brandKit.verifiedPromises.map((p) => `+ ${p}`),
    ``,
    `--- STRICT GUARDRAILS (NEVER CLAIM) ---`,
    ...brandKit.forbiddenClaims.map((c) => `- ${c}`),
    ``,
    `--- REQUIRED OUTPUT ---`,
    `1. English Headline & Copy`,
    `2. Natural Andhra Pradesh Telugu Headline & Copy`,
    `3. Honest English Back-Translation Check`,
    `4. Visual Layout / Image Generation Prompt matching the exact Ivakus Burgundy palette & standalone 15-75 flat Tirupati apartment aesthetic`,
    `5. Stage-appropriate Next Step CTA`,
  ]
    .filter(Boolean)
    .join('\n');
}

export type AssetMediaGroup = 'ALL' | 'messages' | 'images' | 'videos' | 'docs' | 'qr';

export const ASSET_MEDIA_GROUPS: {
  id: AssetMediaGroup;
  label: string;
  formats: AssetFormatType[];
}[] = [
  { id: 'ALL', label: 'All Types', formats: [] },
  {
    id: 'messages',
    label: 'WhatsApp & Scripts',
    formats: ['WhatsApp text', 'Sales script', 'Audio'],
  },
  { id: 'images', label: 'Images & Posters', formats: ['Poster/image'] },
  { id: 'videos', label: 'Videos & Reels', formats: ['Video', 'Reel', 'Product tutorial'] },
  {
    id: 'docs',
    label: 'PDFs & Checklists',
    formats: ['PDF', 'Presentation', 'Checklist', 'Internal sales material'],
  },
  { id: 'qr', label: 'QR & Links', formats: ['QR code', 'Landing page'] },
];

export function matchesAssetMediaGroup(
  assetFormat: AssetFormatType,
  group: AssetMediaGroup
): boolean {
  if (group === 'ALL') return true;
  const def = ASSET_MEDIA_GROUPS.find((g) => g.id === group);
  return def ? def.formats.includes(assetFormat) : true;
}

export interface PendingAutoAssignmentItem {
  building: Building;
  opportunity: Opportunity;
  stageLabel: string;
  contactName: string;
  asset: MarketingAsset;
  stepNumberLabel: string;
}

export interface PendingAutoAssignmentBlockedItem {
  building: Building;
  opportunity: Opportunity;
  stageLabel: string;
  missingAssetsCount: number;
  reason: string;
}

export function computePendingAutoAssignments(params: {
  buildings: Building[];
  opportunities: Opportunity[];
  buildingContacts: BuildingContact[];
  contacts: Contact[];
  marketingAssets: MarketingAsset[];
  assetShares: AssetShareEvent[];
  adoptionSnapshots: AdoptionSnapshot[];
  onboardingRecords: OnboardingRecord[];
  automationRules: AutomationRule[];
}): {
  readyToSend: PendingAutoAssignmentItem[];
  blockedConsent: PendingAutoAssignmentBlockedItem[];
  readyBuildingCount: number;
  coveredOpenCount: number;
} {
  const {
    buildings,
    opportunities,
    buildingContacts,
    contacts,
    marketingAssets,
    assetShares,
    adoptionSnapshots,
    onboardingRecords,
    automationRules,
  } = params;

  const readyToSend: PendingAutoAssignmentItem[] = [];
  const blockedConsent: PendingAutoAssignmentBlockedItem[] = [];
  const readyBuildingIds = new Set<string>();
  let coveredOpenCount = 0;

  for (const b of buildings) {
    const opp = getPrimaryOpportunity(opportunities, b.id);
    if (!opp || opp.disposition !== 'OPEN') continue;

    const adoption = adoptionSnapshots.find((a) => a.buildingId === b.id);
    const onboarding = onboardingRecords.find((r) => r.buildingId === b.id);
    const playbook = getStageAssetStatus(b, opp, marketingAssets, assetShares, adoption);
    const stageOrder = PIPELINE_STAGE_ORDER[opp.stage];
    const stageLabel = `${stageOrder}. ${getStageMeta(opp.stage).shortLabel}`;

    const eligibleAutoAssets = playbook.missingApprovedAssets.filter((a) => {
      if (!a.autoPushOnStageEntry) return false;
      const linkedRule = automationRules.find((r) => r.assetId === a.id);
      if (linkedRule && !linkedRule.active) return false;
      if (a.category === 'Resident Launch' && !onboarding?.productCommunityId) {
        return false;
      }
      return true;
    });

    if (eligibleAutoAssets.length === 0) {
      coveredOpenCount += 1;
      continue;
    }

    const grantedLink =
      buildingContacts.find(
        (bc) =>
          bc.buildingId === b.id &&
          bc.contactId === opp.primaryContactId &&
          bc.consentStatus === 'Granted'
      ) ||
      buildingContacts.find(
        (bc) => bc.buildingId === b.id && bc.consentStatus === 'Granted'
      );

    if (!grantedLink) {
      blockedConsent.push({
        building: b,
        opportunity: opp,
        stageLabel,
        missingAssetsCount: eligibleAutoAssets.length,
        reason: 'WhatsApp consent pending or missing',
      });
      continue;
    }

    const contact = contacts.find((c) => c.id === grantedLink.contactId);
    readyBuildingIds.add(b.id);
    for (const asset of eligibleAutoAssets) {
      readyToSend.push({
        building: b,
        opportunity: opp,
        stageLabel,
        contactName: contact?.fullName || 'Committee Contact',
        asset,
        stepNumberLabel: getAssetPipelineMapping(asset).stepNumberLabel,
      });
    }
  }

  return {
    readyToSend,
    blockedConsent,
    readyBuildingCount: readyBuildingIds.size,
    coveredOpenCount,
  };
}

// ---------------------------------------------------------------------------
// Phase A: Daily Rep Quotas & Tirupati Pocket Beat Route Optimizer
// ---------------------------------------------------------------------------

export const BEAT_DAYS: BeatDayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getBeatDayKey(dateStr: string = PROTOTYPE_TODAY): BeatDayKey {
  const d = new Date(`${dateStr.slice(0, 10)}T09:00:00+05:30`);
  const day = Number.isNaN(d.getTime()) ? 6 : d.getDay();
  const map: Record<number, BeatDayKey> = {
    0: 'Mon',
    1: 'Mon',
    2: 'Tue',
    3: 'Wed',
    4: 'Thu',
    5: 'Fri',
    6: 'Sat',
  };
  return map[day] || 'Sat';
}

export function getEffectiveDailyQuota(member?: TeamMember): DailyRepQuota {
  if (member?.dailyQuota) return member.dailyQuota;
  if (member?.role === 'Founder') {
    return { newScoutsPerDay: 2, followUpsPerDay: 3, demosPerDay: 2 };
  }
  if (member?.role === 'Technical Lead') {
    return { newScoutsPerDay: 0, followUpsPerDay: 1, demosPerDay: 1 };
  }
  return { newScoutsPerDay: 5, followUpsPerDay: 4, demosPerDay: 1 };
}

export const TIRUPATI_LOCALITY_CENTROIDS: Record<
  TirupatiLocality,
  { lat: number; lng: number }
> = {
  Tiruchanur: { lat: 13.6081, lng: 79.4485 },
  'Padmavathi Puram': { lat: 13.6108, lng: 79.4402 },
  'Air Bypass Road': { lat: 13.6211, lng: 79.4239 },
  Avilala: { lat: 13.6129, lng: 79.4207 },
  'MR Palli': { lat: 13.6228, lng: 79.4078 },
  'Tata Nagar': { lat: 13.6279, lng: 79.4128 },
  'Balaji Colony': { lat: 13.6288, lng: 79.4186 },
  'Prakasam Nagar': { lat: 13.6245, lng: 79.4096 },
  'SV University Area': { lat: 13.6261, lng: 79.3998 },
  Peruru: { lat: 13.5994, lng: 79.4015 },
  Korlagunta: { lat: 13.6306, lng: 79.4302 },
  'Renigunta Road': { lat: 13.6371, lng: 79.4578 },
  Karakambadi: { lat: 13.6435, lng: 79.4682 },
  Settipalli: { lat: 13.6422, lng: 79.4754 },
  'SV Nagar': { lat: 13.6184, lng: 79.4364 },
  'KT Road': { lat: 13.6409, lng: 79.4201 },
  'Alipiri Road': { lat: 13.6468, lng: 79.4136 },
  'Bhavani Nagar': { lat: 13.6341, lng: 79.4152 },
  'Ashok Nagar': { lat: 13.6368, lng: 79.4254 },
  'NGO Colony': { lat: 13.6164, lng: 79.4312 },
  'Leela Mahal Circle': { lat: 13.6337, lng: 79.4271 },
  'Chandragiri Road': { lat: 13.6152, lng: 79.3948 },
};

export function getBuildingCoords(building: Building): { lat: number; lng: number } {
  if (
    building.gpsCoords &&
    Number.isFinite(building.gpsCoords.lat) &&
    Number.isFinite(building.gpsCoords.lng)
  ) {
    return building.gpsCoords;
  }
  return TIRUPATI_LOCALITY_CENTROIDS[building.locality] || { lat: 13.6288, lng: 79.4192 };
}

export function computeDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(R * c * 10) / 10;
}

export interface RepDailyQuotaProgress {
  scoutsDone: number;
  scoutsTarget: number;
  followUpsDone: number;
  followUpsTarget: number;
  demosDone: number;
  demosTarget: number;
  demosScheduledToday: number;
  overallPct: number;
}

export function isSameDayOrLiveToday(isoOrDate: string, dateStr: string = PROTOTYPE_TODAY): boolean {
  const liveToday = getAsiaKolkataDateStr(new Date());
  const d = new Date(isoOrDate);
  const ist = Number.isNaN(d.getTime()) ? isoOrDate.slice(0, 10) : getAsiaKolkataDateStr(d);
  return ist === dateStr || ist === liveToday;
}

export function computeRepDailyQuotaProgress(params: {
  member: TeamMember;
  activities: Activity[];
  demos: DemoAppointment[];
  dateStr?: string;
}): RepDailyQuotaProgress {
  const { member, activities, demos, dateStr = PROTOTYPE_TODAY } = params;
  const quota = getEffectiveDailyQuota(member);

  const activitiesByBuilding = new Map<string, Activity[]>();
  for (const act of activities) {
    const arr = activitiesByBuilding.get(act.buildingId) || [];
    arr.push(act);
    activitiesByBuilding.set(act.buildingId, arr);
  }

  const todayActs = activities.filter(
    (a) => a.executiveId === member.id && isSameDayOrLiveToday(a.timestamp, dateStr)
  );

  const scoutBuildingIds = new Set<string>();
  const followUpBuildingTouchIds = new Set<string>();

  for (const a of todayActs) {
    if (isPhysicalVisitActivity(a)) {
      const kind = classifyVisitKind(a, activitiesByBuilding.get(a.buildingId) || []);
      if (kind === 'New Lead') {
        scoutBuildingIds.add(a.buildingId);
      } else {
        followUpBuildingTouchIds.add(`${a.buildingId}_${a.id}`);
      }
    } else if (
      a.type === 'Call' ||
      a.type === 'WhatsApp message' ||
      a.type === 'Conversation' ||
      a.type === 'Follow-up' ||
      a.type === 'Committee meeting'
    ) {
      followUpBuildingTouchIds.add(`${a.buildingId}_${a.id}`);
    }
  }

  const demosScheduledToday = demos.filter(
    (d) =>
      d.runById === member.id &&
      d.status === 'Scheduled' &&
      isSameDayOrLiveToday(d.scheduledAt, dateStr)
  ).length;

  const demosDone = demos.filter(
    (d) =>
      d.runById === member.id &&
      (d.status === 'Completed' || (d.status as string) === 'Held') &&
      (isSameDayOrLiveToday(d.scheduledAt, dateStr) ||
        todayActs.some(
          (a) => a.buildingId === d.buildingId && a.type === 'Demo completed'
        ))
  ).length;

  const scoutsDone = scoutBuildingIds.size;
  const followUpsDone = followUpBuildingTouchIds.size;

  const totalTarget =
    quota.newScoutsPerDay + quota.followUpsPerDay + quota.demosPerDay;
  const totalDoneCapped =
    Math.min(scoutsDone, quota.newScoutsPerDay) +
    Math.min(followUpsDone, quota.followUpsPerDay) +
    Math.min(demosDone, quota.demosPerDay);
  const overallPct =
    totalTarget > 0 ? Math.min(100, Math.round((totalDoneCapped / totalTarget) * 100)) : 100;

  return {
    scoutsDone,
    scoutsTarget: quota.newScoutsPerDay,
    followUpsDone,
    followUpsTarget: quota.followUpsPerDay,
    demosDone,
    demosTarget: quota.demosPerDay,
    demosScheduledToday,
    overallPct,
  };
}

export const DEFAULT_INCENTIVE_RATES: IncentiveRateConfig = {
  extraScoutBonusInr: 20,
  demoCompletedBonusInr: 50,
  onboardingClosureBonusInr: 100,
  residentActivationBonusInr: 100,
  activationThresholdPct: 40,
};

export function getEffectiveIncentiveRates(member?: TeamMember): IncentiveRateConfig {
  const base = member?.incentiveRates;
  if (!base) return DEFAULT_INCENTIVE_RATES;
  return {
    extraScoutBonusInr: base.extraScoutBonusInr ?? DEFAULT_INCENTIVE_RATES.extraScoutBonusInr,
    demoCompletedBonusInr:
      base.demoCompletedBonusInr ?? DEFAULT_INCENTIVE_RATES.demoCompletedBonusInr,
    onboardingClosureBonusInr:
      base.onboardingClosureBonusInr ?? DEFAULT_INCENTIVE_RATES.onboardingClosureBonusInr,
    residentActivationBonusInr:
      base.residentActivationBonusInr ??
      DEFAULT_INCENTIVE_RATES.residentActivationBonusInr,
    activationThresholdPct:
      base.activationThresholdPct ?? DEFAULT_INCENTIVE_RATES.activationThresholdPct,
  };
}

export interface RepIncentiveSummary {
  rates: IncentiveRateConfig;
  streakDays: number;
  todayActive: boolean;
  scoutsDoneToday: number;
  scoutsTarget: number;
  scoutsToUnlockExtra: number;
  todayExtraScouts: number;
  monthExtraScouts: number;
  demosCompletedMonth: number;
  demosCompletedToday: number;
  onboardedClosuresCount: number;
  activatedClosuresCount: number;
  extraScoutEarnedInr: number;
  demoEarnedInr: number;
  closureEarnedInr: number;
  activationEarnedInr: number;
  totalEarnedInr: number;
  todayEarnedInr: number;
}

export function computeRepIncentiveSummary(params: {
  member: TeamMember;
  activities: Activity[];
  demos: DemoAppointment[];
  opportunities: Opportunity[];
  buildings: Building[];
  adoptionSnapshots?: AdoptionSnapshot[];
  dateStr?: string;
}): RepIncentiveSummary {
  const {
    member,
    activities,
    demos,
    opportunities,
    buildings,
    adoptionSnapshots = [],
    dateStr = PROTOTYPE_TODAY,
  } = params;
  const quota = getEffectiveDailyQuota(member);
  const rates = getEffectiveIncentiveRates(member);
  const todayProgress = computeRepDailyQuotaProgress({
    member,
    activities,
    demos,
    dateStr,
  });

  const activitiesByBuilding = new Map<string, Activity[]>();
  for (const act of activities) {
    const arr = activitiesByBuilding.get(act.buildingId) || [];
    arr.push(act);
    activitiesByBuilding.set(act.buildingId, arr);
  }

  // Group rep's active dates and daily New Lead scouts
  const activeDates = new Set<string>();
  const scoutsByDate = new Map<string, Set<string>>();

  for (const act of activities) {
    if (act.executiveId !== member.id) continue;
    const d = new Date(act.timestamp);
    const istDate = Number.isNaN(d.getTime())
      ? act.timestamp.slice(0, 10)
      : getAsiaKolkataDateStr(d);
    activeDates.add(istDate);

    if (isPhysicalVisitActivity(act)) {
      const kind = classifyVisitKind(act, activitiesByBuilding.get(act.buildingId) || []);
      if (kind === 'New Lead') {
        const set = scoutsByDate.get(istDate) || new Set<string>();
        set.add(act.buildingId);
        scoutsByDate.set(istDate, set);
      }
    }
  }

  // Consecutive Mon-Sat working-day streak ending at dateStr (or live today if active)
  const liveToday = getAsiaKolkataDateStr(new Date());
  const todayActive =
    activeDates.has(dateStr) || activeDates.has(liveToday);

  let streakDays = todayActive ? 1 : 0;
  let cursor = new Date(`${dateStr.slice(0, 10)}T09:00:00+05:30`);
  for (let i = 0; i < 30; i += 1) {
    cursor.setDate(cursor.getDate() - 1);
    if (cursor.getDay() === 0) continue; // Skip Sunday
    const dKey = getAsiaKolkataDateStr(cursor);
    if (activeDates.has(dKey)) {
      streakDays += 1;
    } else if (i === 0 && !todayActive) {
      // Allow streak up to yesterday if morning just started
      continue;
    } else {
      break;
    }
  }

  let monthExtraScouts = 0;
  for (const buildingSet of scoutsByDate.values()) {
    monthExtraScouts += Math.max(0, buildingSet.size - quota.newScoutsPerDay);
  }

  const todayExtraScouts = Math.max(
    0,
    todayProgress.scoutsDone - quota.newScoutsPerDay
  );
  const scoutsToUnlockExtra = Math.max(
    0,
    quota.newScoutsPerDay - todayProgress.scoutsDone
  );

  const demosCompletedMonth = demos.filter(
    (d) =>
      d.runById === member.id &&
      (d.status === 'Completed' || (d.status as string) === 'Held')
  ).length;

  const onboardedBuildingIds = buildings
    .filter((b) => {
      const opp = getPrimaryOpportunity(opportunities, b.id);
      if (!opp || opp.stage !== 'VERIFIED_ONBOARDED') return false;
      return (opp.ownerId || b.assignedExecutiveId) === member.id;
    })
    .map((b) => ({ id: b.id, flats: b.estimatedFlats || 30 }));

  const onboardedClosuresCount = onboardedBuildingIds.length;
  const thresholdPct = rates.activationThresholdPct ?? 40;
  const activationBonusRate = rates.residentActivationBonusInr ?? 100;

  const activatedClosuresCount = onboardedBuildingIds.filter(({ id, flats }) => {
    const snap = adoptionSnapshots.find((s) => s.buildingId === id);
    if (!snap) return false;
    const denom = snap.expectedResidentDenominator || flats || 30;
    const pct = denom > 0 ? (snap.residentsJoined / denom) * 100 : 0;
    return pct >= thresholdPct;
  }).length;

  const extraScoutEarnedInr = monthExtraScouts * rates.extraScoutBonusInr;
  const demoEarnedInr = demosCompletedMonth * rates.demoCompletedBonusInr;
  const closureEarnedInr = onboardedClosuresCount * rates.onboardingClosureBonusInr;
  const activationEarnedInr = activatedClosuresCount * activationBonusRate;

  return {
    rates,
    streakDays,
    todayActive,
    scoutsDoneToday: todayProgress.scoutsDone,
    scoutsTarget: quota.newScoutsPerDay,
    scoutsToUnlockExtra,
    todayExtraScouts,
    monthExtraScouts,
    demosCompletedMonth,
    demosCompletedToday: todayProgress.demosDone,
    onboardedClosuresCount,
    activatedClosuresCount,
    extraScoutEarnedInr,
    demoEarnedInr,
    closureEarnedInr,
    activationEarnedInr,
    totalEarnedInr:
      extraScoutEarnedInr + demoEarnedInr + closureEarnedInr + activationEarnedInr,
    todayEarnedInr:
      todayExtraScouts * rates.extraScoutBonusInr +
      todayProgress.demosDone * rates.demoCompletedBonusInr,
  };
}

export function findClosestTirupatiLocality(coords: {
  lat: number;
  lng: number;
}): TirupatiLocality {
  let closest: TirupatiLocality = 'Tiruchanur';
  let minKm = Infinity;
  for (const [loc, centroid] of Object.entries(TIRUPATI_LOCALITY_CENTROIDS)) {
    const dist = computeDistanceKm(coords, centroid);
    if (dist < minKm) {
      minKm = dist;
      closest = loc as TirupatiLocality;
    }
  }
  return closest;
}

export function buildWaMeUrl(phone: string | undefined, message: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  const normalized =
    digits.length === 10
      ? `91${digits}`
      : digits.startsWith('91') && digits.length >= 12
        ? digits
        : digits;
  const encoded = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildStageWhatsAppMessage(params: {
  building: Building;
  opp?: Opportunity;
  contactName?: string;
  repName?: string;
}): string {
  const { building, opp, contactName, repName } = params;
  const greeting = contactName ? `నమస్కారం ${contactName} గారు` : 'నమస్కారం సర్/మేడమ్';
  const repFirst = repName ? repName.split(' ')[0] : 'Ivakus Team';
  const stage = opp?.stage || 'PROSPECTING';

  if (stage === 'PROSPECTING') {
    return `${greeting}, నేను ${repFirst} — Ivakus తిరుపతి టీమ్ నుండి. మీ ${building.name} (${building.locality}) అపార్ట్‌మెంట్ కమిటీ కోసం 100% ఉచిత మెయింటెనెన్స్ & నోటీసు యాప్ గురించి 5 నిమిషాలు మాట్లాడగలమా?\n\nHi${contactName ? ` ${contactName}` : ''}, this is ${repFirst} from Ivakus Tirupati. Sharing our free-forever apartment Money Ledger & Notice Board overview for ${building.name}.`;
  }
  if (stage === 'COMMITTEE_ENGAGEMENT') {
    return `${greeting}, ${building.name} కమిటీ డెమో కోసం సమయం ఇచ్చినందుకు ధన్యవాదాలు. మీ నెలవారీ మెయింటెనెన్స్ రశీదులు, UPI ప్రూఫ్ ట్రాకింగ్ & అఫీషియల్ నోటీసులను 10 నిమిషాల్లో మీకు లైవ్‌లో చూపిస్తాను.\n\nThank you for connecting with Ivakus! Ready whenever your ${building.name} committee wants a quick 10-min Money Ledger walkthrough.`;
  }
  if (stage === 'DECISION_ONBOARDING') {
    return `${greeting}, ${building.name} Ivakus సెటప్ చాలా దగ్గరలో ఉంది — అన్ని ఫ్లాట్లు వెరిఫై చేసి ఈ రోజే లైవ్ చేయడానికి నేను సహాయం చేస్తాను. ఫ్లాట్ లిస్ట్ లేదా కమిటీ ఓనర్ వివరాలు ఇస్తే 10 నిమిషాల్లో పూర్తి చేద్దాం!\n\nHi${contactName ? ` ${contactName}` : ''}, we're ready to finish verifying ${building.name} on Ivakus today (100% Free Forever). Let me know when we can upload the remaining flats.`;
  }
  return `${greeting}, ${building.name} నివాసితులందరినీ Ivakus యాప్‌లోకి సులభంగా చేర్చేందుకు రిఫరల్ & ఇన్వైట్ కిట్ ఇక్కడ పంపిస్తున్నాను. ఏ సహాయం కావాలన్నా వెంటనే కాల్ చేయండి — ${repFirst} (Ivakus Tirupati).`;
}

export type RouteWindowSlot = 'Morning (9:30–12:30)' | 'Evening (5:30–8:30)';

export type RouteStopReason =
  | 'Scheduled Demo'
  | 'Overdue Task'
  | 'Due Today'
  | 'Pocket Scout Target';

export interface RouteStop {
  order: number;
  building: Building;
  opportunity?: Opportunity;
  task?: Task;
  demo?: DemoAppointment;
  contactName?: string;
  contactPhone?: string;
  contactRole?: string;
  stopReason: RouteStopReason;
  recommendedWindow: RouteWindowSlot;
  isTimePinned: boolean;
  pinnedMinutes?: number;
  timeHint: string;
  actionSummary: string;
  coords: { lat: number; lng: number };
  legDistanceKm: number;
  cumulativeKm: number;
  inTodaysPocketBeat: boolean;
  ownerName: string;
}

export interface ShiftRouteLoop {
  window: RouteWindowSlot;
  shortLabel: string;
  stops: RouteStop[];
  totalLoopKm: number;
  pinnedCount: number;
  flexibleCount: number;
  googleMapsUrl: string;
}

export interface DailyRoutePlan {
  beatDay: BeatDayKey;
  beatLocalities: TirupatiLocality[];
  morning: ShiftRouteLoop;
  evening: ShiftRouteLoop;
  totalStops: number;
  totalLoopKm: number;
}

function buildGoogleMapsLoopUrl(stops: RouteStop[]): string {
  const capped = stops.slice(0, 10);
  if (capped.length === 0) {
    return 'https://www.google.com/maps/search/?api=1&query=Tirupati';
  }
  if (capped.length === 1) {
    const c = capped[0].coords;
    return `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}&travelmode=driving`;
  }
  const origin = `${capped[0].coords.lat},${capped[0].coords.lng}`;
  const last = capped[capped.length - 1].coords;
  const destination = `${last.lat},${last.lng}`;
  const mids = capped.slice(1, -1).map((s) => `${s.coords.lat},${s.coords.lng}`);
  const waypointsParam =
    mids.length > 0 ? `&waypoints=${encodeURIComponent(mids.join('|'))}` : '';
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    origin
  )}&destination=${encodeURIComponent(destination)}${waypointsParam}&travelmode=driving`;
}

function parseTimeMinutes(timeStr: string | undefined, fallbackMinutes: number): number {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return fallbackMinutes;
  const h = parseInt(timeStr.slice(0, 2), 10);
  const m = parseInt(timeStr.slice(3, 5), 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallbackMinutes;
  return h * 60 + m;
}

type CandidateRouteStop = Omit<RouteStop, 'order' | 'legDistanceKm' | 'cumulativeKm'> & {
  priorityRank: number;
};

function optimizeShiftRoute(
  windowSlot: RouteWindowSlot,
  shortLabel: string,
  candidates: CandidateRouteStop[]
): ShiftRouteLoop {
  if (candidates.length === 0) {
    return {
      window: windowSlot,
      shortLabel,
      stops: [],
      totalLoopKm: 0,
      pinnedCount: 0,
      flexibleCount: 0,
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Tirupati',
    };
  }

  // Separate time-pinned appointments (strictly chronological) from flexible stops (overdue / nearby scouts)
  const pinned = candidates
    .filter((c) => c.isTimePinned)
    .sort((a, b) => {
      const ma = a.pinnedMinutes ?? 9999;
      const mb = b.pinnedMinutes ?? 9999;
      if (ma !== mb) return ma - mb;
      return a.priorityRank - b.priorityRank;
    });

  const flexible = candidates
    .filter((c) => !c.isTimePinned)
    .sort((a, b) => {
      if (a.priorityRank !== b.priorityRank) return a.priorityRank - b.priorityRank;
      if (a.inTodaysPocketBeat !== b.inTodaysPocketBeat) {
        return a.inTodaysPocketBeat ? -1 : 1;
      }
      return a.building.name.localeCompare(b.building.name);
    });

  let sequence: CandidateRouteStop[] = [];

  if (pinned.length === 0) {
    // Pure Nearest-Neighbor shortest path within this shift
    const remaining = [...flexible];
    sequence.push(remaining.shift()!);
    while (remaining.length > 0) {
      const prev = sequence[sequence.length - 1];
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i += 1) {
        const dist = computeDistanceKm(prev.coords, remaining[i].coords);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      sequence.push(remaining.splice(bestIdx, 1)[0]);
    }
  } else {
    // Start with chronological fixed-time appointments locked in order, then insert each
    // flexible stop at the position (between, before, or after pinned slots) with smallest km detour.
    sequence = [...pinned];
    for (const flex of flexible) {
      let bestInsertIdx = sequence.length;
      let bestDetourKm = Infinity;

      for (let idx = 0; idx <= sequence.length; idx += 1) {
        let detour = 0;
        if (idx === 0) {
          detour = computeDistanceKm(flex.coords, sequence[0].coords);
        } else if (idx === sequence.length) {
          detour = computeDistanceKm(sequence[sequence.length - 1].coords, flex.coords);
        } else {
          const prev = sequence[idx - 1];
          const next = sequence[idx];
          detour =
            computeDistanceKm(prev.coords, flex.coords) +
            computeDistanceKm(flex.coords, next.coords) -
            computeDistanceKm(prev.coords, next.coords);
        }
        // Slight preference to tackle overdue/scouts after earlier pinned slots unless very close en-route
        if (detour < bestDetourKm) {
          bestDetourKm = detour;
          bestInsertIdx = idx;
        }
      }

      sequence.splice(bestInsertIdx, 0, flex);
    }
  }

  // Finalize leg distances and cumulative km for this shift independently
  let cumulative = 0;
  const finalized: RouteStop[] = sequence.map((stop, idx) => {
    const legKm =
      idx === 0 ? 0 : computeDistanceKm(sequence[idx - 1].coords, stop.coords);
    cumulative = Math.round((cumulative + legKm) * 10) / 10;
    return {
      ...stop,
      order: idx + 1,
      legDistanceKm: legKm,
      cumulativeKm: cumulative,
    };
  });

  return {
    window: windowSlot,
    shortLabel,
    stops: finalized,
    totalLoopKm: cumulative,
    pinnedCount: pinned.length,
    flexibleCount: flexible.length,
    googleMapsUrl: buildGoogleMapsLoopUrl(finalized),
  };
}

export function buildOptimizedDailyRoute(params: {
  buildings: Building[];
  opportunities: Opportunity[];
  tasks: Task[];
  demos: DemoAppointment[];
  buildingContacts: BuildingContact[];
  contacts: Contact[];
  teamMembers: TeamMember[];
  execId: string;
  scope: 'mine' | 'all';
  includeNearbyScouts?: boolean;
  windowOverrides?: Record<string, RouteWindowSlot>;
  dateStr?: string;
}): DailyRoutePlan {
  const {
    buildings,
    opportunities,
    tasks,
    demos,
    buildingContacts,
    contacts,
    teamMembers,
    execId,
    scope,
    includeNearbyScouts = true,
    windowOverrides = {},
    dateStr = PROTOTYPE_TODAY,
  } = params;

  const beatDay = getBeatDayKey(dateStr);
  const activeMember = teamMembers.find((m) => m.id === execId);
  const beatLocalities: TirupatiLocality[] =
    scope === 'mine'
      ? activeMember?.weeklyPocketBeats?.[beatDay] ||
        activeMember?.assignedLocalities ||
        []
      : Array.from(
          new Set(
            teamMembers.flatMap(
              (m) => m.weeklyPocketBeats?.[beatDay] || m.assignedLocalities || []
            )
          )
        );
  const beatSet = new Set<TirupatiLocality>(beatLocalities);

  const candidatesByBuilding = new Map<string, CandidateRouteStop>();

  const resolveContact = (building: Building, opp?: Opportunity, taskContactId?: string) => {
    const bContacts = buildingContacts.filter((bc) => bc.buildingId === building.id);
    const link =
      (taskContactId && bContacts.find((bc) => bc.contactId === taskContactId)) ||
      (opp?.primaryContactId && bContacts.find((bc) => bc.contactId === opp.primaryContactId)) ||
      bContacts.find((bc) => bc.isDecisionMaker) ||
      bContacts[0];
    const c = link ? contacts.find((x) => x.id === link.contactId) : undefined;
    return {
      contactName: c?.fullName,
      contactPhone: c?.phone,
      contactRole: link?.role,
    };
  };

  // 1. Scheduled Demos Today (Time-pinned anchor stops)
  for (const demo of demos) {
    if (demo.status !== 'Scheduled') continue;
    if (demo.scheduledAt.slice(0, 10) !== dateStr) continue;
    if (scope === 'mine' && demo.runById !== execId) continue;

    const building = buildings.find((b) => b.id === demo.buildingId);
    if (!building) continue;
    const opp = getPrimaryOpportunity(opportunities, building.id);
    const contactInfo = resolveContact(building, opp);
    const timePart = demo.scheduledAt.slice(11, 16) || '11:00';
    const minutes = parseTimeMinutes(timePart, 660);
    const runner = teamMembers.find((m) => m.id === demo.runById);
    const defaultWindow: RouteWindowSlot =
      minutes >= 15 * 60 ? 'Evening (5:30–8:30)' : 'Morning (9:30–12:30)';

    candidatesByBuilding.set(building.id, {
      building,
      opportunity: opp,
      demo,
      ...contactInfo,
      stopReason: 'Scheduled Demo',
      recommendedWindow: windowOverrides[building.id] || defaultWindow,
      isTimePinned: true,
      pinnedMinutes: minutes,
      timeHint: `Fixed ${timePart}`,
      actionSummary: `${demo.location} · ${demo.attendeeRoles.join(', ')}`,
      coords: getBuildingCoords(building),
      inTodaysPocketBeat: beatSet.has(building.locality),
      ownerName: runner?.name.split(' ')[0] || 'Team',
      priorityRank: 1,
    });
  }

  // 2. Open Tasks (Overdue = flexible within window; Due Today = time-pinned to task slot)
  const urgentTasks = tasks
    .filter(
      (t) =>
        t.status === 'Open' &&
        (scope === 'all' || t.assignedOwnerId === execId) &&
        (isOverdue(t.dueDate) || isToday(t.dueDate))
    )
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  for (const task of urgentTasks) {
    const building = buildings.find((b) => b.id === task.buildingId);
    if (!building) continue;
    const existing = candidatesByBuilding.get(building.id);
    if (existing) {
      if (!existing.task) existing.task = task;
      continue;
    }

    const opp = getPrimaryOpportunity(opportunities, building.id);
    const contactInfo = resolveContact(building, opp, task.contactId);
    const overdue = isOverdue(task.dueDate);
    const timePart = task.dueDate.slice(11, 16) || '10:00';
    const minutes = parseTimeMinutes(timePart, 600);
    const owner = teamMembers.find((m) => m.id === task.assignedOwnerId);

    const isEveningSlot =
      minutes >= 15 * 60 ||
      task.type === 'Committee Decision' ||
      (opp?.stage === 'COMMITTEE_ENGAGEMENT' && minutes >= 12 * 60);
    const defaultWindow: RouteWindowSlot = isEveningSlot
      ? 'Evening (5:30–8:30)'
      : 'Morning (9:30–12:30)';

    candidatesByBuilding.set(building.id, {
      building,
      opportunity: opp,
      task,
      ...contactInfo,
      stopReason: overdue ? 'Overdue Task' : 'Due Today',
      recommendedWindow: windowOverrides[building.id] || defaultWindow,
      isTimePinned: !overdue,
      pinnedMinutes: !overdue ? minutes : undefined,
      timeHint: overdue
        ? `Flexible · Overdue (${formatShortDate(task.dueDate)})`
        : `Slot ${timePart}`,
      actionSummary: task.title,
      coords: getBuildingCoords(building),
      inTodaysPocketBeat: beatSet.has(building.locality),
      ownerName: owner?.name.split(' ')[0] || 'Team',
      priorityRank: overdue ? 2 : 3,
    });
  }

  // 3. Nearby Unscouted / Prospecting Targets in Today's Pocket Beat (Flexible within shift)
  if (includeNearbyScouts) {
    for (const building of buildings) {
      if (candidatesByBuilding.has(building.id)) continue;
      const opp = getPrimaryOpportunity(opportunities, building.id);
      if (!opp || opp.disposition !== 'OPEN') continue;
      const ownerId = opp.ownerId || building.assignedExecutiveId;
      const inBeat = beatSet.has(building.locality);
      if (scope === 'mine' && ownerId !== execId && !inBeat) continue;
      if (
        opp.stage !== 'PROSPECTING' &&
        !(opp.stage === 'COMMITTEE_ENGAGEMENT' && inBeat)
      ) {
        continue;
      }
      if (!inBeat && candidatesByBuilding.size > 0) {
        const coords = getBuildingCoords(building);
        const nearExisting = Array.from(candidatesByBuilding.values()).some(
          (c) => computeDistanceKm(c.coords, coords) <= 2.2
        );
        if (!nearExisting) continue;
      }

      const contactInfo = resolveContact(building, opp);
      const owner = teamMembers.find((m) => m.id === ownerId);
      const defaultWindow: RouteWindowSlot =
        opp.stage === 'PROSPECTING' ? 'Morning (9:30–12:30)' : 'Evening (5:30–8:30)';

      candidatesByBuilding.set(building.id, {
        building,
        opportunity: opp,
        ...contactInfo,
        stopReason: 'Pocket Scout Target',
        recommendedWindow: windowOverrides[building.id] || defaultWindow,
        isTimePinned: false,
        timeHint: inBeat ? `Flexible · ${beatDay} Beat` : 'Flexible · On route',
        actionSummary: opp.nextAction || 'Scout gate/watchman & capture committee contact',
        coords: getBuildingCoords(building),
        inTodaysPocketBeat: inBeat,
        ownerName: owner?.name.split(' ')[0] || 'Team',
        priorityRank: 4,
      });
    }
  }

  const allCandidates = Array.from(candidatesByBuilding.values());
  const morningCandidates = allCandidates.filter(
    (c) => c.recommendedWindow === 'Morning (9:30–12:30)'
  );
  const eveningCandidates = allCandidates.filter(
    (c) => c.recommendedWindow === 'Evening (5:30–8:30)'
  );

  const morning = optimizeShiftRoute(
    'Morning (9:30–12:30)',
    'Morning Shift (9:30 AM – 1:00 PM)',
    morningCandidates
  );
  const evening = optimizeShiftRoute(
    'Evening (5:30–8:30)',
    'Evening Shift (5:00 PM – 8:30 PM)',
    eveningCandidates
  );

  return {
    beatDay,
    beatLocalities,
    morning,
    evening,
    totalStops: morning.stops.length + evening.stops.length,
    totalLoopKm:
      Math.round((morning.totalLoopKm + evening.totalLoopKm) * 10) / 10,
  };
}

// ---------------------------------------------------------------------------
// Phase B: Top-of-Funnel Tirupati Apartment Discovery, A/B/C Scoring & Dedup
// ---------------------------------------------------------------------------

export const DEFAULT_DISCOVERY_LOCALITIES: TirupatiLocality[] = [
  'MR Palli',
  'Tiruchanur',
  'KT Road',
  'Balaji Colony',
  'Renigunta Road',
];

export const DISCOVERY_KEYWORDS = [
  'Apartments',
  'Residency',
  'Enclave',
  'Towers',
] as const;

export const TIRUPATI_LOCALITY_TAM: Record<TirupatiLocality, number> = {
  Tiruchanur: 95,
  'Padmavathi Puram': 68,
  'Air Bypass Road': 62,
  Avilala: 48,
  'MR Palli': 88,
  'Tata Nagar': 46,
  'Balaji Colony': 82,
  'Prakasam Nagar': 44,
  'SV University Area': 34,
  Peruru: 38,
  Korlagunta: 64,
  'Renigunta Road': 84,
  Karakambadi: 42,
  Settipalli: 32,
  'SV Nagar': 45,
  'KT Road': 74,
  'Alipiri Road': 40,
  'Bhavani Nagar': 52,
  'Ashok Nagar': 46,
  'NGO Colony': 50,
  'Leela Mahal Circle': 54,
  'Chandragiri Road': 36,
};

export const CURRENT_OPERATION_YEAR = 2026;

export function isFutureConstruction(
  completionYear?: number,
  notes?: string
): boolean {
  if (typeof completionYear === 'number' && completionYear >= CURRENT_OPERATION_YEAR + 1) {
    return true;
  }
  if (!notes) return false;
  return /\b(under construction|upcoming possession|ongoing project|possession\s*202[7-9]|handover\s*202[7-9]|ready by\s*202[7-9])\b/i.test(
    notes
  );
}

export function computeDiscoveryPriorityScore(params: {
  name: string;
  estimatedFlats: number | null;
  buildingType?: Building['buildingType'];
  source?: DiscoverySourceType;
  completionYear?: number;
  readinessStatus?: 'Occupied / Ready' | 'Under Construction';
  notes?: string;
}): { tier: PriorityTier; score: number; reason: string } {
  const {
    name,
    estimatedFlats,
    buildingType = 'Standalone Apartment',
    source = 'Google Maps Scan',
    completionYear,
    readinessStatus,
    notes,
  } = params;

  const isUnderConstruction =
    readinessStatus === 'Under Construction' ||
    (readinessStatus !== 'Occupied / Ready' &&
      isFutureConstruction(completionYear, notes));

  if (isUnderConstruction) {
    const yearNote = completionYear ? `${completionYear} handover` : 'under construction';
    return {
      tier: 'C',
      score: 18,
      reason: `Under construction (${yearNote}) — parked in Future Watch until handover`,
    };
  }

  const isMegaNaming = /township|mega|gated community|villas|clubhouse|city|grandeur|park view/i.test(
    name
  );

  // Too small (<12 flats) or mega-gated (>95 flats) -> Priority C (Deprioritized)
  if (isMegaNaming || (estimatedFlats !== null && estimatedFlats > 95)) {
    return {
      tier: 'C',
      score: isMegaNaming && (!estimatedFlats || estimatedFlats > 85) ? 22 : 28,
      reason:
        estimatedFlats && estimatedFlats > 95
          ? `${estimatedFlats} flats mega-township (likely MyGate/NoBrokerHood fit, deprioritized)`
          : 'Gated township naming (deprioritized vs 20–60 flat standalone sweet spot)',
    };
  }

  if (estimatedFlats !== null && estimatedFlats > 0 && estimatedFlats < 12) {
    return {
      tier: 'C',
      score: 24,
      reason: `Small ${estimatedFlats}-flat building (<12 flats, usually informal / no committee)`,
    };
  }

  // Sweet spot: 20–60 flat standalone apartments (high committee pain, ₹0 competition)
  if (estimatedFlats !== null && estimatedFlats >= 20 && estimatedFlats <= 60) {
    let score = 86;
    if (estimatedFlats >= 25 && estimatedFlats <= 50) score += 6;
    if (buildingType === 'Standalone Apartment') score += 3;
    if (source === 'AP RERA Import' || source === 'Gate Photo Scan') score += 3;
    if (completionYear && completionYear >= 2016 && completionYear <= 2025) score += 1;
    score = Math.min(99, score);
    return {
      tier: 'A',
      score,
      reason: `${estimatedFlats}-flat ${buildingType.toLowerCase()} (sweet spot · ₹0 paid competition)`,
    };
  }

  // Edge bands (12–19 or 61–95 flats) or Multi-block <= 75 -> Priority B
  if (estimatedFlats !== null && estimatedFlats >= 12 && estimatedFlats < 20) {
    return {
      tier: 'B',
      score: 68,
      reason: `${estimatedFlats} flats (compact standalone · verify active association)`,
    };
  }

  if (estimatedFlats !== null && estimatedFlats > 60 && estimatedFlats <= 95) {
    return {
      tier: 'B',
      score: 64,
      reason: `${estimatedFlats} flats (upper segment · check current gate/accounting tool)`,
    };
  }

  // Unknown flat count from Maps scan: standalone naming gets Priority B so reps scout & verify
  const looksStandalone = /residency|apartments|enclave|nilayam|mansion|plaza|arcade|towers|heights/i.test(
    name
  );
  return {
    tier: 'B',
    score: looksStandalone ? 62 : 55,
    reason: 'Flat count unknown — scout gate/nameboard to confirm 20–60 flat fit',
  };
}

function normalizeBuildingNameTokens(name: string): { clean: string; tokens: string[] } {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const stopWords = new Set([
    'sri',
    'sai',
    'lakshmi',
    'venkateswara',
    'balaji',
    'residency',
    'apartments',
    'apartment',
    'apts',
    'enclave',
    'towers',
    'tower',
    'heights',
    'nilayam',
    'plaza',
    'arcade',
    'chambers',
    'block',
    'phase',
  ]);
  const rawWords = clean.split(' ').filter((w) => w.length >= 3);
  const meaningful = rawWords.filter((w) => !stopWords.has(w));
  return { clean, tokens: meaningful.length > 0 ? meaningful : rawWords };
}

export function matchDiscoveryDuplicate(
  candidate: {
    name: string;
    locality: string;
    reraId?: string;
    placeId?: string;
    gpsCoords?: { lat: number; lng: number };
  },
  existingBuildings: Building[],
  existingPool: DiscoveryPoolItem[]
): {
  isDuplicate: boolean;
  matchType?: 'crm' | 'pool';
  matchedName?: string;
  reason?: string;
} {
  const candNorm = normalizeBuildingNameTokens(candidate.name);
  if (!candNorm.clean) {
    return { isDuplicate: false };
  }

  // 1. Check against active CRM buildings first
  for (const b of existingBuildings) {
    if (
      candidate.reraId &&
      b.reraId &&
      candidate.reraId.trim().toUpperCase() === b.reraId.trim().toUpperCase()
    ) {
      return {
        isDuplicate: true,
        matchType: 'crm',
        matchedName: b.name,
        reason: `Already in CRM (RERA ID ${b.reraId})`,
      };
    }

    const bNorm = normalizeBuildingNameTokens(b.name);
    const sameLocality =
      b.locality.toLowerCase() === candidate.locality.toLowerCase();
    const aliasMatch = (b.aliases || []).some((al) => {
      const aClean = normalizeBuildingNameTokens(al).clean;
      return (
        aClean &&
        (aClean === candNorm.clean ||
          (sameLocality &&
            (aClean.includes(candNorm.clean) || candNorm.clean.includes(aClean))))
      );
    });

    if (aliasMatch) {
      return {
        isDuplicate: true,
        matchType: 'crm',
        matchedName: b.name,
        reason: `Matches CRM alias for ${b.name} (${b.locality})`,
      };
    }

    if (bNorm.clean === candNorm.clean && sameLocality) {
      return {
        isDuplicate: true,
        matchType: 'crm',
        matchedName: b.name,
        reason: `Already in CRM (${b.name}, ${b.locality})`,
      };
    }

    if (
      sameLocality &&
      candNorm.clean.length >= 6 &&
      bNorm.clean.length >= 6 &&
      (bNorm.clean.includes(candNorm.clean) || candNorm.clean.includes(bNorm.clean))
    ) {
      return {
        isDuplicate: true,
        matchType: 'crm',
        matchedName: b.name,
        reason: `Similar CRM name in ${b.locality} (${b.name})`,
      };
    }

    // GPS proximity (< 120m) + at least 1 shared word
    if (candidate.gpsCoords && b.gpsCoords) {
      const distKm = computeDistanceKm(candidate.gpsCoords, b.gpsCoords);
      const sharedWord = candNorm.tokens.some((t) => bNorm.clean.includes(t));
      if (distKm <= 0.12 && sharedWord) {
        return {
          isDuplicate: true,
          matchType: 'crm',
          matchedName: b.name,
          reason: `Within ~100m of CRM building ${b.name}`,
        };
      }
    }
  }

  // 2. Check against existing Discovery Pool items
  for (const p of existingPool) {
    if (candidate.placeId && p.placeId && candidate.placeId === p.placeId) {
      return {
        isDuplicate: true,
        matchType: 'pool',
        matchedName: p.name,
        reason: `Already in Discovery Pool (${p.name})`,
      };
    }
    if (
      candidate.reraId &&
      p.reraId &&
      candidate.reraId.trim().toUpperCase() === p.reraId.trim().toUpperCase()
    ) {
      return {
        isDuplicate: true,
        matchType: 'pool',
        matchedName: p.name,
        reason: `Already in Pool (RERA ID ${p.reraId})`,
      };
    }
    const pNorm = normalizeBuildingNameTokens(p.name);
    const sameLocality =
      p.locality.toLowerCase() === candidate.locality.toLowerCase();
    if (
      sameLocality &&
      (pNorm.clean === candNorm.clean ||
        (candNorm.clean.length >= 6 &&
          pNorm.clean.length >= 6 &&
          (pNorm.clean.includes(candNorm.clean) || candNorm.clean.includes(pNorm.clean))))
    ) {
      return {
        isDuplicate: true,
        matchType: 'pool',
        matchedName: p.name,
        reason: `Already in Discovery Pool (${p.name}, ${p.locality})`,
      };
    }
  }

  return { isDuplicate: false };
}

export function findNearbyDiscoveryPoolPins(params: {
  anchorStops: RouteStop[];
  beatLocalities: TirupatiLocality[];
  discoveryPool: DiscoveryPoolItem[];
  maxDistanceKm?: number;
  limit?: number;
}): Array<{
  item: DiscoveryPoolItem;
  nearestAnchorName: string;
  distanceKm: number;
}> {
  const {
    anchorStops,
    beatLocalities,
    discoveryPool,
    maxDistanceKm = 0.85,
    limit = 6,
  } = params;

  const beatSet = new Set(beatLocalities);
  const eligible = discoveryPool.filter(
    (item) =>
      (item.status === 'Unscouted' || item.status === 'Assigned') &&
      item.priorityTier !== 'C'
  );

  const results: Array<{
    item: DiscoveryPoolItem;
    nearestAnchorName: string;
    distanceKm: number;
  }> = [];

  for (const item of eligible) {
    const coords =
      item.gpsCoords ||
      TIRUPATI_LOCALITY_CENTROIDS[item.locality] || { lat: 13.6288, lng: 79.4192 };

    let bestDist = Infinity;
    let nearestAnchorName = '';

    for (const stop of anchorStops) {
      const d = computeDistanceKm(stop.coords, coords);
      if (d < bestDist) {
        bestDist = d;
        nearestAnchorName = stop.building.name;
      }
    }

    const inBeat = beatSet.has(item.locality);
    if (
      (anchorStops.length > 0 && bestDist <= maxDistanceKm) ||
      (anchorStops.length === 0 && inBeat)
    ) {
      results.push({
        item,
        nearestAnchorName: nearestAnchorName || `${item.locality} Beat`,
        distanceKm: Number.isFinite(bestDist) ? bestDist : 0.4,
      });
    }
  }

  return results
    .sort((a, b) => {
      if (a.item.priorityTier !== b.item.priorityTier) {
        return a.item.priorityTier.localeCompare(b.item.priorityTier);
      }
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return b.item.priorityScore - a.item.priorityScore;
    })
    .slice(0, limit);
}

export interface LocalityMarketCoverageRow {
  locality: TirupatiLocality;
  zone: string;
  estimatedTam: number;
  inPoolActive: number;
  inPoolFuture: number;
  inCrm: number;
  onboarded: number;
  totalMapped: number;
  coveragePct: number;
  remainingGap: number;
}

export function computeLocalityCoverageStats(params: {
  buildings: Building[];
  opportunities: Opportunity[];
  discoveryPool: DiscoveryPoolItem[];
}): LocalityMarketCoverageRow[] {
  const { buildings, opportunities, discoveryPool } = params;
  const onboardedBuildingIds = new Set(
    opportunities
      .filter((o) => o.stage === 'VERIFIED_ONBOARDED')
      .map((o) => o.buildingId)
  );

  return TIRUPATI_LOCALITIES.map((locality) => {
    const estimatedTam = TIRUPATI_LOCALITY_TAM[locality] || 40;
    const locBuildings = buildings.filter((b) => b.locality === locality);
    const inCrm = locBuildings.length;
    const onboarded = locBuildings.filter((b) =>
      onboardedBuildingIds.has(b.id)
    ).length;

    const locPool = discoveryPool.filter((p) => p.locality === locality);
    const inPoolActive = locPool.filter(
      (p) => p.status === 'Unscouted' || p.status === 'Assigned'
    ).length;
    const inPoolFuture = locPool.filter((p) => p.status === 'Future Watch').length;

    const totalMapped = inCrm + inPoolActive;
    const coveragePct = Math.min(
      100,
      Math.round((totalMapped / Math.max(1, estimatedTam)) * 100)
    );
    const remainingGap = Math.max(0, estimatedTam - totalMapped);

    return {
      locality,
      zone: ZONE_BY_LOCALITY[locality] || 'Tirupati',
      estimatedTam,
      inPoolActive,
      inPoolFuture,
      inCrm,
      onboarded,
      totalMapped,
      coveragePct,
      remainingGap,
    };
  }).sort((a, b) => {
    if (b.remainingGap !== a.remainingGap) return b.remainingGap - a.remainingGap;
    return b.estimatedTam - a.estimatedTam;
  });
}

export interface RepPoolRunwayRow {
  member: TeamMember;
  assignedLocalities: TirupatiLocality[];
  unscoutedTierAB: number;
  runwayDays: number;
  runwayStatus: 'Healthy (10+ days)' | 'Top Up Soon' | 'Low Runway';
  inPipelineCount: number;
  onboardedCount: number;
  activated40PctCount: number;
  residentsJoined: number;
}

export function computeRepPoolRunway(params: {
  teamMembers: TeamMember[];
  discoveryPool: DiscoveryPoolItem[];
  buildings: Building[];
  opportunities: Opportunity[];
  adoptionSnapshots: AdoptionSnapshot[];
}): RepPoolRunwayRow[] {
  const { teamMembers, discoveryPool, buildings, opportunities, adoptionSnapshots } = params;

  return teamMembers
    .filter((m) => m.active && m.role !== 'Technical Lead')
    .map((member) => {
      const assignedSet = new Set(member.assignedLocalities);
      const unscoutedTierAB = discoveryPool.filter(
        (p) =>
          (p.status === 'Unscouted' || p.status === 'Assigned') &&
          p.priorityTier !== 'C' &&
          (p.assignedExecutiveId === member.id || assignedSet.has(p.locality))
      ).length;

      const quota = getEffectiveDailyQuota(member);
      const scoutsPerDay = Math.max(1, quota.newScoutsPerDay || 4);
      const runwayDays = Math.floor(unscoutedTierAB / scoutsPerDay);
      const runwayStatus: RepPoolRunwayRow['runwayStatus'] =
        runwayDays >= 10
          ? 'Healthy (10+ days)'
          : runwayDays >= 4
            ? 'Top Up Soon'
            : 'Low Runway';

      let inPipelineCount = 0;
      let onboardedCount = 0;
      let activated40PctCount = 0;
      let residentsJoined = 0;

      for (const b of buildings) {
        const opp = getPrimaryOpportunity(opportunities, b.id);
        if (!opp) continue;
        if ((opp.ownerId || b.assignedExecutiveId) !== member.id) continue;
        if (opp.disposition === 'MERGED' || opp.disposition === 'INVALID') continue;

        if (opp.stage === 'VERIFIED_ONBOARDED') {
          onboardedCount += 1;
          const snap = adoptionSnapshots.find((s) => s.buildingId === b.id);
          if (snap) {
            residentsJoined += snap.residentsJoined;
            const denom = snap.expectedResidentDenominator || b.estimatedFlats || 30;
            if (denom > 0 && (snap.residentsJoined / denom) * 100 >= 40) {
              activated40PctCount += 1;
            }
          }
        } else if (opp.disposition === 'OPEN') {
          inPipelineCount += 1;
        }
      }

      return {
        member,
        assignedLocalities: member.assignedLocalities,
        unscoutedTierAB,
        runwayDays,
        runwayStatus,
        inPipelineCount,
        onboardedCount,
        activated40PctCount,
        residentsJoined,
      };
    });
}

// ---------------------------------------------------------------------------
// Field & Demo Operations Helpers (Roles, Duplicate Detection, Slot Calendar)
// ---------------------------------------------------------------------------

import type {
  DemoAppointment as _DemoAppointment,
  ExecutiveDemoAvailability,
  OperationalRole,
  ScoutDuplicateFlag,
} from '../types/crm';

export const DEFAULT_DEMO_AVAILABILITY: ExecutiveDemoAvailability = {
  workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  startTime: '09:30',
  endTime: '19:00',
  slotDurationMinutes: 60,
};

export function getMemberOperationalRoles(member: TeamMember): OperationalRole[] {
  if (member.operationalRoles && member.operationalRoles.length > 0) {
    return member.operationalRoles;
  }
  if (member.role === 'Founder') {
    return ['Management / Admin', 'Appointment Coordinator', 'Sales Executive'];
  }
  if (member.role === 'Technical Lead') {
    return ['Management / Admin'];
  }
  return ['Scout', 'Sales Executive'];
}

export function memberHasOperationalRole(
  member: TeamMember,
  targetRole: OperationalRole
): boolean {
  return getMemberOperationalRoles(member).includes(targetRole);
}

export function getExecutiveDemoAvailability(
  member: TeamMember
): ExecutiveDemoAvailability {
  return member.demoAvailability || DEFAULT_DEMO_AVAILABILITY;
}

export function checkScoutDuplicates(params: {
  buildingName: string;
  locality: TirupatiLocality;
  gpsCoords?: { lat: number; lng: number };
  phones?: string[];
  buildings: Building[];
  discoveryPool: DiscoveryPoolItem[];
  contacts: Contact[];
  buildingContacts: BuildingContact[];
}): ScoutDuplicateFlag[] {
  const flags: ScoutDuplicateFlag[] = [];
  const trimmedName = params.buildingName.trim();

  if (trimmedName.length >= 3) {
    const dupMatches = findDuplicateCandidates(
      params.buildings,
      trimmedName,
      params.locality
    );
    for (const m of dupMatches) {
      flags.push({
        targetType: 'CRM Building',
        targetId: m.building.id,
        targetName: m.building.name,
        reason: m.reason,
      });
    }

    const poolMatch = matchDiscoveryDuplicate(
      { name: trimmedName, locality: params.locality, gpsCoords: params.gpsCoords },
      [],
      params.discoveryPool
    );
    if (poolMatch.isDuplicate && poolMatch.matchType === 'pool' && poolMatch.matchedName) {
      const matchedPoolRecord = params.discoveryPool.find(
        (p) => p.name.toLowerCase() === poolMatch.matchedName?.toLowerCase()
      );
      flags.push({
        targetType: 'Discovery Pool',
        targetId: matchedPoolRecord?.id || poolMatch.matchedName,
        targetName: poolMatch.matchedName,
        reason: poolMatch.reason || 'Matched in Discovery Pool',
      });
    }
  }

  const seenContactIds = new Set<string>();
  for (const rawPhone of params.phones || []) {
    const cleanPhone = rawPhone.trim();
    if (!cleanPhone) continue;
    const matched = findContactByPhone(params.contacts, cleanPhone);
    if (matched && !seenContactIds.has(matched.id)) {
      seenContactIds.add(matched.id);
      const link = params.buildingContacts.find((bc) => bc.contactId === matched.id);
      const linkedBld = link
        ? params.buildings.find((b) => b.id === link.buildingId)
        : undefined;
      flags.push({
        targetType: 'Contact Phone',
        targetId: linkedBld?.id || matched.id,
        targetName: linkedBld
          ? `${matched.fullName} (${linkedBld.name})`
          : matched.fullName,
        reason: `Phone ${matched.phone} already exists in CRM${
          linkedBld ? ` on ${linkedBld.name}` : ''
        }`,
      });
    }
  }

  return flags;
}

export const DEMO_STANDARD_SLOTS = [
  '09:30',
  '10:30',
  '11:30',
  '12:30',
  '14:30',
  '15:30',
  '16:30',
  '17:30',
  '18:30',
];

export function checkExecutiveSlotAvailability(params: {
  executive: TeamMember;
  dateStr: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm
  demos: _DemoAppointment[];
  excludeDemoId?: string;
}): {
  available: boolean;
  reason?: string;
  conflictingDemo?: _DemoAppointment;
} {
  const { executive, dateStr, timeSlot, demos, excludeDemoId } = params;
  const avail = getExecutiveDemoAvailability(executive);

  // Check working day (Mon..Sat, skip Sun if not configured)
  const dayCheck = new Date(`${dateStr}T12:00:00+05:30`);
  const dayIdx = dayCheck.getDay();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
  const dayLabel = dayNames[dayIdx];
  if (dayLabel === 'Sun' || !avail.workingDays.includes(dayLabel as BeatDayKey)) {
    return {
      available: false,
      reason: `${executive.name} is off on ${dayLabel}`,
    };
  }

  if (timeSlot < avail.startTime || timeSlot > avail.endTime) {
    return {
      available: false,
      reason: `Outside working hours (${avail.startTime}–${avail.endTime})`,
    };
  }

  const slotStartMin =
    Number(timeSlot.slice(0, 2)) * 60 + Number(timeSlot.slice(3, 5));
  const duration = avail.slotDurationMinutes || 60;

  for (const demo of demos) {
    if (excludeDemoId && demo.id === excludeDemoId) continue;
    if (demo.runById !== executive.id) continue;
    if (demo.status === 'Cancelled' || demo.status === 'Skipped') continue;

    const demoDate = demo.scheduledAt.slice(0, 10);
    if (demoDate !== dateStr) continue;

    const demoTime = demo.scheduledAt.slice(11, 16);
    const demoMin =
      Number(demoTime.slice(0, 2)) * 60 + Number(demoTime.slice(3, 5));

    if (Math.abs(demoMin - slotStartMin) < duration) {
      return {
        available: false,
        reason: `Double-booking conflict with ${demoTime} demo`,
        conflictingDemo: demo,
      };
    }
  }

  return { available: true };
}






