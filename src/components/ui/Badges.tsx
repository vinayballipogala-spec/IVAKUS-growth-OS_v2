import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import {
  ConsentStatus,
  OpportunityDisposition,
  OpportunityStage,
  OpportunitySubStage,
  QualificationTemperature,
  SlaEvaluation,
  SlaState,
} from '../../types/crm';
import { getStageMeta, getSubStageMeta } from '../../services/crmUtils';
import { useCrm } from '../../context/CrmContext';

export const StageBadge: React.FC<{ stage: OpportunityStage; compact?: boolean }> = ({
  stage,
  compact = false,
}) => {
  const meta = getStageMeta(stage);
  const styles: Record<OpportunityStage, string> = {
    PROSPECTING: 'bg-zinc-100 text-zinc-700 border-zinc-200',
    COMMITTEE_ENGAGEMENT: 'bg-sky-50 text-sky-800 border-sky-200',
    DECISION_ONBOARDING: 'bg-violet-50 text-violet-800 border-violet-200',
    VERIFIED_ONBOARDED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border whitespace-nowrap shrink-0 ${styles[stage]}`}
    >
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
};

export const SubStageBadge: React.FC<{
  subStage: OpportunitySubStage;
  compact?: boolean;
}> = ({ subStage, compact = false }) => {
  const meta = getSubStageMeta(subStage);
  const styles: Record<OpportunityStage, string> = {
    PROSPECTING: 'bg-zinc-50 text-zinc-700 border-zinc-200',
    COMMITTEE_ENGAGEMENT: 'bg-sky-50/70 text-sky-900 border-sky-200/80',
    DECISION_ONBOARDING: 'bg-violet-50/70 text-violet-900 border-violet-200/80',
    VERIFIED_ONBOARDED: 'bg-emerald-50/70 text-emerald-900 border-emerald-200/80',
  };

  return (
    <span
      title={`${getStageMeta(meta.stage).label} · ${meta.order}. ${meta.label}`}
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border whitespace-nowrap shrink-0 ${styles[meta.stage]}`}
    >
      {compact ? meta.label : `${meta.order}. ${meta.label}`}
    </span>
  );
};

export const TemperatureBadge: React.FC<{
  temperature?: QualificationTemperature;
  displayLabel?: QualificationTemperature | 'Incomplete Qualification';
  score?: number;
  completenessPct?: number;
}> = ({ temperature, displayLabel, score, completenessPct }) => {
  if (displayLabel === 'Incomplete Qualification') {
    return (
      <span
        title={
          score !== undefined
            ? `Provisional score: ${score}/100 (${completenessPct ?? 0}% complete)`
            : 'Insufficient qualification data'
        }
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border whitespace-nowrap shrink-0 bg-zinc-100 text-zinc-600 border-zinc-200"
      >
        <span>Incomplete Qualification</span>
        {score !== undefined && (
          <span className="font-mono text-zinc-500">({score})</span>
        )}
      </span>
    );
  }
  const resolvedTemp = displayLabel ?? temperature;
  if (!resolvedTemp) return null;
  const styles: Record<QualificationTemperature, string> = {
    Hot: 'bg-rose-50 text-rose-800 border-rose-200',
    Warm: 'bg-amber-50 text-amber-800 border-amber-200',
    Cold: 'bg-sky-50 text-sky-800 border-sky-200',
  };

  return (
    <span
      title={
        score !== undefined
          ? `Lead score: ${score}/100${completenessPct !== undefined ? ` (${completenessPct}% complete)` : ''}`
          : undefined
      }
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border whitespace-nowrap shrink-0 ${styles[resolvedTemp]}`}
    >
      <span>{resolvedTemp}</span>
      {score !== undefined && <span className="font-mono font-medium">{score}/100</span>}
    </span>
  );
};

export const SlaBadge: React.FC<{ sla: SlaEvaluation; compact?: boolean }> = ({
  sla,
  compact = false,
}) => {
  const styles: Record<SlaState, string> = {
    'On Track': 'bg-emerald-50 text-emerald-800 border-emerald-200',
    'Target Exceeded': 'bg-amber-50 text-amber-800 border-amber-200',
    'SLA Breached': 'bg-rose-50 text-rose-800 border-rose-200',
    'Paused (Deferred)': 'bg-amber-50/70 text-amber-900 border-amber-200',
    Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Closed: 'bg-zinc-100 text-zinc-600 border-zinc-200',
  };

  let label: string = sla.state;
  if (!compact) {
    if (sla.state === 'On Track' && sla.targetDays > 0) {
      label = `On Track (${sla.stageDaysElapsed}d/${sla.targetDays}d)`;
    } else if (sla.state === 'Target Exceeded') {
      label = `Target Exceeded (${sla.stageDaysElapsed}d/${sla.maxDays}d)`;
    } else if (sla.state === 'SLA Breached') {
      label = `SLA Breached (${sla.stageDaysElapsed}d>${sla.maxDays}d)`;
    }
  }

  return (
    <span
      title={`Active cycle: ${sla.activeCycleDaysElapsed}d / 21d target · Stage: ${sla.stageDaysElapsed}d (target ${sla.targetDays}d, max ${sla.maxDays}d)`}
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border whitespace-nowrap shrink-0 ${styles[sla.state]}`}
    >
      {label}
    </span>
  );
};

export const DispositionBadge: React.FC<{ disposition: OpportunityDisposition }> = ({
  disposition,
}) => {
  if (disposition === 'OPEN') {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-white text-zinc-700 border border-zinc-200 whitespace-nowrap shrink-0">
        Open
      </span>
    );
  }
  const styles: Record<Exclude<OpportunityDisposition, 'OPEN'>, string> = {
    DEFERRED: 'bg-amber-50 text-amber-800 border-amber-200',
    LOST: 'bg-rose-50 text-rose-800 border-rose-200',
    UNREACHABLE: 'bg-orange-50 text-orange-800 border-orange-200',
    OUT_OF_SEGMENT: 'bg-zinc-100 text-zinc-600 border-zinc-200',
    MERGED: 'bg-zinc-100 text-zinc-600 border-zinc-200',
    INVALID: 'bg-zinc-100 text-zinc-500 border-zinc-200',
  };
  const labels: Record<Exclude<OpportunityDisposition, 'OPEN'>, string> = {
    DEFERRED: 'Deferred',
    LOST: 'Lost',
    UNREACHABLE: 'Unreachable',
    OUT_OF_SEGMENT: 'Out of Segment',
    MERGED: 'Merged',
    INVALID: 'Invalid',
  };

  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium border whitespace-nowrap shrink-0 ${styles[disposition]}`}
    >
      {labels[disposition]}
    </span>
  );
};

export const ConsentBadge: React.FC<{ status: ConsentStatus }> = ({ status }) => {
  const styles: Record<ConsentStatus, string> = {
    Granted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Pending: 'bg-amber-50 text-amber-800 border-amber-200',
    Withdrawn: 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium border whitespace-nowrap shrink-0 ${styles[status]}`}
    >
      Consent: {status}
    </span>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useCrm();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-2.5 bg-white border border-zinc-200 shadow-lg rounded-lg px-3.5 py-2.5 text-sm"
        >
          {toast.type === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          )}
          {toast.type === 'error' && (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          {toast.type === 'info' && (
            <Info className="w-4 h-4 text-burgundy-700 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-zinc-900 text-xs">{toast.title}</p>
            {toast.detail && (
              <p className="text-xs text-zinc-500 mt-0.5 truncate">{toast.detail}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="text-zinc-400 hover:text-zinc-700 p-0.5 shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
