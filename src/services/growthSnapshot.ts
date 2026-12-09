import { CrmState } from '../types/crm';
import {
  addDaysToKolkataDate,
  checkExecutiveSlotAvailability,
  computeSlaStatus,
  DEMO_STANDARD_SLOTS,
  getPrimaryOpportunity,
  isAssetPendingApproval,
  isOverdue,
  memberHasOperationalRole,
  PROTOTYPE_TODAY,
} from './crmUtils';

export function buildGrowthOsSnapshot(state: CrmState) {
  const openOpps = state.opportunities.filter((o) => o.disposition === 'OPEN');
  const verifiedOpps = state.opportunities.filter((o) => o.stage === 'VERIFIED_ONBOARDED');
  const overdueTasks = state.tasks.filter((t) => t.status === 'Open' && isOverdue(t.dueDate));
  const breachedSlaOpps = openOpps.filter((o) => computeSlaStatus(o).isBreached);
  const pendingApprovals = (state.approvalQueue || []).filter((a) => a.status === 'Pending');
  const pendingAssets = state.marketingAssets.filter((m) => isAssetPendingApproval(m.status));

  const stageCounts = {
    PROSPECTING: openOpps.filter((o) => o.stage === 'PROSPECTING').length,
    COMMITTEE_ENGAGEMENT: openOpps.filter((o) => o.stage === 'COMMITTEE_ENGAGEMENT').length,
    DECISION_ONBOARDING: openOpps.filter((o) => o.stage === 'DECISION_ONBOARDING').length,
    VERIFIED_ONBOARDED: verifiedOpps.length,
  };

  const completedDemos = state.demos.filter((d) => d.status === 'Completed');
  const demosMovedForward = completedDemos.filter((d) => {
    const opp = state.opportunities.find((o) => o.id === d.opportunityId);
    return opp && (opp.stage === 'DECISION_ONBOARDING' || opp.stage === 'VERIFIED_ONBOARDED');
  });

  const localityMap = new Map<
    string,
    { buildings: number; verified: number; open: number; poolCount: number }
  >();
  state.buildings.forEach((b) => {
    const opp = getPrimaryOpportunity(state.opportunities, b.id);
    const cur = localityMap.get(b.locality) || {
      buildings: 0,
      verified: 0,
      open: 0,
      poolCount: 0,
    };
    cur.buildings += 1;
    if (opp?.stage === 'VERIFIED_ONBOARDED') cur.verified += 1;
    else if (opp?.disposition === 'OPEN') cur.open += 1;
    localityMap.set(b.locality, cur);
  });
  (state.discoveryPool || []).forEach((p) => {
    if (p.status === 'Unscouted' || p.status === 'Assigned') {
      const cur = localityMap.get(p.locality) || {
        buildings: 0,
        verified: 0,
        open: 0,
        poolCount: 0,
      };
      cur.poolCount += 1;
      localityMap.set(p.locality, cur);
    }
  });

  const totalResidentsJoined = state.adoptionSnapshots.reduce(
    (sum, a) => sum + (a.residentsJoined || 0),
    0
  );
  const weeklyActiveResidents = state.adoptionSnapshots.reduce(
    (sum, a) => sum + (a.weeklyActiveResidents || 0),
    0
  );
  const lowAdoptionBuildings = state.adoptionSnapshots
    .map((a) => {
      const b = state.buildings.find((x) => x.id === a.buildingId);
      const joinPct =
        a.expectedResidentDenominator > 0
          ? Math.round((a.residentsJoined / a.expectedResidentDenominator) * 100)
          : 0;
      return {
        buildingId: a.buildingId,
        buildingName: b?.name || a.buildingId,
        locality: b?.locality || '',
        residentsJoined: a.residentsJoined,
        expectedFlats: a.expectedResidentDenominator,
        joinPct,
        isDormant: a.isDormant,
        notices30d: a.notices30d,
        ledgerEntries30d: a.ledgerEntries30d,
      };
    })
    .filter((x) => x.isDormant || x.joinPct < 35 || x.residentsJoined === 0);

  const repStats = state.teamMembers
    .filter((m) => m.active)
    .map((m) => ({
      name: m.name,
      role: m.role,
      operationalRoles: m.operationalRoles || [],
      openLeads: openOpps.filter((o) => o.ownerId === m.id && o.stage !== 'VERIFIED_ONBOARDED').length,
      onboardedCount: verifiedOpps.filter((o) => o.ownerId === m.id).length,
      overdueTasks: overdueTasks.filter((t) => t.assignedOwnerId === m.id).length,
      localities: m.assignedLocalities,
    }));

  const highPriorityOverdue = openOpps
    .filter((o) => computeSlaStatus(o).isBreached || isOverdue(o.nextActionDate))
    .slice(0, 8)
    .map((o) => {
      const b = state.buildings.find((x) => x.id === o.buildingId);
      const owner = state.teamMembers.find((m) => m.id === o.ownerId);
      return {
        buildingId: o.buildingId,
        buildingName: b?.name || 'Apartment',
        locality: b?.locality || 'Tirupati',
        flats: b?.estimatedFlats || 0,
        stage: o.stage,
        owner: owner?.name || 'Unassigned',
        nextAction: o.nextAction,
        nextActionDate: o.nextActionDate,
        mainObjection: o.mainObjection,
      };
    });

  // Field & Demo Operations metrics
  const scoutSubmissions = state.scoutSubmissions || [];
  const weekCutoff = addDaysToKolkataDate(PROTOTYPE_TODAY, -7);
  const tomorrowStr = addDaysToKolkataDate(PROTOTYPE_TODAY, 1);

  const scoutsSummary = state.teamMembers
    .filter((m) => m.active && memberHasOperationalRole(m, 'Scout'))
    .map((m) => {
      const mine = scoutSubmissions.filter((s) => s.scoutId === m.id);
      const thisWeek = mine.filter((s) => s.submittedAt.slice(0, 10) >= weekCutoff);
      return {
        scoutName: m.name,
        totalSubmissions: mine.length,
        discoveredThisWeek: thisWeek.length,
        qualifiedCount: mine.filter((s) => s.qualificationStatus === 'Qualified').length,
        duplicateFlagged: mine.filter((s) => s.verificationStatus === 'Duplicate Flagged').length,
      };
    });

  const prospectsAwaitingCoordinatorCalls = scoutSubmissions
    .filter(
      (s) =>
        s.verificationStatus !== 'Merged' &&
        (!s.coordinatorPresidentContacted || s.coordinatorInterestedInDemo === 'Pending')
    )
    .map((s) => ({
      buildingName: s.buildingName,
      locality: s.locality,
      flats: s.estimatedFlats,
      verificationStatus: s.verificationStatus,
      callCount: s.coordinatorCallCount || 0,
      scoutName: s.scoutName,
    }));

  const demosTomorrow = state.demos
    .filter(
      (d) =>
        d.scheduledAt.slice(0, 10) === tomorrowStr &&
        d.status !== 'Cancelled' &&
        d.status !== 'Skipped'
    )
    .map((d) => {
      const b = state.buildings.find((x) => x.id === d.buildingId);
      const exec = state.teamMembers.find((m) => m.id === d.runById);
      return {
        buildingName: b?.name || d.buildingId,
        locality: b?.locality || '',
        time: d.scheduledAt.slice(11, 16),
        demoType: d.demoType || 'Physical',
        executive: exec?.name || 'Unassigned',
        confirmationStatus: d.confirmationStatus || 'Confirmed',
      };
    });

  const missedDemos = state.demos
    .filter(
      (d) =>
        d.status === 'No-show' ||
        d.outcomeLabel === 'Customer unavailable' ||
        d.outcomeLabel === 'No-show' ||
        (d.status === 'Scheduled' && d.scheduledAt.slice(0, 10) < PROTOTYPE_TODAY)
    )
    .map((d) => {
      const b = state.buildings.find((x) => x.id === d.buildingId);
      const exec = state.teamMembers.find((m) => m.id === d.runById);
      return {
        buildingName: b?.name || d.buildingId,
        scheduledAt: d.scheduledAt,
        status: d.outcomeLabel || d.status,
        executive: exec?.name || 'Unassigned',
      };
    });

  const next3Days = [
    PROTOTYPE_TODAY,
    addDaysToKolkataDate(PROTOTYPE_TODAY, 1),
    addDaysToKolkataDate(PROTOTYPE_TODAY, 2),
  ];

  const salesExecSlotCapacity = state.teamMembers
    .filter((m) => m.active && memberHasOperationalRole(m, 'Sales Executive'))
    .map((exec) => {
      let availableSlotsNext3Days = 0;
      for (const dayStr of next3Days) {
        for (const slot of DEMO_STANDARD_SLOTS) {
          if (
            checkExecutiveSlotAvailability({
              executive: exec,
              dateStr: dayStr,
              timeSlot: slot,
              demos: state.demos,
            }).available
          ) {
            availableSlotsNext3Days += 1;
          }
        }
      }
      return {
        executiveName: exec.name,
        availableSlotsNext3Days,
        completedDemos: state.demos.filter(
          (d) => d.runById === exec.id && d.status === 'Completed'
        ).length,
      };
    });

  const demosByLocalityMap = new Map<string, number>();
  state.demos.forEach((d) => {
    if (d.status === 'Cancelled') return;
    const b = state.buildings.find((x) => x.id === d.buildingId);
    const loc = b?.locality || 'Other';
    demosByLocalityMap.set(loc, (demosByLocalityMap.get(loc) || 0) + 1);
  });

  const completedDemoBuildingIds = new Set(completedDemos.map((d) => d.buildingId));
  const completedDemosOnboarded = Array.from(completedDemoBuildingIds).filter((bid) =>
    verifiedOpps.some((o) => o.buildingId === bid)
  ).length;
  const demoToOnboardedPct =
    completedDemoBuildingIds.size > 0
      ? Math.round((completedDemosOnboarded / completedDemoBuildingIds.size) * 100)
      : 0;

  const selfServiceSessions = state.selfServiceDemoSessions || [];

  return {
    asOfDate: PROTOTYPE_TODAY,
    sprintGoal: {
      targetOnboardedApartments: 100,
      currentOnboardedApartments: verifiedOpps.length,
      targetResidentsForDiscoverUnlock: 2000,
      currentResidentsJoined: totalResidentsJoined,
      weeklyActiveResidents,
    },
    pipeline: {
      totalBuildingsInCrm: state.buildings.length,
      openOpportunities: openOpps.length,
      stageCounts,
      demosScheduled: state.demos.filter((d) => d.status === 'Scheduled').length,
      demosCompleted: completedDemos.length,
      demosConvertedToDecisionOrVerified: demosMovedForward.length,
      recentDemoObjections: completedDemos
        .flatMap((d) => d.objectionsRaised || [])
        .slice(0, 6),
    },
    fieldAndDemoOps: {
      totalScoutSubmissions: scoutSubmissions.length,
      duplicateFlaggedSubmissions: scoutSubmissions.filter(
        (s) => s.verificationStatus === 'Duplicate Flagged'
      ).length,
      scoutsSummary,
      prospectsAwaitingCallsCount: prospectsAwaitingCoordinatorCalls.length,
      prospectsAwaitingCoordinatorCalls: prospectsAwaitingCoordinatorCalls.slice(0, 10),
      demosTomorrowCount: demosTomorrow.length,
      demosTomorrow,
      missedOrNoShowDemosCount: missedDemos.length,
      missedDemos,
      salesExecSlotCapacity,
      demosByLocality: Array.from(demosByLocalityMap.entries())
        .map(([locality, demosCount]) => ({ locality, demosCount }))
        .sort((a, b) => b.demosCount - a.demosCount),
      demoToOnboardedConversionPct: demoToOnboardedPct,
      selfServiceDemoSessionsCount: selfServiceSessions.length,
      selfServiceDemoRequestsCount: selfServiceSessions.filter(
        (s) => s.requestType !== 'None' && s.consentGranted
      ).length,
    },
    urgency: {
      overdueTasksCount: overdueTasks.length,
      slaBreachedLeadsCount: breachedSlaOpps.length,
      pendingHumanApprovalsCount: pendingApprovals.length,
      pendingMarketingAssetReviewsCount: pendingAssets.length,
      highPriorityOverdueLeads: highPriorityOverdue,
    },
    discoveryPool: {
      unscoutedOrAssignedCount: (state.discoveryPool || []).filter(
        (p) => p.status === 'Unscouted' || p.status === 'Assigned'
      ).length,
      tierACount: (state.discoveryPool || []).filter(
        (p) => p.priorityTier === 'A' && (p.status === 'Unscouted' || p.status === 'Assigned')
      ).length,
      futureWatchCount: (state.discoveryPool || []).filter((p) => p.status === 'Future Watch').length,
    },
    localitiesSummary: Array.from(localityMap.entries()).map(([locality, stats]) => ({
      locality,
      ...stats,
    })),
    marketingSummary: {
      approvedAssetsCount: state.marketingAssets.filter((a) => a.status === 'Approved' || a.status === 'Published').length,
      adCampaignsCount: (state.adCampaigns || []).length,
      queuedAdCampaignsCount: (state.adCampaigns || []).filter((c) => c.status === 'Queued for Publish').length,
      calendarEntriesCount: (state.calendarEntries || []).length,
      campaignPackagesCount: (state.campaignPackages || []).length,
      totalMarketingSpendInr: state.expenses.reduce((s, e) => s + e.amountInr, 0),
    },
    adoptionSummary: {
      buildingsTracked: state.adoptionSnapshots.length,
      dormantBuildingsCount: state.adoptionSnapshots.filter((a) => a.isDormant).length,
      lowAdoptionBuildings,
      discoverVendorsCount: (state.discoverVendors || []).length,
      discoverActiveVendorsCount: (state.discoverVendors || []).filter(
        (v) => v.stage === 'Active Listing'
      ).length,
    },
    teamSummary: repStats,
  };
}
