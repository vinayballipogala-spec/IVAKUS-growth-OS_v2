import React, { useMemo, useState } from 'react';
import { BarChart3, Filter, Sparkles, TrendingUp } from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import {
  addDaysToKolkataDate,
  getPrimaryOpportunity,
  memberHasOperationalRole,
  PROTOTYPE_TODAY,
  TIRUPATI_LOCALITIES,
} from '../../../services/crmUtils';

export const FieldDemoDashboardTab: React.FC = () => {
  const { state, launchAiManagerWithCommand } = useCrm();

  const [dateRange, setDateRange] = useState<'all' | '7d' | 'today'>('all');
  const [scoutFilter, setScoutFilter] = useState('ALL');
  const [coordFilter, setCoordFilter] = useState('ALL');
  const [execFilter, setExecFilter] = useState('ALL');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [demoTypeFilter, setDemoTypeFilter] = useState<'ALL' | 'Physical' | 'Remote'>('ALL');

  const scouts = useMemo(
    () => state.teamMembers.filter((m) => memberHasOperationalRole(m, 'Scout')),
    [state.teamMembers]
  );
  const coordinators = useMemo(
    () => state.teamMembers.filter((m) => memberHasOperationalRole(m, 'Appointment Coordinator')),
    [state.teamMembers]
  );
  const executives = useMemo(
    () => state.teamMembers.filter((m) => memberHasOperationalRole(m, 'Sales Executive')),
    [state.teamMembers]
  );

  const datePasses = (iso?: string) => {
    if (!iso || dateRange === 'all') return true;
    const day = iso.slice(0, 10);
    if (dateRange === 'today') return day === PROTOTYPE_TODAY;
    return day >= addDaysToKolkataDate(PROTOTYPE_TODAY, -7);
  };

  const filteredSubmissions = useMemo(() => {
    return (state.scoutSubmissions || []).filter((s) => {
      if (!datePasses(s.submittedAt)) return false;
      if (scoutFilter !== 'ALL' && s.scoutId !== scoutFilter) return false;
      if (coordFilter !== 'ALL' && s.coordinatorId !== coordFilter) return false;
      if (localityFilter !== 'ALL' && s.locality !== localityFilter) return false;
      if (sourceFilter !== 'ALL' && sourceFilter !== 'Field Sweep') return false;
      return true;
    });
  }, [state.scoutSubmissions, dateRange, scoutFilter, coordFilter, localityFilter, sourceFilter]);

  const filteredDemos = useMemo(() => {
    return state.demos.filter((d) => {
      if (!datePasses(d.scheduledAt)) return false;
      if (execFilter !== 'ALL' && d.runById !== execFilter) return false;
      if (coordFilter !== 'ALL' && d.coordinatorId && d.coordinatorId !== coordFilter) return false;
      if (demoTypeFilter !== 'ALL' && (d.demoType || 'Physical') !== demoTypeFilter) return false;
      const b = state.buildings.find((x) => x.id === d.buildingId);
      if (localityFilter !== 'ALL' && b?.locality !== localityFilter) return false;
      if (sourceFilter !== 'ALL' && b?.prospectSource !== sourceFilter) return false;
      return true;
    });
  }, [
    state.demos,
    state.buildings,
    dateRange,
    execFilter,
    coordFilter,
    demoTypeFilter,
    localityFilter,
    sourceFilter,
  ]);

  const funnel = useMemo(() => {
    const discovered = filteredSubmissions.length;
    const validProspects = filteredSubmissions.filter(
      (s) => s.verificationStatus !== 'Duplicate Flagged' && s.verificationStatus !== 'Merged'
    ).length;
    const contactsEstablished = filteredSubmissions.filter(
      (s) => s.coordinatorPresidentContacted
    ).length;
    const interested = filteredSubmissions.filter(
      (s) => s.coordinatorInterestedInDemo === 'Interested'
    ).length;
    const demosBooked = filteredDemos.filter((d) => d.status !== 'Cancelled').length;
    const demosCompleted = filteredDemos.filter((d) => d.status === 'Completed').length;

    const matchingBuildings = state.buildings.filter((b) => {
      if (localityFilter !== 'ALL' && b.locality !== localityFilter) return false;
      if (sourceFilter !== 'ALL' && b.prospectSource !== sourceFilter) return false;
      if (execFilter !== 'ALL') {
        const opp = getPrimaryOpportunity(state.opportunities, b.id);
        if ((opp?.ownerId || b.assignedExecutiveId) !== execFilter) return false;
      }
      return true;
    });
    const onboarded = matchingBuildings.filter((b) => {
      const opp = getPrimaryOpportunity(state.opportunities, b.id);
      return opp?.stage === 'VERIFIED_ONBOARDED';
    }).length;

    return [
      { label: '1. Buildings Discovered', count: discovered },
      { label: '2. Valid Prospects', count: validProspects },
      { label: '3. Contacts Established', count: contactsEstablished },
      { label: '4. Interested Prospects', count: interested },
      { label: '5. Demos Booked', count: demosBooked },
      { label: '6. Demos Completed', count: demosCompleted },
      { label: '7. Apartments Onboarded', count: onboarded },
    ];
  }, [filteredSubmissions, filteredDemos, state.buildings, state.opportunities, localityFilter, sourceFilter, execFilter]);

  const maxFunnel = Math.max(1, ...funnel.map((f) => f.count));

  const scoutRows = useMemo(
    () =>
      scouts.map((m) => {
        const mine = filteredSubmissions.filter((s) => s.scoutId === m.id);
        return {
          name: m.name,
          total: mine.length,
          valid: mine.filter((s) => s.verificationStatus !== 'Duplicate Flagged').length,
          qualified: mine.filter((s) => s.qualificationStatus === 'Qualified').length,
          duplicates: mine.filter((s) => s.verificationStatus === 'Duplicate Flagged').length,
          committeePhones: mine.filter((s) => Boolean(s.committeeContactPhone)).length,
        };
      }),
    [scouts, filteredSubmissions]
  );

  const coordinatorMetrics = useMemo(() => {
    const totalCalls = filteredSubmissions.reduce((sum, s) => sum + (s.coordinatorCallCount || 0), 0);
    const awaiting = filteredSubmissions.filter(
      (s) =>
        s.verificationStatus !== 'Merged' &&
        (!s.coordinatorPresidentContacted || s.coordinatorInterestedInDemo === 'Pending')
    ).length;
    const spoken = filteredSubmissions.filter((s) => s.coordinatorPresidentContacted).length;
    const interested = filteredSubmissions.filter(
      (s) => s.coordinatorInterestedInDemo === 'Interested'
    ).length;
    const booked = filteredDemos.filter((d) => d.status !== 'Cancelled').length;
    const bookingRate = spoken > 0 ? Math.round((booked / spoken) * 100) : 0;
    return { totalCalls, awaiting, spoken, interested, booked, bookingRate };
  }, [filteredSubmissions, filteredDemos]);

  const execRows = useMemo(
    () =>
      executives.map((exec) => {
        const mine = filteredDemos.filter((d) => d.runById === exec.id);
        const completed = mine.filter((d) => d.status === 'Completed');
        const missed = mine.filter(
          (d) =>
            d.status === 'No-show' ||
            d.outcomeLabel === 'Customer unavailable' ||
            d.outcomeLabel === 'No-show'
        );
        const converted = completed.filter((d) => {
          const opp = state.opportunities.find((o) => o.id === d.opportunityId);
          return opp && (opp.stage === 'DECISION_ONBOARDING' || opp.stage === 'VERIFIED_ONBOARDED');
        });
        return {
          name: exec.name,
          assigned: mine.length,
          completed: completed.length,
          physical: mine.filter((d) => (d.demoType || 'Physical') === 'Physical').length,
          remote: mine.filter((d) => d.demoType === 'Remote').length,
          missed: missed.length,
          conversionPct:
            completed.length > 0 ? Math.round((converted.length / completed.length) * 100) : 0,
        };
      }),
    [executives, filteredDemos, state.opportunities]
  );

  const selfServiceStats = useMemo(() => {
    const sessions = (state.selfServiceDemoSessions || []).filter((s) => datePasses(s.startedAt));
    const completed = sessions.filter(
      (s) => s.outcome === 'Completed' || s.outcome === 'Converted to CRM Lead'
    ).length;
    const converted = sessions.filter(
      (s) => s.requestType !== 'None' && s.consentGranted
    ).length;
    return {
      totalSessions: sessions.length,
      completed,
      converted,
      sessions,
    };
  }, [state.selfServiceDemoSessions, dateRange]);

  return (
    <div className="space-y-5">
      {/* Header + Filter Controls */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-burgundy-700" />
            <h2 className="text-sm font-semibold text-zinc-900">
              Field &amp; Demo Operations Performance Dashboard
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              launchAiManagerWithCommand(
                'Which localities are generating the most demos and what percentage of completed demos convert into onboarded apartments?'
              )
            }
            className="h-8 px-3 rounded border border-burgundy-200 bg-burgundy-50 hover:bg-burgundy-100/70 text-burgundy-800 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-burgundy-700" />
            <span>Ask AI Manager on Ops Funnel</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as 'all' | '7d' | 'today')}
            className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
          >
            <option value="all">Date: All Time</option>
            <option value="7d">Date: Last 7 Days</option>
            <option value="today">Date: Today</option>
          </select>

          <select
            value={scoutFilter}
            onChange={(e) => setScoutFilter(e.target.value)}
            className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
          >
            <option value="ALL">Scout: All</option>
            {scouts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={coordFilter}
            onChange={(e) => setCoordFilter(e.target.value)}
            className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
          >
            <option value="ALL">Coordinator: All</option>
            {coordinators.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={execFilter}
            onChange={(e) => setExecFilter(e.target.value)}
            className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
          >
            <option value="ALL">Sales Exec: All</option>
            {executives.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

          <select
            value={localityFilter}
            onChange={(e) => setLocalityFilter(e.target.value)}
            className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
          >
            <option value="ALL">Locality: All Tirupati</option>
            {TIRUPATI_LOCALITIES.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
          >
            <option value="ALL">Lead Source: All</option>
            <option value="Field Sweep">Field Sweep</option>
            <option value="Website">Website AI Demo</option>
            <option value="Meta">Meta</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Referral">Referral</option>
          </select>

          <select
            value={demoTypeFilter}
            onChange={(e) => setDemoTypeFilter(e.target.value as 'ALL' | 'Physical' | 'Remote')}
            className="h-8 px-2 text-xs border border-zinc-200 rounded bg-white"
          >
            <option value="ALL">Demo Type: All</option>
            <option value="Physical">Physical Demo</option>
            <option value="Remote">Remote Demo</option>
          </select>
        </div>
      </div>

      {/* 7-Step Funnel Visualization */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-burgundy-700" />
            <h3 className="text-xs font-semibold text-zinc-900">
              End-to-End Field &amp; Demo Conversion Funnel
            </h3>
          </div>
          <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1">
            <Filter className="w-3 h-3" />
            <span>CRM Sample &amp; Live Operational Metrics</span>
          </span>
        </div>

        <div className="space-y-2">
          {funnel.map((step) => {
            const pctWidth = Math.max(4, Math.round((step.count / maxFunnel) * 100));
            return (
              <div key={step.label} className="grid grid-cols-12 items-center gap-3 text-xs">
                <div className="col-span-5 sm:col-span-4 text-zinc-700 font-medium truncate">
                  {step.label}
                </div>
                <div className="col-span-5 sm:col-span-7 h-5 bg-zinc-100 rounded overflow-hidden">
                  <div
                    className="h-full bg-burgundy-700 rounded transition-all"
                    style={{ width: `${pctWidth}%` }}
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 text-right font-mono tabular-nums font-semibold text-zinc-900">
                  {step.count}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Role Scorecards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Scout Performance */}
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200">
            <h3 className="text-xs font-semibold text-zinc-900">Scout Performance</h3>
          </div>
          <div className="divide-y divide-zinc-100">
            {scoutRows.map((row) => (
              <div key={row.name} className="p-3.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-zinc-900">{row.name}</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Valid: {row.valid} · Qualified: {row.qualified} · Flagged: {row.duplicates}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-sm font-semibold text-burgundy-700">{row.total}</div>
                  <div className="text-[10px] text-zinc-500">{row.committeePhones} contacts</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Coordinator Performance */}
        <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-zinc-900">
              Appointment Coordinator Metrics
            </h3>
            <span className="text-[11px] font-mono font-semibold text-emerald-700">
              {coordinatorMetrics.bookingRate}% book rate
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="border border-zinc-200 rounded p-2.5">
              <div className="text-[11px] text-zinc-500">Awaiting Calls</div>
              <div className="text-lg font-semibold font-mono tabular-nums text-amber-700">
                {coordinatorMetrics.awaiting}
              </div>
            </div>
            <div className="border border-zinc-200 rounded p-2.5">
              <div className="text-[11px] text-zinc-500">Calls Logged</div>
              <div className="text-lg font-semibold font-mono tabular-nums text-zinc-900">
                {coordinatorMetrics.totalCalls}
              </div>
            </div>
            <div className="border border-zinc-200 rounded p-2.5">
              <div className="text-[11px] text-zinc-500">Presidents Spoken</div>
              <div className="text-lg font-semibold font-mono tabular-nums text-zinc-900">
                {coordinatorMetrics.spoken}
              </div>
            </div>
            <div className="border border-zinc-200 rounded p-2.5">
              <div className="text-[11px] text-zinc-500">Demos Booked</div>
              <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700">
                {coordinatorMetrics.booked}
              </div>
            </div>
          </div>
        </div>

        {/* Sales Executive Metrics */}
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200">
            <h3 className="text-xs font-semibold text-zinc-900">Sales Executive Performance</h3>
          </div>
          <div className="divide-y divide-zinc-100">
            {execRows.map((row) => (
              <div key={row.name} className="p-3.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-zinc-900">{row.name}</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5 font-mono">
                    Phys {row.physical} · Rem {row.remote} · Missed {row.missed}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-sm font-semibold text-emerald-700">
                    {row.completed}/{row.assigned}
                  </div>
                  <div className="text-[10px] text-zinc-500">{row.conversionPct}% advance</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Self-Service AI Demo Funnel (Explicitly Distinguished Real vs Simulated) */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-zinc-900">
              Self-Service Website AI Demo Analytics
            </h3>
            <p className="text-[11px] text-zinc-500">
              Tracks public sandbox sessions, explored features &amp; consented callback/demo requests
            </p>
          </div>
          <span className="text-[11px] font-medium text-amber-700">
            Includes Simulated Preview Telemetry + Live Sandbox Sessions
          </span>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3 border-b border-zinc-100">
          <div className="border border-zinc-200 rounded p-3">
            <div className="text-[11px] text-zinc-500">Total Interactive Sessions</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-zinc-900 mt-0.5">
              {selfServiceStats.totalSessions}
            </div>
          </div>
          <div className="border border-zinc-200 rounded p-3">
            <div className="text-[11px] text-zinc-500">Completed Walkthroughs</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-zinc-900 mt-0.5">
              {selfServiceStats.completed}
            </div>
          </div>
          <div className="border border-zinc-200 rounded p-3">
            <div className="text-[11px] text-zinc-500">Consented CRM Lead Requests</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
              {selfServiceStats.converted}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-medium">
                <th className="py-2 px-4">Visitor / Building</th>
                <th className="py-2 px-3">Language</th>
                <th className="py-2 px-3">Features Explored</th>
                <th className="py-2 px-3">Request Type</th>
                <th className="py-2 px-3">Data Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {selfServiceStats.sessions.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-zinc-900">
                      {s.visitorName} {s.buildingName ? `· ${s.buildingName}` : ''}
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono">
                      {s.visitorPhone || 'Anonymous'} {s.estimatedFlats ? `· ${s.estimatedFlats} flats` : ''}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-zinc-600">{s.language}</td>
                  <td className="py-2.5 px-3 text-zinc-600">{s.featuresExplored.join(', ')}</td>
                  <td className="py-2.5 px-3 font-medium text-burgundy-700">
                    {s.requestType}
                  </td>
                  <td className="py-2.5 px-3 text-[11px] text-zinc-500">
                    {s.isSimulatedData ? 'Simulated Sandbox' : 'Live Website Lead'}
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
