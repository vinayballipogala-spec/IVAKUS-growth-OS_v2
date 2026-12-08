import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  Flame,
  ListChecks,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Navigation,
  Phone,
  PhoneCall,
  Plus,
  Send,
  Target,
  Wrench,
  X,
  Camera,
  Radar,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { DemoAppointment, OpportunitySubStage, Task } from '../../types/crm';
import {
  buildOptimizedDailyRoute,
  buildStageWhatsAppMessage,
  buildWaMeUrl,
  computeQualificationScore,
  computeRepDailyQuotaProgress,
  computeRepIncentiveSummary,
  computeSlaStatus,
  formatInr,
  formatShortDate,
  getBeatDayKey,
  getDaysInCurrentStage,
  getPrimaryOpportunity,
  getStageAssetStatus,
  getStageIndex,
  getStageStepSummary,
  isActivePipeline,
  isOverdue,
  isToday,
  isWithinDays,
  PROTOTYPE_TODAY,
  RouteWindowSlot,
  findNearbyDiscoveryPoolPins,
} from '../../services/crmUtils';
import { RecordDemoOutcomeModal } from '../modals/StageTransitionModal';
import { AssetActionModal, AssetModalMode } from '../modals/AssetActionModal';
import { SocietyCalculatorModal } from '../modals/SocietyCalculatorModal';

type WorkTab = 'now' | 'demos' | 'upcoming' | 'alerts';

export const MyWorkView: React.FC = () => {
  const {
    state,
    currentUser,
    openBuilding,
    completeTask,
    logActivity,
    createTask,
    setIsGateScannerOpen,
    openDiscoveryPool,
    promoteDiscoveryItemToBuilding,
  } = useCrm();

  const [scope, setScope] = useState<'mine' | 'all'>(
    currentUser.role === 'Founder' ? 'all' : 'mine'
  );
  const [viewMode, setViewMode] = useState<'focus' | 'route' | 'area'>('focus');
  const [routeExecFilter, setRouteExecFilter] = useState<string>('all');
  const [routeWindowFilter, setRouteWindowFilter] = useState<'all' | RouteWindowSlot>('all');
  const [includeNearbyScouts, setIncludeNearbyScouts] = useState(true);
  const [windowOverrides, setWindowOverrides] = useState<Record<string, RouteWindowSlot>>({});
  const [activeTab, setActiveTab] = useState<WorkTab>('now');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const [quickNoteTask, setQuickNoteTask] = useState<Task | null>(null);
  const [quickNoteText, setQuickNoteText] = useState('');
  const [followUpTask, setFollowUpTask] = useState<Task | null>(null);
  const [followUpDate, setFollowUpDate] = useState('2026-12-08');
  const [followUpTitle, setFollowUpTitle] = useState('');
  const [outcomeDemo, setOutcomeDemo] = useState<DemoAppointment | null>(null);
  const [assetTarget, setAssetTarget] = useState<{
    buildingId: string;
    assetId?: string;
    mode?: AssetModalMode;
  } | null>(null);
  const [calcTarget, setCalcTarget] = useState<{
    buildingId?: string;
    opportunityId?: string;
    buildingName?: string;
    flats?: number;
    contactName?: string;
    contactPhone?: string;
  } | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const openTasks = useMemo(() => {
    return state.tasks
      .filter(
        (t) =>
          t.status === 'Open' &&
          (scope === 'all' || t.assignedOwnerId === currentUser.id)
      )
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }, [state.tasks, scope, currentUser.id]);

  const upcomingDemos = useMemo(() => {
    return state.demos
      .filter(
        (d) =>
          d.status === 'Scheduled' &&
          (scope === 'all' || d.runById === currentUser.id)
      )
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  }, [state.demos, scope, currentUser.id]);

  const taskBuckets = useMemo(() => {
    const overdue = openTasks.filter((t) => isOverdue(t.dueDate));
    const dueToday = openTasks.filter((t) => !isOverdue(t.dueDate) && isToday(t.dueDate));
    const later = openTasks.filter((t) => !isOverdue(t.dueDate) && !isToday(t.dueDate));
    const demosToday = upcomingDemos.filter((d) => isToday(d.scheduledAt));

    return {
      overdue,
      dueToday,
      later,
      demosToday,
      nowCount: overdue.length + dueToday.length + demosToday.length,
    };
  }, [openTasks, upcomingDemos]);

  // Operational Building Attention Alerts (plain-English breakdown)
  const buildingAlerts = useMemo(() => {
    const SETUP_PENDING_SUB_STAGES = new Set<OpportunitySubStage>([
      'DO_APPROVAL_RECEIVED',
      'DO_SETUP_INITIATED',
      'DO_SETUP_PENDING',
      'DO_SETUP_COMPLETED',
    ]);

    type AlertRow = {
      buildingId: string;
      opportunityId: string;
      buildingName: string;
      locality: string;
      ownerName: string;
      contactName?: string;
      contactPhone?: string;
      reason: string;
      isUrgent: boolean;
    };

    const delayed: AlertRow[] = [];
    const setupWaiting: AlertRow[] = [];
    const idleHot: AlertRow[] = [];

    for (const building of state.buildings) {
      const opp = getPrimaryOpportunity(state.opportunities, building.id);
      if (!opp || !isActivePipeline(opp)) continue;
      if (opp.disposition === 'MERGED' || opp.disposition === 'INVALID') continue;

      const execId = opp.ownerId || building.assignedExecutiveId;
      if (scope !== 'all' && execId !== currentUser.id) continue;

      const execName =
        state.teamMembers.find((m) => m.id === execId)?.name || 'Unassigned';
      const stageIdx = getStageIndex(opp.stage);
      const stepSummary = getStageStepSummary(opp);
      const stepLabel = `${stageIdx + 1}.${stepSummary.activeStep.order} ${stepSummary.activeStep.shortTitle}`;

      const sla = computeSlaStatus(opp);
      const bContacts = state.buildingContacts.filter(
        (bc) => bc.buildingId === building.id
      );
      const primaryLink =
        bContacts.find((bc) => bc.contactId === opp.primaryContactId) ||
        bContacts.find((bc) => bc.isDecisionMaker) ||
        bContacts[0];
      const primaryContact = primaryLink
        ? state.contacts.find((c) => c.id === primaryLink.contactId)
        : undefined;
      const qualScore = computeQualificationScore(building, opp, bContacts);

      const isSetup =
        opp.stage === 'DECISION_ONBOARDING' &&
        SETUP_PENDING_SUB_STAGES.has(opp.subStage);

      const hasOverdueTask = state.tasks.some(
        (t) =>
          t.buildingId === building.id &&
          t.status === 'Open' &&
          isOverdue(t.dueDate)
      );
      const hasOverdueNextAction = Boolean(
        opp.nextActionDate && isOverdue(opp.nextActionDate)
      );

      if (sla.isBreached || (!isSetup && (hasOverdueNextAction || hasOverdueTask))) {
        let reason = '';
        if (sla.isBreached) {
          reason = `${sla.stageDaysElapsed}d in stage (limit ${sla.maxDays}d) · ${stepLabel}`;
        } else if (hasOverdueNextAction && opp.nextActionDate) {
          reason = `Follow-up due ${formatShortDate(opp.nextActionDate)} · ${opp.nextAction || stepLabel}`;
        } else {
          reason = `Overdue task · ${stepLabel}`;
        }
        delayed.push({
          buildingId: building.id,
          opportunityId: opp.id,
          buildingName: building.name,
          locality: building.locality,
          ownerName: execName,
          contactName: primaryContact?.fullName,
          contactPhone: primaryContact?.phone,
          reason,
          isUrgent: true,
        });
      }

      if (isSetup) {
        const elapsed = sla.stageDaysElapsed ?? getDaysInCurrentStage(opp);
        const maxDays = sla.maxDays ?? 9;
        setupWaiting.push({
          buildingId: building.id,
          opportunityId: opp.id,
          buildingName: building.name,
          locality: building.locality,
          ownerName: execName,
          contactName: primaryContact?.fullName,
          contactPhone: primaryContact?.phone,
          reason: sla.isBreached
            ? `${elapsed}d in setup (delayed) · ${opp.nextAction || 'Finish verification'}`
            : `${elapsed}d in setup (within ${maxDays}d) · ${opp.nextAction || 'Finish setup'}`,
          isUrgent: sla.isBreached,
        });
      }

      if (qualScore.isSufficientlyComplete && qualScore.temperature === 'Hot') {
        const lastAct = state.activities
          .filter((a) => a.buildingId === building.id)
          .sort(
            (a, b) =>
              new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          )[0];
        if (!lastAct || !isWithinDays(lastAct.timestamp, 3)) {
          idleHot.push({
            buildingId: building.id,
            opportunityId: opp.id,
            buildingName: building.name,
            locality: building.locality,
            ownerName: execName,
            contactName: primaryContact?.fullName,
            contactPhone: primaryContact?.phone,
            reason: lastAct
              ? `Hot lead · Last touch ${formatShortDate(lastAct.timestamp)}`
              : 'Hot lead · Not contacted yet',
            isUrgent: false,
          });
        }
      }
    }

    return {
      delayed,
      setupWaiting,
      idleHot,
      totalCount: delayed.length + setupWaiting.length + idleHot.length,
    };
  }, [
    state.buildings,
    state.opportunities,
    state.buildingContacts,
    state.contacts,
    state.teamMembers,
    state.tasks,
    state.activities,
    scope,
    currentUser.id,
  ]);

  // By-Area grouping for field visits
  const areaGroups = useMemo(() => {
    const groups = new Map<string, Task[]>();
    for (const task of openTasks) {
      const b = state.buildings.find((x) => x.id === task.buildingId);
      const loc = b?.locality || 'Other';
      const arr = groups.get(loc) || [];
      arr.push(task);
      groups.set(loc, arr);
    }
    return Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [openTasks, state.buildings]);

  // Daily Quota Progress & Incentives (Personal or Team Breakdown)
  const todayBeatDay = getBeatDayKey(PROTOTYPE_TODAY);
  const myQuotaProgress = useMemo(
    () =>
      computeRepDailyQuotaProgress({
        member: currentUser,
        activities: state.activities,
        demos: state.demos,
        dateStr: PROTOTYPE_TODAY,
      }),
    [currentUser, state.activities, state.demos]
  );

  const myIncentive = useMemo(
    () =>
      computeRepIncentiveSummary({
        member: currentUser,
        activities: state.activities,
        demos: state.demos,
        opportunities: state.opportunities,
        buildings: state.buildings,
        adoptionSnapshots: state.adoptionSnapshots,
        dateStr: PROTOTYPE_TODAY,
      }),
    [
      currentUser,
      state.activities,
      state.demos,
      state.opportunities,
      state.buildings,
      state.adoptionSnapshots,
    ]
  );

  const teamQuotaCards = useMemo(() => {
    return state.teamMembers
      .filter((m) => m.active && m.role !== 'Technical Lead')
      .map((member) => ({
        member,
        progress: computeRepDailyQuotaProgress({
          member,
          activities: state.activities,
          demos: state.demos,
          dateStr: PROTOTYPE_TODAY,
        }),
        incentive: computeRepIncentiveSummary({
          member,
          activities: state.activities,
          demos: state.demos,
          opportunities: state.opportunities,
          buildings: state.buildings,
          adoptionSnapshots: state.adoptionSnapshots,
          dateStr: PROTOTYPE_TODAY,
        }),
        todaysBeat:
          member.weeklyPocketBeats?.[todayBeatDay] || member.assignedLocalities,
      }));
  }, [
    state.teamMembers,
    state.activities,
    state.demos,
    state.opportunities,
    state.buildings,
    state.adoptionSnapshots,
    todayBeatDay,
  ]);

  // Pocket Beat Route Loop Optimization
  const effectiveRouteScope: 'mine' | 'all' =
    scope === 'mine' ? 'mine' : routeExecFilter === 'all' ? 'all' : 'mine';
  const effectiveRouteExecId =
    scope === 'mine'
      ? currentUser.id
      : routeExecFilter === 'all'
        ? currentUser.id
        : routeExecFilter;

  const routePlan = useMemo(
    () =>
      buildOptimizedDailyRoute({
        buildings: state.buildings,
        opportunities: state.opportunities,
        tasks: state.tasks,
        demos: state.demos,
        buildingContacts: state.buildingContacts,
        contacts: state.contacts,
        teamMembers: state.teamMembers,
        execId: effectiveRouteExecId,
        scope: effectiveRouteScope,
        includeNearbyScouts,
        windowOverrides,
        dateStr: PROTOTYPE_TODAY,
      }),
    [
      state.buildings,
      state.opportunities,
      state.tasks,
      state.demos,
      state.buildingContacts,
      state.contacts,
      state.teamMembers,
      effectiveRouteExecId,
      effectiveRouteScope,
      includeNearbyScouts,
      windowOverrides,
    ]
  );

  const visibleShiftLoops = useMemo(() => {
    const shifts = [routePlan.morning, routePlan.evening];
    if (routeWindowFilter === 'all') return shifts;
    return shifts.filter((s) => s.window === routeWindowFilter);
  }, [routePlan, routeWindowFilter]);

  const nearbyPoolPins = useMemo(
    () =>
      findNearbyDiscoveryPoolPins({
        anchorStops: [...routePlan.morning.stops, ...routePlan.evening.stops],
        beatLocalities: routePlan.beatLocalities,
        discoveryPool: state.discoveryPool || [],
        maxDistanceKm: 0.85,
        limit: 6,
      }),
    [routePlan, state.discoveryPool]
  );

  const handleQuickCallLog = (task: Task) => {
    logActivity({
      buildingId: task.buildingId,
      opportunityId: task.opportunityId,
      contactId: task.contactId,
      type: 'Call',
      outcome: `Called: ${task.title}`,
      notes: 'Quick call logged from My Work.',
    });
  };

  const handleQuickVisitLog = (task: Task) => {
    logActivity({
      buildingId: task.buildingId,
      opportunityId: task.opportunityId,
      contactId: task.contactId,
      type: 'Field visit',
      outcome: `Visited: ${task.title}`,
      notes: 'Field visit logged from My Work.',
    });
  };

  const renderTaskRow = (task: Task) => {
    const building = state.buildings.find((b) => b.id === task.buildingId);
    const owner = state.teamMembers.find((m) => m.id === task.assignedOwnerId);
    const opp = building ? getPrimaryOpportunity(state.opportunities, building.id) : undefined;
    const bContacts = building
      ? state.buildingContacts.filter((bc) => bc.buildingId === building.id)
      : [];
    const linkedContact = task.contactId
      ? state.contacts.find((c) => c.id === task.contactId)
      : undefined;
    const fallbackLink =
      bContacts.find((bc) => bc.contactId === opp?.primaryContactId) ||
      bContacts.find((bc) => bc.isDecisionMaker) ||
      bContacts[0];
    const contact =
      linkedContact ||
      (fallbackLink ? state.contacts.find((c) => c.id === fallbackLink.contactId) : undefined);
    const contactLink = contact
      ? bContacts.find((bc) => bc.contactId === contact.id)
      : undefined;

    const adoption = building
      ? state.adoptionSnapshots.find((a) => a.buildingId === building.id)
      : undefined;
    const playbook = building
      ? getStageAssetStatus(
          building,
          opp,
          state.marketingAssets,
          state.assetShares,
          adoption
        )
      : null;

    const overdue = isOverdue(task.dueDate);
    const today = isToday(task.dueDate);
    const stepSummary = opp ? getStageStepSummary(opp) : null;
    const stageIdx = opp ? getStageIndex(opp.stage) : 0;
    const isMenuOpen = openMenuId === task.id;

    return (
      <div
        key={task.id}
        className="p-3.5 hover:bg-zinc-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="min-w-0 flex-1 space-y-1">
          {/* Line 1: Title + Timing */}
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => building && openBuilding(building.id)}
              className="text-[13px] font-semibold text-zinc-900 hover:text-burgundy-700 text-left leading-snug"
            >
              {task.title}
            </button>
            <span
              className={`text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                overdue
                  ? 'text-rose-700 font-semibold'
                  : today
                    ? 'text-burgundy-700 font-medium'
                    : 'text-zinc-500'
              }`}
            >
              {overdue && <AlertTriangle className="w-3 h-3 shrink-0" />}
              <span>
                {overdue
                  ? `Overdue · ${formatShortDate(task.dueDate)}`
                  : today
                    ? `Today · ${task.dueDate.slice(11, 16) || '10:00'}`
                    : formatShortDate(task.dueDate)}
              </span>
            </span>
          </div>

          {/* Line 2: Unboxed Location, Stage Step, Type & Escalation */}
          <div className="text-[11px] text-zinc-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            {building && <span className="font-medium text-zinc-800">{building.locality}</span>}
            {stepSummary && (
              <>
                <span className="text-zinc-300">·</span>
                <span>
                  {stageIdx + 1}.{stepSummary.activeStep.order} {stepSummary.activeStep.shortTitle}
                </span>
              </>
            )}
            <span className="text-zinc-300">·</span>
            <span>{task.type}</span>
            {task.escalatedToManager && (
              <>
                <span className="text-zinc-300">·</span>
                <span className="text-rose-700 font-semibold">Needs Manager</span>
              </>
            )}
          </div>

          {/* Line 3: Context / Expected note (if helpful) */}
          {task.context && (
            <div className="text-xs text-zinc-600 line-clamp-1">{task.context}</div>
          )}

          {/* Line 4: Contact + Owner + Missing Material Hint */}
          <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span>
              {contact ? (
                <>
                  <span className="text-zinc-700 font-medium">{contact.fullName}</span>
                  {contactLink ? ` (${contactLink.role})` : ''}
                </>
              ) : (
                'No contact yet'
              )}
            </span>
            <span className="text-zinc-300">·</span>
            <span>{owner?.name.split(' ')[0] || 'Unassigned'}</span>
            {playbook && playbook.missingApprovedAssets.length > 0 && (
              <>
                <span className="text-zinc-300">·</span>
                <span className="text-burgundy-700 font-medium">
                  Share {playbook.missingApprovedAssets[0].code}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Actions: Max 3 Clean Touch-Friendly Controls */}
        <div className="flex items-center justify-end gap-1.5 shrink-0">
          {contact?.phone && (
            <a
              href={`tel:${contact.phone}`}
              className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 whitespace-nowrap"
              title={`Call ${contact.fullName}`}
            >
              <Phone className="w-3.5 h-3.5 text-burgundy-700" />
              <span className="sm:hidden">Call</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => completeTask(task.id)}
            className="h-9 sm:h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Done</span>
          </button>

          <div className="relative" ref={isMenuOpen ? menuContainerRef : undefined}>
            <button
              type="button"
              onClick={() => setOpenMenuId(isMenuOpen ? null : task.id)}
              className="w-9 h-9 sm:w-8 sm:h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 inline-flex items-center justify-center shrink-0"
              title="More actions"
              aria-label="More task actions"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 bottom-10 z-30 w-48 bg-white border border-zinc-200 rounded-lg shadow-lg py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    handleQuickCallLog(task);
                  }}
                  className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Log Call Done</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    handleQuickVisitLog(task);
                  }}
                  className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Log Field Visit</span>
                </button>
                {building && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      setAssetTarget({
                        buildingId: building.id,
                        assetId: playbook?.primaryMissingAsset?.id,
                        mode:
                          task.type === 'Scheduled Visit' ||
                          playbook?.primaryMissingAsset?.mediaFormat === 'Video Explainer'
                            ? 'in_person'
                            : 'crm_campaign',
                      });
                    }}
                    className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5 text-burgundy-700" />
                    <span>Send Material</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    setQuickNoteTask(task);
                    setQuickNoteText('');
                  }}
                  className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                >
                  <FileText className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Add Note</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    setFollowUpTask(task);
                    setFollowUpTitle(`Follow-up — ${building?.name || ''}`);
                    setFollowUpDate('2026-12-08');
                  }}
                  className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Next Follow-up</span>
                </button>
                {building && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      openBuilding(building.id);
                    }}
                    className="w-full text-left px-3 py-2 text-zinc-900 font-medium hover:bg-zinc-50 border-t border-zinc-100 flex items-center gap-2"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5 text-burgundy-700" />
                    <span>Open Building</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderDemoRow = (demo: DemoAppointment) => {
    const b = state.buildings.find((x) => x.id === demo.buildingId);
    const runner = state.teamMembers.find((m) => m.id === demo.runById);
    const demoToday = isToday(demo.scheduledAt);
    return (
      <div
        key={demo.id}
        className="p-3.5 hover:bg-zinc-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="min-w-0 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => b && openBuilding(b.id, 'opportunity')}
              className="text-[13px] font-semibold text-zinc-900 hover:text-burgundy-700 text-left"
            >
              {b?.name || 'Building'} · App Demo
            </button>
            <span
              className={`text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
                demoToday ? 'text-burgundy-700 font-semibold' : 'text-zinc-500'
              }`}
            >
              {demoToday ? 'Today' : formatShortDate(demo.scheduledAt)} ·{' '}
              {demo.scheduledAt.slice(11, 16) || '10:00'}
            </span>
          </div>
          <div className="text-[11px] text-zinc-600">
            {demo.attendeeRoles.join(', ')} · {demo.location} · Runner:{' '}
            {runner?.name.split(' ')[0] || 'Team'}
          </div>
        </div>
        <div className="flex items-center justify-end gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => b && openBuilding(b.id)}
            className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 whitespace-nowrap"
          >
            Open
          </button>
          <button
            type="button"
            onClick={() => setOutcomeDemo(demo)}
            className="h-9 sm:h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium whitespace-nowrap"
          >
            Record Result
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Header & Scope/View Controls */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-zinc-900">
            Today&apos;s Plan · {formatShortDate(PROTOTYPE_TODAY)}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5 font-mono tabular-nums">
            {taskBuckets.overdue.length} overdue · {taskBuckets.dueToday.length} today ·{' '}
            {upcomingDemos.length} demos · {buildingAlerts.totalCount} alerts
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Owner Scope */}
          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`h-8 sm:h-7 px-2.5 rounded font-medium whitespace-nowrap ${
                scope === 'mine' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
              }`}
            >
              {currentUser.name.split(' ')[0]}
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`h-8 sm:h-7 px-2.5 rounded font-medium whitespace-nowrap ${
                scope === 'all' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
              }`}
            >
              All Team
            </button>
          </div>

          {/* To-Do / Route Loop / By Area View */}
          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('focus')}
              className={`h-8 sm:h-7 px-2.5 rounded font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                viewMode === 'focus' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>To-Do</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('route')}
              className={`h-8 sm:h-7 px-2.5 rounded font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                viewMode === 'route' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Route Loop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('area')}
              className={`h-8 sm:h-7 px-2.5 rounded font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                viewMode === 'area' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>By Area</span>
            </button>
          </div>
          {/* Gate Photo Scanner + Savings Calculator Quick Launch */}
          <button
            type="button"
            onClick={() => setIsGateScannerOpen(true)}
            className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5 text-burgundy-700" />
            <span>Snap Gate</span>
          </button>
          <button
            type="button"
            onClick={() => setCalcTarget({})}
            className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Calculator className="w-3.5 h-3.5 text-burgundy-700" />
            <span>Savings Calc</span>
          </button>
        </div>
      </div>

      {/* Daily Quota Pace, Streak & Transparent Incentive Meter */}
      {scope === 'mine' ? (
        <div className="bg-white border border-zinc-200 rounded-lg px-4 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-900">
                <Target className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                <span>Today&apos;s Daily Target · {currentUser.name.split(' ')[0]}</span>
                <span className="font-mono tabular-nums text-burgundy-700">
                  {myQuotaProgress.overallPct}%
                </span>
                <span className="text-zinc-300">·</span>
                <span className="inline-flex items-center gap-1 text-zinc-800 font-mono tabular-nums">
                  <Flame className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{myIncentive.streakDays}d Streak</span>
                </span>
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                {todayBeatDay} Pocket Beat:{' '}
                <span className="text-zinc-700 font-medium">
                  {(
                    currentUser.weeklyPocketBeats?.[todayBeatDay] ||
                    currentUser.assignedLocalities
                  ).join(', ') || 'All Tirupati'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div>
                <span className="text-zinc-500">New Scouts: </span>
                <span className="font-mono tabular-nums font-semibold text-zinc-900">
                  {myQuotaProgress.scoutsDone}/{myQuotaProgress.scoutsTarget}
                </span>
              </div>
              <div>
                <span className="text-zinc-500">Follow-ups: </span>
                <span className="font-mono tabular-nums font-semibold text-zinc-900">
                  {myQuotaProgress.followUpsDone}/{myQuotaProgress.followUpsTarget}
                </span>
              </div>
              <div>
                <span className="text-zinc-500">Demos: </span>
                <span className="font-mono tabular-nums font-semibold text-zinc-900">
                  {myQuotaProgress.demosDone}/{myQuotaProgress.demosTarget}
                </span>
                {myQuotaProgress.demosScheduledToday > 0 && (
                  <span className="text-[11px] text-burgundy-700 ml-1 font-mono tabular-nums">
                    ({myQuotaProgress.demosScheduledToday} scheduled)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="text-zinc-600">
              {myIncentive.scoutsToUnlockExtra > 0 ? (
                <span>
                  Do{' '}
                  <strong className="text-zinc-900 font-mono tabular-nums">
                    {myIncentive.scoutsToUnlockExtra}
                  </strong>{' '}
                  more scout{myIncentive.scoutsToUnlockExtra === 1 ? '' : 's'} today to unlock{' '}
                  <strong className="text-emerald-700 font-mono tabular-nums">
                    +{formatInr(myIncentive.rates.extraScoutBonusInr)}/extra building
                  </strong>{' '}
                  · {formatInr(myIncentive.rates.demoCompletedBonusInr)}/demo ·{' '}
                  {formatInr(myIncentive.rates.onboardingClosureBonusInr)} setup +{' '}
                  {formatInr(myIncentive.rates.residentActivationBonusInr ?? 100)} @{' '}
                  {myIncentive.rates.activationThresholdPct ?? 40}% residents
                </span>
              ) : (
                <span className="text-emerald-700 font-medium">
                  +{formatInr(myIncentive.rates.extraScoutBonusInr)}/extra scout UNLOCKED (
                  {myIncentive.todayExtraScouts} extra today) ·{' '}
                  {formatInr(myIncentive.rates.demoCompletedBonusInr)}/demo ·{' '}
                  {formatInr(myIncentive.rates.onboardingClosureBonusInr)} setup +{' '}
                  {formatInr(myIncentive.rates.residentActivationBonusInr ?? 100)} @{' '}
                  {myIncentive.rates.activationThresholdPct ?? 40}% residents
                </span>
              )}
            </div>
            <div className="font-mono tabular-nums">
              <span className="text-zinc-500">Earned Bonus: </span>
              <strong className="text-emerald-700">
                {formatInr(myIncentive.totalEarnedInr)}
              </strong>
              {myIncentive.todayEarnedInr > 0 && (
                <span className="text-zinc-500 ml-1.5">
                  (+{formatInr(myIncentive.todayEarnedInr)} today)
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {teamQuotaCards.map(({ member, progress, incentive, todaysBeat }) => (
            <button
              key={`mywork_pace_${member.id}`}
              type="button"
              onClick={() => {
                setViewMode('route');
                setRouteExecFilter(member.id);
              }}
              className="text-left bg-white border border-zinc-200 hover:border-zinc-300 rounded-lg px-3.5 py-2.5 space-y-1.5 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-900 truncate">
                  {member.name}
                </span>
                <span className="text-[11px] font-mono tabular-nums font-semibold text-burgundy-700 shrink-0">
                  {progress.overallPct}%
                </span>
              </div>
              <div className="h-1 w-full rounded-full bg-zinc-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    progress.overallPct >= 80 ? 'bg-emerald-600' : 'bg-burgundy-700'
                  }`}
                  style={{ width: `${progress.overallPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-600 font-mono tabular-nums">
                <span>
                  Scouts {progress.scoutsDone}/{progress.scoutsTarget} · F/Up{' '}
                  {progress.followUpsDone}/{progress.followUpsTarget} · Demos{' '}
                  {progress.demosDone}/{progress.demosTarget}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-500 pt-0.5">
                <span className="truncate">
                  {todayBeatDay} Beat: {todaysBeat.join(', ') || 'All zones'}
                </span>
                <span className="font-mono tabular-nums text-emerald-700 font-semibold shrink-0">
                  {incentive.streakDays}d · {formatInr(incentive.totalEarnedInr)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {viewMode === 'route' ? (
        /* ROUTE LOOP VIEW — Separate Time-Windowed Morning & Evening Loops */
        <div className="space-y-3">
          <div className="bg-white border border-zinc-200 rounded-lg p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
                  <Navigation className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                  <span>
                    {routePlan.beatDay} Time-Windowed Route ·{' '}
                    {routePlan.totalStops} stops across 2 shifts ·{' '}
                    <span className="font-mono tabular-nums">
                      {routePlan.totalLoopKm} km total
                    </span>
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  Morning &amp; Evening shifts are routed separately—appointments stay in
                  chronological order while flexible scouts fill minimal detour km along each
                  loop.
                </div>
              </div>
              <div className="text-[11px] text-zinc-500">
                Pocket Beat:{' '}
                <span className="text-zinc-800 font-medium">
                  {routePlan.beatLocalities.join(', ') || 'All assigned zones'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-zinc-100">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-[11px]">
                  {(
                    [
                      { id: 'all', label: `Both Shifts (${routePlan.totalStops})` },
                      {
                        id: 'Morning (9:30–12:30)',
                        label: `Morning (${routePlan.morning.stops.length})`,
                      },
                      {
                        id: 'Evening (5:30–8:30)',
                        label: `Evening (${routePlan.evening.stops.length})`,
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRouteWindowFilter(opt.id)}
                      className={`h-7 px-2.5 rounded font-medium whitespace-nowrap ${
                        routeWindowFilter === opt.id
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-500'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {scope === 'all' && (
                  <select
                    value={routeExecFilter}
                    onChange={(e) => setRouteExecFilter(e.target.value)}
                    className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
                  >
                    <option value="all">All Field Reps</option>
                    {state.teamMembers
                      .filter((m) => m.active && m.role !== 'Technical Lead')
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs text-zinc-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeNearbyScouts}
                  onChange={(e) => setIncludeNearbyScouts(e.target.checked)}
                  className="rounded border-zinc-300"
                />
                <span>Include nearby scout stops on route</span>
              </label>
            </div>
          </div>

          {routePlan.totalStops === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-500">
              No field stops scheduled or queued for today.
            </div>
          ) : (
            visibleShiftLoops.map((shift) => (
              <div
                key={shift.window}
                className="bg-white border border-zinc-200 rounded-lg overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
                      <Clock className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                      <span>{shift.shortLabel}</span>
                      <span className="font-mono tabular-nums text-zinc-600 font-normal">
                        · {shift.stops.length}{' '}
                        {shift.stops.length === 1 ? 'stop' : 'stops'} ·{' '}
                        {shift.totalLoopKm} km
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5 font-mono tabular-nums">
                      {shift.pinnedCount} fixed-time · {shift.flexibleCount} flexible en-route
                    </div>
                  </div>

                  {shift.stops.length > 0 && (
                    <a
                      href={shift.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>
                        Open{' '}
                        {shift.window.startsWith('Morning') ? 'Morning' : 'Evening'}{' '}
                        Loop in Maps
                      </span>
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  )}
                </div>

                {shift.stops.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">
                    No stops in this time window.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {shift.stops.map((stop) => {
                      const mapPinHref =
                        stop.building.mapPinUrl ||
                        `https://www.google.com/maps/search/?api=1&query=${stop.coords.lat},${stop.coords.lng}`;
                      const altWindow: RouteWindowSlot =
                        stop.recommendedWindow === 'Morning (9:30–12:30)'
                          ? 'Evening (5:30–8:30)'
                          : 'Morning (9:30–12:30)';
                      const shiftPrefix = shift.window.startsWith('Morning') ? 'M' : 'E';
                      return (
                        <div
                          key={`stop_${stop.building.id}`}
                          className="p-3.5 hover:bg-zinc-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className="w-8 h-8 rounded-md bg-zinc-100 border border-zinc-200 flex items-center justify-center text-xs font-mono tabular-nums font-semibold text-zinc-900 shrink-0 mt-0.5">
                              {shiftPrefix}
                              {stop.order}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => openBuilding(stop.building.id)}
                                  className="text-[13px] font-semibold text-zinc-900 hover:text-burgundy-700 text-left leading-snug"
                                >
                                  {stop.building.name}
                                </button>
                                <span className="text-[11px] font-mono tabular-nums text-zinc-500 whitespace-nowrap shrink-0">
                                  {stop.order === 1
                                    ? 'Start of shift'
                                    : `+${stop.legDistanceKm} km`}
                                </span>
                              </div>

                              <div className="text-[11px] text-zinc-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                <span className="font-medium text-zinc-800">
                                  {stop.building.locality}
                                </span>
                                <span className="text-zinc-300">·</span>
                                <span className="font-mono tabular-nums">
                                  {stop.building.estimatedFlats} flats
                                </span>
                                <span className="text-zinc-300">·</span>
                                <span
                                  className={`font-medium ${
                                    stop.stopReason === 'Overdue Task'
                                      ? 'text-rose-700'
                                      : stop.stopReason === 'Scheduled Demo'
                                        ? 'text-burgundy-700'
                                        : 'text-zinc-700'
                                  }`}
                                >
                                  {stop.stopReason}
                                </span>
                                <span className="text-zinc-300">·</span>
                                <span
                                  className={`font-mono tabular-nums ${
                                    stop.isTimePinned
                                      ? 'text-zinc-900 font-semibold'
                                      : 'text-zinc-500'
                                  }`}
                                >
                                  {stop.timeHint}
                                </span>
                              </div>

                              <div className="text-xs text-zinc-600 line-clamp-1">
                                {stop.actionSummary}
                              </div>

                              <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                <span>
                                  {stop.contactName ? (
                                    <>
                                      <span className="text-zinc-700 font-medium">
                                        {stop.contactName}
                                      </span>
                                      {stop.contactRole ? ` (${stop.contactRole})` : ''}
                                    </>
                                  ) : (
                                    'Watchman / gate check'
                                  )}
                                </span>
                                <span className="text-zinc-300">·</span>
                                <span>{stop.ownerName}</span>
                                {!stop.inTodaysPocketBeat && (
                                  <>
                                    <span className="text-zinc-300">·</span>
                                    <span className="text-amber-700">Outside beat</span>
                                  </>
                                )}
                                {!stop.demo && (
                                  <>
                                    <span className="text-zinc-300">·</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWindowOverrides((prev) => ({
                                          ...prev,
                                          [stop.building.id]: altWindow,
                                        }))
                                      }
                                      className="text-burgundy-700 hover:underline font-medium"
                                    >
                                      Move to{' '}
                                      {altWindow.startsWith('Morning')
                                        ? 'Morning'
                                        : 'Evening'}
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                            {stop.contactPhone && (
                              <a
                                href={`tel:${stop.contactPhone}`}
                                className="h-9 sm:h-8 px-2 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1 whitespace-nowrap"
                                title={`Call ${stop.contactName || 'contact'}`}
                              >
                                <Phone className="w-3.5 h-3.5 text-burgundy-700" />
                              </a>
                            )}
                            {stop.contactPhone && (
                              <a
                                href={buildWaMeUrl(
                                  stop.contactPhone,
                                  buildStageWhatsAppMessage({
                                    building: stop.building,
                                    opp: stop.opportunity,
                                    contactName: stop.contactName,
                                    repName: currentUser.name,
                                  })
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() =>
                                  logActivity({
                                    buildingId: stop.building.id,
                                    opportunityId: stop.opportunity?.id,
                                    type: 'WhatsApp message',
                                    outcome: `${shiftPrefix}${stop.order}: Sent WhatsApp to ${
                                      stop.contactName || stop.building.name
                                    }`,
                                    notes: '1-tap Telugu + English stage intro sent via WhatsApp.',
                                  })
                                }
                                className="h-9 sm:h-8 px-2.5 rounded-md border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/70 text-xs font-medium text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap"
                                title="Send pre-filled Telugu + English WhatsApp message"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WA</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setCalcTarget({
                                  buildingId: stop.building.id,
                                  opportunityId: stop.opportunity?.id,
                                  buildingName: stop.building.name,
                                  flats: stop.building.estimatedFlats,
                                  contactName: stop.contactName,
                                  contactPhone: stop.contactPhone,
                                })
                              }
                              className="h-9 sm:h-8 px-2 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1 whitespace-nowrap"
                              title="Open Society Savings Calculator for this building"
                            >
                              <Calculator className="w-3.5 h-3.5 text-burgundy-700" />
                              <span>ROI</span>
                            </button>
                            <a
                              href={mapPinHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-9 sm:h-8 px-2 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1 whitespace-nowrap"
                              title="Open building pin in Google Maps"
                            >
                              <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                              <span>Pin</span>
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                logActivity({
                                  buildingId: stop.building.id,
                                  opportunityId: stop.opportunity?.id,
                                  type: 'Watchman interaction',
                                  visitKind:
                                    stop.stopReason === 'Pocket Scout Target'
                                      ? 'New Lead'
                                      : 'Follow-up',
                                  outcome: `${shiftPrefix}${stop.order}: Gate Card & Watchman Check (${stop.building.name})`,
                                  notes: 'Zero-typing gate check logged from Route Loop.',
                                })
                              }
                              className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 whitespace-nowrap"
                              title="1-tap log watchman interaction & gate card"
                            >
                              Gate Card
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                logActivity({
                                  buildingId: stop.building.id,
                                  opportunityId: stop.opportunity?.id,
                                  type: 'Call',
                                  visitKind: 'Follow-up',
                                  outcome: `${shiftPrefix}${stop.order}: No Answer (${stop.building.name})`,
                                  notes: 'Logged 1-tap No Answer from Route Loop.',
                                })
                              }
                              className="h-9 sm:h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-600 whitespace-nowrap"
                              title="1-tap log No Answer call attempt"
                            >
                              No Answer
                            </button>
                            {stop.demo ? (
                              <button
                                type="button"
                                onClick={() => setOutcomeDemo(stop.demo!)}
                                className="h-9 sm:h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium whitespace-nowrap"
                              >
                                Record Demo
                              </button>
                            ) : stop.task ? (
                              <button
                                type="button"
                                onClick={() => completeTask(stop.task!.id)}
                                className="h-9 sm:h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Done</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openBuilding(stop.building.id)}
                                className="h-9 sm:h-8 px-3 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium whitespace-nowrap"
                              >
                                Open
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}

          {/* Nearby Discovery Pool Pins to Pull Into Today's Route */}
          {nearbyPoolPins.length > 0 && (
            <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
                    <Radar className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                    <span>
                      Nearby Unscouted Pool Pins Within 850m ({nearbyPoolPins.length})
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Priority A &amp; B buildings near today&apos;s anchor stops — promote in 1 tap to append to your morning beat
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openDiscoveryPool()}
                  className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700 whitespace-nowrap"
                >
                  Open Discovery Pool
                </button>
              </div>
              <div className="divide-y divide-zinc-100">
                {nearbyPoolPins.map(({ item, nearestAnchorName, distanceKm }) => {
                  const mapHref =
                    item.mapsUri ||
                    (item.gpsCoords
                      ? `https://www.google.com/maps/search/?api=1&query=${item.gpsCoords.lat},${item.gpsCoords.lng}`
                      : undefined);
                  return (
                    <div
                      key={item.id}
                      className="p-3 hover:bg-zinc-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-semibold text-zinc-900">{item.name}</span>
                          <span
                            className={`text-[11px] font-semibold font-mono ${
                              item.priorityTier === 'A'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            · Tier {item.priorityTier} ({item.priorityScore}/100)
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className="text-zinc-700 font-medium">{item.locality}</span>
                          <span className="text-zinc-300">·</span>
                          <span className="font-mono tabular-nums">
                            {item.estimatedFlats ? `${item.estimatedFlats} flats` : 'Flats unknown'}
                          </span>
                          <span className="text-zinc-300">·</span>
                          <span className="font-mono tabular-nums text-burgundy-700 font-medium">
                            {distanceKm} km from {nearestAnchorName}
                          </span>
                          <span className="text-zinc-300">·</span>
                          <span>{item.source}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {mapHref && (
                          <a
                            href={mapHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                            <span>Pin</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            promoteDiscoveryItemToBuilding(item.id, effectiveRouteExecId)
                          }
                          className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Route</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : viewMode === 'area' ? (
        /* BY AREA VIEW — Grouped cleanly by Tirupati Locality */
        <div className="space-y-3">
          {areaGroups.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-500">
              No open tasks to group by area.
            </div>
          ) : (
            areaGroups.map(([locality, tasks]) => (
              <div
                key={locality}
                className="bg-white border border-zinc-200 rounded-lg overflow-visible"
              >
                <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between rounded-t-lg">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
                    <MapPin className="w-3.5 h-3.5 text-burgundy-700" />
                    <span>{locality}</span>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                    {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
                  </span>
                </div>
                <div className="divide-y divide-zinc-100">{tasks.map(renderTaskRow)}</div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* TO-DO FOCUS VIEW — Equal-Width 4-Tab Bar (Zero Scrolling Through Empty Boxes) */
        <div className="space-y-3">
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="grid grid-cols-4 divide-x divide-zinc-200">
              {(
                [
                  { id: 'now', label: 'Now', count: taskBuckets.nowCount, alert: taskBuckets.overdue.length > 0 },
                  { id: 'demos', label: 'Demos', count: upcomingDemos.length, alert: false },
                  { id: 'upcoming', label: 'Upcoming', count: taskBuckets.later.length, alert: false },
                  { id: 'alerts', label: 'Alerts', count: buildingAlerts.totalCount, alert: buildingAlerts.delayed.length > 0 },
                ] as const
              ).map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[48px] px-1.5 py-2 text-center relative transition-colors ${
                      isSelected ? 'bg-burgundy-50/70' : 'bg-white hover:bg-zinc-50'
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-burgundy-700" />
                    )}
                    <div className="text-[11px] sm:text-xs font-semibold text-zinc-900 truncate">
                      {tab.label}
                    </div>
                    <div
                      className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                        tab.alert && tab.count > 0 ? 'text-rose-700 font-semibold' : 'text-zinc-500'
                      }`}
                    >
                      {tab.count}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: NOW (Overdue + Today's Tasks + Today's Demos) */}
          {activeTab === 'now' && (
            <div className="space-y-3">
              {taskBuckets.nowCount === 0 ? (
                <div className="bg-white border border-zinc-200 rounded-lg p-6 text-center space-y-2.5">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                  <p className="text-xs font-medium text-zinc-800">
                    All caught up for today.
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    {taskBuckets.later.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('upcoming')}
                        className="h-8 px-3 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        View Upcoming ({taskBuckets.later.length})
                      </button>
                    )}
                    {buildingAlerts.totalCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('alerts')}
                        className="h-8 px-3 rounded-md bg-burgundy-700 text-white text-xs font-medium"
                      >
                        Check Alerts ({buildingAlerts.totalCount})
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {taskBuckets.overdue.length > 0 && (
                    <div className="bg-white border border-zinc-200 rounded-lg overflow-visible">
                      <div className="px-4 py-2 bg-rose-50/70 border-b border-zinc-200 flex items-center justify-between rounded-t-lg">
                        <span className="text-xs font-semibold text-rose-800 inline-flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Overdue</span>
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-rose-700 font-semibold">
                          {taskBuckets.overdue.length}
                        </span>
                      </div>
                      <div className="divide-y divide-zinc-100">
                        {taskBuckets.overdue.map(renderTaskRow)}
                      </div>
                    </div>
                  )}

                  {taskBuckets.demosToday.length > 0 && (
                    <div className="bg-white border border-zinc-200 rounded-lg overflow-visible">
                      <div className="px-4 py-2 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between rounded-t-lg">
                        <span className="text-xs font-semibold text-zinc-900 inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                          <span>Demos Today</span>
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-zinc-600">
                          {taskBuckets.demosToday.length}
                        </span>
                      </div>
                      <div className="divide-y divide-zinc-100">
                        {taskBuckets.demosToday.map(renderDemoRow)}
                      </div>
                    </div>
                  )}

                  {taskBuckets.dueToday.length > 0 && (
                    <div className="bg-white border border-zinc-200 rounded-lg overflow-visible">
                      <div className="px-4 py-2 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between rounded-t-lg">
                        <span className="text-xs font-semibold text-zinc-900 inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                          <span>Due Today</span>
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-zinc-600">
                          {taskBuckets.dueToday.length}
                        </span>
                      </div>
                      <div className="divide-y divide-zinc-100">
                        {taskBuckets.dueToday.map(renderTaskRow)}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 2: DEMOS */}
          {activeTab === 'demos' && (
            <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
              {upcomingDemos.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500">
                  No demos scheduled right now. Schedule one from a building or Pipeline.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {upcomingDemos.map(renderDemoRow)}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: UPCOMING FOLLOW-UPS & REQUESTS */}
          {activeTab === 'upcoming' && (
            <div className="bg-white border border-zinc-200 rounded-lg overflow-visible">
              {taskBuckets.later.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500">
                  No upcoming follow-ups or open requests scheduled after today.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {taskBuckets.later.map(renderTaskRow)}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: BUILDING ALERTS (Delayed, Setup Waiting, Idle Hot Leads) */}
          {activeTab === 'alerts' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
              {[
                {
                  id: 'delayed',
                  title: 'Delayed Follow-ups',
                  icon: <Clock className="w-3.5 h-3.5 text-rose-600 shrink-0" />,
                  rows: buildingAlerts.delayed,
                  empty: 'No delayed buildings.',
                },
                {
                  id: 'setup',
                  title: 'Setup Waiting',
                  icon: <Wrench className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
                  rows: buildingAlerts.setupWaiting,
                  empty: 'No buildings waiting on setup.',
                },
                {
                  id: 'hot',
                  title: 'Hot Leads Idle (>3d)',
                  icon: <Flame className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />,
                  rows: buildingAlerts.idleHot,
                  empty: 'All Hot leads touched recently.',
                },
              ].map((col) => (
                <div
                  key={col.id}
                  className="bg-white border border-zinc-200 rounded-lg overflow-hidden"
                >
                  <div className="px-3.5 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between text-xs font-semibold text-zinc-800">
                    <span className="inline-flex items-center gap-1.5">
                      {col.icon}
                      <span>{col.title}</span>
                    </span>
                    <span className="font-mono tabular-nums text-zinc-600">
                      {col.rows.length}
                    </span>
                  </div>
                  {col.rows.length === 0 ? (
                    <div className="p-4 text-xs text-zinc-500">{col.empty}</div>
                  ) : (
                    <div className="divide-y divide-zinc-100">
                      {col.rows.map((row) => (
                        <div
                          key={`${col.id}_${row.buildingId}`}
                          className="p-3 hover:bg-zinc-50/70 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openBuilding(row.buildingId, 'opportunity')}
                              className="text-xs font-semibold text-zinc-900 hover:text-burgundy-700 text-left inline-flex items-center gap-1"
                            >
                              <span>{row.buildingName}</span>
                              <ArrowUpRight className="w-3 h-3 text-zinc-400 shrink-0" />
                            </button>
                            <span className="text-[11px] text-zinc-500 shrink-0">
                              {row.ownerName.split(' ')[0]}
                            </span>
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {row.locality}
                            {row.contactName ? ` · ${row.contactName}` : ''}
                          </div>
                          <div
                            className={`text-[11px] leading-snug ${
                              row.isUrgent ? 'text-rose-700 font-medium' : 'text-zinc-700'
                            }`}
                          >
                            {row.reason}
                          </div>
                          <div className="flex items-center gap-1.5 pt-1">
                            {row.contactPhone && (
                              <a
                                href={`tel:${row.contactPhone}`}
                                className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700 inline-flex items-center gap-1"
                              >
                                <Phone className="w-3 h-3 text-burgundy-700" />
                                <span>Call</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                logActivity({
                                  buildingId: row.buildingId,
                                  opportunityId: row.opportunityId,
                                  type: 'Field visit',
                                  outcome: `Visited ${row.buildingName} from My Work`,
                                  notes: row.reason,
                                })
                              }
                              className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700"
                            >
                              Log Visit
                            </button>
                            <button
                              type="button"
                              onClick={() => openBuilding(row.buildingId, 'opportunity')}
                              className="h-8 px-3 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-[11px] font-medium ml-auto"
                            >
                              Open
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Note Bottom-Sheet / Modal */}
      {quickNoteTask && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-900/40 sm:p-4"
          onClick={() => setQuickNoteTask(null)}
        >
          <div
            className="bg-white border-t sm:border border-zinc-200 rounded-t-2xl sm:rounded-lg shadow-xl w-full sm:max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-9 h-1 rounded-full bg-zinc-300" />
            </div>
            <div className="px-4 sm:px-5 py-3 border-b border-zinc-200 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-zinc-900 truncate">
                Add Note · {quickNoteTask.title}
              </h3>
              <button
                type="button"
                onClick={() => setQuickNoteTask(null)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-3">
              <textarea
                rows={3}
                value={quickNoteText}
                onChange={(e) => setQuickNoteText(e.target.value)}
                placeholder="Write what happened..."
                className="w-full p-2.5 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQuickNoteTask(null)}
                  className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!quickNoteText.trim()) return;
                    logActivity({
                      buildingId: quickNoteTask.buildingId,
                      opportunityId: quickNoteTask.opportunityId,
                      type: 'Other',
                      outcome: quickNoteText.trim().slice(0, 70),
                      notes: quickNoteText.trim(),
                    });
                    setQuickNoteTask(null);
                  }}
                  className="h-9 sm:h-8 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium"
                >
                  Save Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Follow-up Bottom-Sheet / Modal */}
      {followUpTask && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-900/40 sm:p-4"
          onClick={() => setFollowUpTask(null)}
        >
          <div
            className="bg-white border-t sm:border border-zinc-200 rounded-t-2xl sm:rounded-lg shadow-xl w-full sm:max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-9 h-1 rounded-full bg-zinc-300" />
            </div>
            <div className="px-4 sm:px-5 py-3 border-b border-zinc-200 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-zinc-900">Next Follow-up</h3>
              <button
                type="button"
                onClick={() => setFollowUpTask(null)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  What to do
                </label>
                <input
                  type="text"
                  value={followUpTitle}
                  onChange={(e) => setFollowUpTitle(e.target.value)}
                  className="w-full h-10 sm:h-9 px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full h-10 sm:h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setFollowUpTask(null)}
                  className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    createTask({
                      buildingId: followUpTask.buildingId,
                      opportunityId: followUpTask.opportunityId,
                      contactId: followUpTask.contactId,
                      title: followUpTitle.trim() || 'Follow-up',
                      type: 'Follow-up',
                      dueDate: `${followUpDate}T10:00:00`,
                      assignedOwnerId: followUpTask.assignedOwnerId,
                      priority: 'Medium',
                      context: 'Scheduled from My Work',
                      expectedOutcome: 'Update stage or next commitment',
                    });
                    setFollowUpTask(null);
                  }}
                  className="h-9 sm:h-8 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium"
                >
                  Save Follow-up
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Record Demo Outcome Modal */}
      {outcomeDemo && (
        <RecordDemoOutcomeModal
          demo={outcomeDemo}
          buildingName={
            state.buildings.find((b) => b.id === outcomeDemo.buildingId)?.name || 'Building'
          }
          onClose={() => setOutcomeDemo(null)}
        />
      )}

      {assetTarget && (
        <AssetActionModal
          buildingId={assetTarget.buildingId}
          initialAssetId={assetTarget.assetId}
          initialMode={assetTarget.mode}
          onClose={() => setAssetTarget(null)}
        />
      )}

      <SocietyCalculatorModal
        open={Boolean(calcTarget)}
        onClose={() => setCalcTarget(null)}
        buildingId={calcTarget?.buildingId}
        opportunityId={calcTarget?.opportunityId}
        initialBuildingName={calcTarget?.buildingName}
        initialFlats={calcTarget?.flats}
        contactName={calcTarget?.contactName}
        contactPhone={calcTarget?.contactPhone}
      />
    </div>
  );
};
