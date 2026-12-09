import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  ArrowRightLeft,
  MapPin,
  SlidersHorizontal,
  Target,
  Flame,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  BEAT_DAYS,
  classifyVisitKind,
  computeRepDailyQuotaProgress,
  computeRepIncentiveSummary,
  countWorkingDaysInWindow,
  DEFAULT_INCENTIVE_RATES,
  formatInr,
  getAsiaKolkataDateStr,
  getBeatDayKey,
  getEffectiveDailyQuota,
  getEffectiveIncentiveRates,
  getExecutiveDemoAvailability,
  getMemberOperationalRoles,
  getPrimaryOpportunity,
  isActivePipeline,
  isOverdue,
  isPhysicalVisitActivity,
  isToday,
  PROTOTYPE_TODAY,
  TIRUPATI_LOCALITIES,
} from '../../services/crmUtils';
import {
  Activity,
  BeatDayKey,
  DailyRepQuota,
  ExecutiveDemoAvailability,
  IncentiveRateConfig,
  OperationalRole,
  TeamMember,
  TirupatiLocality,
} from '../../types/crm';

const ALL_OPERATIONAL_ROLES: OperationalRole[] = [
  'Scout',
  'Appointment Coordinator',
  'Sales Executive',
  'Management / Admin',
];

export const TeamView: React.FC = () => {
  const {
    state,
    navigateToBuildingsWithFilter,
    reassignOwner,
    addTeamMember,
    updateTeamMemberQuotaAndBeats,
    updateMemberOperationalConfig,
  } = useCrm();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('Field Growth Executive');
  const [role, setRole] = useState<TeamMember['role']>('Field Executive');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+91 98490 ');
  const [localities, setLocalities] = useState<TirupatiLocality[]>(['Korlagunta']);
  const [newScoutsQuota, setNewScoutsQuota] = useState(5);
  const [newFollowUpsQuota, setNewFollowUpsQuota] = useState(4);
  const [newDemosQuota, setNewDemosQuota] = useState(1);

  // Edit Quotas & Weekly Pocket Beats modal state
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [editQuota, setEditQuota] = useState<DailyRepQuota>({
    newScoutsPerDay: 5,
    followUpsPerDay: 4,
    demosPerDay: 1,
  });
  const [editRates, setEditRates] = useState<IncentiveRateConfig>(DEFAULT_INCENTIVE_RATES);
  const [editBeats, setEditBeats] = useState<Partial<Record<BeatDayKey, TirupatiLocality[]>>>({});
  const [editOpsRoles, setEditOpsRoles] = useState<OperationalRole[]>([]);
  const [editDemoAvail, setEditDemoAvail] = useState<ExecutiveDemoAvailability>({
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    startTime: '09:30',
    endTime: '18:30',
    slotDurationMinutes: 60,
  });
  const [selectedBeatDay, setSelectedBeatDay] = useState<BeatDayKey>(
    getBeatDayKey(PROTOTYPE_TODAY)
  );

  // Bulk Reassignment state
  const [selectedBuildingId, setSelectedBuildingId] = useState(
    state.buildings[0]?.id || ''
  );
  const [targetExecId, setTargetExecId] = useState(state.teamMembers[1]?.id || '');
  const [reassignTasks, setReassignTasks] = useState(true);
  const [reassignReason, setReassignReason] = useState('Locality territory rebalancing');

  const todayBeatDay = getBeatDayKey(PROTOTYPE_TODAY);

  const { teamRows, workingDays } = useMemo(() => {
    const activitiesByBuilding = new Map<string, Activity[]>();
    const validActivityDates: string[] = [];
    for (const a of state.activities) {
      const arr = activitiesByBuilding.get(a.buildingId) || [];
      arr.push(a);
      activitiesByBuilding.set(a.buildingId, arr);
      const d = new Date(a.timestamp);
      if (!Number.isNaN(d.getTime())) {
        const ist = getAsiaKolkataDateStr(d);
        if (ist <= PROTOTYPE_TODAY) validActivityDates.push(ist);
      }
    }
    validActivityDates.sort();
    const startWindow = validActivityDates[0] || `${PROTOTYPE_TODAY.slice(0, 7)}-01`;
    const calcWorkingDays = countWorkingDaysInWindow(startWindow, PROTOTYPE_TODAY);

    const rows = state.teamMembers.map((member) => {
      const assignedBuildings = state.buildings.filter((b) => {
        const opp = getPrimaryOpportunity(state.opportunities, b.id);
        if (opp && (opp.disposition === 'MERGED' || opp.disposition === 'INVALID')) {
          return false;
        }
        return (opp?.ownerId || b.assignedExecutiveId) === member.id;
      });
      const openOpps = assignedBuildings.filter((b) =>
        isActivePipeline(getPrimaryOpportunity(state.opportunities, b.id))
      ).length;
      const verified = assignedBuildings.filter((b) => {
        const opp = getPrimaryOpportunity(state.opportunities, b.id);
        return opp?.stage === 'VERIFIED_ONBOARDED';
      }).length;
      const leadsCount = assignedBuildings.length;
      const convPct = leadsCount > 0 ? Math.round((verified / leadsCount) * 100) : null;

      const followupsDue = state.tasks.filter(
        (t) =>
          t.assignedOwnerId === member.id &&
          t.status === 'Open' &&
          (isOverdue(t.dueDate) || isToday(t.dueDate))
      ).length;
      const overdue = state.tasks.filter(
        (t) =>
          t.assignedOwnerId === member.id &&
          t.status === 'Open' &&
          isOverdue(t.dueDate)
      ).length;

      const execVisits = state.activities.filter(
        (a) => a.executiveId === member.id && isPhysicalVisitActivity(a)
      );
      let visitsToday = 0;
      let newLeadVisits = 0;
      let followUpVisits = 0;
      for (const v of execVisits) {
        const d = new Date(v.timestamp);
        if (!Number.isNaN(d.getTime()) && getAsiaKolkataDateStr(d) === PROTOTYPE_TODAY) {
          visitsToday += 1;
        }
        const kind = classifyVisitKind(v, activitiesByBuilding.get(v.buildingId) || []);
        if (kind === 'New Lead') newLeadVisits += 1;
        else followUpVisits += 1;
      }

      const visitsPerDay = execVisits.length / calcWorkingDays;

      const demosCompleted = state.demos.filter(
        (d) =>
          d.runById === member.id &&
          (d.status === 'Completed' || (d.status as string) === 'Held')
      ).length;

      const quotaProgress = computeRepDailyQuotaProgress({
        member,
        activities: state.activities,
        demos: state.demos,
        dateStr: PROTOTYPE_TODAY,
      });

      const incentiveSummary = computeRepIncentiveSummary({
        member,
        activities: state.activities,
        demos: state.demos,
        opportunities: state.opportunities,
        buildings: state.buildings,
        adoptionSnapshots: state.adoptionSnapshots,
        dateStr: PROTOTYPE_TODAY,
      });

      const todaysBeat =
        member.weeklyPocketBeats?.[todayBeatDay] || member.assignedLocalities;

      return {
        member,
        assignedCount: leadsCount,
        openOpps,
        verified,
        convPct,
        followupsDue,
        overdue,
        visitsToday,
        visitsPerDay,
        newLeadVisits,
        followUpVisits,
        visitsCompleted: execVisits.length,
        demosCompleted,
        quotaProgress,
        incentiveSummary,
        todaysBeat,
      };
    });

    return { teamRows: rows, workingDays: calcWorkingDays };
  }, [
    state.teamMembers,
    state.buildings,
    state.opportunities,
    state.tasks,
    state.activities,
    state.demos,
    state.adoptionSnapshots,
    todayBeatDay,
  ]);

  const openQuotaEditor = (member: TeamMember) => {
    setEditingMember(member);
    setEditQuota(getEffectiveDailyQuota(member));
    setEditRates(getEffectiveIncentiveRates(member));
    setEditBeats(member.weeklyPocketBeats ? { ...member.weeklyPocketBeats } : {});
    setEditOpsRoles(getMemberOperationalRoles(member));
    setEditDemoAvail(getExecutiveDemoAvailability(member));
    setSelectedBeatDay(todayBeatDay);
  };

  const toggleBeatLocality = (loc: TirupatiLocality) => {
    setEditBeats((prev) => {
      const current = prev[selectedBeatDay] || [];
      const next = current.includes(loc)
        ? current.filter((x) => x !== loc)
        : [...current, loc];
      return { ...prev, [selectedBeatDay]: next };
    });
  };

  const toggleOperationalRole = (r: OperationalRole) => {
    setEditOpsRoles((prev) =>
      prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]
    );
  };

  const handleSaveQuotaAndBeats = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    const allBeatLocalities = Array.from(
      new Set(
        Object.values(editBeats)
          .flat()
          .filter((x): x is TirupatiLocality => Boolean(x))
      )
    );
    updateTeamMemberQuotaAndBeats(editingMember.id, {
      dailyQuota: {
        newScoutsPerDay: Math.max(0, Number(editQuota.newScoutsPerDay) || 0),
        followUpsPerDay: Math.max(0, Number(editQuota.followUpsPerDay) || 0),
        demosPerDay: Math.max(0, Number(editQuota.demosPerDay) || 0),
      },
      incentiveRates: {
        extraScoutBonusInr: Math.max(0, Number(editRates.extraScoutBonusInr) || 0),
        demoCompletedBonusInr: Math.max(0, Number(editRates.demoCompletedBonusInr) || 0),
        onboardingClosureBonusInr: Math.max(
          0,
          Number(editRates.onboardingClosureBonusInr) || 0
        ),
        residentActivationBonusInr: Math.max(
          0,
          Number(editRates.residentActivationBonusInr) || 0
        ),
        activationThresholdPct: Math.min(
          100,
          Math.max(10, Number(editRates.activationThresholdPct) || 40)
        ),
      },
      weeklyPocketBeats: editBeats,
      assignedLocalities:
        allBeatLocalities.length > 0
          ? allBeatLocalities
          : editingMember.assignedLocalities,
    });
    updateMemberOperationalConfig(editingMember.id, {
      operationalRoles: editOpsRoles.length > 0 ? editOpsRoles : ['Scout'],
      demoAvailability: editDemoAvail,
    });
    setEditingMember(null);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addTeamMember({
      name: name.trim(),
      title: title.trim() || 'Field Growth Executive',
      role,
      assignedLocalities: localities,
      weeklyCapacityHours: 40,
      dailyQuota: {
        newScoutsPerDay: Math.max(0, Number(newScoutsQuota) || 0),
        followUpsPerDay: Math.max(0, Number(newFollowUpsQuota) || 0),
        demosPerDay: Math.max(0, Number(newDemosQuota) || 0),
      },
      incentiveRates: DEFAULT_INCENTIVE_RATES,
      weeklyPocketBeats: {
        Mon: localities,
        Tue: localities,
        Wed: localities,
        Thu: localities,
        Fri: localities,
        Sat: localities,
      },
      active: true,
      email: email.trim() || 'exec@ivakus.in',
      phone: phone.trim(),
    });
    setName('');
    setEmail('');
    setAddModalOpen(false);
  };

  const toggleLoc = (loc: TirupatiLocality) => {
    setLocalities((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Team Workload, Daily Quotas &amp; Tirupati Pocket Beats
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5 font-mono">
            Today: 05 Dec 2026 ({todayBeatDay} Beat) · {workingDays} working days (Mon–Sat)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Add Executive</span>
        </button>
      </div>

      {/* Daily Quota Pace & Today's Pocket Beat Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {teamRows
          .filter((r) => r.member.role !== 'Technical Lead')
          .map((row) => {
            const qp = row.quotaProgress;
            return (
              <div
                key={`pace_${row.member.id}`}
                className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 truncate">
                      {row.member.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                      {todayBeatDay} Beat:{' '}
                      <span className="text-zinc-700 font-medium">
                        {row.todaysBeat.join(', ') || 'All zones'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openQuotaEditor(row.member)}
                    className="h-7 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Set Quota</span>
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-zinc-500 inline-flex items-center gap-1">
                      <Target className="w-3 h-3 text-burgundy-700" />
                      <span>Today&apos;s Quota Pace</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-zinc-900">
                      {qp.overallPct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        qp.overallPct >= 80 ? 'bg-emerald-600' : 'bg-burgundy-700'
                      }`}
                      style={{ width: `${qp.overallPct}%` }}
                    />
                  </div>
                </div>

                {/* Breakdown Numbers */}
                <div className="grid grid-cols-3 divide-x divide-zinc-100 pt-1 text-center">
                  <div className="px-1">
                    <div className="text-[10px] text-zinc-500 uppercase tracking-wide">
                      Scouts
                    </div>
                    <div className="text-xs font-mono tabular-nums font-semibold text-zinc-900 mt-0.5">
                      {qp.scoutsDone} / {qp.scoutsTarget}
                    </div>
                  </div>
                  <div className="px-1">
                    <div className="text-[10px] text-zinc-500 uppercase tracking-wide">
                      Follow-ups
                    </div>
                    <div className="text-xs font-mono tabular-nums font-semibold text-zinc-900 mt-0.5">
                      {qp.followUpsDone} / {qp.followUpsTarget}
                    </div>
                  </div>
                  <div className="px-1">
                    <div className="text-[10px] text-zinc-500 uppercase tracking-wide">
                      Demos
                    </div>
                    <div className="text-xs font-mono tabular-nums font-semibold text-zinc-900 mt-0.5">
                      {qp.demosDone} / {qp.demosTarget}
                      {qp.demosScheduledToday > 0 && (
                        <span className="text-[10px] text-burgundy-700 font-normal ml-1">
                          ({qp.demosScheduledToday} due)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Streak & Incentive Summary */}
                <div className="pt-2.5 border-t border-zinc-100 flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
                    <Flame className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="font-mono tabular-nums">
                      {row.incentiveSummary.streakDays}d Streak
                    </span>
                  </span>
                  <div className="text-right">
                    <span className="text-zinc-500">Earned: </span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      {formatInr(row.incentiveSummary.totalEarnedInr)}
                    </span>
                  </div>
                </div>
                <div className="text-[10px] text-zinc-500 font-mono tabular-nums flex items-center justify-between gap-2">
                  <span>
                    +{formatInr(row.incentiveSummary.rates.extraScoutBonusInr)}/extra ·{' '}
                    {formatInr(row.incentiveSummary.rates.demoCompletedBonusInr)}/demo ·{' '}
                    {formatInr(row.incentiveSummary.rates.onboardingClosureBonusInr)} setup +{' '}
                    {formatInr(row.incentiveSummary.rates.residentActivationBonusInr ?? 100)} @{' '}
                    {row.incentiveSummary.rates.activationThresholdPct ?? 40}% flats
                  </span>
                  <span
                    className={
                      row.incentiveSummary.scoutsToUnlockExtra === 0
                        ? 'text-emerald-700 font-semibold'
                        : 'text-zinc-600'
                    }
                  >
                    {row.incentiveSummary.activatedClosuresCount}/
                    {row.incentiveSummary.onboardedClosuresCount} active
                  </span>
                </div>
              </div>
            );
          })}
      </div>

      {/* Team Table */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-medium">
                <th className="py-2.5 px-4">Team Member</th>
                <th className="py-2.5 px-3">{todayBeatDay} Pocket Beat</th>
                <th className="py-2.5 px-2.5 text-right">Today&apos;s Pace</th>
                <th className="py-2.5 px-2.5 text-right">Streak / Bonus</th>
                <th className="py-2.5 px-2.5 text-right">Leads</th>
                <th className="py-2.5 px-2.5 text-right">Open</th>
                <th className="py-2.5 px-2.5 text-right">Converted</th>
                <th className="py-2.5 px-2.5 text-right">Conv. %</th>
                <th className="py-2.5 px-2.5 text-right">Visits Today</th>
                <th className="py-2.5 px-2.5 text-right">Visits / Day</th>
                <th className="py-2.5 px-2.5 text-right">Demos</th>
                <th className="py-2.5 px-2.5 text-right">Overdue</th>
                <th className="py-2.5 px-3 text-right">Config</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {teamRows.map((row) => (
                <tr key={row.member.id} className="hover:bg-zinc-50/70">
                  <td className="py-3 px-4">
                    <div className="font-medium text-zinc-900">{row.member.name}</div>
                    <div className="text-[11px] text-zinc-500">
                      {row.member.role} ·{' '}
                      <span className="text-burgundy-700 font-medium">
                        {getMemberOperationalRoles(row.member).join(', ')}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-zinc-600 max-w-[200px]">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-zinc-400 shrink-0" />
                      <span className="truncate">
                        {row.todaysBeat.join(', ') || 'All zones'}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[11px] text-zinc-800 whitespace-nowrap">
                    S {row.quotaProgress.scoutsDone}/{row.quotaProgress.scoutsTarget} · F{' '}
                    {row.quotaProgress.followUpsDone}/{row.quotaProgress.followUpsTarget} · D{' '}
                    {row.quotaProgress.demosDone}/{row.quotaProgress.demosTarget}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[11px] whitespace-nowrap">
                    <div className="font-semibold text-emerald-700">
                      {formatInr(row.incentiveSummary.totalEarnedInr)}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {row.incentiveSummary.streakDays}d streak
                    </div>
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums">
                    <button
                      type="button"
                      onClick={() =>
                        navigateToBuildingsWithFilter({ ownerId: row.member.id })
                      }
                      className="text-burgundy-700 hover:underline font-medium"
                    >
                      {row.assignedCount}
                    </button>
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-zinc-800">
                    {row.openOpps}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums font-semibold text-emerald-700">
                    {row.verified}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums font-medium text-zinc-900">
                    {row.convPct !== null ? `${row.convPct}%` : '—'}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums font-semibold text-burgundy-700">
                    {row.visitsToday}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-zinc-800">
                    {row.visitsPerDay.toFixed(1)}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-zinc-800">
                    {row.demosCompleted}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums">
                    <span
                      className={
                        row.overdue > 0 ? 'text-rose-700 font-semibold' : 'text-zinc-400'
                      }
                    >
                      {row.overdue}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => openQuotaEditor(row.member)}
                      className="h-7 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700 whitespace-nowrap"
                    >
                      Edit Beat &amp; Pay
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ownership Reassignment Utility */}
      <div className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-burgundy-700" />
          <h3 className="text-sm font-semibold text-zinc-900">
            Reassign Building Ownership (History Preserved)
          </h3>
        </div>
        <p className="text-xs text-zinc-500">
          Transfers building ownership and open opportunity assignment while preserving all
          historical activities under their original executive.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end pt-1">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Building
            </label>
            <select
              value={selectedBuildingId}
              onChange={(e) => setSelectedBuildingId(e.target.value)}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              {state.buildings.map((b) => {
                const owner = state.teamMembers.find(
                  (m) => m.id === b.assignedExecutiveId
                );
                return (
                  <option key={b.id} value={b.id}>
                    {b.name} ({owner?.name.split(' ')[0]})
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              New Owner
            </label>
            <select
              value={targetExecId}
              onChange={(e) => setTargetExecId(e.target.value)}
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
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Reason
            </label>
            <input
              type="text"
              value={reassignReason}
              onChange={(e) => setReassignReason(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!selectedBuildingId || !targetExecId) return;
              reassignOwner(
                selectedBuildingId,
                targetExecId,
                reassignTasks,
                reassignReason
              );
            }}
            className="h-9 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium whitespace-nowrap"
          >
            Transfer Ownership
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
          <input
            type="checkbox"
            checked={reassignTasks}
            onChange={(e) => setReassignTasks(e.target.checked)}
            className="rounded border-zinc-300"
          />
          <span>Also transfer open follow-up tasks on this building</span>
        </label>
      </div>

      {/* Edit Quotas & Weekly Pocket Beats Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <form
            onSubmit={handleSaveQuotaAndBeats}
            className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">
                  Daily Targets &amp; Weekly Pocket Beats · {editingMember.name}
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Control daily field quotas and assign Tirupati zones by day of week.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    New Scouts / Day
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={editQuota.newScoutsPerDay}
                    onChange={(e) =>
                      setEditQuota((prev) => ({
                        ...prev,
                        newScoutsPerDay: Number(e.target.value),
                      }))
                    }
                    className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Follow-ups / Day
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={editQuota.followUpsPerDay}
                    onChange={(e) =>
                      setEditQuota((prev) => ({
                        ...prev,
                        followUpsPerDay: Number(e.target.value),
                      }))
                    }
                    className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Demos / Day
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={editQuota.demosPerDay}
                    onChange={(e) =>
                      setEditQuota((prev) => ({
                        ...prev,
                        demosPerDay: Number(e.target.value),
                      }))
                    }
                    className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-100 space-y-2">
                <div className="text-xs font-medium text-zinc-700">
                  Performance Incentive Rates (₹)
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      Extra Scout (&gt;Target)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={editRates.extraScoutBonusInr}
                      onChange={(e) =>
                        setEditRates((prev) => ({
                          ...prev,
                          extraScoutBonusInr: Number(e.target.value),
                        }))
                      }
                      className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      Demo Done (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={editRates.demoCompletedBonusInr}
                      onChange={(e) =>
                        setEditRates((prev) => ({
                          ...prev,
                          demoCompletedBonusInr: Number(e.target.value),
                        }))
                      }
                      className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      Setup Live (₹ · 50%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={25}
                      value={editRates.onboardingClosureBonusInr}
                      onChange={(e) =>
                        setEditRates((prev) => ({
                          ...prev,
                          onboardingClosureBonusInr: Number(e.target.value),
                        }))
                      }
                      className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      Resident Activation Kicker (₹ · 50%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={25}
                      value={editRates.residentActivationBonusInr ?? 100}
                      onChange={(e) =>
                        setEditRates((prev) => ({
                          ...prev,
                          residentActivationBonusInr: Number(e.target.value),
                        }))
                      }
                      className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      Activation Threshold (% Flats Joined)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      step={5}
                      value={editRates.activationThresholdPct ?? 40}
                      onChange={(e) =>
                        setEditRates((prev) => ({
                          ...prev,
                          activationThresholdPct: Number(e.target.value),
                        }))
                      }
                      className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-700">
                    Mon–Sat Pocket Beat Schedule
                  </label>
                  <span className="text-[11px] font-mono text-zinc-500">
                    {(editBeats[selectedBeatDay] || []).length} selected for {selectedBeatDay}
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-1 bg-zinc-50 p-1 rounded-md border border-zinc-200">
                  {BEAT_DAYS.map((day) => {
                    const count = (editBeats[day] || []).length;
                    const active = selectedBeatDay === day;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelectedBeatDay(day)}
                        className={`py-1.5 rounded text-xs font-medium transition-colors ${
                          active
                            ? 'bg-white text-zinc-900 shadow-xs'
                            : 'text-zinc-500 hover:text-zinc-800'
                        }`}
                      >
                        {day}
                        {count > 0 && (
                          <span className="ml-1 text-[10px] font-mono text-burgundy-700">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-1 pr-1">
                  {TIRUPATI_LOCALITIES.map((loc) => {
                    const selected = (editBeats[selectedBeatDay] || []).includes(loc);
                    return (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => toggleBeatLocality(loc)}
                        className={`px-2 py-1 rounded text-xs border ${
                          selected
                            ? 'bg-burgundy-50 border-burgundy-300 text-burgundy-800 font-medium'
                            : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                        }`}
                      >
                        {loc}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Operational Roles & Demo Availability */}
              <div className="pt-2 border-t border-zinc-100 space-y-2.5">
                <div className="text-xs font-medium text-zinc-700">
                  Field &amp; Demo Operational Roles
                </div>
                <div className="flex flex-wrap gap-2">
                  {ALL_OPERATIONAL_ROLES.map((opsRole) => {
                    const active = editOpsRoles.includes(opsRole);
                    return (
                      <button
                        key={opsRole}
                        type="button"
                        onClick={() => toggleOperationalRole(opsRole)}
                        className={`px-2.5 py-1 rounded text-xs border ${
                          active
                            ? 'bg-burgundy-50 border-burgundy-300 text-burgundy-800 font-medium'
                            : 'border-zinc-200 text-zinc-600'
                        }`}
                      >
                        {opsRole}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      Demo Hours Start
                    </label>
                    <input
                      type="text"
                      value={editDemoAvail.startTime}
                      onChange={(e) =>
                        setEditDemoAvail((prev) => ({ ...prev, startTime: e.target.value }))
                      }
                      className="w-full h-8 px-2.5 text-xs font-mono border border-zinc-200 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      Demo Hours End
                    </label>
                    <input
                      type="text"
                      value={editDemoAvail.endTime}
                      onChange={(e) =>
                        setEditDemoAvail((prev) => ({ ...prev, endTime: e.target.value }))
                      }
                      className="w-full h-8 px-2.5 text-xs font-mono border border-zinc-200 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      Slot Length (min)
                    </label>
                    <select
                      value={editDemoAvail.slotDurationMinutes}
                      onChange={(e) =>
                        setEditDemoAvail((prev) => ({
                          ...prev,
                          slotDurationMinutes: Number(e.target.value) as 30 | 45 | 60,
                        }))
                      }
                      className="w-full h-8 px-2 text-xs font-mono border border-zinc-200 rounded bg-white"
                    >
                      <option value={30}>30m</option>
                      <option value={45}>45m</option>
                      <option value={60}>60m</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="h-8 px-3 rounded border border-zinc-200 bg-white text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-8 px-3.5 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium"
              >
                Save Quotas, Roles &amp; Beat
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Executive Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <form
            onSubmit={handleAddMember}
            className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">
                Add Field Executive / Team Member
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sai Kiran Reddy"
                  className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as TeamMember['role'])}
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                  >
                    <option value="Field Executive">Field Executive</option>
                    <option value="Technical Lead">Technical Lead</option>
                    <option value="Founder">Founder</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@ivakus.in"
                    className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                    Scouts / Day
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={newScoutsQuota}
                    onChange={(e) => setNewScoutsQuota(Number(e.target.value))}
                    className="w-full h-8 px-2.5 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                    Follow-ups / Day
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={newFollowUpsQuota}
                    onChange={(e) => setNewFollowUpsQuota(Number(e.target.value))}
                    className="w-full h-8 px-2.5 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                    Demos / Day
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={newDemosQuota}
                    onChange={(e) => setNewDemosQuota(Number(e.target.value))}
                    className="w-full h-8 px-2.5 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Assigned Localities (Default Beat)
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {TIRUPATI_LOCALITIES.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => toggleLoc(loc)}
                      className={`px-2 py-1 rounded text-xs border ${
                        localities.includes(loc)
                          ? 'bg-burgundy-50 border-burgundy-300 text-burgundy-800 font-medium'
                          : 'border-zinc-200 text-zinc-600'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="h-8 px-3 rounded border border-zinc-200 bg-white text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-8 px-3.5 rounded bg-burgundy-700 text-white text-xs font-medium"
              >
                Add Team Member
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

