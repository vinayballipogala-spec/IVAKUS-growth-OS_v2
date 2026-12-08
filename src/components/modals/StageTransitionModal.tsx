import React, { useEffect, useMemo, useState } from 'react';
import { X, AlertCircle, Check, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  ActivityType,
  ContactRole,
  DemoAppointment,
  Opportunity,
  OpportunityDisposition,
  OpportunityStage,
  OpportunitySubStage,
} from '../../types/crm';
import {
  ACTIVITY_TYPES_22,
  DEFERRED_REASON_OPTIONS,
  getDefaultSubStageForStage,
  getStageIndex,
  getStageMeta,
  INVALID_REASON_OPTIONS,
  LOST_REASON_OPTIONS,
  PIPELINE_STAGES,
  SUB_STAGES_BY_STAGE,
  UNREACHABLE_REASON_OPTIONS,
  validateStageTransition,
} from '../../services/crmUtils';

interface StageModalProps {
  opportunity: Opportunity | null;
  targetStage: OpportunityStage | null;
  buildingName: string;
  initialSubStage?: OpportunitySubStage;
  onClose: () => void;
}

export const StageTransitionModal: React.FC<StageModalProps> = ({
  opportunity,
  targetStage,
  buildingName,
  initialSubStage,
  onClose,
}) => {
  const { state, currentUser, advanceOpportunityStage } = useCrm();

  const defaultStage: OpportunityStage = useMemo(() => {
    if (targetStage) return targetStage;
    if (!opportunity) return 'COMMITTEE_ENGAGEMENT';
    const currIdx = getStageIndex(opportunity.stage);
    return PIPELINE_STAGES[Math.min(PIPELINE_STAGES.length - 1, currIdx + 1)].key;
  }, [targetStage, opportunity]);

  const [selectedStage, setSelectedStage] = useState<OpportunityStage>(defaultStage);
  const activeStage = targetStage || selectedStage;

  const [selectedSubStage, setSelectedSubStage] = useState<OpportunitySubStage>(
    initialSubStage || getDefaultSubStageForStage(activeStage)
  );
  const [quickNote, setQuickNote] = useState('');
  const [reason, setReason] = useState('');
  const [evidenceType, setEvidenceType] = useState<ActivityType>('Conversation');
  const [confirmTwoWayCommitteeResponse, setConfirmTwoWayCommitteeResponse] = useState(false);
  const [confirmCommitteeWillEvaluate, setConfirmCommitteeWillEvaluate] = useState(false);
  const [skipDemoChecked, setSkipDemoChecked] = useState(false);
  const [skipDemoReason, setSkipDemoReason] = useState('');
  const [isManagerOverride, setIsManagerOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedStage(defaultStage);
    setSelectedSubStage(initialSubStage || getDefaultSubStageForStage(defaultStage));
  }, [defaultStage, initialSubStage]);

  useEffect(() => {
    const subs = SUB_STAGES_BY_STAGE[activeStage];
    if (!subs.some((s) => s.key === selectedSubStage)) {
      setSelectedSubStage(subs[0].key);
    }
  }, [activeStage, selectedSubStage]);

  if (!opportunity) return null;

  const stageMeta = getStageMeta(activeStage);
  const currentIdx = getStageIndex(opportunity.stage);
  const targetIdx = getStageIndex(activeStage);
  const canOverride = currentUser.role === 'Founder' || currentUser.role === 'Technical Lead';

  const onboarding = state.onboardingRecords.find((r) => r.buildingId === opportunity.buildingId);
  const adoption = state.adoptionSnapshots.find((a) => a.buildingId === opportunity.buildingId);

  const hasCompletedDemo = state.demos.some(
    (d) =>
      d.buildingId === opportunity.buildingId &&
      (d.status === 'Completed' || (d.status as string) === 'Held')
  );
  const demoCompletedCp = (opportunity.checkpoints || []).find(
    (c) => c.subStage === 'CE_DEMO_COMPLETED'
  );
  const demoScheduledCp = (opportunity.checkpoints || []).find(
    (c) => c.subStage === 'CE_DEMO_SCHEDULED'
  );
  const demoAlreadySatisfied =
    hasCompletedDemo ||
    demoCompletedCp?.status === 'completed' ||
    (demoCompletedCp?.status === 'skipped' && Boolean(demoCompletedCp.skippedReason)) ||
    (demoScheduledCp?.status === 'skipped' && Boolean(demoScheduledCp.skippedReason));

  const twoWayAlreadyConfirmed =
    Boolean(opportunity.stageFields?.twoWayConversationConfirmed) ||
    opportunity.stageFields?.initialOutreachOutcome === 'Conversation established' ||
    state.activities.some(
      (a) =>
        a.buildingId === opportunity.buildingId &&
        (a.isTwoWayResponse || (a.subStage && a.subStage.startsWith('CE_')))
    );

  const interestCp = (opportunity.checkpoints || []).find(
    (c) => c.subStage === 'CE_FOLLOWUP_INTEREST_CONFIRMATION'
  );
  const evaluateAlreadyConfirmed =
    opportunity.stage !== 'COMMITTEE_ENGAGEMENT' || interestCp?.status === 'completed';

  const defaultSummary =
    activeStage === 'COMMITTEE_ENGAGEMENT'
      ? 'Committee contact replied and conversation started'
      : activeStage === 'DECISION_ONBOARDING'
        ? 'Committee engaged and ready for setup'
        : activeStage === 'VERIFIED_ONBOARDED'
          ? 'Setup checks verified and first resident joined'
          : `Moved to ${stageMeta.shortLabel}`;

  const effectiveSummary = quickNote.trim() || defaultSummary;
  const effectiveReason = reason.trim() || quickNote.trim() || defaultSummary;

  const validation = validateStageTransition({
    opp: opportunity,
    toStage: activeStage,
    buildingContacts: state.buildingContacts,
    activities: state.activities,
    demos: state.demos,
    onboarding,
    adoption,
    evidenceSummary: effectiveSummary,
    confirmTwoWayCommitteeResponse,
    confirmCommitteeWillEvaluate,
    skipDemoReason: skipDemoChecked ? skipDemoReason : undefined,
    isManagerOverride: canOverride && isManagerOverride,
    overrideReason,
  });

  const handleConfirm = () => {
    setError('');
    if (skipDemoChecked && !skipDemoReason.trim()) {
      setError('Please write a short reason for skipping the demo.');
      return;
    }
    if (canOverride && isManagerOverride && !overrideReason.trim()) {
      setError('Please write a short reason for Manager Override.');
      return;
    }
    const res = advanceOpportunityStage({
      opportunityId: opportunity.id,
      toStage: activeStage,
      reason: effectiveReason,
      evidenceSummary: effectiveSummary,
      logEvidenceActivity: true,
      evidenceType,
      targetSubStage: selectedSubStage,
      confirmTwoWayCommitteeResponse,
      confirmCommitteeWillEvaluate,
      skipDemoReason: skipDemoChecked ? skipDemoReason.trim() : undefined,
      isManagerOverride: canOverride && isManagerOverride,
      overrideReason: canOverride && isManagerOverride ? overrideReason.trim() : undefined,
    });
    if (!res.ok) {
      setError(res.error || 'Some required checks are still incomplete.');
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-900/40 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border-t sm:border border-zinc-200 rounded-t-2xl sm:rounded-lg shadow-xl w-full sm:max-w-md max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-9 h-1 rounded-full bg-zinc-300" />
        </div>

        <div className="px-4 sm:px-5 py-3 border-b border-zinc-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-zinc-900 truncate">
              Move to {stageMeta.shortLabel} · {buildingName}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
              {getStageMeta(opportunity.stage).shortLabel} → {stageMeta.shortLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {error && (
            <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Stage 1 -> 2 Gate (Shown ONLY if not yet confirmed) */}
          {currentIdx === 0 && targetIdx >= 1 && !twoWayAlreadyConfirmed && (
            <label className="flex items-start gap-2.5 p-3 rounded-md border border-sky-200 bg-sky-50/60 text-xs text-sky-950 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmTwoWayCommitteeResponse}
                onChange={(e) => setConfirmTwoWayCommitteeResponse(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-sky-300 text-burgundy-700"
              />
              <span>
                <strong>Yes, committee replied or spoke with us</strong> (not just a missed call or
                watchman drop-off)
              </span>
            </label>
          )}

          {/* Stage 2 -> 3 Gates (Shown ONLY if still needed) */}
          {targetIdx >= 2 && (!evaluateAlreadyConfirmed || !demoAlreadySatisfied) && (
            <div className="space-y-2.5">
              {!evaluateAlreadyConfirmed && (
                <label className="flex items-start gap-2.5 p-3 rounded-md border border-violet-200 bg-violet-50/60 text-xs text-violet-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmCommitteeWillEvaluate}
                    onChange={(e) => setConfirmCommitteeWillEvaluate(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-violet-300 text-burgundy-700"
                  />
                  <span>
                    <strong>Yes, committee wants to try Ivakus</strong> or start setup
                  </span>
                </label>
              )}

              {!demoAlreadySatisfied && (
                <div className="p-3 rounded-md border border-amber-200 bg-amber-50/60 space-y-2">
                  <label className="flex items-start gap-2.5 text-xs text-amber-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skipDemoChecked}
                      onChange={(e) => setSkipDemoChecked(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-amber-300 text-burgundy-700"
                    />
                    <span>
                      <strong>Skip Demo</strong> (committee is ready without a demo)
                    </span>
                  </label>
                  {skipDemoChecked && (
                    <input
                      type="text"
                      value={skipDemoReason}
                      onChange={(e) => setSkipDemoReason(e.target.value)}
                      placeholder="Short reason (e.g. Already saw app at nearby flat)"
                      className="w-full h-9 px-2.5 text-xs border border-amber-300 rounded bg-white focus:outline-none focus:border-burgundy-700"
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* Gate status summary */}
          {activeStage !== opportunity.stage && (
            <div
              className={`p-3 rounded-md border text-xs space-y-1 ${
                validation.allowed
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50/80 border-rose-200 text-rose-900'
              }`}
            >
              <div className="font-semibold flex items-center gap-1.5">
                {validation.allowed ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      {isManagerOverride
                        ? 'Manager Override Ready'
                        : `Ready to move to ${stageMeta.shortLabel}`}
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0" />
                    <span>Still needed ({validation.blockers.length})</span>
                  </>
                )}
              </div>
              {!validation.allowed && (
                <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                  {validation.blockers.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Manager Override (only if blockers remain and user can override) */}
          {activeStage !== opportunity.stage && canOverride && (!validation.allowed || isManagerOverride) && (
            <div className="p-2.5 rounded-md border border-amber-200 bg-amber-50/70 space-y-2">
              <label className="flex items-start gap-2 text-xs text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isManagerOverride}
                  onChange={(e) => setIsManagerOverride(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-amber-300 text-burgundy-700"
                />
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                  <span>
                    <strong>Manager Override</strong> ({currentUser.role})
                  </span>
                </span>
              </label>
              {isManagerOverride && (
                <input
                  type="text"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Why override?"
                  className="w-full h-9 px-2.5 text-xs border border-amber-300 rounded bg-white"
                />
              )}
            </div>
          )}

          {/* Single Optional Quick Note */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Quick Note (optional)
            </label>
            <input
              type="text"
              value={quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              placeholder={`e.g. ${defaultSummary}`}
              className="w-full h-10 px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
            />
          </div>

          {/* Collapsible Advanced Options */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-[11px] font-medium text-zinc-500 hover:text-zinc-800 underline"
            >
              {showAdvanced ? 'Hide extra options' : 'Change step or activity type (optional)'}
            </button>

            {showAdvanced && (
              <div className="mt-2.5 p-3 rounded-md border border-zinc-200 bg-zinc-50/70 space-y-2.5">
                {!targetStage && (
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                      Move to Stage
                    </label>
                    <select
                      value={selectedStage}
                      onChange={(e) => setSelectedStage(e.target.value as OpportunityStage)}
                      className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                    >
                      {PIPELINE_STAGES.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                      Starting Step
                    </label>
                    <select
                      value={selectedSubStage}
                      onChange={(e) => setSelectedSubStage(e.target.value as OpportunitySubStage)}
                      className="w-full h-9 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                    >
                      {SUB_STAGES_BY_STAGE[activeStage].map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.order}. {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                      Activity Type
                    </label>
                    <select
                      value={evidenceType}
                      onChange={(e) => setEvidenceType(e.target.value as ActivityType)}
                      className="w-full h-9 px-2 text-xs border border-zinc-200 rounded-md bg-white"
                    >
                      {ACTIVITY_TYPES_22.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                    Custom Reason
                  </label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Optional detailed reason..."
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] sm:min-h-[36px] px-4 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 sm:flex-none min-h-[42px] sm:min-h-[36px] px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center justify-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Move to {stageMeta.shortLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface DispositionModalProps {
  opportunity: Opportunity | null;
  buildingName: string;
  initialDisposition?: OpportunityDisposition;
  onClose: () => void;
}

export const DispositionModal: React.FC<DispositionModalProps> = ({
  opportunity,
  buildingName,
  initialDisposition = 'DEFERRED',
  onClose,
}) => {
  const { setOpportunityDisposition } = useCrm();
  const [disposition, setDisposition] = useState<OpportunityDisposition>(initialDisposition);
  const [reason, setReason] = useState(
    initialDisposition === 'LOST'
      ? LOST_REASON_OPTIONS[0]
      : initialDisposition === 'UNREACHABLE'
        ? UNREACHABLE_REASON_OPTIONS[0]
        : initialDisposition === 'INVALID'
          ? INVALID_REASON_OPTIONS[0]
          : DEFERRED_REASON_OPTIONS[0]
  );
  const [customReason, setCustomReason] = useState('');
  const [notes, setNotes] = useState('');
  const [attemptCount, setAttemptCount] = useState<string>(
    String(opportunity?.unreachableAttemptCount ?? 3)
  );
  const [revisitDate, setRevisitDate] = useState('2027-01-20');
  const [error, setError] = useState('');

  if (!opportunity) return null;

  const reasonOptions =
    disposition === 'LOST'
      ? LOST_REASON_OPTIONS
      : disposition === 'UNREACHABLE'
        ? UNREACHABLE_REASON_OPTIONS
        : disposition === 'INVALID'
          ? INVALID_REASON_OPTIONS
          : DEFERRED_REASON_OPTIONS;

  const hasPresetOptions =
    disposition === 'LOST' ||
    disposition === 'DEFERRED' ||
    disposition === 'UNREACHABLE' ||
    disposition === 'INVALID';

  const handleSave = () => {
    setError('');
    const finalReason = hasPresetOptions
      ? reason === 'Other'
        ? customReason.trim()
        : reason
      : customReason.trim();
    if (!finalReason) {
      setError('A clear reason is required.');
      return;
    }
    if (!notes.trim()) {
      setError('Detailed notes are required before recording this disposition.');
      return;
    }
    if (disposition === 'DEFERRED' && !revisitDate) {
      setError('Revisit date is required when deferring an opportunity.');
      return;
    }
    const parsedAttempts = Number(attemptCount);
    if (disposition === 'UNREACHABLE' && (!parsedAttempts || parsedAttempts < 1)) {
      setError('Attempt count (minimum 1) is required for Unreachable leads.');
      return;
    }
    setOpportunityDisposition({
      opportunityId: opportunity.id,
      disposition,
      reason: hasPresetOptions ? reason : finalReason,
      otherText: hasPresetOptions && reason === 'Other' ? customReason.trim() : undefined,
      notes: notes.trim(),
      revisitDate: disposition === 'DEFERRED' ? revisitDate : undefined,
      attemptCount: disposition === 'UNREACHABLE' ? parsedAttempts : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
      <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">
              Update Disposition · {buildingName}
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Separate from pipeline stages · preserves horizontal &amp; sub-stage history
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {error && (
            <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Lead Disposition (Separate from Pipeline Stages)
            </label>
            <select
              value={disposition}
              onChange={(e) => {
                const val = e.target.value as OpportunityDisposition;
                setDisposition(val);
                setCustomReason('');
                if (val === 'LOST') setReason(LOST_REASON_OPTIONS[0]);
                if (val === 'DEFERRED') setReason(DEFERRED_REASON_OPTIONS[0]);
                if (val === 'UNREACHABLE') setReason(UNREACHABLE_REASON_OPTIONS[0]);
                if (val === 'INVALID') setReason(INVALID_REASON_OPTIONS[0]);
                if (val === 'OUT_OF_SEGMENT') {
                  setCustomReason('Outside 10–100 flat segment (<10 or >100 flats)');
                }
              }}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
            >
              <option value="DEFERRED">Deferred (Timing / Revisit later)</option>
              <option value="LOST">Lost (Declined or Competitor)</option>
              <option value="UNREACHABLE">Unreachable (No reply / Attempts exhausted)</option>
              <option value="INVALID">Invalid (Duplicate / Wrong / Non-existent)</option>
              <option value="OUT_OF_SEGMENT">Out of Segment (&lt;10 or &gt;100 flats)</option>
            </select>
          </div>

          {disposition === 'DEFERRED' && (
            <div className="p-2.5 rounded bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900">
              Deferring pauses the active SLA clock and snapshots exact stage &amp; sub-stage. On the
              revisit date, the system automatically restores that exact position and creates a
              mandatory follow-up task.
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Reason *
            </label>
            {hasPresetOptions ? (
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
              >
                {reasonOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Reason (e.g. 8 flats — <10 flat threshold)..."
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            )}
          </div>

          {reason === 'Other' && hasPresetOptions && (
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Specify Other Reason *
              </label>
              <input
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Enter specific reason..."
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            </div>
          )}

          {disposition === 'DEFERRED' && (
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Revisit Date *
              </label>
              <input
                type="date"
                value={revisitDate}
                onChange={(e) => setRevisitDate(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md"
              />
            </div>
          )}

          {disposition === 'UNREACHABLE' && (
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Attempt Count *
              </label>
              <input
                type="number"
                min={1}
                value={attemptCount}
                onChange={(e) => setAttemptCount(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Disposition Notes *
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record context, who was spoken to, and next trigger..."
              className="w-full p-2.5 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
            />
          </div>
        </div>

        <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-8 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium"
          >
            Update Disposition
          </button>
        </div>
      </div>
    </div>
  );
};

interface ScheduleDemoModalProps {
  buildingId: string;
  opportunityId: string;
  buildingName: string;
  defaultLocation: string;
  onClose: () => void;
}

export const ScheduleDemoModal: React.FC<ScheduleDemoModalProps> = ({
  buildingId,
  opportunityId,
  buildingName,
  defaultLocation,
  onClose,
}) => {
  const { state, currentUser, scheduleDemo } = useCrm();
  const [date, setDate] = useState('2026-12-06');
  const [time, setTime] = useState('10:30');
  const [location, setLocation] = useState(`${buildingName} Lobby / Committee Room` || defaultLocation);
  const [runById, setRunById] = useState(currentUser.id);
  const [attendees, setAttendees] = useState<ContactRole[]>(['Secretary', 'President']);

  const toggleRole = (role: ContactRole) => {
    setAttendees((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleSubmit = () => {
    scheduleDemo({
      buildingId,
      opportunityId,
      scheduledAt: `${date}T${time}:00`,
      location,
      attendeeRoles: attendees,
      runById,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
      <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-900">
            Schedule Demo · {buildingName}
          </h3>
          <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-700">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Run By</label>
            <select
              value={runById}
              onChange={(e) => setRunById(e.target.value)}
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
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">
              Expected Committee Attendees
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(['President', 'Secretary', 'Treasurer', 'Committee member', 'Building manager'] as ContactRole[]).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleRole(r)}
                    className={`px-2 py-1 rounded text-xs border ${
                      attendees.includes(r)
                        ? 'bg-burgundy-50 border-burgundy-300 text-burgundy-800 font-medium'
                        : 'border-zinc-200 text-zinc-600'
                    }`}
                  >
                    {r}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
        <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="h-8 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium"
          >
            Schedule Demo
          </button>
        </div>
      </div>
    </div>
  );
};

interface RecordDemoOutcomeModalProps {
  demo: DemoAppointment | null;
  buildingName: string;
  onClose: () => void;
}

export const RecordDemoOutcomeModal: React.FC<RecordDemoOutcomeModalProps> = ({
  demo,
  buildingName,
  onClose,
}) => {
  const { recordDemoOutcome } = useCrm();
  const [status, setStatus] = useState<DemoAppointment['status']>('Completed');
  const [featuresShown, setFeaturesShown] = useState<string[]>(['Money Ledger', 'Notices']);
  const [objectionsText, setObjectionsText] = useState('');
  const [decisionTimeline, setDecisionTimeline] = useState('Sunday committee meeting');
  const [nextStep, setNextStep] = useState('Confirm champion & start setup');

  if (!demo) return null;

  const toggleFeature = (feat: string) => {
    setFeaturesShown((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat]
    );
  };

  const handleSave = () => {
    recordDemoOutcome(demo.id, {
      status,
      attendeeRoles: demo.attendeeRoles,
      featuresShown,
      objectionsRaised: objectionsText.trim()
        ? objectionsText.split(',').map((s) => s.trim())
        : [],
      decisionTimeline,
      nextStep,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
      <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-900">
            Record Demo Outcome · {buildingName}
          </h3>
          <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-700">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Outcome Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as DemoAppointment['status'])}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              <option value="Completed">Completed</option>
              <option value="Rescheduled">Rescheduled</option>
              <option value="No-show">No-show</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Skipped">Skipped</option>
            </select>
            {(status === 'No-show' || status === 'Rescheduled') && (
              <p className="text-[11px] text-amber-800 mt-1">
                Automated rule: next-working-day follow-up task will be created; building stays in
                Committee Engagement.
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">
              Features Shown
            </label>
            <div className="flex flex-wrap gap-1.5">
              {['Money Ledger', 'Notices', 'Resident Chat', 'Document Vault', 'WhatsApp Fallback'].map(
                (f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => toggleFeature(f)}
                    className={`px-2 py-1 rounded text-xs border ${
                      featuresShown.includes(f)
                        ? 'bg-burgundy-50 border-burgundy-300 text-burgundy-800 font-medium'
                        : 'border-zinc-200 text-zinc-600'
                    }`}
                  >
                    {f}
                  </button>
                )
              )}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Objections Raised (comma-separated)
            </label>
            <input
              type="text"
              value={objectionsText}
              onChange={(e) => setObjectionsText(e.target.value)}
              placeholder="e.g. Elderly residents need Telugu guide"
              className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Decision Timeline
            </label>
            <input
              type="text"
              value={decisionTimeline}
              onChange={(e) => setDecisionTimeline(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Next Step</label>
            <input
              type="text"
              value={nextStep}
              onChange={(e) => setNextStep(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
            />
          </div>
        </div>
        <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-8 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium"
          >
            Save Outcome
          </button>
        </div>
      </div>
    </div>
  );
};
