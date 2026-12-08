import React, { useMemo } from 'react';
import { Download, AlertCircle } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  formatInr,
  getPrimaryOpportunity,
  getStageIndex,
  LEAD_SOURCES,
  PIPELINE_STAGES,
  TIRUPATI_LOCALITIES,
} from '../../services/crmUtils';

export const ReportsView: React.FC = () => {
  const { state, pushToast } = useCrm();

  const canonicalRecords = useMemo(() => {
    return state.buildings
      .map((b) => ({
        building: b,
        opp: getPrimaryOpportunity(state.opportunities, b.id),
      }))
      .filter(
        ({ opp }) => !opp || (opp.disposition !== 'MERGED' && opp.disposition !== 'INVALID')
      );
  }, [state.buildings, state.opportunities]);

  const onboardedRecords = canonicalRecords.filter(
    ({ opp }) => opp?.stage === 'VERIFIED_ONBOARDED'
  );
  const verifiedCount = onboardedRecords.length;
  const overallConvPct =
    canonicalRecords.length > 0
      ? Math.round((verifiedCount / canonicalRecords.length) * 100)
      : null;

  const acquiredUsersCount = useMemo(() => {
    return onboardedRecords.reduce((sum, { building }) => {
      const snap = state.adoptionSnapshots.find((s) => s.buildingId === building.id);
      return sum + (snap?.residentsJoined ?? 0);
    }, 0);
  }, [onboardedRecords, state.adoptionSnapshots]);

  const totalSpend = useMemo(
    () => (state.expenses || []).reduce((s, e) => s + (e.amountInr || 0), 0),
    [state.expenses]
  );
  const costPerBuilding = verifiedCount > 0 ? totalSpend / verifiedCount : null;
  const costPerUser = acquiredUsersCount > 0 ? totalSpend / acquiredUsersCount : null;

  // Stage-to-Stage conversion analysis
  const stageAnalysis = useMemo(() => {
    return PIPELINE_STAGES.map((stage, idx) => {
      const reached = canonicalRecords.filter(
        ({ opp }) => opp && getStageIndex(opp.stage) >= idx
      ).length;
      const prevReached =
        idx === 0
          ? reached
          : canonicalRecords.filter(
              ({ opp }) => opp && getStageIndex(opp.stage) >= idx - 1
            ).length;
      const stepConv =
        idx === 0
          ? null
          : prevReached > 0
            ? Math.round((reached / prevReached) * 100)
            : null;
      const currentlyInStage = canonicalRecords.filter(
        ({ opp }) => opp && opp.stage === stage.key && opp.disposition === 'OPEN'
      ).length;

      return {
        stage,
        reached,
        stepConv,
        currentlyInStage,
      };
    });
  }, [canonicalRecords]);

  // Disposition & Loss Reason breakdown
  const dispositionBreakdown = useMemo(() => {
    const counts = {
      OPEN: 0,
      DEFERRED: 0,
      UNREACHABLE: 0,
      LOST: 0,
      OUT_OF_SEGMENT: 0,
    };
    const reasons: Record<string, number> = {};

    for (const { opp } of canonicalRecords) {
      if (!opp) continue;
      if (opp.disposition in counts) {
        counts[opp.disposition as keyof typeof counts] += 1;
      }
      if (
        opp.disposition === 'LOST' ||
        opp.disposition === 'DEFERRED' ||
        opp.disposition === 'UNREACHABLE'
      ) {
        const key = opp.dispositionReason || 'Unspecified';
        reasons[key] = (reasons[key] || 0) + 1;
      }
    }

    return {
      counts,
      reasons: Object.entries(reasons).sort((a, b) => b[1] - a[1]),
    };
  }, [canonicalRecords]);

  // Source performance matrix
  const sourceMatrix = useMemo(() => {
    return LEAD_SOURCES.map((src) => {
      const rows = canonicalRecords.filter(
        ({ building }) => building.prospectSource === src
      );
      const contacted = rows.filter(
        ({ opp }) => opp && getStageIndex(opp.stage) >= 1
      ).length;
      const qualified = rows.filter(
        ({ opp }) => opp && getStageIndex(opp.stage) >= 2
      ).length;
      const verified = rows.filter(
        ({ opp }) => opp?.stage === 'VERIFIED_ONBOARDED'
      ).length;
      return {
        source: src,
        total: rows.length,
        contacted,
        qualified,
        verified,
        winRate: rows.length > 0 ? Math.round((verified / rows.length) * 100) : null,
      };
    }).filter((r) => r.total > 0);
  }, [canonicalRecords]);

  // Locality matrix
  const localityMatrix = useMemo(() => {
    return TIRUPATI_LOCALITIES.map((loc) => {
      const rows = canonicalRecords.filter(({ building }) => building.locality === loc);
      const flats = rows.reduce((acc, r) => acc + r.building.estimatedFlats, 0);
      const open = rows.filter(({ opp }) => opp?.disposition === 'OPEN').length;
      const verified = rows.filter(
        ({ opp }) => opp?.stage === 'VERIFIED_ONBOARDED'
      ).length;
      return { locality: loc, total: rows.length, flats, open, verified };
    }).filter((r) => r.total > 0);
  }, [canonicalRecords]);

  const handleExportCsv = () => {
    const header = 'public_ref,building_name,locality,flats,source,stage,disposition\n';
    const body = canonicalRecords
      .map(({ building, opp }) =>
        [
          building.publicRef,
          `"${building.name}"`,
          building.locality,
          building.estimatedFlats,
          `"${building.prospectSource}"`,
          opp?.stage || '',
          opp?.disposition || '',
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ivakus-tirupati-buildings-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Exported buildings CSV' });
  };

  return (
    <div className="space-y-5">
      {/* Top Ongoing Conversion & Unit Economics Banner */}
      <div className="bg-white border border-zinc-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-zinc-900">
            Tirupati Ongoing Acquisition &amp; ROI Report
          </div>
          <div className="text-xs text-zinc-600 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <span className="font-mono font-semibold text-burgundy-700">
                {verifiedCount}
              </span>{' '}
              onboarded buildings ({overallConvPct !== null ? `${overallConvPct}%` : '—'} of{' '}
              {canonicalRecords.length} canonical leads)
            </span>
            <span className="text-zinc-300">·</span>
            <span>
              <span className="font-mono font-semibold text-zinc-900">
                {acquiredUsersCount}
              </span>{' '}
              acquired users
            </span>
            <span className="text-zinc-300">·</span>
            <span>
              Cost/Building:{' '}
              <span className="font-mono font-semibold text-zinc-900">
                {costPerBuilding !== null ? formatInr(costPerBuilding) : '—'}
              </span>
            </span>
            <span className="text-zinc-300">·</span>
            <span>
              Cost/User:{' '}
              <span className="font-mono font-semibold text-emerald-700">
                {costPerUser !== null ? formatInr(costPerUser) : '—'}
              </span>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Stage Conversion & Bottleneck Diagnosis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200">
            <h3 className="text-sm font-semibold text-zinc-900">
              Stage-to-Stage Conversion Table
            </h3>
            <p className="text-[11px] text-zinc-500">
              Shows &ldquo;—&rdquo; instead of manufactured percentages when denominator is 0
            </p>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
              <tr>
                <th className="py-2 px-4">Stage</th>
                <th className="py-2 px-3 text-right">Reached</th>
                <th className="py-2 px-3 text-right">Step Conv.</th>
                <th className="py-2 px-4 text-right">Open Here</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {stageAnalysis.map((row) => (
                <tr key={row.stage.key}>
                  <td className="py-2.5 px-4 font-medium text-zinc-900">
                    {row.stage.label}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {row.reached}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-600">
                    {row.stepConv !== null ? `${row.stepConv}%` : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-zinc-700">
                    {row.currentlyInStage}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">
              Disposition &amp; Bottleneck Reasons
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Why buildings pause, defer, or drop out of the acquisition pipeline
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
            <div className="p-2.5 rounded border border-zinc-200">
              <div className="text-[11px] text-zinc-500">Open</div>
              <div className="text-base font-semibold font-mono mt-0.5">
                {dispositionBreakdown.counts.OPEN}
              </div>
            </div>
            <div className="p-2.5 rounded border border-zinc-200">
              <div className="text-[11px] text-zinc-500">Deferred</div>
              <div className="text-base font-semibold font-mono text-amber-700 mt-0.5">
                {dispositionBreakdown.counts.DEFERRED}
              </div>
            </div>
            <div className="p-2.5 rounded border border-zinc-200">
              <div className="text-[11px] text-zinc-500">Unreachable</div>
              <div className="text-base font-semibold font-mono text-orange-700 mt-0.5">
                {dispositionBreakdown.counts.UNREACHABLE}
              </div>
            </div>
            <div className="p-2.5 rounded border border-zinc-200">
              <div className="text-[11px] text-zinc-500">Lost</div>
              <div className="text-base font-semibold font-mono text-rose-700 mt-0.5">
                {dispositionBreakdown.counts.LOST}
              </div>
            </div>
            <div className="p-2.5 rounded border border-zinc-200">
              <div className="text-[11px] text-zinc-500">Out of Seg.</div>
              <div className="text-base font-semibold font-mono text-zinc-600 mt-0.5">
                {dispositionBreakdown.counts.OUT_OF_SEGMENT}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-100">
            <div className="text-xs font-medium text-zinc-700">
              Logged Deferred / Lost Reasons
            </div>
            {dispositionBreakdown.reasons.length === 0 ? (
              <div className="text-xs text-zinc-400">No closed/deferred reasons yet.</div>
            ) : (
              dispositionBreakdown.reasons.map(([reason, count]) => (
                <div
                  key={reason}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <span className="text-zinc-700 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>{reason}</span>
                  </span>
                  <span className="font-mono font-medium text-zinc-900">{count}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Source & Locality Breakdown Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200">
            <h3 className="text-sm font-semibold text-zinc-900">
              Source Channel Performance
            </h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
              <tr>
                <th className="py-2 px-4">Lead Source</th>
                <th className="py-2 px-3 text-right">Prospects</th>
                <th className="py-2 px-3 text-right">Engaged+</th>
                <th className="py-2 px-3 text-right">Decision+</th>
                <th className="py-2 px-3 text-right">Onboarded</th>
                <th className="py-2 px-4 text-right">Win %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {sourceMatrix.map((row) => (
                <tr key={row.source}>
                  <td className="py-2.5 px-4 font-medium text-zinc-900">{row.source}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{row.total}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{row.contacted}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{row.qualified}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-emerald-700 font-medium">
                    {row.verified}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-zinc-600">
                    {row.winRate !== null ? `${row.winRate}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200">
            <h3 className="text-sm font-semibold text-zinc-900">
              Locality Density &amp; Flats Potential
            </h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
              <tr>
                <th className="py-2 px-4">Locality</th>
                <th className="py-2 px-3 text-right">Buildings</th>
                <th className="py-2 px-3 text-right">Total Flats</th>
                <th className="py-2 px-3 text-right">Open</th>
                <th className="py-2 px-4 text-right">Onboarded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {localityMatrix.map((row) => (
                <tr key={row.locality}>
                  <td className="py-2.5 px-4 font-medium text-zinc-900">
                    {row.locality}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">{row.total}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{row.flats}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{row.open}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-emerald-700 font-medium">
                    {row.verified}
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
