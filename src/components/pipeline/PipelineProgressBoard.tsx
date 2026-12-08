import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Database,
  Lock,
  Mic,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SkipForward,
  Square,
  UserPlus,
  Wand2,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  Activity,
  Building,
  ContactRole,
  DecisionStatus,
  DemoAppointment,
  InitialOutreachOutcome,
  InterestLevel,
  LeadSource,
  MainProblemIdentified,
  MoneyTrackingMethod,
  Opportunity,
  OpportunityStage,
  OpportunitySubStage,
  SetupPendingReason,
  SubStageCheckpointRecord,
  TirupatiLocality,
  TriStateAnswer,
} from '../../types/crm';
import {
  ALL_SUB_STAGES,
  addDaysToKolkataDate,
  buildDefaultCheckpoints,
  COMMITTEE_ROLES,
  computeQualificationScore,
  CONTACT_ROLES,
  DECISION_STATUS_OPTIONS,
  formatShortDate,
  getStageExitBlockerSummary,
  getStageIndex,
  getStageMeta,
  getStepStatus,
  LEAD_SOURCES,
  MAIN_PROBLEMS_IDENTIFIED,
  mapSubStageToStepId,
  MONEY_TRACKING_METHODS,
  PIPELINE_STAGES,
  PROTOTYPE_TODAY,
  SIMPLIFIED_STEPS_BY_STAGE,
  SimplifiedStepDef,
  SimplifiedStepId,
  TIRUPATI_LOCALITIES,
} from '../../services/crmUtils';
import { TemperatureBadge } from '../ui/Badges';

interface PipelineProgressBoardProps {
  opportunity: Opportunity;
  activities: Activity[];
  demos: DemoAppointment[];
  compact?: boolean;
  onRequestAdvanceStage: (stage: OpportunityStage, subStage?: OpportunitySubStage) => void;
  onScheduleDemo: () => void;
  onRecordDemoOutcome: (demo: DemoAppointment) => void;
  onLogActivityForSubStage: (subStage: OpportunitySubStage) => void;
}


export interface VoiceAutofillFields {
  summaryNote?: string;
  estimatedFlats?: number | null;
  monthlyMaintenance?: number | null;
  watchmanAvailable?: string | null;
  whatsappUsage?: string | null;
  moneyDisputes?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  contactRole?: string | null;
  outreachOutcome?: string | null;
  twoWayConversationConfirmed?: boolean | null;
  currentMoneyTrackingMethod?: string | null;
  mainProblemIdentified?: string | null;
  presidentActivelyManagesFunds?: string | null;
  ivakusIntroduced?: boolean | null;
  demoOffered?: string | null;
  demoStatus?: string | null;
  interestLevel?: string | null;
  decisionStatus?: string | null;
  expectedDecisionDate?: string | null;
  questionsObjections?: string | null;
  objectionResolutionNotes?: string | null;
  nextAction?: string | null;
  nextActionDate?: string | null;
  detectedLabels?: string[];
}

export const PipelineProgressBoard: React.FC<PipelineProgressBoardProps> = ({
  opportunity,
  activities,
  demos,
  onRequestAdvanceStage,
  onScheduleDemo,
  onRecordDemoOutcome,
  onLogActivityForSubStage,
}) => {
  const { state, currentUser, completeSubStageWithFields, updateSubStageCheckpoint } = useCrm();

  const building = state.buildings.find((b) => b.id === opportunity.buildingId);
  const [viewingStage, setViewingStage] = useState<OpportunityStage>(opportunity.stage);
  const [selectedStepId, setSelectedStepId] = useState<SimplifiedStepId>(() =>
    mapSubStageToStepId(opportunity.subStage)
  );
  const [voicePatch, setVoicePatch] = useState<VoiceAutofillFields | null>(null);
  const [voiceVersion, setVoiceVersion] = useState(0);
  const [showBlockers, setShowBlockers] = useState(false);

  useEffect(() => {
    setViewingStage(opportunity.stage);
    setSelectedStepId(mapSubStageToStepId(opportunity.subStage));
  }, [opportunity.id, opportunity.stage, opportunity.subStage]);

  const checkpoints: SubStageCheckpointRecord[] =
    opportunity.checkpoints?.length === ALL_SUB_STAGES.length
      ? opportunity.checkpoints
      : buildDefaultCheckpoints(opportunity.subStage, opportunity.updatedAt, {
          activeDueDate: opportunity.nextActionDate,
        });

  const checkpointMap = new Map<OpportunitySubStage, SubStageCheckpointRecord>(
    checkpoints.map((cp) => [cp.subStage, cp])
  );

  const currentStageIdx = getStageIndex(opportunity.stage);
  const isOpen = opportunity.disposition === 'OPEN';
  const canOverride = currentUser.role === 'Founder' || currentUser.role === 'Technical Lead';

  const buildingContacts = state.buildingContacts.filter(
    (bc) => bc.buildingId === opportunity.buildingId
  );

  const blockerSummary = getStageExitBlockerSummary({
    opp: opportunity,
    buildingContacts,
    activities,
    demos,
    onboarding: state.onboardingRecords.find((r) => r.buildingId === opportunity.buildingId),
    adoption: state.adoptionSnapshots.find((a) => a.buildingId === opportunity.buildingId),
  });

  const visibleSteps = SIMPLIFIED_STEPS_BY_STAGE[viewingStage];
  const viewingStageIdx = getStageIndex(viewingStage);
  const isViewingFutureStage = viewingStageIdx > currentStageIdx;
  const activeStepDef =
    visibleSteps.find((s) => s.id === selectedStepId) || visibleSteps[0];

  const handleApplyVoicePatch = (fields: VoiceAutofillFields) => {
    setVoicePatch(fields);
    setVoiceVersion((v) => v + 1);
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      {/* Compact Voice Note -> Auto-Fill Bar */}
      {isOpen && building && (
        <VoiceAutofillBar
          buildingName={building.name}
          currentStage={opportunity.stage}
          onExtracted={handleApplyVoicePatch}
        />
      )}

      {/* 4 Stages — Zero Horizontal Scroll: Equal 4-Column Grid on Mobile & Desktop */}
      <div className="grid grid-cols-4 border-b border-zinc-200 divide-x divide-zinc-200">
        {PIPELINE_STAGES.map((stage, idx) => {
          const steps = SIMPLIFIED_STEPS_BY_STAGE[stage.key];
          const doneCount = steps.filter((s) => {
            const st = getStepStatus(s, checkpointMap, opportunity);
            return st === 'completed' || st === 'skipped';
          }).length;
          const isCurrent = opportunity.stage === stage.key;
          const isPast = idx < currentStageIdx;
          const isSelected = viewingStage === stage.key;

          return (
            <button
              key={stage.key}
              type="button"
              onClick={() => {
                setViewingStage(stage.key);
                if (stage.key === opportunity.stage) {
                  setSelectedStepId(mapSubStageToStepId(opportunity.subStage));
                } else {
                  setSelectedStepId(steps[0].id);
                }
              }}
              className={`min-h-[44px] px-1.5 sm:px-3 py-2 sm:py-2.5 text-center sm:text-left transition-colors relative ${
                isSelected
                  ? 'bg-burgundy-50/70'
                  : isPast
                    ? 'bg-emerald-50/25 hover:bg-emerald-50/50'
                    : 'bg-white hover:bg-zinc-50'
              }`}
            >
              {isSelected && (
                <div className="absolute inset-x-0 bottom-0 h-0.5 bg-burgundy-700" />
              )}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-1.5">
                <span className="text-[11px] sm:text-xs font-semibold text-zinc-900 truncate">
                  {idx + 1}. {stage.shortLabel}
                </span>
                <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-zinc-500 shrink-0 inline-flex items-center justify-center gap-0.5">
                  {isPast ? (
                    <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-700" />
                  ) : !isCurrent ? (
                    <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-zinc-400" />
                  ) : null}
                  <span>
                    {doneCount}/{steps.length}
                  </span>
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Ready-to-Advance Slim Green Bar (Shown ONLY when stage is ready — never blocks form with incomplete warnings!) */}
      {isOpen && blockerSummary.nextStage && blockerSummary.readyToAdvance && (
        <div className="px-3 sm:px-5 py-2 border-b bg-emerald-50 border-emerald-200 text-emerald-950 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="truncate font-medium">
              Ready for {getStageMeta(blockerSummary.nextStage).shortLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onRequestAdvanceStage(blockerSummary.nextStage!)}
            className="h-8 px-3 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>Move Next</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile Step Switcher — Equal-Width Grid (Zero Horizontal Scrolling!) */}
      <div
        className={`lg:hidden grid gap-1.5 px-2.5 py-2 border-b border-zinc-200 bg-zinc-50/70 ${
          visibleSteps.length === 1
            ? 'grid-cols-1'
            : visibleSteps.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-3'
        }`}
      >
        {visibleSteps.map((step) => {
          const status = getStepStatus(step, checkpointMap, opportunity);
          const isSelected = activeStepDef.id === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setSelectedStepId(step.id)}
              className={`min-h-[40px] px-1.5 py-1.5 rounded-md border text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors min-w-0 ${
                isSelected
                  ? 'bg-burgundy-700 border-burgundy-700 text-white'
                  : status === 'completed'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : status === 'overdue'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-white border-zinc-200 text-zinc-700'
              }`}
            >
              {status === 'completed' ? (
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected ? 'text-white' : 'text-emerald-700'
                  }`}
                />
              ) : status === 'skipped' ? (
                <SkipForward
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected ? 'text-white' : 'text-amber-700'
                  }`}
                />
              ) : status === 'overdue' ? (
                <AlertTriangle
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected ? 'text-white' : 'text-rose-700'
                  }`}
                />
              ) : (
                <Circle
                  className={`w-3 h-3 shrink-0 ${
                    isSelected ? 'text-white/90' : 'text-zinc-400'
                  }`}
                />
              )}
              <span className="truncate">
                {viewingStageIdx + 1}.{step.order} {step.shortTitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2-Column Workspace on Desktop, Immediate Form Above Fold on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Desktop Left Column: Steps List */}
        <div className="hidden lg:block lg:col-span-4 border-r border-zinc-200 bg-zinc-50/40 p-3 space-y-2">
          <div className="px-1.5 pb-1 flex items-center justify-between text-[11px] text-zinc-500">
            <span className="font-semibold text-zinc-800">
              {getStageMeta(viewingStage).label}
            </span>
            <span className="font-mono tabular-nums">{visibleSteps.length} steps</span>
          </div>

          {visibleSteps.map((step) => {
            const status = getStepStatus(step, checkpointMap, opportunity);
            const isSelected = activeStepDef.id === step.id;
            const isCurrentStep = step.subStages.includes(opportunity.subStage);

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setSelectedStepId(step.id)}
                className={`w-full text-left p-3 rounded-md border transition-colors flex items-start gap-2.5 ${
                  isSelected
                    ? 'bg-white border-burgundy-700 ring-1 ring-burgundy-200'
                    : status === 'overdue'
                      ? 'bg-rose-50/80 border-rose-200 hover:border-rose-300'
                      : status === 'completed'
                        ? 'bg-emerald-50/40 border-emerald-200/80 hover:bg-emerald-50/70'
                        : status === 'skipped'
                          ? 'bg-amber-50/50 border-amber-200'
                          : 'bg-white border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : status === 'skipped' ? (
                    <SkipForward className="w-4 h-4 text-amber-700" />
                  ) : status === 'overdue' ? (
                    <AlertTriangle className="w-4 h-4 text-rose-700" />
                  ) : (
                    <Circle
                      className={`w-4 h-4 ${
                        isCurrentStep || isSelected ? 'text-burgundy-700' : 'text-zinc-400'
                      }`}
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-zinc-900 truncate">
                      {viewingStageIdx + 1}.{step.order} {step.shortTitle}
                    </span>
                    {isCurrentStep && isOpen && status !== 'completed' && (
                      <span className="text-[10px] font-semibold text-burgundy-700 shrink-0">
                        Now
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-zinc-700 mt-0.5 truncate">
                    {step.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Column (Full width on Mobile): Active Step Form */}
        <div className="lg:col-span-8 p-3.5 sm:p-5">
          {building ? (
            <SimplifiedStepForm
              key={`${opportunity.id}_${activeStepDef.id}`}
              building={building}
              opportunity={opportunity}
              stepDef={activeStepDef}
              checkpointMap={checkpointMap}
              demos={demos}
              isLocked={isViewingFutureStage || !isOpen}
              isViewingFutureStage={isViewingFutureStage}
              nextStage={blockerSummary.nextStage}
              readyToAdvanceStage={blockerSummary.readyToAdvance}
              voicePatch={voicePatch}
              voiceVersion={voiceVersion}
              onScheduleDemo={onScheduleDemo}
              onRecordDemoOutcome={onRecordDemoOutcome}
              onLogActivityForSubStage={onLogActivityForSubStage}
              onRequestAdvanceStage={onRequestAdvanceStage}
              onSelectNextStep={(nextId) => setSelectedStepId(nextId)}
              onReopenStep={() => {
                activeStepDef.subStages.forEach((s) =>
                  updateSubStageCheckpoint({
                    opportunityId: opportunity.id,
                    subStage: s,
                    status: 'pending',
                  })
                );
              }}
              completeSubStageWithFields={completeSubStageWithFields}
            />
          ) : (
            <div className="text-xs text-zinc-500">Building record unavailable.</div>
          )}
        </div>
      </div>

      {/* Quiet Collapsible Stage-Unlock Helper at Bottom (Never blocks top form view!) */}
      {isOpen && blockerSummary.nextStage && !blockerSummary.readyToAdvance && (
        <div className="border-t border-zinc-200 bg-zinc-50/70 px-3.5 sm:px-5 py-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowBlockers((v) => !v)}
              className="text-[11px] text-zinc-600 hover:text-zinc-900 inline-flex items-center gap-1.5 font-medium"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                {blockerSummary.blockers.length} check
                {blockerSummary.blockers.length === 1 ? '' : 's'} left to move to{' '}
                {getStageMeta(blockerSummary.nextStage).shortLabel}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showBlockers ? 'rotate-180' : ''}`}
              />
            </button>

            {canOverride && (
              <button
                type="button"
                onClick={() => onRequestAdvanceStage(blockerSummary.nextStage!)}
                className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Override</span>
              </button>
            )}
          </div>

          {showBlockers && (
            <ul className="mt-2 space-y-1 text-[11px] text-zinc-600 pl-5 list-disc">
              {blockerSummary.blockers.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

/* ========================================================================== */
/* VOICE NOTE -> GEMINI TRANSCRIBE & AUTO-FILL BAR                            */
/* ========================================================================== */

interface VoiceAutofillBarProps {
  buildingName: string;
  currentStage: OpportunityStage;
  onExtracted: (fields: VoiceAutofillFields) => void;
}

const VoiceAutofillBar: React.FC<VoiceAutofillBarProps> = ({
  buildingName,
  currentStage,
  onExtracted,
}) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [showTextBox, setShowTextBox] = useState(false);
  const [roughNote, setRoughNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [lastResult, setLastResult] = useState<{
    summary: string;
    labels: string[];
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const sendToAutofill = async (payload: {
    audioBase64?: string;
    mimeType?: string;
    transcript?: string;
  }) => {
    setProcessing(true);
    setErrorMsg('');
    try {
      const resp = await fetch('/api/gemini/voice-autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          buildingName,
          currentStage,
          referenceDate: PROTOTYPE_TODAY,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || 'Could not read voice note. Try again.');
        return;
      }
      const fields: VoiceAutofillFields = {
        ...(data.fields || {}),
        summaryNote: data.summaryNote,
        detectedLabels: data.detectedLabels || [],
      };
      onExtracted(fields);
      setLastResult({
        summary: data.summaryNote || data.transcript || 'Answers filled below.',
        labels: Array.isArray(data.detectedLabels) ? data.detectedLabels : [],
      });
      setRoughNote('');
      setShowTextBox(false);
    } catch {
      setErrorMsg('Network issue. Check connection and try again.');
    } finally {
      setProcessing(false);
    }
  };

  const startRecording = async () => {
    setErrorMsg('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setShowTextBox(true);
      setErrorMsg('Mic unavailable here — type 1 quick line below instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 400) {
          setErrorMsg('Too short. Speak for at least 2 seconds.');
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
          void sendToAutofill({
            audioBase64: base64,
            mimeType: recorder.mimeType || 'audio/webm',
          });
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setShowTextBox(true);
      setErrorMsg('Mic blocked — type 1 quick line below to auto-fill.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  return (
    <div className="px-3.5 sm:px-5 py-2 border-b border-zinc-200 bg-zinc-50/40 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {!recording ? (
            <button
              type="button"
              disabled={processing}
              onClick={startRecording}
              className="min-h-[38px] px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{processing ? 'Filling...' : 'Speak Update'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="min-h-[38px] px-3 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Square className="w-3 h-3 fill-current" />
              <span className="font-mono tabular-nums">Stop ({seconds}s)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTextBox((v) => !v)}
            className="min-h-[38px] px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5 text-zinc-500" />
            <span>{showTextBox ? 'Close Note' : 'Type Note'}</span>
          </button>
        </div>

        <span className="hidden md:inline text-[11px] text-zinc-500 truncate">
          English or Telugu — automatically fills matching fields below
        </span>
      </div>

      {showTextBox && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="text"
            value={roughNote}
            onChange={(e) => setRoughNote(e.target.value)}
            placeholder='e.g. "Secretary Suresh 9849011223, 36 flats, notebook, maintenance fights"'
            className="flex-1 h-10 px-3 text-xs border border-zinc-200 rounded-md bg-white"
          />
          <button
            type="button"
            disabled={processing || !roughNote.trim()}
            onClick={() => void sendToAutofill({ transcript: roughNote.trim() })}
            className="h-10 px-3.5 rounded-md bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-medium whitespace-nowrap"
          >
            {processing ? 'Filling...' : 'Auto-Fill'}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded px-2.5 py-1.5 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="text-rose-500 hover:text-rose-800 p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {lastResult && (
        <div className="text-[11px] bg-emerald-50 border border-emerald-200 rounded px-3 py-2 text-emerald-950 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-medium truncate">Filled: {lastResult.summary}</div>
            {lastResult.labels.length > 0 && (
              <div className="text-emerald-800 font-mono text-[10px] truncate">
                {lastResult.labels.join(' · ')}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setLastResult(null)}
            className="text-emerald-700 hover:text-emerald-900 text-[11px] font-medium shrink-0"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
};

/* ========================================================================== */
/* REUSABLE 1-TAP TOUCH CONTROLS (40px+ HIT TARGETS)                          */
/* ========================================================================== */

function TapChoiceGroup<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T | '';
  onChange: (val: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`min-h-[40px] px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
              active
                ? 'bg-burgundy-700 border-burgundy-700 text-white'
                : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

const QuickDateChips: React.FC<{
  value: string;
  onChange: (dateStr: string) => void;
}> = ({ value, onChange }) => {
  const chips = useMemo(() => {
    const today = PROTOTYPE_TODAY;
    return [
      { label: 'Today', date: today },
      { label: 'Tomorrow', date: addDaysToKolkataDate(today, 1) },
      { label: 'In 3 Days', date: addDaysToKolkataDate(today, 3) },
      { label: 'Next Week', date: addDaysToKolkataDate(today, 7) },
    ];
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
      {chips.map((c) => (
        <button
          key={c.label}
          type="button"
          onClick={() => onChange(c.date)}
          className={`min-h-[34px] px-2.5 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap ${
            value === c.date
              ? 'bg-zinc-900 border-zinc-900 text-white'
              : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
};

/* ========================================================================== */
/* SIMPLIFIED FIELD-FRIENDLY STEP FORM                                        */
/* ========================================================================== */

interface SimplifiedStepFormProps {
  building: Building;
  opportunity: Opportunity;
  stepDef: SimplifiedStepDef;
  checkpointMap: Map<OpportunitySubStage, SubStageCheckpointRecord>;
  demos: DemoAppointment[];
  isLocked: boolean;
  isViewingFutureStage: boolean;
  nextStage: OpportunityStage | null;
  readyToAdvanceStage: boolean;
  voicePatch: VoiceAutofillFields | null;
  voiceVersion: number;
  onScheduleDemo: () => void;
  onRecordDemoOutcome: (demo: DemoAppointment) => void;
  onLogActivityForSubStage: (subStage: OpportunitySubStage) => void;
  onRequestAdvanceStage: (stage: OpportunityStage, subStage?: OpportunitySubStage) => void;
  onSelectNextStep: (stepId: SimplifiedStepId) => void;
  onReopenStep: () => void;
  completeSubStageWithFields: ReturnType<typeof useCrm>['completeSubStageWithFields'];
}

const SimplifiedStepForm: React.FC<SimplifiedStepFormProps> = ({
  building,
  opportunity,
  stepDef,
  checkpointMap,
  demos,
  isLocked,
  isViewingFutureStage,
  nextStage,
  readyToAdvanceStage,
  voicePatch,
  voiceVersion,
  onScheduleDemo,
  onRecordDemoOutcome,
  onLogActivityForSubStage,
  onRequestAdvanceStage,
  onSelectNextStep,
  onReopenStep,
  completeSubStageWithFields,
}) => {
  const {
    state,
    updateOnboardingChecks,
    verifyBuildingOnboarding,
    updateSubStageCheckpoint,
  } = useCrm();

  const sf = opportunity.stageFields || {};
  const qi = building.qualificationInputs;
  const stepStatus = getStepStatus(stepDef, checkpointMap, opportunity);

  const linkedContacts = state.buildingContacts
    .filter((bc) => bc.buildingId === building.id)
    .map((bc) => ({
      link: bc,
      contact: state.contacts.find((c) => c.id === bc.contactId),
    }))
    .filter((x) => Boolean(x.contact));

  const primaryLinked =
    linkedContacts.find((x) => x.contact?.id === opportunity.primaryContactId) ||
    linkedContacts[0];
  const committeeLinked = linkedContacts.filter((x) => COMMITTEE_ROLES.has(x.link.role));

  const onboarding = state.onboardingRecords.find((r) => r.buildingId === building.id);
  const adoption = state.adoptionSnapshots.find((a) => a.buildingId === building.id);

  // P1: Building & Gate Check
  const [bName, setBName] = useState(building.name);
  const [bLocality, setBLocality] = useState<TirupatiLocality>(building.locality);
  const [bSource, setBSource] = useState<LeadSource>(building.prospectSource);
  const [flatsStr, setFlatsStr] = useState(
    building.estimatedFlats > 0 ? String(building.estimatedFlats) : ''
  );
  const [addressStr, setAddressStr] = useState(building.address);
  const [mapPinStr, setMapPinStr] = useState(building.mapPinUrl || '');
  const [showAddressExtra, setShowAddressExtra] = useState(false);

  const [watchman, setWatchman] = useState<TriStateAnswer>(qi?.watchmanAvailable || 'Unknown');
  const [whatsapp, setWhatsapp] = useState<TriStateAnswer>(qi?.whatsappUsage || 'Unknown');
  const [maintStr, setMaintStr] = useState(
    qi?.monthlyMaintenance !== null &&
      qi?.monthlyMaintenance !== undefined &&
      !qi?.monthlyMaintenanceUnknown
      ? String(qi.monthlyMaintenance)
      : ''
  );
  const [maintUnknown, setMaintUnknown] = useState(Boolean(qi?.monthlyMaintenanceUnknown));
  const [disputes, setDisputes] = useState<TriStateAnswer>(qi?.moneyDisputes || 'Unknown');

  // P2: Find Committee Contact
  const [personMet, setPersonMet] = useState(
    sf.initialInteractionPersonName || primaryLinked?.contact?.fullName || ''
  );
  const [personRole, setPersonRole] = useState<ContactRole>(
    sf.initialInteractionPersonRole || primaryLinked?.link.role || 'Watchman'
  );
  const [interactionNotes, setInteractionNotes] = useState(sf.initialInteractionNotes || '');

  const [commName, setCommName] = useState('');
  const [commRole, setCommRole] = useState<ContactRole>('Secretary');
  const [commRoleOther, setCommRoleOther] = useState('');
  const [commPhone, setCommPhone] = useState('');

  // P3: First Contact & Reply
  const [outreachOutcome, setOutreachOutcome] = useState<InitialOutreachOutcome | ''>(
    sf.initialOutreachOutcome || ''
  );
  const [outreachOutcomeOther, setOutreachOutcomeOther] = useState(
    sf.initialOutreachOutcomeOther || ''
  );
  const [twoWayConfirmed, setTwoWayConfirmed] = useState<boolean>(
    Boolean(sf.twoWayConversationConfirmed) ||
      sf.initialOutreachOutcome === 'Conversation established'
  );

  // C1: Pain & Pitch
  const [moneyMethod, setMoneyMethod] = useState<MoneyTrackingMethod | ''>(
    sf.currentMoneyTrackingMethod || ''
  );
  const [moneyMethodOther, setMoneyMethodOther] = useState(
    sf.currentMoneyTrackingMethodOther || ''
  );
  const [mainProblem, setMainProblem] = useState<MainProblemIdentified | ''>(
    sf.mainProblemIdentified || ''
  );
  const [mainProblemOther, setMainProblemOther] = useState(sf.mainProblemIdentifiedOther || '');
  const [presidentFunds, setPresidentFunds] = useState<TriStateAnswer>(
    sf.presidentActivelyManagesFunds || 'Unknown'
  );
  const [convSummary, setConvSummary] = useState(sf.initialConversationSummary || '');
  const [ivakusIntro, setIvakusIntro] = useState<boolean>(Boolean(sf.ivakusIntroduced));

  // C2: Live Demo
  const existingScheduledDemo = demos.find((d) => d.status === 'Scheduled');
  const existingCompletedDemo = demos.find(
    (d) => d.status === 'Completed' || (d.status as string) === 'Held'
  );
  const [demoMode, setDemoMode] = useState<'offer' | 'done' | 'skip'>(
    sf.demoStatus === 'Skipped'
      ? 'skip'
      : existingCompletedDemo || sf.demoStatus === 'Completed'
        ? 'done'
        : 'offer'
  );
  const [demoOffered, setDemoOffered] = useState<TriStateAnswer>(sf.demoOffered || 'Yes');
  const [demoNotes, setDemoNotes] = useState(sf.questionsObjections || '');
  const [skipDemoReason, setSkipDemoReason] = useState(
    checkpointMap.get('CE_DEMO_COMPLETED')?.skippedReason || ''
  );

  // C3: Interest Check
  const [interestLevel, setInterestLevel] = useState<InterestLevel | ''>(sf.interestLevel || '');
  const [questionsObjections, setQuestionsObjections] = useState(sf.questionsObjections || '');

  // D1: Feedback & Doubts
  const [decisionStatus, setDecisionStatus] = useState<DecisionStatus | ''>(
    sf.decisionStatus || 'Pending'
  );
  const [expectedDecisionDate, setExpectedDecisionDate] = useState(
    sf.expectedDecisionDate || addDaysToKolkataDate(PROTOTYPE_TODAY, 3)
  );
  const [decisionFeedback, setDecisionFeedback] = useState(sf.decisionFeedback || '');
  const [resolutionNotes, setResolutionNotes] = useState(sf.objectionResolutionNotes || '');

  // D2: Approval
  const [approvalContact, setApprovalContact] = useState(
    sf.approvalContactName || committeeLinked[0]?.contact?.fullName || ''
  );

  // D3: Live Setup
  const [setupBlockedOpen, setSetupBlockedOpen] = useState(
    checkpointMap.get('DO_SETUP_PENDING')?.status === 'pending' && Boolean(sf.setupPendingReason)
  );
  const [setupPendingReason, setSetupPendingReason] = useState<SetupPendingReason | ''>(
    sf.setupPendingReason || ''
  );
  const [setupPendingReasonOther, setSetupPendingReasonOther] = useState(
    sf.setupPendingReasonOther || ''
  );

  // Contextual Next Action (used only in waiting/chase steps)
  const [nextAction, setNextAction] = useState(opportunity.nextAction || '');
  const [nextActionDate, setNextActionDate] = useState(
    opportunity.nextActionDate || addDaysToKolkataDate(PROTOTYPE_TODAY, 1)
  );
  const [missingFields, setMissingFields] = useState<string[]>([]);

  useEffect(() => {
    if (!voicePatch || voiceVersion === 0) return;
    if (voicePatch.estimatedFlats && voicePatch.estimatedFlats > 0) {
      setFlatsStr(String(voicePatch.estimatedFlats));
    }
    if (
      voicePatch.monthlyMaintenance !== undefined &&
      voicePatch.monthlyMaintenance !== null &&
      voicePatch.monthlyMaintenance >= 0
    ) {
      setMaintUnknown(false);
      setMaintStr(String(voicePatch.monthlyMaintenance));
    }
    if (
      voicePatch.watchmanAvailable === 'Yes' ||
      voicePatch.watchmanAvailable === 'No' ||
      voicePatch.watchmanAvailable === 'Unknown'
    ) {
      setWatchman(voicePatch.watchmanAvailable);
    }
    if (
      voicePatch.whatsappUsage === 'Yes' ||
      voicePatch.whatsappUsage === 'No' ||
      voicePatch.whatsappUsage === 'Unknown'
    ) {
      setWhatsapp(voicePatch.whatsappUsage);
    }
    if (
      voicePatch.moneyDisputes === 'Yes' ||
      voicePatch.moneyDisputes === 'No' ||
      voicePatch.moneyDisputes === 'Unknown'
    ) {
      setDisputes(voicePatch.moneyDisputes);
    }
    if (voicePatch.contactName) {
      if (!personMet) setPersonMet(voicePatch.contactName);
      setCommName(voicePatch.contactName);
    }
    if (voicePatch.contactPhone) {
      setCommPhone(voicePatch.contactPhone);
    }
    if (
      voicePatch.contactRole &&
      (CONTACT_ROLES as string[]).includes(voicePatch.contactRole)
    ) {
      const r = voicePatch.contactRole as ContactRole;
      setPersonRole(r);
      if (COMMITTEE_ROLES.has(r)) setCommRole(r);
    }
    if (voicePatch.outreachOutcome) {
      setOutreachOutcome(voicePatch.outreachOutcome as InitialOutreachOutcome);
      if (voicePatch.outreachOutcome === 'Conversation established') {
        setTwoWayConfirmed(true);
      }
    }
    if (
      voicePatch.twoWayConversationConfirmed !== undefined &&
      voicePatch.twoWayConversationConfirmed !== null
    ) {
      setTwoWayConfirmed(Boolean(voicePatch.twoWayConversationConfirmed));
    }
    if (
      voicePatch.currentMoneyTrackingMethod &&
      (MONEY_TRACKING_METHODS as string[]).includes(voicePatch.currentMoneyTrackingMethod)
    ) {
      setMoneyMethod(voicePatch.currentMoneyTrackingMethod as MoneyTrackingMethod);
    }
    if (
      voicePatch.mainProblemIdentified &&
      (MAIN_PROBLEMS_IDENTIFIED as string[]).includes(voicePatch.mainProblemIdentified)
    ) {
      setMainProblem(voicePatch.mainProblemIdentified as MainProblemIdentified);
    }
    if (
      voicePatch.presidentActivelyManagesFunds === 'Yes' ||
      voicePatch.presidentActivelyManagesFunds === 'No' ||
      voicePatch.presidentActivelyManagesFunds === 'Unknown'
    ) {
      setPresidentFunds(voicePatch.presidentActivelyManagesFunds);
    }
    if (voicePatch.ivakusIntroduced) {
      setIvakusIntro(true);
    }
    if (voicePatch.demoStatus === 'Completed') {
      setDemoMode('done');
    } else if (voicePatch.demoStatus === 'Skipped') {
      setDemoMode('skip');
    }
    if (
      voicePatch.interestLevel &&
      ['Interested', 'Unsure', 'Not interested'].includes(voicePatch.interestLevel)
    ) {
      setInterestLevel(voicePatch.interestLevel as InterestLevel);
    }
    if (
      voicePatch.decisionStatus &&
      (DECISION_STATUS_OPTIONS as string[]).includes(voicePatch.decisionStatus)
    ) {
      setDecisionStatus(voicePatch.decisionStatus as DecisionStatus);
    }
    if (voicePatch.expectedDecisionDate) {
      setExpectedDecisionDate(voicePatch.expectedDecisionDate);
    }
    if (voicePatch.questionsObjections) {
      setQuestionsObjections(voicePatch.questionsObjections);
      setDemoNotes(voicePatch.questionsObjections);
      setDecisionFeedback(voicePatch.questionsObjections);
    }
    if (voicePatch.objectionResolutionNotes) {
      setResolutionNotes(voicePatch.objectionResolutionNotes);
    }
    if (voicePatch.summaryNote) {
      setInteractionNotes((prev) => prev || voicePatch.summaryNote || '');
      setConvSummary((prev) => prev || voicePatch.summaryNote || '');
    }
    if (voicePatch.nextAction) {
      setNextAction(voicePatch.nextAction);
    }
    if (voicePatch.nextActionDate) {
      setNextActionDate(voicePatch.nextActionDate);
    }
  }, [voicePatch, voiceVersion]);

  const previewQualScore = computeQualificationScore(
    {
      ...building,
      estimatedFlats: flatsStr.trim() ? Math.max(0, Number(flatsStr) || 0) : 0,
      qualificationInputs: {
        watchmanAvailable: watchman,
        whatsappUsage: whatsapp,
        monthlyMaintenance:
          maintUnknown || !maintStr.trim() ? null : Math.max(0, Number(maintStr) || 0),
        monthlyMaintenanceUnknown: maintUnknown || !maintStr.trim(),
        moneyDisputes: disputes,
      },
    },
    opportunity,
    linkedContacts.map((x) => x.link)
  );

  const stageSteps = SIMPLIFIED_STEPS_BY_STAGE[stepDef.stage];
  const currStepIdx = stageSteps.findIndex((s) => s.id === stepDef.id);
  const nextStepInStage = currStepIdx >= 0 ? stageSteps[currStepIdx + 1] : undefined;

  const handleStepSubmit = (saveOnly = false) => {
    setMissingFields([]);

    switch (stepDef.id) {
      case 'P1_BUILDING_GATE': {
        const flatsNum = flatsStr.trim() ? Math.max(0, Number(flatsStr) || 0) : 0;
        if (!saveOnly && (!bName.trim() || flatsNum <= 0)) {
          const miss: string[] = [];
          if (!bName.trim()) miss.push('Apartment Name');
          if (flatsNum <= 0) miss.push('Number of flats');
          setMissingFields(miss);
          return;
        }
        const subsToMark: OpportunitySubStage[] = linkedContacts.some((c) => {
          const digits = c.contact?.phone?.replace(/\D/g, '') || '';
          return digits.length >= 8 && !/^0+$/.test(digits);
        })
          ? ['PROSP_BASIC_DETAILS_CAPTURED', 'PROSP_QUALIFICATION_COMPLETED']
          : ['PROSP_QUALIFICATION_COMPLETED'];

        const res = completeSubStageWithFields({
          opportunityId: opportunity.id,
          subStage: 'PROSP_BUILDING_IDENTIFIED',
          additionalSubStages: subsToMark,
          toastTitle: stepDef.title,
          buildingPatch: {
            name: bName.trim(),
            locality: bLocality,
            prospectSource: bSource,
            estimatedFlats: flatsNum,
            address: addressStr.trim() || `${bLocality}, Tirupati`,
            mapPinUrl: mapPinStr.trim() || undefined,
          },
          qualificationInputs: {
            watchmanAvailable: watchman,
            whatsappUsage: whatsapp,
            monthlyMaintenance:
              maintUnknown || !maintStr.trim() ? null : Math.max(0, Number(maintStr) || 0),
            monthlyMaintenanceUnknown: maintUnknown || !maintStr.trim(),
            moneyDisputes: disputes,
          },
          saveOnly,
        });
        if (!res.ok && res.missing) setMissingFields(res.missing);
        else if (!saveOnly && nextStepInStage) onSelectNextStep(nextStepInStage.id);
        break;
      }

      case 'P2_COMMITTEE_CONTACT': {
        const addingNewCommittee = Boolean(commName.trim());
        const addingDigits = commPhone.replace(/\D/g, '');
        if (addingNewCommittee && (!addingDigits || addingDigits.length < 8)) {
          setMissingFields(['Enter a valid 10-digit phone number']);
          return;
        }
        const willHaveCommittee =
          committeeLinked.length > 0 || (addingNewCommittee && COMMITTEE_ROLES.has(commRole));
        const willHavePrimary = linkedContacts.length > 0 || addingNewCommittee;

        const additionalSubs: OpportunitySubStage[] = ['PROSP_COMMITTEE_CONTACT_IDENTIFIED'];
        if (willHavePrimary && building.estimatedFlats > 0) {
          additionalSubs.push('PROSP_BASIC_DETAILS_CAPTURED');
        }

        const res = completeSubStageWithFields({
          opportunityId: opportunity.id,
          subStage: 'PROSP_INITIAL_INTERACTION',
          additionalSubStages: additionalSubs,
          toastTitle: stepDef.title,
          inlineContact: addingNewCommittee
            ? {
                fullName: commName.trim(),
                phone: commPhone.trim(),
                role: commRole,
                roleOther: commRole === 'Other' ? commRoleOther.trim() : undefined,
                isDecisionMaker: COMMITTEE_ROLES.has(commRole),
              }
            : undefined,
          stageFieldsPatch: {
            initialInteractionPersonName:
              personMet.trim() || commName.trim() || primaryLinked?.contact?.fullName || '',
            initialInteractionPersonRole: personRole,
            initialInteractionNotes: interactionNotes.trim() || undefined,
          },
          activityNote: interactionNotes.trim()
            ? {
                type: personRole === 'Watchman' ? 'Watchman interaction' : 'Field visit',
                outcome: `${personMet.trim() || 'Visit'} (${personRole}): ${interactionNotes.trim()}`,
              }
            : undefined,
          saveOnly: saveOnly || !willHaveCommittee,
        });

        if (!saveOnly && !willHaveCommittee) {
          setMissingFields([
            'Add a President, Secretary, Treasurer, or Committee Member with phone number',
          ]);
          return;
        }
        if (!res.ok && res.missing) setMissingFields(res.missing);
        else if (!saveOnly && nextStepInStage) onSelectNextStep(nextStepInStage.id);
        break;
      }

      case 'P3_OUTREACH_REPLY': {
        const replied = twoWayConfirmed || outreachOutcome === 'Conversation established';
        const effectiveSaveOnly = saveOnly || !replied;

        const res = completeSubStageWithFields({
          opportunityId: opportunity.id,
          subStage: 'PROSP_COMMITTEE_OUTREACH',
          additionalSubStages: effectiveSaveOnly ? [] : ['PROSP_AWAITING_RESPONSE'],
          toastTitle: stepDef.title,
          stageFieldsPatch: {
            initialOutreachOutcome: (outreachOutcome || undefined) as
              | InitialOutreachOutcome
              | undefined,
            initialOutreachOutcomeOther:
              outreachOutcome === 'Other' ? outreachOutcomeOther.trim() : undefined,
            twoWayConversationConfirmed: replied,
          },
          nextAction: replied
            ? 'Understand how they manage money & show Ivakus'
            : nextAction.trim() || 'Call Secretary again',
          nextActionDate: replied ? addDaysToKolkataDate(PROTOTYPE_TODAY, 1) : nextActionDate,
          activityNote: outreachOutcome
            ? {
                type: replied
                  ? 'Conversation'
                  : outreachOutcome === 'Message sent'
                    ? 'WhatsApp message'
                    : 'Call',
                outcome: `First contact: ${outreachOutcome === 'Other' ? outreachOutcomeOther : outreachOutcome}`,
                isTwoWayResponse: replied,
              }
            : undefined,
          saveOnly,
        });

        if (!res.ok && res.missing) {
          setMissingFields(res.missing);
        } else if (!saveOnly && !replied) {
          setMissingFields([
            'Update saved. To unlock Stage 2, confirm that a committee member replied or spoke back.',
          ]);
        }
        break;
      }

      case 'C1_PAIN_AND_PITCH': {
        // Automatically flows to Demo step — no redundant Next Follow-Up form needed!
        const res = completeSubStageWithFields({
          opportunityId: opportunity.id,
          subStage: 'CE_INITIAL_CONVERSATION',
          additionalSubStages: [
            'CE_CURRENT_PROCESS_UNDERSTOOD',
            'CE_PRODUCT_INTRODUCTION',
          ],
          toastTitle: stepDef.title,
          stageFieldsPatch: {
            initialConversationSummary: convSummary.trim(),
            currentMoneyTrackingMethod: (moneyMethod || undefined) as
              | MoneyTrackingMethod
              | undefined,
            currentMoneyTrackingMethodOther:
              moneyMethod === 'Other' ? moneyMethodOther.trim() : undefined,
            mainProblemIdentified: (mainProblem || undefined) as
              | MainProblemIdentified
              | undefined,
            mainProblemIdentifiedOther:
              mainProblem === 'Other' ? mainProblemOther.trim() : undefined,
            presidentActivelyManagesFunds: presidentFunds,
            ivakusIntroduced: ivakusIntro,
          },
          nextAction: 'Fix demo date with committee',
          nextActionDate: addDaysToKolkataDate(PROTOTYPE_TODAY, 1),
          activityNote:
            convSummary.trim() || ivakusIntro
              ? {
                  type: ivakusIntro ? 'Product introduction' : 'Conversation',
                  outcome:
                    convSummary.trim() ||
                    `Talked about ${mainProblem || 'society tracking'} & showed Ivakus`,
                  isTwoWayResponse: true,
                }
              : undefined,
          saveOnly,
        });
        if (!res.ok && res.missing) setMissingFields(res.missing);
        else if (!saveOnly && nextStepInStage) onSelectNextStep(nextStepInStage.id);
        break;
      }

      case 'C2_DEMO': {
        if (!saveOnly && demoMode === 'skip') {
          if (!skipDemoReason.trim()) {
            setMissingFields(['Pick or write a short reason for skipping demo']);
            return;
          }
          const res = completeSubStageWithFields({
            opportunityId: opportunity.id,
            subStage: 'CE_DEMO_OFFERED',
            additionalSubStages: ['CE_DEMO_SCHEDULED', 'CE_DEMO_COMPLETED'],
            skipSubStages: [
              { subStage: 'CE_DEMO_OFFERED', reason: skipDemoReason.trim() },
              { subStage: 'CE_DEMO_SCHEDULED', reason: skipDemoReason.trim() },
              { subStage: 'CE_DEMO_COMPLETED', reason: skipDemoReason.trim() },
            ],
            toastTitle: 'Demo Skipped',
            stageFieldsPatch: {
              demoOffered,
              demoStatus: 'Skipped',
            },
            nextAction: 'Check if committee is ready to start',
            nextActionDate: addDaysToKolkataDate(PROTOTYPE_TODAY, 1),
            saveOnly: false,
          });
          if (!res.ok && res.missing) setMissingFields(res.missing);
          else if (nextStepInStage) onSelectNextStep(nextStepInStage.id);
          return;
        }

        if (demoMode === 'done') {
          const res = completeSubStageWithFields({
            opportunityId: opportunity.id,
            subStage: 'CE_DEMO_OFFERED',
            additionalSubStages: ['CE_DEMO_SCHEDULED', 'CE_DEMO_COMPLETED'],
            toastTitle: 'Demo Done',
            stageFieldsPatch: {
              demoOffered: 'Yes',
              demoStatus: 'Completed',
              questionsObjections: demoNotes.trim() || undefined,
            },
            nextAction: 'Check interest after demo',
            nextActionDate: addDaysToKolkataDate(PROTOTYPE_TODAY, 1),
            activityNote: {
              type: 'Demo completed',
              outcome: demoNotes.trim()
                ? `Demo done — ${demoNotes.trim()}`
                : 'Live Ivakus demo shown to committee',
              isTwoWayResponse: true,
            },
            saveOnly,
          });
          if (!res.ok && res.missing) setMissingFields(res.missing);
          else if (!saveOnly && nextStepInStage) onSelectNextStep(nextStepInStage.id);
          return;
        }

        const res = completeSubStageWithFields({
          opportunityId: opportunity.id,
          subStage: 'CE_DEMO_OFFERED',
          additionalSubStages: existingScheduledDemo ? ['CE_DEMO_SCHEDULED'] : [],
          toastTitle: 'Demo Step Saved',
          stageFieldsPatch: {
            demoOffered,
            demoStatus: existingScheduledDemo ? 'Scheduled' : 'Not scheduled',
          },
          nextAction: nextAction.trim() || 'Call to fix demo date',
          nextActionDate,
          saveOnly,
        });
        if (!res.ok && res.missing) setMissingFields(res.missing);
        break;
      }

      case 'C3_INTEREST': {
        const res = completeSubStageWithFields({
          opportunityId: opportunity.id,
          subStage: 'CE_FOLLOWUP_INTEREST_CONFIRMATION',
          toastTitle: stepDef.title,
          stageFieldsPatch: {
            interestLevel: (interestLevel || undefined) as InterestLevel | undefined,
            questionsObjections: questionsObjections.trim() || undefined,
          },
          nextAction:
            interestLevel === 'Not interested'
              ? 'Close as Not Interested or revisit later'
              : nextAction.trim() || 'Follow up after committee meeting',
          nextActionDate,
          saveOnly,
        });
        if (!res.ok && res.missing) setMissingFields(res.missing);
        break;
      }

      case 'D1_FEEDBACK_DOUBTS': {
        const isAlreadyApproved = decisionStatus === 'Approved';
        const res = completeSubStageWithFields({
          opportunityId: opportunity.id,
          subStage: 'DO_COMMITTEE_DISCUSSION_PENDING',
          additionalSubStages: [
            'DO_COMMITTEE_FEEDBACK_RECEIVED',
            'DO_OBJECTIONS_RESOLUTION',
            'DO_DECISION_PENDING',
          ],
          toastTitle: stepDef.title,
          stageFieldsPatch: {
            decisionStatus: (decisionStatus || undefined) as DecisionStatus | undefined,
            expectedDecisionDate: expectedDecisionDate || undefined,
            decisionFeedback: decisionFeedback.trim() || undefined,
            objectionResolutionNotes: resolutionNotes.trim() || undefined,
          },
          nextAction: isAlreadyApproved
            ? 'Record who approved & start setup'
            : nextAction.trim() || 'Call after committee meeting',
          nextActionDate: isAlreadyApproved ? PROTOTYPE_TODAY : nextActionDate,
          saveOnly,
        });
        if (!res.ok && res.missing) setMissingFields(res.missing);
        else if (!saveOnly && nextStepInStage) onSelectNextStep(nextStepInStage.id);
        break;
      }

      case 'D2_APPROVAL': {
        // Direct handoff to App Setup — zero redundant follow-up picker!
        const res = completeSubStageWithFields({
          opportunityId: opportunity.id,
          subStage: 'DO_APPROVAL_RECEIVED',
          toastTitle: 'Committee Approval Recorded',
          stageFieldsPatch: {
            decisionStatus: 'Approved',
            approvalContactName: approvalContact.trim() || undefined,
          },
          nextAction: 'Create apartment in Ivakus & get 1st resident joined',
          nextActionDate: PROTOTYPE_TODAY,
          activityNote: {
            type: 'Decision received',
            outcome: `Committee said Yes (${approvalContact.trim() || 'Committee'})`,
            isTwoWayResponse: true,
          },
          saveOnly,
        });
        if (!res.ok && res.missing) setMissingFields(res.missing);
        else if (!saveOnly && nextStepInStage) onSelectNextStep(nextStepInStage.id);
        break;
      }

      case 'D3_LIVE_SETUP': {
        if (!saveOnly && setupBlockedOpen) {
          if (setupPendingReason === 'Other' && !setupPendingReasonOther.trim()) {
            setMissingFields(['Write why setup is stuck']);
            return;
          }
          updateSubStageCheckpoint({
            opportunityId: opportunity.id,
            subStage: 'DO_SETUP_INITIATED',
            status: 'completed',
          });
          completeSubStageWithFields({
            opportunityId: opportunity.id,
            subStage: 'DO_SETUP_PENDING',
            toastTitle: 'Setup Blocker Saved',
            stageFieldsPatch: {
              setupPendingReason: (setupPendingReason || undefined) as
                | SetupPendingReason
                | undefined,
              setupPendingReasonOther:
                setupPendingReason === 'Other' ? setupPendingReasonOther.trim() : undefined,
            },
            nextAction: nextAction.trim() || 'Collect flat list & finish setup',
            nextActionDate,
            saveOnly: true,
          });
          return;
        }

        const res = completeSubStageWithFields({
          opportunityId: opportunity.id,
          subStage: 'DO_SETUP_INITIATED',
          additionalSubStages: ['DO_SETUP_COMPLETED'],
          skipSubStages: [{ subStage: 'DO_SETUP_PENDING', reason: 'Completed without blocker' }],
          toastTitle: 'Setup Verified',
          nextAction: 'Mark building Onboarded',
          nextActionDate: PROTOTYPE_TODAY,
          saveOnly,
        });
        if (!res.ok && res.missing) setMissingFields(res.missing);
        break;
      }

      default:
        break;
    }
  };

  return (
    <div className="space-y-4">
      {/* Step Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-zinc-100">
        <div>
          <h4 className="text-sm font-semibold text-zinc-900">
            {getStageIndex(stepDef.stage) + 1}.{stepDef.order} {stepDef.title}
          </h4>
          <p className="text-xs text-zinc-500 mt-0.5">{stepDef.subtitle}</p>
        </div>

        {stepStatus === 'completed' && (
          <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Done
          </span>
        )}
      </div>

      {isViewingFutureStage && (
        <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs text-zinc-600 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span>
            Finish <strong>{getStageMeta(opportunity.stage).shortLabel}</strong> first to unlock
            this stage.
          </span>
        </div>
      )}

      {missingFields.length > 0 && (
        <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {missingFields.join(' · ')}
        </div>
      )}

      <fieldset disabled={isLocked} className="space-y-4 text-xs disabled:opacity-75">
        {/* STEP 1.1: BUILDING & GATE CHECK */}
        {stepDef.id === 'P1_BUILDING_GATE' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                  Apartment Name
                </label>
                <input
                  type="text"
                  value={bName}
                  onChange={(e) => setBName(e.target.value)}
                  className="w-full h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-700 mb-1">Area</label>
                <select
                  value={bLocality}
                  onChange={(e) => setBLocality(e.target.value as TirupatiLocality)}
                  className="w-full h-10 px-2 border border-zinc-200 rounded-md bg-white"
                >
                  {TIRUPATI_LOCALITIES.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                How did we find this apartment?
              </label>
              <TapChoiceGroup
                value={bSource}
                onChange={setBSource}
                options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                  How many flats?
                </label>
                <input
                  type="number"
                  min={1}
                  value={flatsStr}
                  onChange={(e) => setFlatsStr(e.target.value)}
                  placeholder="e.g. 32"
                  className="w-full h-10 px-3 font-mono border border-zinc-200 rounded-md bg-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label className="text-[11px] font-medium text-zinc-700 truncate">
                    Monthly fee (₹)
                  </label>
                  <label className="flex items-center gap-1 text-[11px] text-zinc-500 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={maintUnknown}
                      onChange={(e) => {
                        setMaintUnknown(e.target.checked);
                        if (e.target.checked) setMaintStr('');
                      }}
                    />
                    <span>Unknown</span>
                  </label>
                </div>
                <input
                  type="number"
                  min={0}
                  disabled={maintUnknown}
                  value={maintUnknown ? '' : maintStr}
                  onChange={(e) => setMaintStr(e.target.value)}
                  placeholder={maintUnknown ? 'Unknown' : 'e.g. 2000'}
                  className="w-full h-10 px-3 font-mono border border-zinc-200 rounded-md bg-white disabled:bg-zinc-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-100">
              <div>
                <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                  Watchman at gate?
                </label>
                <TapChoiceGroup
                  value={watchman}
                  onChange={setWatchman}
                  options={[
                    { value: 'Yes', label: 'Yes' },
                    { value: 'No', label: 'No' },
                    { value: 'Unknown', label: "Don't know" },
                  ]}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                  Use WhatsApp group?
                </label>
                <TapChoiceGroup
                  value={whatsapp}
                  onChange={setWhatsapp}
                  options={[
                    { value: 'Yes', label: 'Yes' },
                    { value: 'No', label: 'No' },
                    { value: 'Unknown', label: "Don't know" },
                  ]}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                  Any money issues / fights?
                </label>
                <TapChoiceGroup
                  value={disputes}
                  onChange={setDisputes}
                  options={[
                    { value: 'Yes', label: 'Yes' },
                    { value: 'No', label: 'No' },
                    { value: 'Unknown', label: "Don't know" },
                  ]}
                />
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowAddressExtra((v) => !v)}
                className="text-[11px] font-medium text-zinc-500 hover:text-zinc-800 underline"
              >
                {showAddressExtra
                  ? 'Hide landmark & Google Maps link'
                  : '+ Add landmark or Google Maps link (optional)'}
              </button>
              {showAddressExtra && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                  <input
                    type="text"
                    value={addressStr}
                    onChange={(e) => setAddressStr(e.target.value)}
                    placeholder="Street / Landmark"
                    className="h-9 px-2.5 border border-zinc-200 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={mapPinStr}
                    onChange={(e) => setMapPinStr(e.target.value)}
                    placeholder="Google Maps link"
                    className="h-9 px-2.5 border border-zinc-200 rounded bg-white"
                  />
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-md border border-zinc-200 bg-zinc-50/70 flex items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-600">
                Building Match ({previewQualScore.completenessPct}% answered)
              </span>
              <TemperatureBadge
                temperature={previewQualScore.temperature}
                displayLabel={previewQualScore.displayLabel}
                score={previewQualScore.score}
                completenessPct={previewQualScore.completenessPct}
              />
            </div>
          </div>
        )}

        {/* STEP 1.2: FIND COMMITTEE CONTACT */}
        {stepDef.id === 'P2_COMMITTEE_CONTACT' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-zinc-700">
                Who did you talk to at the building first?
              </label>
              <TapChoiceGroup
                value={personRole}
                onChange={setPersonRole}
                options={[
                  { value: 'Watchman', label: 'Watchman' },
                  { value: 'Resident', label: 'Resident' },
                  { value: 'Secretary', label: 'Secretary' },
                  { value: 'President', label: 'President' },
                  { value: 'Treasurer', label: 'Treasurer' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <input
                  type="text"
                  value={personMet}
                  onChange={(e) => setPersonMet(e.target.value)}
                  placeholder="Their name (e.g. Watchman Raju)"
                  className="h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
                />
                <input
                  type="text"
                  value={interactionNotes}
                  onChange={(e) => setInteractionNotes(e.target.value)}
                  placeholder="Short note (e.g. Told me to call after 6 PM)"
                  className="h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-zinc-800">
                  Committee Phone Number (President / Secretary / Treasurer)
                </label>
                {committeeLinked.length > 0 && (
                  <span className="text-[11px] text-emerald-700 font-medium">
                    {committeeLinked.length} saved
                  </span>
                )}
              </div>

              {committeeLinked.map(({ link, contact }) => (
                <div
                  key={link.id}
                  className="p-2.5 rounded-md border border-emerald-200 bg-emerald-50/50 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-semibold text-zinc-900">{contact!.fullName}</span>{' '}
                    <span className="text-zinc-600">· {link.role}</span>
                  </div>
                  <a
                    href={`tel:${contact!.phone}`}
                    className="font-mono text-burgundy-700 font-medium underline"
                  >
                    {contact!.phone}
                  </a>
                </div>
              ))}

              <div className="p-3 rounded-md border border-zinc-200 bg-zinc-50/50 space-y-2.5">
                <div className="text-[11px] font-medium text-zinc-700 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-burgundy-700" />
                  <span>
                    {committeeLinked.length > 0
                      ? 'Add another committee person (optional)'
                      : 'Add committee member to call'}
                  </span>
                </div>
                <TapChoiceGroup
                  value={commRole}
                  onChange={setCommRole}
                  options={[
                    { value: 'President', label: 'President' },
                    { value: 'Secretary', label: 'Secretary' },
                    { value: 'Treasurer', label: 'Treasurer' },
                    { value: 'Committee member', label: 'Member' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
                {commRole === 'Other' && (
                  <input
                    type="text"
                    value={commRoleOther}
                    onChange={(e) => setCommRoleOther(e.target.value)}
                    placeholder="Write role..."
                    className="w-full h-9 px-2.5 border border-zinc-200 rounded bg-white"
                  />
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={commName}
                    onChange={(e) => setCommName(e.target.value)}
                    placeholder="Name"
                    className="h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
                  />
                  <input
                    type="tel"
                    value={commPhone}
                    onChange={(e) => setCommPhone(e.target.value)}
                    placeholder="Phone (+91 98490...)"
                    className="h-10 px-2.5 font-mono border border-zinc-200 rounded-md bg-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 1.3: FIRST CONTACT & REPLY */}
        {stepDef.id === 'P3_OUTREACH_REPLY' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                When you called or messaged the committee, what happened?
              </label>
              <TapChoiceGroup
                value={outreachOutcome}
                onChange={(val) => {
                  setOutreachOutcome(val);
                  if (val === 'Conversation established') setTwoWayConfirmed(true);
                }}
                options={[
                  { value: 'No answer', label: 'Did Not Pick Up' },
                  { value: 'Message sent', label: 'Sent WhatsApp' },
                  { value: 'Response received', label: 'They Replied' },
                  { value: 'Conversation established', label: 'Talked With Them' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
              {outreachOutcome === 'Other' && (
                <input
                  type="text"
                  value={outreachOutcomeOther}
                  onChange={(e) => setOutreachOutcomeOther(e.target.value)}
                  placeholder="Write what happened..."
                  className="w-full h-9 px-2.5 mt-2 border border-zinc-200 rounded bg-white"
                />
              )}
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-md border border-zinc-200 bg-zinc-50/70 cursor-pointer">
              <input
                type="checkbox"
                checked={twoWayConfirmed}
                onChange={(e) => setTwoWayConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-zinc-300 text-burgundy-700"
              />
              <div>
                <div className="font-medium text-zinc-900">
                  Yes, a committee member replied or spoke with us
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  Only tick this after they reply or speak on call/visit.
                </div>
              </div>
            </label>

            {!twoWayConfirmed && outreachOutcome !== 'Conversation established' && (
              <ContextualNextStep
                label="No reply yet — when will you try again?"
                nextAction={nextAction}
                setNextAction={setNextAction}
                nextActionDate={nextActionDate}
                setNextActionDate={setNextActionDate}
                suggestions={['Call again tomorrow', 'Send WhatsApp intro', 'Visit gate in evening']}
              />
            )}
          </div>
        )}

        {/* STEP 2.1: UNDERSTAND PAIN & EXPLAIN IVAKUS (No redundant follow-up box!) */}
        {stepDef.id === 'C1_PAIN_AND_PITCH' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                How do they write down maintenance money today?
              </label>
              <TapChoiceGroup
                value={moneyMethod}
                onChange={setMoneyMethod}
                options={[
                  { value: 'Notebook/register', label: 'Notebook / Book' },
                  { value: 'WhatsApp/manual', label: 'WhatsApp Messages' },
                  { value: 'Excel', label: 'Excel Sheet' },
                  { value: 'Existing software/app', label: 'Another App' },
                  { value: 'Unknown', label: "Don't know" },
                  { value: 'Other', label: 'Other' },
                ]}
              />
              {moneyMethod === 'Other' && (
                <input
                  type="text"
                  value={moneyMethodOther}
                  onChange={(e) => setMoneyMethodOther(e.target.value)}
                  placeholder="Write how they manage it..."
                  className="w-full h-9 px-2.5 mt-2 border border-zinc-200 rounded bg-white"
                />
              )}
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                What is their biggest problem?
              </label>
              <TapChoiceGroup
                value={mainProblem}
                onChange={setMainProblem}
                options={[
                  { value: 'Maintenance collection tracking', label: 'Who Paid / Who Pending' },
                  { value: 'Expense transparency', label: 'Showing Expenses Clearly' },
                  { value: 'Disputes/misunderstandings', label: 'Arguments / Doubts' },
                  { value: 'Communication gaps', label: 'Notices Get Lost' },
                  { value: 'Record keeping', label: 'Keeping Old Bills' },
                  { value: 'No major problem identified', label: 'No Big Problem' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
              {mainProblem === 'Other' && (
                <input
                  type="text"
                  value={mainProblemOther}
                  onChange={(e) => setMainProblemOther(e.target.value)}
                  placeholder="Write their problem..."
                  className="w-full h-9 px-2.5 mt-2 border border-zinc-200 rounded bg-white"
                />
              )}
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                Does the President or Treasurer actively check the accounts?
              </label>
              <TapChoiceGroup
                value={presidentFunds}
                onChange={setPresidentFunds}
                options={[
                  { value: 'Yes', label: 'Yes' },
                  { value: 'No', label: 'No' },
                  { value: 'Unknown', label: "Don't know" },
                ]}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                What did they tell you? (1 short line)
              </label>
              <input
                type="text"
                value={convSummary}
                onChange={(e) => setConvSummary(e.target.value)}
                placeholder="e.g. Treasurer said chasing late flats on WhatsApp takes too long"
                className="w-full h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
              />
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-md border border-zinc-200 bg-zinc-50/70 cursor-pointer">
              <input
                type="checkbox"
                checked={ivakusIntro}
                onChange={(e) => setIvakusIntro(e.target.checked)}
                className="w-4 h-4 rounded border-zinc-300 text-burgundy-700"
              />
              <span className="font-medium text-zinc-900">
                I explained Ivakus (Free Forever app for dues, notices &amp; documents)
              </span>
            </label>
          </div>
        )}

        {/* STEP 2.2: APP DEMO */}
        {stepDef.id === 'C2_DEMO' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                Did we show them the app demo?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'offer' as const, label: 'Fix Demo Date' },
                  { id: 'done' as const, label: 'Demo Already Done' },
                  { id: 'skip' as const, label: 'Skip Demo' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDemoMode(opt.id)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                      demoMode === opt.id
                        ? 'bg-burgundy-700 border-burgundy-700 text-white'
                        : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {demoMode === 'offer' && (
              <div className="space-y-3">
                <div className="p-3 rounded-md border border-zinc-200 bg-zinc-50/50 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-zinc-900">
                      {existingScheduledDemo
                        ? `Demo fixed for ${formatShortDate(existingScheduledDemo.scheduledAt)}`
                        : 'No demo date fixed yet'}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Pick a time so you get a reminder.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onScheduleDemo}
                      className="min-h-[38px] px-3 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{existingScheduledDemo ? 'Change Date' : 'Pick Demo Date'}</span>
                    </button>
                    {existingScheduledDemo && (
                      <button
                        type="button"
                        onClick={() => onRecordDemoOutcome(existingScheduledDemo)}
                        className="min-h-[38px] px-3 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium"
                      >
                        Mark Demo Done
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                    Did you ask them for a demo?
                  </label>
                  <TapChoiceGroup
                    value={demoOffered}
                    onChange={setDemoOffered}
                    options={[
                      { value: 'Yes', label: 'Yes, asked' },
                      { value: 'No', label: 'Not yet' },
                    ]}
                  />
                </div>

                <ContextualNextStep
                  label="Next step to confirm the demo"
                  nextAction={nextAction}
                  setNextAction={setNextAction}
                  nextActionDate={nextActionDate}
                  setNextActionDate={setNextActionDate}
                  suggestions={[
                    'Call to fix demo date',
                    'Send 2-min demo video on WhatsApp',
                    'Remind Secretary 1 hour before demo',
                  ]}
                />
              </div>
            )}

            {demoMode === 'done' && (
              <div className="space-y-3">
                {existingScheduledDemo && (
                  <div className="p-2.5 rounded border border-emerald-200 bg-emerald-50/60 flex items-center justify-between gap-2">
                    <span className="text-emerald-900 font-medium">
                      Scheduled demo found ({formatShortDate(existingScheduledDemo.scheduledAt)})
                    </span>
                    <button
                      type="button"
                      onClick={() => onRecordDemoOutcome(existingScheduledDemo)}
                      className="h-8 px-2.5 rounded bg-emerald-700 text-white text-[11px] font-medium"
                    >
                      Add Full Demo Details
                    </button>
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                    Any questions they asked during the demo?
                  </label>
                  <input
                    type="text"
                    value={demoNotes}
                    onChange={(e) => setDemoNotes(e.target.value)}
                    placeholder="e.g. Asked if senior citizens can use it in Telugu"
                    className="w-full h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
                  />
                </div>
              </div>
            )}

            {demoMode === 'skip' && (
              <div className="space-y-2.5 p-3 rounded-md border border-amber-200 bg-amber-50/50">
                <label className="block text-[11px] font-medium text-amber-950">
                  Why is a demo not needed here?
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Already agreed from phone call',
                    'Wants to try app directly',
                    'Small building, WhatsApp video was enough',
                  ].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setSkipDemoReason(r)}
                      className={`min-h-[34px] px-2.5 py-1 rounded border text-[11px] font-medium ${
                        skipDemoReason === r
                          ? 'bg-amber-900 border-amber-900 text-white'
                          : 'bg-white border-amber-200 text-amber-900 hover:bg-amber-100/60'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={skipDemoReason}
                  onChange={(e) => setSkipDemoReason(e.target.value)}
                  placeholder="Or write short reason..."
                  className="w-full h-9 px-2.5 border border-amber-300 rounded bg-white"
                />
              </div>
            )}
          </div>
        )}

        {/* STEP 2.3: CHECK INTEREST (Everyday Simple Words!) */}
        {stepDef.id === 'C3_INTEREST' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                Are they interested in using Ivakus?
              </label>
              <TapChoiceGroup
                value={interestLevel}
                onChange={setInterestLevel}
                options={[
                  { value: 'Interested', label: 'Yes — Interested' },
                  { value: 'Unsure', label: 'Maybe — Needs Time' },
                  { value: 'Not interested', label: 'No — Not Interested' },
                ]}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                What did they say / any worry?
              </label>
              <input
                type="text"
                value={questionsObjections}
                onChange={(e) => setQuestionsObjections(e.target.value)}
                placeholder="e.g. Wants to show Treasurer in Sunday meeting"
                className="w-full h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
              />
            </div>

            {interestLevel !== 'Not interested' && (
              <ContextualNextStep
                label="How will you help them decide before their committee meeting?"
                nextAction={nextAction}
                setNextAction={setNextAction}
                nextActionDate={nextActionDate}
                setNextActionDate={setNextActionDate}
                suggestions={[
                  'Share privacy note before meeting',
                  'Remind Secretary 1 day before meeting',
                  'Meet President & Treasurer together',
                ]}
              />
            )}
          </div>
        )}

        {/* STEP 3.1: COMMITTEE TALK & DOUBTS (Follow-up ONLY when Pending!) */}
        {stepDef.id === 'D1_FEEDBACK_DOUBTS' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                What is the committee decision right now?
              </label>
              <TapChoiceGroup
                value={decisionStatus}
                onChange={setDecisionStatus}
                options={[
                  { value: 'Pending', label: 'Waiting for Meeting' },
                  { value: 'Approved', label: 'They Said Yes' },
                  { value: 'Rejected', label: 'They Said No' },
                ]}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                Any doubts or questions they asked?
              </label>
              <input
                type="text"
                value={decisionFeedback}
                onChange={(e) => setDecisionFeedback(e.target.value)}
                placeholder="Tap quick doubt below or type..."
                className="w-full h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {[
                  'Senior citizens find apps hard',
                  'Already using Excel',
                  'Privacy of flat money',
                  'Is it really free?',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      setDecisionFeedback((prev) => (prev ? `${prev}, ${chip}` : chip))
                    }
                    className="min-h-[32px] px-2.5 py-1 rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-[11px] text-zinc-700"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                How did you answer their doubt?
              </label>
              <input
                type="text"
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="e.g. Showed Telugu mode + explained flat privacy"
                className="w-full h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
              />
            </div>

            {decisionStatus === 'Pending' && (
              <div className="space-y-3 pt-2 border-t border-zinc-100">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                    When is their committee meeting / final answer?
                  </label>
                  <input
                    type="date"
                    value={expectedDecisionDate}
                    onChange={(e) => {
                      setExpectedDecisionDate(e.target.value);
                      setNextActionDate(e.target.value);
                    }}
                    className="w-full sm:w-56 h-10 px-2.5 font-mono border border-zinc-200 rounded-md bg-white"
                  />
                  <QuickDateChips
                    value={expectedDecisionDate}
                    onChange={(d) => {
                      setExpectedDecisionDate(d);
                      setNextActionDate(d);
                    }}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                    What will you do before / after the meeting?
                  </label>
                  <input
                    type="text"
                    value={nextAction}
                    onChange={(e) => setNextAction(e.target.value)}
                    placeholder="Pick or type action..."
                    className="w-full h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {[
                      'Call right after Sunday meeting',
                      'Send Telugu elder-friendly video',
                      'Visit with President & Treasurer',
                    ].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setNextAction(s)}
                        className="min-h-[32px] px-2.5 py-1 rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-[11px] text-zinc-700"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3.2: COMMITTEE SAID YES (Zero redundant follow-up box!) */}
        {stepDef.id === 'D2_APPROVAL' && (
          <div className="space-y-4">
            <div className="p-3 rounded-md border border-emerald-200 bg-emerald-50/50 text-emerald-950 text-xs">
              Once you save who approved, you can immediately set up the apartment in Ivakus and
              invite the first resident.
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1.5">
                Who gave the final Yes?
              </label>
              {committeeLinked.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {committeeLinked.map(({ link, contact }) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => setApprovalContact(`${contact!.fullName} (${link.role})`)}
                      className={`min-h-[38px] px-3 py-1 rounded border text-xs font-medium ${
                        approvalContact.includes(contact!.fullName)
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {contact!.fullName} · {link.role}
                    </button>
                  ))}
                </div>
              )}
              <input
                type="text"
                value={approvalContact}
                onChange={(e) => setApprovalContact(e.target.value)}
                placeholder="e.g. Suresh Reddy (Secretary)"
                className="w-full h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
              />
            </div>
          </div>
        )}

        {/* STEP 3.3: APP SETUP & FIRST RESIDENT (Follow-up ONLY if Blocker toggled!) */}
        {stepDef.id === 'D3_LIVE_SETUP' && (
          <div className="space-y-4">
            <div className="p-2.5 rounded-md border border-sky-200 bg-sky-50/60 text-[11px] text-sky-900 flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-sky-700 shrink-0" />
              <span>
                Finish all 4 checks below and make sure at least 1 resident joins before marking
                Onboarded.
              </span>
            </div>

            {onboarding ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { key: 'communityLinked' as const, label: '1. Apartment created in app' },
                  {
                    key: 'committeeOwnerVerified' as const,
                    label: '2. Committee member logged in',
                  },
                  { key: 'flatsConfigured' as const, label: '3. Flats & maintenance entered' },
                  { key: 'invitePathTested' as const, label: '4. Invite link / QR tested' },
                ].map((chk) => {
                  const checked = onboarding.checks[chk.key];
                  return (
                    <button
                      key={chk.key}
                      type="button"
                      onClick={() =>
                        updateOnboardingChecks(building.id, { [chk.key]: !checked })
                      }
                      className={`min-h-[46px] p-3 rounded-md border text-left flex items-center gap-2.5 transition-colors ${
                        checked
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'border-zinc-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </div>
                      <span className="font-medium text-xs">{chk.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-3 rounded-md border border-amber-200 bg-amber-50/60 text-xs text-amber-900">
                Save Step 3.2 (Committee Said Yes) first to unlock these 4 setup checks.
              </div>
            )}

            {onboarding && (
              <div className="p-3 rounded-md border border-zinc-200 bg-white space-y-2">
                <div className="text-[11px] font-semibold text-zinc-900">
                  Month-1 Trigger (Post at least 1 before leaving the building)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { key: 'firstNoticePosted' as const, label: '1st Welcome Notice posted' },
                    { key: 'ledgerOpened' as const, label: 'Maintenance Ledger opened' },
                    { key: 'inviteKitShared' as const, label: 'Lobby QR poster shared' },
                  ].map((item) => {
                    const checked = onboarding.checklist[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          updateOnboardingChecks(building.id, undefined, {
                            [item.key]: !checked,
                          })
                        }
                        className={`min-h-[40px] px-2.5 py-2 rounded border text-left flex items-center gap-2 text-[11px] transition-colors ${
                          checked
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950 font-medium'
                            : 'bg-zinc-50/50 border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        <div
                          className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'border-zinc-300 bg-white'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5" />}
                        </div>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="p-3 rounded-md border border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                <span className="text-zinc-600">Residents joined so far: </span>
                <strong className="font-mono tabular-nums text-zinc-900">
                  {adoption?.residentsJoined ?? 0}
                </strong>
                <span className="text-zinc-500">
                  {' '}
                  (≥1 resident + 1st bill/notice required)
                </span>
              </div>
              {onboarding && !onboarding.verifiedAt && (
                <button
                  type="button"
                  onClick={() => verifyBuildingOnboarding(building.id)}
                  className="h-8 px-3 rounded bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium"
                >
                  Verify Setup
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-zinc-100 space-y-2">
              <button
                type="button"
                onClick={() => setSetupBlockedOpen((v) => !v)}
                className="text-[11px] font-medium text-amber-800 hover:text-amber-950 underline"
              >
                {setupBlockedOpen
                  ? 'Clear problem & continue setup'
                  : 'Setup stuck? Note what is stopping it'}
              </button>

              {setupBlockedOpen && (
                <div className="p-3 rounded-md border border-amber-200 bg-amber-50/50 space-y-3">
                  <TapChoiceGroup
                    value={setupPendingReason}
                    onChange={setSetupPendingReason}
                    options={[
                      { value: 'Committee representative unavailable', label: 'Committee busy' },
                      { value: 'Apartment details pending', label: 'Waiting for flat list' },
                      { value: 'Committee access pending', label: 'Admin login pending' },
                      { value: 'Technical issue', label: 'App / tech issue' },
                      { value: 'Other', label: 'Other' },
                    ]}
                  />
                  {setupPendingReason === 'Other' && (
                    <input
                      type="text"
                      value={setupPendingReasonOther}
                      onChange={(e) => setSetupPendingReasonOther(e.target.value)}
                      placeholder="Write what is stopping setup..."
                      className="w-full h-9 px-2.5 border border-amber-300 rounded bg-white"
                    />
                  )}
                  <ContextualNextStep
                    label="When will you clear this?"
                    nextAction={nextAction}
                    setNextAction={setNextAction}
                    nextActionDate={nextActionDate}
                    setNextActionDate={setNextActionDate}
                    suggestions={[
                      'Collect flat list from Secretary',
                      'Help President install & log in',
                      'Share Resident QR in apartment WhatsApp',
                    ]}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAGE 4: VERIFIED ONBOARDED */}
        {stepDef.id === 'V1_VERIFIED_ONBOARDED' && (
          <div className="p-3.5 rounded-md border border-emerald-200 bg-emerald-50/60 text-xs text-emerald-950 space-y-1.5">
            <div className="font-semibold">Live Onboarded Apartment</div>
            <div className="text-emerald-800">
              Setup checked · Committee logged in · {adoption?.residentsJoined ?? 0} residents
              joined ({adoption?.weeklyActiveResidents ?? 0} weekly active).
            </div>
          </div>
        )}
      </fieldset>

      {/* Bottom Action Footer — Thumb-Friendly Full-Width Controls on Mobile */}
      <div className="pt-3 border-t border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onLogActivityForSubStage(stepDef.primarySubStage)}
            className="min-h-[40px] px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700"
          >
            + Log Call / Visit
          </button>

          {(stepStatus === 'completed' || stepStatus === 'skipped') && !isLocked && (
            <button
              type="button"
              onClick={onReopenStep}
              className="min-h-[40px] px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-600 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Edit Step</span>
            </button>
          )}
        </div>

        {!isLocked && stepDef.stage !== 'VERIFIED_ONBOARDED' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleStepSubmit(true)}
              className="min-h-[42px] px-3.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700"
            >
              Save
            </button>

            <button
              type="button"
              onClick={() => handleStepSubmit(false)}
              className="flex-1 sm:flex-none min-h-[42px] px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {stepDef.id === 'D3_LIVE_SETUP' && setupBlockedOpen
                  ? 'Save Blocker'
                  : nextStepInStage
                    ? `Done → ${nextStepInStage.shortTitle}`
                    : 'Save & Finish'}
              </span>
            </button>

            {nextStage && readyToAdvanceStage && (
              <button
                type="button"
                onClick={() => onRequestAdvanceStage(nextStage)}
                className="w-full sm:w-auto min-h-[42px] px-4 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center justify-center gap-1"
              >
                <span>Move to {getStageMeta(nextStage).shortLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const ContextualNextStep: React.FC<{
  label: string;
  nextAction: string;
  setNextAction: (val: string) => void;
  nextActionDate: string;
  setNextActionDate: (val: string) => void;
  suggestions: string[];
}> = ({ label, nextAction, setNextAction, nextActionDate, setNextActionDate, suggestions }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100">
      <div>
        <label className="block text-[11px] font-medium text-zinc-700 mb-1">{label}</label>
        <input
          type="text"
          value={nextAction}
          onChange={(e) => setNextAction(e.target.value)}
          placeholder="Tap suggestion below or type..."
          className="w-full h-10 px-2.5 border border-zinc-200 rounded-md bg-white"
        />
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setNextAction(s)}
              className="min-h-[32px] px-2.5 py-1 rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-[11px] text-zinc-700"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-medium text-zinc-700 mb-1">Which date?</label>
        <input
          type="date"
          value={nextActionDate}
          onChange={(e) => setNextActionDate(e.target.value)}
          className="w-full h-10 px-2.5 font-mono border border-zinc-200 rounded-md bg-white"
        />
        <QuickDateChips value={nextActionDate} onChange={setNextActionDate} />
      </div>
    </div>
  );
};
