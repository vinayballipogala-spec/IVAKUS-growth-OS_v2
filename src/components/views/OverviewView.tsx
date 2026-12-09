import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  IndianRupee,
  MapPin,
  Plus,
  Trash2,
  Users,
  X,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Megaphone,
} from 'lucide-react';
import { buildGrowthOsSnapshot } from '../../services/growthSnapshot';
import { useCrm } from '../../context/CrmContext';
import {
  addDaysToKolkataDate,
  classifyVisitKind,
  computeRepPoolRunway,
  computeSlaStatus,
  countWorkingDaysInWindow,
  formatInr,
  getAsiaKolkataDateStr,
  getDaysInCurrentStage,
  getPrimaryOpportunity,
  isActivePipeline,
  isOverdue,
  isPhysicalVisitActivity,
  isWithinDays,
  LEAD_SOURCES,
  PIPELINE_STAGES,
  PROTOTYPE_TODAY,
  SPEND_CATEGORIES,
  TIRUPATI_LOCALITIES,
  ZONE_BY_LOCALITY,
} from '../../services/crmUtils';
import { Activity, LeadSource, MarketingSalesExpense, SpendCategory } from '../../types/crm';

type DateFilterPreset = 'this_month' | '30d' | 'all';

export const OverviewView: React.FC = () => {
  const {
    state,
    openBuilding,
    setActiveSection,
    openDiscoveryPool,
    navigateToBuildingsWithFilter,
    navigateToPipelineWithFilter,
    addExpense,
    updateExpense,
    deleteExpense,
    setApprovalCentreOpen,
    launchAiManagerWithCommand,
    openMarketingStudioTab,
    saveAiDailyBriefing,
    pushToast,
  } = useCrm();

  const [dateFilter, setDateFilter] = useState<DateFilterPreset>('all');
  const [showAllLocalities, setShowAllLocalities] = useState(false);
  const [spendModalOpen, setSpendModalOpen] = useState(false);
  const [briefingLoading, setBriefingLoading] = useState(false);

  const liveSnapshot = useMemo(() => buildGrowthOsSnapshot(state), [state]);

  // Spend modal form state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<SpendCategory>('Ads & Print');
  const [newAmount, setNewAmount] = useState('');
  const [newDate, setNewDate] = useState(PROTOTYPE_TODAY);
  const [newSourceTag, setNewSourceTag] = useState<LeadSource | ''>('Meta');
  const [newNotes, setNewNotes] = useState('');
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [editingAmount, setEditingAmount] = useState('');

  // Canonical valid building records (exclude MERGED and INVALID)
  const validAllRecords = useMemo(() => {
    return state.buildings
      .map((building) => {
        const opp = getPrimaryOpportunity(state.opportunities, building.id);
        if (opp && (opp.disposition === 'MERGED' || opp.disposition === 'INVALID')) {
          return null;
        }
        const sla = opp ? computeSlaStatus(opp) : null;
        return { building, opp, sla };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [state.buildings, state.opportunities]);

  // Date-filtered cohort records (Asia/Kolkata anchored to PROTOTYPE_TODAY)
  const cohortRecords = useMemo(() => {
    const currentMonthPrefix = PROTOTYPE_TODAY.slice(0, 7);
    return validAllRecords.filter(({ building }) => {
      if (dateFilter === 'this_month') {
        const d = new Date(building.createdAt);
        if (Number.isNaN(d.getTime())) return false;
        return getAsiaKolkataDateStr(d).slice(0, 7) === currentMonthPrefix;
      }
      if (dateFilter === '30d') {
        return isWithinDays(building.createdAt, 30);
      }
      return true;
    });
  }, [validAllRecords, dateFilter]);

  // Date-filtered Marketing & Sales Spend
  const cohortExpenses = useMemo(() => {
    const currentMonthPrefix = PROTOTYPE_TODAY.slice(0, 7);
    return (state.expenses || []).filter((exp) => {
      if (dateFilter === 'this_month') {
        return exp.date.slice(0, 7) === currentMonthPrefix;
      }
      if (dateFilter === '30d') {
        return isWithinDays(`${exp.date}T12:00:00+05:30`, 30);
      }
      return true;
    });
  }, [state.expenses, dateFilter]);

  // Working days window & filtered activities for Executive Field Visits
  const { cohortActivities, workingDaysInWindow } = useMemo(() => {
    const currentMonthPrefix = PROTOTYPE_TODAY.slice(0, 7);
    const filtered = state.activities.filter((a) => {
      const d = new Date(a.timestamp);
      if (Number.isNaN(d.getTime())) return false;
      const istDate = getAsiaKolkataDateStr(d);
      if (istDate > PROTOTYPE_TODAY) return false;
      if (dateFilter === 'this_month') {
        return istDate.slice(0, 7) === currentMonthPrefix;
      }
      if (dateFilter === '30d') {
        return isWithinDays(a.timestamp, 30);
      }
      return true;
    });

    let startStr = `${currentMonthPrefix}-01`;
    if (dateFilter === '30d') {
      startStr = addDaysToKolkataDate(PROTOTYPE_TODAY, -29);
    } else if (dateFilter === 'all') {
      const dates = filtered
        .map((a) => getAsiaKolkataDateStr(new Date(a.timestamp)))
        .sort();
      startStr = dates[0] || `${currentMonthPrefix}-01`;
    }

    const workingDays = countWorkingDaysInWindow(startStr, PROTOTYPE_TODAY);
    return { cohortActivities: filtered, workingDaysInWindow: workingDays };
  }, [state.activities, dateFilter]);

  // Core Acquisition Numbers & Unit Economics
  const economics = useMemo(() => {
    const totalCanonicalLeads = cohortRecords.length;
    const onboardedRows = cohortRecords.filter(
      ({ opp }) => opp && opp.stage === 'VERIFIED_ONBOARDED'
    );
    const activeRows = cohortRecords.filter(({ opp }) => isActivePipeline(opp));

    const onboardedCount = onboardedRows.length;
    const activeCount = activeRows.length;
    const deferredCount = cohortRecords.filter(
      ({ opp }) => opp?.disposition === 'DEFERRED'
    ).length;
    const lostCount = cohortRecords.filter(
      ({ opp }) => opp?.disposition === 'LOST'
    ).length;
    const outOfSegCount = cohortRecords.filter(
      ({ opp }) => opp?.disposition === 'OUT_OF_SEGMENT'
    ).length;

    const conversionPct =
      totalCanonicalLeads > 0
        ? Math.round((onboardedCount / totalCanonicalLeads) * 100)
        : null;

    let acquiredUsers = 0;
    let onboardedFlats = 0;
    const perBuildingYield: {
      buildingId: string;
      name: string;
      locality: string;
      flats: number;
      usersJoined: number;
      penetrationPct: number;
      isDormant: boolean;
    }[] = [];

    for (const { building } of onboardedRows) {
      const snap = state.adoptionSnapshots.find((s) => s.buildingId === building.id);
      const flats = snap?.expectedResidentDenominator || building.estimatedFlats || 0;
      const usersJoined = snap?.residentsJoined ?? 0;
      const isDormant = Boolean(snap?.isDormant);
      acquiredUsers += usersJoined;
      onboardedFlats += flats;
      perBuildingYield.push({
        buildingId: building.id,
        name: building.name,
        locality: building.locality,
        flats,
        usersJoined,
        penetrationPct: flats > 0 ? Math.round((usersJoined / flats) * 100) : 0,
        isDormant,
      });
    }

    perBuildingYield.sort((a, b) => b.usersJoined - a.usersJoined);

    const penetrationPct =
      onboardedFlats > 0 ? Math.round((acquiredUsers / onboardedFlats) * 100) : null;

    const totalSpend = cohortExpenses.reduce((s, e) => s + (e.amountInr || 0), 0);
    const costPerBuilding =
      onboardedCount > 0 ? totalSpend / onboardedCount : null;
    const costPerUser =
      acquiredUsers > 0 ? totalSpend / acquiredUsers : null;

    const spendByCategory = SPEND_CATEGORIES.map((category) => {
      const amount = cohortExpenses
        .filter((e) => e.category === category)
        .reduce((s, e) => s + (e.amountInr || 0), 0);
      const sharePct = totalSpend > 0 ? Math.round((amount / totalSpend) * 100) : 0;
      return { category, amount, sharePct };
    });

    return {
      totalCanonicalLeads,
      onboardedCount,
      activeCount,
      deferredCount,
      lostCount,
      outOfSegCount,
      conversionPct,
      acquiredUsers,
      onboardedFlats,
      penetrationPct,
      totalSpend,
      costPerBuilding,
      costPerUser,
      spendByCategory,
      perBuildingYield,
    };
  }, [cohortRecords, cohortExpenses, state.adoptionSnapshots]);

  // Active Pipeline (ONLY the 3 active stages — Onboarded is already in top card #1)
  const activeStageRows = useMemo(() => {
    const activeStages = PIPELINE_STAGES.filter((s) => s.key !== 'VERIFIED_ONBOARDED');
    const rows = activeStages.map((stage, idx) => {
      const currentCount = cohortRecords.filter(
        ({ opp }) => opp && opp.stage === stage.key && opp.disposition === 'OPEN'
      ).length;

      const durationsDays: number[] = [];
      for (const { opp } of cohortRecords) {
        if (!opp) continue;
        const storedMs = opp.stageDurationsMs?.[stage.key];
        if (storedMs && storedMs > 0) {
          durationsDays.push(storedMs / (1000 * 60 * 60 * 24));
        } else if (opp.stage === stage.key && opp.disposition === 'OPEN') {
          durationsDays.push(getDaysInCurrentStage(opp));
        }
      }

      const avgDays =
        durationsDays.length > 0
          ? durationsDays.reduce((a, b) => a + b, 0) / durationsDays.length
          : null;

      return { stage, idx, currentCount, avgDays };
    });

    const maxCurrent = Math.max(1, ...rows.map((r) => r.currentCount));
    return rows.map((r) => ({
      ...r,
      barPct: Math.round((r.currentCount / maxCurrent) * 100),
    }));
  }, [cohortRecords]);

  // Executive Conversion & Daily Field Visit Metrics
  const salesTeamStats = useMemo(() => {
    const activitiesByBuilding = new Map<string, Activity[]>();
    for (const a of state.activities) {
      const arr = activitiesByBuilding.get(a.buildingId) || [];
      arr.push(a);
      activitiesByBuilding.set(a.buildingId, arr);
    }

    const salesMembers = state.teamMembers.filter(
      (m) => m.active && m.role !== 'Technical Lead'
    );

    const rows = salesMembers.map((member) => {
      const owned = cohortRecords.filter(
        ({ building, opp }) =>
          (opp?.ownerId || building.assignedExecutiveId) === member.id
      );
      const totalLeads = owned.length;
      const activeBuildings = owned.filter(({ opp }) =>
        isActivePipeline(opp)
      ).length;
      const convertedBuildings = owned.filter(
        ({ opp }) => opp && opp.stage === 'VERIFIED_ONBOARDED'
      ).length;
      const convPct =
        totalLeads > 0 ? Math.round((convertedBuildings / totalLeads) * 100) : null;

      const overdueBuildings = owned.filter(({ building, opp, sla }) => {
        if (!opp || !isActivePipeline(opp)) return false;
        const hasTaskOverdue = state.tasks.some(
          (t) =>
            t.buildingId === building.id &&
            t.status === 'Open' &&
            isOverdue(t.dueDate)
        );
        const hasNextOverdue = Boolean(
          opp.nextActionDate && isOverdue(opp.nextActionDate)
        );
        return Boolean(sla?.isBreached) || hasTaskOverdue || hasNextOverdue;
      }).length;

      const execPhysicalVisits = cohortActivities.filter(
        (a) => a.executiveId === member.id && isPhysicalVisitActivity(a)
      );
      let newLeadVisits = 0;
      let followUpVisits = 0;
      let visitsToday = 0;

      for (const v of execPhysicalVisits) {
        const istDate = getAsiaKolkataDateStr(new Date(v.timestamp));
        if (istDate === PROTOTYPE_TODAY) visitsToday += 1;
        const kind = classifyVisitKind(v, activitiesByBuilding.get(v.buildingId) || []);
        if (kind === 'New Lead') newLeadVisits += 1;
        else followUpVisits += 1;
      }

      const totalVisits = execPhysicalVisits.length;
      const visitsPerDay = totalVisits / workingDaysInWindow;

      return {
        member,
        totalLeads,
        activeBuildings,
        convertedBuildings,
        convPct,
        overdueBuildings,
        visitsToday,
        totalVisits,
        visitsPerDay,
        newLeadVisits,
        followUpVisits,
      };
    });

    const totalLeads = rows.reduce((s, r) => s + r.totalLeads, 0);
    const totalActive = rows.reduce((s, r) => s + r.activeBuildings, 0);
    const totalConverted = rows.reduce((s, r) => s + r.convertedBuildings, 0);
    const totalConvPct =
      totalLeads > 0 ? Math.round((totalConverted / totalLeads) * 100) : null;
    const totalOverdue = rows.reduce((s, r) => s + r.overdueBuildings, 0);
    const totalVisitsToday = rows.reduce((s, r) => s + r.visitsToday, 0);
    const totalVisits = rows.reduce((s, r) => s + r.totalVisits, 0);
    const totalVisitsPerDay = totalVisits / workingDaysInWindow;
    const totalNewLeadVisits = rows.reduce((s, r) => s + r.newLeadVisits, 0);
    const totalFollowUpVisits = rows.reduce((s, r) => s + r.followUpVisits, 0);

    return {
      rows,
      totalLeads,
      totalActive,
      totalConverted,
      totalConvPct,
      totalOverdue,
      totalVisitsToday,
      totalVisits,
      totalVisitsPerDay,
      totalNewLeadVisits,
      totalFollowUpVisits,
    };
  }, [state.teamMembers, state.activities, state.tasks, cohortRecords, cohortActivities, workingDaysInWindow]);

  // Channel Conversion & Spend
  const channelStats = useMemo(() => {
    const rows = LEAD_SOURCES.map((source) => {
      const matching = cohortRecords.filter(
        ({ building }) => building.prospectSource === source
      );
      const total = matching.length;
      const onboarded = matching.filter(
        ({ opp }) => opp && opp.stage === 'VERIFIED_ONBOARDED'
      ).length;
      const convPct = total > 0 ? Math.round((onboarded / total) * 100) : null;
      const directSpend = cohortExpenses
        .filter((e) => e.leadSourceTag === source)
        .reduce((s, e) => s + e.amountInr, 0);
      return { source, total, onboarded, convPct, directSpend };
    });

    const totalProspects = rows.reduce((s, r) => s + r.total, 0);
    const totalOnboarded = rows.reduce((s, r) => s + r.onboarded, 0);
    const totalConvPct =
      totalProspects > 0 ? Math.round((totalOnboarded / totalProspects) * 100) : null;

    return { rows, totalProspects, totalOnboarded, totalConvPct };
  }, [cohortRecords, cohortExpenses]);

  // Tirupati Locality Coverage (all 22 major areas)
  const localityStats = useMemo(() => {
    const allLocalities = Array.from(
      new Set([
        ...TIRUPATI_LOCALITIES,
        ...cohortRecords.map(({ building }) => building.locality),
      ])
    );

    const allRows = allLocalities
      .map((locality) => {
        const matching = cohortRecords.filter(
          ({ building }) => building.locality === locality
        );
        const total = matching.length;
        const active = matching.filter(({ opp }) => isActivePipeline(opp)).length;
        const onboarded = matching.filter(
          ({ opp }) => opp && opp.stage === 'VERIFIED_ONBOARDED'
        ).length;
        return {
          locality,
          zone: ZONE_BY_LOCALITY[locality as keyof typeof ZONE_BY_LOCALITY] || 'Tirupati',
          total,
          active,
          onboarded,
          combined: active + onboarded,
        };
      })
      .sort(
        (a, b) =>
          b.combined - a.combined ||
          b.onboarded - a.onboarded ||
          b.total - a.total ||
          a.locality.localeCompare(b.locality)
      );

    const coveredRows = allRows.filter((r) => r.total > 0);
    const maxCount = Math.max(1, ...allRows.map((r) => r.combined));
    return { allRows, coveredRows, maxCount };
  }, [cohortRecords]);

  const visibleLocalities = showAllLocalities
    ? localityStats.allRows
    : localityStats.coveredRows.slice(0, 7);

  // Cumulative 45-Day 100-Apartment / 2,000-Resident Discover Gate + Rep Pool Runway
  const launchSprint = useMemo(() => {
    const allOnboarded = validAllRecords.filter(
      ({ opp }) => opp && opp.stage === 'VERIFIED_ONBOARDED'
    );
    const onboardedCount = allOnboarded.length;
    const targetApartments = 100;
    const remainingApartments = Math.max(0, targetApartments - onboardedCount);
    const apartmentPct = Math.min(100, Math.round((onboardedCount / targetApartments) * 100));

    let totalResidentsJoined = 0;
    let activated40Count = 0;
    for (const { building } of allOnboarded) {
      const snap = state.adoptionSnapshots.find((s) => s.buildingId === building.id);
      if (!snap) continue;
      totalResidentsJoined += snap.residentsJoined;
      const denom = snap.expectedResidentDenominator || building.estimatedFlats || 30;
      if (denom > 0 && (snap.residentsJoined / denom) * 100 >= 40) {
        activated40Count += 1;
      }
    }

    const targetResidents = 2000;
    const residentsPct = Math.min(100, Math.round((totalResidentsJoined / targetResidents) * 100));

    const activePoolTierAB = (state.discoveryPool || []).filter(
      (p) => (p.status === 'Unscouted' || p.status === 'Assigned') && p.priorityTier !== 'C'
    ).length;

    const repRunway = computeRepPoolRunway({
      teamMembers: state.teamMembers,
      discoveryPool: state.discoveryPool || [],
      buildings: state.buildings,
      opportunities: state.opportunities,
      adoptionSnapshots: state.adoptionSnapshots,
    });

    const sprintWorkingDays = 38; // ~45 calendar days Mon-Sat
    const requiredPerDay =
      remainingApartments > 0
        ? (remainingApartments / sprintWorkingDays).toFixed(1)
        : '0.0';

    return {
      onboardedCount,
      targetApartments,
      remainingApartments,
      apartmentPct,
      activated40Count,
      totalResidentsJoined,
      targetResidents,
      residentsPct,
      activePoolTierAB,
      requiredPerDay,
      repRunway,
    };
  }, [
    validAllRecords,
    state.adoptionSnapshots,
    state.discoveryPool,
    state.teamMembers,
    state.buildings,
    state.opportunities,
  ]);

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newAmount);
    if (!newTitle.trim() || !amt || amt <= 0) return;
    addExpense({
      title: newTitle.trim(),
      category: newCategory,
      amountInr: amt,
      date: newDate || PROTOTYPE_TODAY,
      leadSourceTag: newSourceTag || undefined,
      notes: newNotes.trim() || undefined,
    });
    setNewTitle('');
    setNewAmount('');
    setNewNotes('');
  };

  const handleGenerateBriefing = async () => {
    if (briefingLoading) return;
    setBriefingLoading(true);
    try {
      const resp = await fetch('/api/gemini/daily-briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshot: liveSnapshot }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not generate AI briefing.');
      }
      saveAiDailyBriefing({
        generatedAt: new Date().toISOString(),
        model: data.model || 'gemini-4-hydrogen',
        headline: data.briefing?.headline || 'Tirupati Growth OS daily summary',
        whatHappened: data.briefing?.whatHappened || [],
        requiresAttention: data.briefing?.requiresAttention || [],
        opportunities: data.briefing?.opportunities || [],
        nextActions: data.briefing?.nextActions || [],
      });
      pushToast({ type: 'success', title: 'AI Daily Growth Briefing updated' });
    } catch (err: unknown) {
      pushToast({
        type: 'error',
        title: 'AI Briefing failed',
        detail: err instanceof Error ? err.message : 'Check Gemini quota or server.',
      });
    } finally {
      setBriefingLoading(false);
    }
  };

  const activeBriefing = state.aiDailyBriefing || {
    generatedAt: '',
    model: 'Live Telemetry Summary',
    headline: `${liveSnapshot.sprintGoal.currentOnboardedApartments}/100 apartments onboarded · ${liveSnapshot.sprintGoal.currentResidentsJoined.toLocaleString('en-IN')}/2,000 residents toward Discover unlock.`,
    whatHappened: [
      `${liveSnapshot.pipeline.openOpportunities} open apartment leads active (${liveSnapshot.pipeline.stageCounts.COMMITTEE_ENGAGEMENT} in Committee Engagement, ${liveSnapshot.pipeline.stageCounts.DECISION_ONBOARDING} in Decision & Setup).`,
      `${liveSnapshot.discoveryPool.unscoutedOrAssignedCount} unscouted buildings queued in Discovery Pool (${liveSnapshot.discoveryPool.tierACount} Tier-A targets).`,
    ],
    requiresAttention: [
      `${liveSnapshot.urgency.overdueTasksCount} overdue follow-up tasks and ${liveSnapshot.urgency.slaBreachedLeadsCount} SLA-breached leads need action today.`,
      `${liveSnapshot.urgency.pendingHumanApprovalsCount} pending approvals (${liveSnapshot.urgency.pendingMarketingAssetReviewsCount} assets in Studio review).`,
    ],
    opportunities: [
      `${liveSnapshot.adoptionSummary.lowAdoptionBuildings.length} onboarded apartments have <35% resident join or dormancy risk — ideal for Launch Kit push.`,
      `${liveSnapshot.adoptionSummary.discoverVendorsCount} Tirupati local vendors tracked in Discover prep pipeline.`,
    ],
    nextActions: [
      {
        label: 'Clear pending approvals',
        reason: `${liveSnapshot.urgency.pendingHumanApprovalsCount} campaign / follow-up items waiting for founder sign-off.`,
        targetSection: 'approvals',
      },
      {
        label: 'Work overdue follow-ups',
        reason: `${liveSnapshot.urgency.overdueTasksCount} open tasks need immediate call or visit.`,
        targetSection: 'my_work',
      },
      {
        label: 'Review Discovery Tier-A runway',
        reason: `${liveSnapshot.discoveryPool.tierACount} high-flat Tirupati targets ready for field scouts.`,
        targetSection: 'discovery',
      },
    ],
  };

  const handleBriefingNav = (targetSection: string) => {
    if (targetSection === 'approvals') {
      setApprovalCentreOpen(true);
      return;
    }
    if (targetSection === 'discovery') {
      openDiscoveryPool();
      return;
    }
    if (targetSection === 'marketing' || targetSection === 'distribution') {
      openMarketingStudioTab(targetSection === 'distribution' ? 'distribution' : 'brief');
      return;
    }
    if (
      targetSection === 'my_work' ||
      targetSection === 'field_demo' ||
      targetSection === 'buildings' ||
      targetSection === 'opportunities' ||
      targetSection === 'adoption' ||
      targetSection === 'overview'
    ) {
      setActiveSection(targetSection);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Header & Cohort Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-zinc-900">
            AI Growth Command Centre
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Tirupati Operations · <span className="font-mono">05 Dec 2026</span> · Core app free forever
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => launchAiManagerWithCommand('Analyse our acquisition performance')}
            className="h-7 px-2.5 rounded border border-burgundy-200 bg-burgundy-50 hover:bg-burgundy-100/70 text-burgundy-800 text-xs font-medium flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-burgundy-700" />
            <span>Ask AI Manager</span>
          </button>

          <div className="inline-flex rounded-md border border-zinc-200 bg-white p-0.5 text-xs">
            {(
              [
                { id: 'this_month', label: 'This month' },
                { id: '30d', label: 'Last 30 days' },
                { id: 'all', label: 'All time' },
              ] as { id: DateFilterPreset; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateFilter(opt.id)}
                className={`px-3 py-1 rounded font-medium whitespace-nowrap shrink-0 transition-colors ${
                  dateFilter === opt.id
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Top Numbers — Buildings Acquired, Users Acquired, Cost / Building, Cost / User */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => navigateToPipelineWithFilter({ stage: 'VERIFIED_ONBOARDED' })}
          className="text-left bg-white border border-zinc-200 rounded-lg p-4 hover:border-zinc-300 transition-colors flex flex-col justify-between group"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-zinc-600">Buildings Acquired</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 group-hover:text-burgundy-700 shrink-0 transition-colors" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-burgundy-700">
              {economics.onboardedCount}
            </span>
            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
              {economics.conversionPct !== null
                ? `${economics.conversionPct}% of ${economics.totalCanonicalLeads} leads`
                : `${economics.totalCanonicalLeads} leads`}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('adoption')}
          className="text-left bg-white border border-zinc-200 rounded-lg p-4 hover:border-zinc-300 transition-colors flex flex-col justify-between group"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-zinc-600">Users Acquired</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 group-hover:text-burgundy-700 shrink-0 transition-colors" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-900">
              {economics.acquiredUsers}
            </span>
            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
              {economics.penetrationPct !== null
                ? `${economics.penetrationPct}% of ${economics.onboardedFlats} flats`
                : '0 flats'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSpendModalOpen(true)}
          className="text-left bg-white border border-zinc-200 rounded-lg p-4 hover:border-burgundy-300 transition-colors flex flex-col justify-between group"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-zinc-600">Cost / Building</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 group-hover:text-burgundy-700 shrink-0 transition-colors" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-900">
              {economics.costPerBuilding !== null
                ? formatInr(economics.costPerBuilding)
                : '—'}
            </span>
            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
              {formatInr(economics.totalSpend)} ÷ {economics.onboardedCount}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSpendModalOpen(true)}
          className="text-left bg-white border border-zinc-200 rounded-lg p-4 hover:border-burgundy-300 transition-colors flex flex-col justify-between group"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-zinc-600">Cost / User</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 group-hover:text-burgundy-700 shrink-0 transition-colors" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-emerald-700">
              {economics.costPerUser !== null ? formatInr(economics.costPerUser) : '—'}
            </span>
            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
              {formatInr(economics.totalSpend)} ÷ {economics.acquiredUsers}
            </span>
          </div>
        </button>
      </div>

      {/* 2a. Command Operations Strip — Approvals, Overdue & Campaign Queue */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => setApprovalCentreOpen(true)}
          className="text-left bg-white border border-zinc-200 rounded-lg px-4 py-3 hover:border-zinc-300 transition-colors flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Pending Approvals</span>
            </div>
            <div className="text-xs text-zinc-800 mt-1 truncate">
              <span className="font-mono font-semibold text-sm text-zinc-900">
                {liveSnapshot.urgency.pendingHumanApprovalsCount}
              </span>{' '}
              AI / WhatsApp items ·{' '}
              <span className="font-mono">
                {liveSnapshot.urgency.pendingMarketingAssetReviewsCount}
              </span>{' '}
              studio assets
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('my_work')}
          className="text-left bg-white border border-zinc-200 rounded-lg px-4 py-3 hover:border-zinc-300 transition-colors flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>Overdue Activities &amp; SLAs</span>
            </div>
            <div className="text-xs text-zinc-800 mt-1 truncate">
              <span className="font-mono font-semibold text-sm text-rose-700">
                {liveSnapshot.urgency.overdueTasksCount}
              </span>{' '}
              overdue tasks ·{' '}
              <span className="font-mono text-amber-700 font-semibold">
                {liveSnapshot.urgency.slaBreachedLeadsCount}
              </span>{' '}
              SLA breaches
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => openMarketingStudioTab('distribution')}
          className="text-left bg-white border border-zinc-200 rounded-lg px-4 py-3 hover:border-zinc-300 transition-colors flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
              <span>Marketing Campaigns &amp; Calendar</span>
            </div>
            <div className="text-xs text-zinc-800 mt-1 truncate">
              <span className="font-mono font-semibold text-sm text-zinc-900">
                {liveSnapshot.marketingSummary.adCampaignsCount}
              </span>{' '}
              campaigns ·{' '}
              <span className="font-mono">
                {liveSnapshot.marketingSummary.calendarEntriesCount}
              </span>{' '}
              scheduled posts
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" />
        </button>
      </div>

      {/* 2a-bis. Field & Demo Operations Live Strip */}
      <button
        type="button"
        onClick={() => setActiveSection('field_demo')}
        className="w-full text-left bg-white border border-zinc-200 rounded-lg px-4 py-3 hover:border-burgundy-300 transition-colors flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
          <span className="font-semibold text-zinc-900">Field &amp; Demo Ops</span>
          <span className="text-zinc-600 font-mono tabular-nums">
            Scout Captures: <strong className="text-zinc-900">{liveSnapshot.fieldAndDemoOps.totalScoutSubmissions}</strong>
          </span>
          <span className="text-zinc-600 font-mono tabular-nums">
            Awaiting Call: <strong className="text-amber-700">{liveSnapshot.fieldAndDemoOps.prospectsAwaitingCallsCount}</strong>
          </span>
          <span className="text-zinc-600 font-mono tabular-nums">
            Demos Tomorrow: <strong className="text-burgundy-700">{liveSnapshot.fieldAndDemoOps.demosTomorrowCount}</strong>
          </span>
          <span className="text-zinc-600 font-mono tabular-nums">
            Demo→Onboarded: <strong className="text-emerald-700">{liveSnapshot.fieldAndDemoOps.demoToOnboardedConversionPct}%</strong>
          </span>
        </div>
        <span className="text-xs font-medium text-burgundy-700 inline-flex items-center gap-1">
          <span>Open Field &amp; Demo Ops</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </button>

      {/* 2a-2. AI Daily Growth Briefing */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
              <h2 className="text-xs font-semibold text-zinc-900">
                AI Daily Growth Briefing
              </h2>
              <span className="text-[11px] font-mono text-zinc-500">
                · {activeBriefing.model}
              </span>
            </div>
            <p className="text-xs text-zinc-700 mt-0.5">{activeBriefing.headline}</p>
          </div>
          <button
            type="button"
            disabled={briefingLoading}
            onClick={() => void handleGenerateBriefing()}
            className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 disabled:opacity-50 shrink-0"
          >
            <RefreshCw className={`w-3 h-3 ${briefingLoading ? 'animate-spin' : ''}`} />
            <span>{briefingLoading ? 'Generating...' : 'Refresh AI Briefing'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-zinc-200">
          <div className="p-3.5 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              What Happened
            </div>
            <ul className="space-y-1.5 text-xs text-zinc-700">
              {activeBriefing.whatHappened.map((line, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-zinc-400 font-bold">·</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
              Requires Attention
            </div>
            <ul className="space-y-1.5 text-xs text-zinc-700">
              {activeBriefing.requiresAttention.map((line, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-rose-600 font-bold">·</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              Opportunities
            </div>
            <ul className="space-y-1.5 text-xs text-zinc-700">
              {activeBriefing.opportunities.map((line, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">·</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-burgundy-700">
              Next Actions
            </div>
            <div className="space-y-1.5">
              {activeBriefing.nextActions.map((act, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleBriefingNav(act.targetSection)}
                  className="w-full text-left px-2.5 py-1.5 rounded border border-zinc-200 bg-zinc-50 hover:bg-burgundy-50/40 hover:border-burgundy-200 transition-colors"
                >
                  <div className="text-xs font-medium text-zinc-900 flex items-center justify-between gap-1">
                    <span className="truncate">{act.label}</span>
                    <ArrowRight className="w-3 h-3 text-burgundy-700 shrink-0" />
                  </div>
                  <div className="text-[10px] text-zinc-500 truncate">{act.reason}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2b. 45-Day 100-Apartment & 2,000-Resident Discover Sprint + Rep Runway */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-zinc-900">
              Tirupati 45-Day Launch Sprint &amp; Rep Lead Runway
            </h2>
            <p className="text-[11px] text-zinc-500 mt-0.5 font-mono tabular-nums">
              Goal: 100 active apartments (~2.4 closes/day) → 2,000 residents to unlock Discover ·{' '}
              {launchSprint.activePoolTierAB} Tier A/B unscouted leads queued
            </p>
          </div>
          <button
            type="button"
            onClick={openDiscoveryPool}
            className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-burgundy-700 whitespace-nowrap"
          >
            Open Discovery Pool →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-200 border-b border-zinc-200">
          <div className="p-3.5 space-y-2">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium text-zinc-700">100-Apartment Acquisition Gate</span>
              <span className="font-mono tabular-nums text-zinc-900 font-semibold">
                {launchSprint.onboardedCount} / {launchSprint.targetApartments}{' '}
                <span className="text-zinc-500 font-normal">({launchSprint.apartmentPct}%)</span>
              </span>
            </div>
            <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-burgundy-700 rounded-full"
                style={{ width: `${Math.max(launchSprint.apartmentPct, launchSprint.onboardedCount > 0 ? 3 : 0)}%` }}
              />
            </div>
            <div className="text-[11px] text-zinc-500 font-mono tabular-nums flex flex-wrap items-center justify-between gap-2">
              <span>
                {launchSprint.remainingApartments} left · ~{launchSprint.requiredPerDay}/working day needed
              </span>
              <span className="text-emerald-700">
                {launchSprint.activated40Count}/{launchSprint.onboardedCount} ≥40% flats active
              </span>
            </div>
          </div>

          <div className="p-3.5 space-y-2">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium text-zinc-700">Discover Marketplace Launch Gate</span>
              <span className="font-mono tabular-nums text-zinc-900 font-semibold">
                {launchSprint.totalResidentsJoined.toLocaleString('en-IN')} /{' '}
                {launchSprint.targetResidents.toLocaleString('en-IN')}{' '}
                <span className="text-zinc-500 font-normal">({launchSprint.residentsPct}%)</span>
              </span>
            </div>
            <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-700 rounded-full"
                style={{
                  width: `${Math.max(
                    launchSprint.residentsPct,
                    launchSprint.totalResidentsJoined > 0 ? 3 : 0
                  )}%`,
                }}
              />
            </div>
            <div className="text-[11px] text-zinc-500 font-mono tabular-nums">
              Month-1 Trigger enforced: 1st live bill or notice required before closing onboarding
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 text-[11px] text-zinc-500 bg-white">
                <th className="py-2 px-3 font-medium">Rep &amp; Pocket Territory</th>
                <th className="py-2 px-3 font-medium text-right">Tier A/B Pool</th>
                <th className="py-2 px-3 font-medium text-right">Scout Runway</th>
                <th className="py-2 px-3 font-medium text-right">In Pipeline</th>
                <th className="py-2 px-3 font-medium text-right">Setup / ≥40% Active</th>
                <th className="py-2 px-3 font-medium text-right">Residents</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {launchSprint.repRunway.map((row) => (
                <tr key={row.member.id} className="hover:bg-zinc-50/70">
                  <td className="py-2 px-3">
                    <div className="font-medium text-zinc-900">{row.member.name}</div>
                    <div className="text-[11px] text-zinc-500 truncate max-w-[260px]">
                      {row.assignedLocalities.join(' · ') || 'No pockets assigned'}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-zinc-900">
                    {row.unscoutedTierAB}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">
                    <span
                      className={
                        row.runwayStatus === 'Low Runway'
                          ? 'text-rose-700 font-semibold'
                          : row.runwayStatus === 'Top Up Soon'
                            ? 'text-amber-700 font-medium'
                            : 'text-emerald-700 font-medium'
                      }
                    >
                      {row.runwayDays}d · {row.runwayStatus}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-700">
                    {row.inPipelineCount}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">
                    <span className="text-zinc-900 font-medium">{row.onboardedCount}</span>
                    <span className="text-zinc-400"> / </span>
                    <span className="text-emerald-700 font-semibold">
                      {row.activated40PctCount}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-800">
                    {row.residentsJoined}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Active Pipeline (3 active stages only — zero overlap with Buildings Acquired) */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-xs font-semibold text-zinc-900">Active Pipeline</h2>
            <span className="text-xs font-mono text-zinc-700 tabular-nums">
              {economics.activeCount} open
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-zinc-500 whitespace-nowrap">
            <span>
              Exits: {economics.deferredCount} deferred · {economics.lostCount} lost ·{' '}
              {economics.outOfSegCount} out-of-seg
            </span>
            <button
              type="button"
              onClick={() => navigateToPipelineWithFilter({})}
              className="font-medium text-burgundy-700 hover:underline"
            >
              Open Pipeline →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
          {activeStageRows.map(({ stage, idx, currentCount, avgDays, barPct }) => (
            <button
              key={stage.key}
              type="button"
              onClick={() => navigateToPipelineWithFilter({ stage: stage.key })}
              className="text-left px-4 py-3 hover:bg-zinc-50 transition-colors group"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-zinc-700 group-hover:text-burgundy-700 truncate">
                  {idx + 1}. {stage.label}
                </span>
                {idx < activeStageRows.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-300 group-hover:text-burgundy-600 shrink-0 hidden sm:block" />
                )}
              </div>

              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-xl font-semibold tracking-tight tabular-nums text-zinc-900">
                  {currentCount}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                  {avgDays !== null ? `${avgDays.toFixed(1)}d avg` : '—'}
                </span>
              </div>

              <div className="mt-2 h-1 bg-zinc-100 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-burgundy-700 rounded-sm transition-all"
                  style={{ width: `${barPct}%` }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Marketing & Sales Spend + Users & Cost / User by Building */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-lg p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-burgundy-700 shrink-0" />
                <span>Marketing &amp; Sales Spend</span>
              </h2>
              <button
                type="button"
                onClick={() => setSpendModalOpen(true)}
                className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0"
              >
                Manage Spend
              </button>
            </div>

            <div className="space-y-2.5">
              {economics.spendByCategory.map((item) => (
                <div key={item.category}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-zinc-700 font-medium">{item.category}</span>
                    <span className="font-mono tabular-nums text-zinc-900">
                      {formatInr(item.amount)}{' '}
                      <span className="text-[11px] text-zinc-500">({item.sharePct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 bg-zinc-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-burgundy-700/85 rounded-sm"
                      style={{ width: `${item.sharePct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-xs">
            <span className="text-zinc-500">Total Spend</span>
            <span className="font-mono font-semibold tabular-nums text-zinc-900">
              {formatInr(economics.totalSpend)}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-lg p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-zinc-900">
                Users &amp; Cost / User by Building
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('adoption')}
                className="text-xs font-medium text-burgundy-700 hover:underline whitespace-nowrap shrink-0"
              >
                Adoption →
              </button>
            </div>

            {economics.perBuildingYield.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500">
                No acquired buildings in selected window.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 text-[11px] text-zinc-500 font-medium">
                      <th className="py-2 pr-2">Building</th>
                      <th className="py-2 px-2 text-right">Flats</th>
                      <th className="py-2 px-2 text-right">Users</th>
                      <th className="py-2 pl-2 text-right">Cost / User</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {economics.perBuildingYield.map((row) => {
                      const impliedCostPerUser =
                        economics.costPerBuilding !== null && row.usersJoined > 0
                          ? economics.costPerBuilding / row.usersJoined
                          : null;
                      return (
                        <tr
                          key={row.buildingId}
                          onClick={() => openBuilding(row.buildingId, 'adoption')}
                          className="hover:bg-zinc-50 cursor-pointer transition-colors"
                        >
                          <td className="py-2 pr-2">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-zinc-900 truncate">
                                {row.name}
                              </span>
                              {row.isDormant && (
                                <span className="text-[10px] font-medium text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">
                                  Dormant
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-zinc-500">{row.locality}</div>
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-zinc-600">
                            {row.flats}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold text-zinc-900">
                            {row.usersJoined}{' '}
                            <span className="text-[10px] font-normal text-zinc-500">
                              ({row.penetrationPct}%)
                            </span>
                          </td>
                          <td className="py-2 pl-2 text-right font-mono tabular-nums font-medium text-emerald-700">
                            {impliedCostPerUser !== null
                              ? formatInr(impliedCostPerUser)
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="mt-4 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
            <span>Building Cost: {economics.costPerBuilding !== null ? formatInr(economics.costPerBuilding) : '—'}</span>
            <span>Total Users: {economics.acquiredUsers}</span>
          </div>
        </div>
      </div>

      {/* 5. Executive Conversion & Field Visits */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-burgundy-700 shrink-0" />
            <span>Executive Conversion &amp; Field Visits</span>
          </h2>
          <div className="text-[11px] font-mono text-zinc-500">
            Today: 05 Dec · Working days in window: {workingDaysInWindow}d (Mon–Sat)
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 text-[11px] text-zinc-500 font-medium">
                <th className="py-2 pr-3">Executive</th>
                <th className="py-2 px-2 text-right">Leads</th>
                <th className="py-2 px-2 text-right">Active</th>
                <th className="py-2 px-2 text-right">Converted</th>
                <th className="py-2 px-2 text-right">Conv. %</th>
                <th className="py-2 px-2 text-right">Visits Today</th>
                <th className="py-2 px-2 text-right">Visits / Day</th>
                <th className="py-2 px-2 text-right">New Lead Visits</th>
                <th className="py-2 px-2 text-right">Follow-up Visits</th>
                <th className="py-2 pl-2 text-right">Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {salesTeamStats.rows.map((row) => (
                <tr
                  key={row.member.id}
                  onClick={() =>
                    navigateToPipelineWithFilter({ ownerId: row.member.id })
                  }
                  className="hover:bg-zinc-50 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-zinc-900">{row.member.name}</div>
                    <div className="text-[10px] text-zinc-500">{row.member.role}</div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-zinc-700">
                    {row.totalLeads}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-zinc-800">
                    {row.activeBuildings}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-emerald-700">
                    {row.convertedBuildings}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums font-medium text-zinc-900">
                    {row.convPct !== null ? `${row.convPct}%` : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-burgundy-700">
                    {row.visitsToday}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-zinc-800">
                    {row.visitsPerDay.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-zinc-800">
                    {row.newLeadVisits}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-zinc-800">
                    {row.followUpVisits}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono tabular-nums">
                    <span
                      className={
                        row.overdueBuildings > 0
                          ? 'text-rose-700 font-semibold'
                          : 'text-zinc-500'
                      }
                    >
                      {row.overdueBuildings}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-zinc-200 text-[11px] font-medium text-zinc-700 bg-zinc-50/60">
                <td className="py-2 pr-3">Team Total</td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {salesTeamStats.totalLeads}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {salesTeamStats.totalActive}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                  {salesTeamStats.totalConverted}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {salesTeamStats.totalConvPct !== null
                    ? `${salesTeamStats.totalConvPct}%`
                    : '—'}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums text-burgundy-700 font-semibold">
                  {salesTeamStats.totalVisitsToday}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {salesTeamStats.totalVisitsPerDay.toFixed(1)}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {salesTeamStats.totalNewLeadVisits}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {salesTeamStats.totalFollowUpVisits}
                </td>
                <td className="py-2 pl-2 text-right font-mono tabular-nums">
                  <span
                    className={
                      salesTeamStats.totalOverdue > 0
                        ? 'text-rose-700 font-semibold'
                        : 'text-zinc-500'
                    }
                  >
                    {salesTeamStats.totalOverdue}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* 6. Channel Conversion & Tirupati Locality Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Channel Conversion */}
        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-lg p-4 flex flex-col justify-between">
          <div>
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-zinc-900">
                Channel Conversion
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-[11px] text-zinc-500 font-medium">
                    <th className="py-2 pr-2">Channel</th>
                    <th className="py-2 px-1.5 text-right">Leads</th>
                    <th className="py-2 px-1.5 text-right">Converted</th>
                    <th className="py-2 px-1.5 text-right">Conv. %</th>
                    <th className="py-2 pl-1.5 text-right">Tagged Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {channelStats.rows.map((row) => (
                    <tr
                      key={row.source}
                      onClick={() =>
                        navigateToBuildingsWithFilter({ source: row.source })
                      }
                      className="hover:bg-zinc-50 cursor-pointer transition-colors"
                    >
                      <td className="py-2 pr-2 font-medium text-zinc-900 whitespace-nowrap">
                        {row.source}
                      </td>
                      <td className="py-2 px-1.5 text-right font-mono tabular-nums text-zinc-700">
                        {row.total}
                      </td>
                      <td className="py-2 px-1.5 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        {row.onboarded}
                      </td>
                      <td className="py-2 px-1.5 text-right font-mono tabular-nums text-zinc-900 whitespace-nowrap">
                        {row.convPct !== null ? `${row.convPct}%` : '—'}
                      </td>
                      <td className="py-2 pl-1.5 text-right font-mono tabular-nums text-zinc-600">
                        {row.directSpend > 0 ? formatInr(row.directSpend) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-zinc-200 text-[11px] font-medium text-zinc-700 bg-zinc-50/60">
                    <td className="py-2 pr-2">Total</td>
                    <td className="py-2 px-1.5 text-right font-mono tabular-nums">
                      {channelStats.totalProspects}
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                      {channelStats.totalOnboarded}
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {channelStats.totalConvPct !== null
                        ? `${channelStats.totalConvPct}%`
                        : '—'}
                    </td>
                    <td className="py-2 pl-1.5 text-right font-mono tabular-nums">
                      {formatInr(
                        channelStats.rows.reduce((s, r) => s + r.directSpend, 0)
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* Tirupati Locality Coverage */}
        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-lg p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-burgundy-700 shrink-0" />
                  <span>Tirupati Localities</span>
                </h3>
                <span className="text-[11px] font-mono text-zinc-500">
                  {localityStats.coveredRows.length}/{localityStats.allRows.length} covered
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowAllLocalities((v) => !v)}
                className="text-xs font-medium text-burgundy-700 hover:underline whitespace-nowrap shrink-0"
              >
                {showAllLocalities
                  ? `Covered Only (${localityStats.coveredRows.length})`
                  : `All ${localityStats.allRows.length} Areas`}
              </button>
            </div>

            {visibleLocalities.length === 0 ? (
              <div className="text-xs text-zinc-500 py-6 text-center">
                No leads in selected window.
              </div>
            ) : (
              <div
                className={`space-y-2 ${
                  showAllLocalities ? 'max-h-72 overflow-y-auto pr-1' : ''
                }`}
              >
                {visibleLocalities.map((row) => {
                  const activeWidth = Math.round(
                    (row.active / localityStats.maxCount) * 100
                  );
                  const onboardedWidth = Math.round(
                    (row.onboarded / localityStats.maxCount) * 100
                  );
                  return (
                    <button
                      key={row.locality}
                      type="button"
                      onClick={() =>
                        navigateToBuildingsWithFilter({ locality: row.locality })
                      }
                      className="w-full text-left hover:bg-zinc-50 p-1.5 -mx-1.5 rounded transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs mb-1">
                        <span className="font-medium text-zinc-900 truncate">
                          {row.locality}
                          <span className="text-[10px] font-normal text-zinc-400 ml-1.5">
                            {row.zone.replace(/^Zone \d+ · /, '')}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-zinc-600 whitespace-nowrap shrink-0">
                          {row.total === 0 ? (
                            <span className="text-zinc-400">0 leads</span>
                          ) : (
                            <>
                              <span className="text-zinc-800 font-medium">{row.active}</span>{' '}
                              active ·{' '}
                              <span className="text-emerald-700 font-semibold">
                                {row.onboarded} won
                              </span>
                            </>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 bg-zinc-100 rounded-sm overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-600"
                          style={{ width: `${onboardedWidth}%` }}
                        />
                        <div
                          className="h-full bg-burgundy-600/80"
                          style={{ width: `${activeWidth}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-2.5 border-t border-zinc-100 flex items-center gap-4 text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
              Acquired
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-burgundy-600/80 inline-block" />
              Active
            </span>
          </div>
        </div>
      </div>

      {/* Spend & Budget Management Modal */}
      {spendModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">
                Marketing &amp; Sales Spend Ledger
              </h3>
              <button
                type="button"
                onClick={() => setSpendModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700"
                aria-label="Close spend ledger"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              {/* Summary Bar */}
              <div className="grid grid-cols-3 gap-3 bg-zinc-50 border border-zinc-200 rounded-md p-3">
                <div>
                  <div className="text-[11px] text-zinc-500">
                    Spend ({dateFilter.replace('_', ' ')})
                  </div>
                  <div className="text-base font-semibold font-mono tabular-nums text-zinc-900 mt-0.5">
                    {formatInr(economics.totalSpend)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">Cost / Building</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-burgundy-700 mt-0.5">
                    {economics.costPerBuilding !== null
                      ? formatInr(economics.costPerBuilding)
                      : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">Cost / User</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                    {economics.costPerUser !== null
                      ? formatInr(economics.costPerUser)
                      : '—'}
                  </div>
                </div>
              </div>

              {/* Add Expense Form */}
              <form
                onSubmit={handleAddExpense}
                className="border border-zinc-200 rounded-md p-3.5 space-y-3"
              >
                <div className="text-xs font-semibold text-zinc-900">
                  Add Spend Entry
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Title (e.g. Dec Meta Ads, Executive Salary)"
                    className="h-8 px-2.5 text-xs border border-zinc-200 rounded"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as SpendCategory)}
                      className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
                    >
                      {SPEND_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      required
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                      placeholder="Amount ₹"
                      className="h-8 px-2.5 text-xs font-mono border border-zinc-200 rounded"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="h-8 px-2.5 text-xs font-mono border border-zinc-200 rounded"
                  />
                  <select
                    value={newSourceTag}
                    onChange={(e) =>
                      setNewSourceTag(e.target.value as LeadSource | '')
                    }
                    className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
                  >
                    <option value="">All / Shared Spend</option>
                    {LEAD_SOURCES.map((s) => (
                      <option key={s} value={s}>
                        Channel: {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="h-8 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Expense</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Optional notes"
                  className="w-full h-8 px-2.5 text-xs border border-zinc-200 rounded"
                />
              </form>

              {/* Expense List */}
              <div className="border border-zinc-200 rounded-md overflow-hidden">
                <div className="px-3.5 py-2 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between text-xs font-semibold text-zinc-700">
                  <span>Entries ({cohortExpenses.length})</span>
                  <span className="font-mono text-zinc-500">Click ₹ to edit</span>
                </div>
                <div className="divide-y divide-zinc-100 max-h-64 overflow-y-auto">
                  {(cohortExpenses as MarketingSalesExpense[])
                    .slice()
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((exp) => (
                      <div
                        key={exp.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-zinc-50/70"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-zinc-900 truncate">
                            {exp.title}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            <span className="font-mono">{exp.date}</span> · {exp.category}
                            {exp.leadSourceTag ? ` · ${exp.leadSourceTag}` : ''}
                            {exp.notes ? ` · ${exp.notes}` : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {editingExpenseId === exp.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={0}
                                value={editingAmount}
                                onChange={(e) => setEditingAmount(e.target.value)}
                                className="w-24 h-7 px-2 text-xs font-mono border border-burgundy-400 rounded"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const val = Number(editingAmount);
                                  if (!Number.isNaN(val) && val >= 0) {
                                    updateExpense(exp.id, { amountInr: val });
                                  }
                                  setEditingExpenseId(null);
                                }}
                                className="h-7 px-2 rounded bg-burgundy-700 text-white text-[11px] font-medium"
                              >
                                Save
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingExpenseId(exp.id);
                                setEditingAmount(String(exp.amountInr));
                              }}
                              className="font-mono font-semibold tabular-nums text-zinc-900 hover:text-burgundy-700 px-1.5 py-0.5 rounded hover:bg-zinc-100"
                              title="Edit amount"
                            >
                              {formatInr(exp.amountInr)}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteExpense(exp.id)}
                            className="p-1 text-zinc-400 hover:text-rose-700"
                            title="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
