import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Sparkles,
  Send,
  ShieldCheck,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { buildGrowthOsSnapshot } from '../../services/growthSnapshot';
import { ApprovalItemType, NavSection } from '../../types/crm';

interface ProposedAction {
  actionType:
    | 'APPROVAL_CAMPAIGN'
    | 'APPROVAL_WHATSAPP_BATCH'
    | 'APPROVAL_CALENDAR_PLAN'
    | 'APPROVAL_ASSET_DRAFT'
    | 'NAVIGATE'
    | string;
  title: string;
  description: string;
  channel: string;
  impactSummary: string;
  targetSection: string;
  draftHeadlineEn?: string | null;
  draftHeadlineTe?: string | null;
  draftBodyEn?: string | null;
  draftBodyTe?: string | null;
  targetBuildingIds?: string[] | null;
}

interface ManagerTurn {
  id: string;
  command: string;
  model?: string;
  summary?: string;
  keyFindings?: string[];
  proposedActions?: ProposedAction[];
  error?: string;
  queuedActionIndices?: number[];
}

const QUICK_COMMANDS: string[] = [
  'How many buildings did each scout discover this week?',
  'Which prospects are awaiting coordinator calls?',
  'How many demos are booked tomorrow?',
  'Which sales executive has the most available demo slots?',
  'Which demo appointments were missed or no-show?',
  'Which localities are generating the most demos?',
  'What percentage of completed demos convert into onboarded apartments?',
  'Analyse our acquisition performance',
  'Prepare WhatsApp follow-ups for approval',
  'Identify apartments with low resident activation',
];

export const AiGrowthManagerDrawer: React.FC = () => {
  const {
    state,
    currentUser,
    aiManagerOpen,
    setAiManagerOpen,
    pendingAiCommand,
    setPendingAiCommand,
    queueApprovalItem,
    setApprovalCentreOpen,
    setActiveSection,
    openDiscoveryPool,
    openMarketingStudioTab,
    openBuilding,
    pushToast,
  } = useCrm();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ManagerTurn[]>([]);

  const snapshot = useMemo(() => buildGrowthOsSnapshot(state), [state]);

  const runCommand = async (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd || loading) return;
    setLoading(true);
    setInput('');

    const turnId = `turn_${Date.now()}`;
    setTurns((prev) => [{ id: turnId, command: cmd }, ...prev]);

    try {
      const resp = await fetch('/api/gemini/growth-manager', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: cmd,
          contextSnapshot: snapshot,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI Growth Manager request failed.');
      }

      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId
            ? {
                ...t,
                model: data.model || 'gemini-4-hydrogen',
                summary: data.result?.summary || 'Analysis completed.',
                keyFindings: Array.isArray(data.result?.keyFindings)
                  ? data.result.keyFindings
                  : [],
                proposedActions: Array.isArray(data.result?.proposedActions)
                  ? data.result.proposedActions
                  : [],
                queuedActionIndices: [],
              }
            : t
        )
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not complete analysis.';
      setTurns((prev) =>
        prev.map((t) => (t.id === turnId ? { ...t, error: msg } : t))
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (aiManagerOpen && pendingAiCommand) {
      const cmd = pendingAiCommand;
      setPendingAiCommand(null);
      void runCommand(cmd);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiManagerOpen, pendingAiCommand]);

  if (!aiManagerOpen) return null;

  const navigateTarget = (targetSection: string, buildingIds?: string[] | null) => {
    if (buildingIds && buildingIds.length === 1 && state.buildings.some((b) => b.id === buildingIds[0])) {
      openBuilding(buildingIds[0]);
      setAiManagerOpen(false);
      return;
    }
    if (targetSection === 'discovery') {
      openDiscoveryPool();
      setAiManagerOpen(false);
      return;
    }
    if (targetSection === 'distribution' || targetSection === 'calendar' || targetSection === 'generator') {
      openMarketingStudioTab(targetSection);
      setAiManagerOpen(false);
      return;
    }
    const valid: NavSection[] = [
      'overview',
      'my_work',
      'field_demo',
      'buildings',
      'opportunities',
      'sales_kit',
      'activities',
      'team',
      'reports',
      'adoption',
      'adoption_kit',
      'marketing',
    ];
    if (valid.includes(targetSection as NavSection)) {
      setActiveSection(targetSection as NavSection);
      setAiManagerOpen(false);
    }
  };

  const handleQueueAction = (turnId: string, actionIdx: number, act: ProposedAction) => {
    const typeMap: Record<string, ApprovalItemType> = {
      APPROVAL_CAMPAIGN: 'CAMPAIGN_LAUNCH',
      APPROVAL_WHATSAPP_BATCH: 'WHATSAPP_BATCH',
      APPROVAL_CALENDAR_PLAN: 'CALENDAR_POST',
      APPROVAL_ASSET_DRAFT: 'ASSET_PUBLISH',
    };

    const previewEn = [act.draftHeadlineEn, act.draftBodyEn].filter(Boolean).join('\n');
    const previewTe = [act.draftHeadlineTe, act.draftBodyTe].filter(Boolean).join('\n');

    queueApprovalItem({
      itemType: typeMap[act.actionType] || 'CAMPAIGN_LAUNCH',
      title: act.title,
      summary: act.description,
      channel: act.channel || 'WhatsApp Business',
      proposedBy: 'AI Growth Manager',
      impactSummary: act.impactSummary,
      previewEn: previewEn || act.description,
      previewTe: previewTe || undefined,
      targetBuildingIds: act.targetBuildingIds || undefined,
    });

    setTurns((prev) =>
      prev.map((t) =>
        t.id === turnId
          ? { ...t, queuedActionIndices: [...(t.queuedActionIndices || []), actionIdx] }
          : t
      )
    );

    pushToast({
      type: 'success',
      title: 'Action prepared for Human Approval',
      detail: 'Inspect and approve it inside the Approval Centre before external dispatch.',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-zinc-900/35"
        onClick={() => setAiManagerOpen(false)}
      />
      <aside className="relative w-full max-w-2xl bg-white h-full border-l border-zinc-200 shadow-2xl flex flex-col z-10">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-burgundy-700 text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <h2 className="text-sm font-semibold text-zinc-900">
                AI Growth Manager
              </h2>
              <span className="text-[11px] font-mono text-zinc-500">
                · Context-grounded
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
              Reads live Tirupati CRM, Marketing Studio, Discovery Pool & Resident Adoption. Publishing requires human approval.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAiManagerOpen(false)}
            className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
            aria-label="Close AI Growth Manager"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Context Strip */}
        <div className="px-5 py-2 border-b border-zinc-200 bg-zinc-50 text-[11px] font-mono tabular-nums text-zinc-600 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span>
            Onboarded: {snapshot.sprintGoal.currentOnboardedApartments}/100 · Open Leads:{' '}
            {snapshot.pipeline.openOpportunities} · Overdue Tasks:{' '}
            {snapshot.urgency.overdueTasksCount} · Residents Joined:{' '}
            {snapshot.sprintGoal.currentResidentsJoined}/2000
          </span>
          <button
            type="button"
            onClick={() => {
              setAiManagerOpen(false);
              setApprovalCentreOpen(true);
            }}
            className="text-burgundy-700 hover:text-burgundy-800 font-sans font-semibold flex items-center gap-1"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Approvals ({snapshot.urgency.pendingHumanApprovalsCount})</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Quick Executive Commands */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              Executive Growth Commands
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  disabled={loading}
                  onClick={() => void runCommand(cmd)}
                  className="text-left px-3 py-2 rounded-md border border-zinc-200 bg-white hover:border-burgundy-700 hover:bg-burgundy-50/40 text-xs text-zinc-800 font-medium transition-colors disabled:opacity-50"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          {/* Results Stream */}
          {turns.length === 0 ? (
            <div className="border border-zinc-200 rounded-lg p-5 bg-zinc-50/60 text-xs text-zinc-600 space-y-2">
              <div className="font-semibold text-zinc-900">
                Single Growth OS Intelligence Interface ({currentUser.name})
              </div>
              <p className="leading-relaxed">
                Ask any strategic, sales, marketing, or adoption question across Tirupati. The Growth Manager analyses actual CRM records, recommends concrete priorities, and prepares campaigns or WhatsApp follow-ups directly into the Approval Centre.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {turns.map((turn) => (
                <div
                  key={turn.id}
                  className="border border-zinc-200 rounded-lg bg-white overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-900">
                      {turn.command}
                    </span>
                    {turn.model && (
                      <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                        {turn.model}
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-3">
                    {!turn.summary && !turn.error && (
                      <div className="flex items-center gap-2 text-xs text-zinc-600">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy-700" />
                        <span>Analysing live Growth OS metrics & Tirupati pipeline...</span>
                      </div>
                    )}

                    {turn.error && (
                      <div className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md p-3">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{turn.error}</span>
                      </div>
                    )}

                    {turn.summary && (
                      <div className="text-xs text-zinc-800 leading-relaxed whitespace-pre-line">
                        {turn.summary}
                      </div>
                    )}

                    {turn.keyFindings && turn.keyFindings.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          Key Findings
                        </div>
                        <ul className="space-y-1">
                          {turn.keyFindings.map((f, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-zinc-700 flex items-start gap-2"
                            >
                              <span className="text-burgundy-700 font-bold">·</span>
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {turn.proposedActions && turn.proposedActions.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-zinc-100">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                          <Layers className="w-3 h-3" />
                          <span>Prepared Actions (Human Approval Gate)</span>
                        </div>
                        {turn.proposedActions.map((act, idx) => {
                          const isQueued = turn.queuedActionIndices?.includes(idx);
                          const canQueueApproval = act.actionType !== 'NAVIGATE';
                          return (
                            <div
                              key={idx}
                              className="border border-zinc-200 rounded-md p-3 bg-zinc-50/70 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-xs font-semibold text-zinc-900">
                                    {act.title}
                                  </div>
                                  <div className="text-[11px] text-zinc-500">
                                    {act.channel} · {act.impactSummary}
                                  </div>
                                </div>
                              </div>
                              <p className="text-xs text-zinc-700">{act.description}</p>
                              {(act.draftBodyEn || act.draftBodyTe) && (
                                <div className="bg-white border border-zinc-200 rounded p-2 text-[11px] text-zinc-700 space-y-1">
                                  {act.draftBodyEn && (
                                    <div>
                                      <span className="font-semibold text-zinc-500">EN: </span>
                                      {act.draftBodyEn}
                                    </div>
                                  )}
                                  {act.draftBodyTe && (
                                    <div>
                                      <span className="font-semibold text-zinc-500">TE: </span>
                                      {act.draftBodyTe}
                                    </div>
                                  )}
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                {canQueueApproval && (
                                  <button
                                    type="button"
                                    disabled={isQueued}
                                    onClick={() => handleQueueAction(turn.id, idx, act)}
                                    className={`h-7 px-2.5 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${
                                      isQueued
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-burgundy-700 hover:bg-burgundy-800 text-white'
                                    }`}
                                  >
                                    {isQueued ? (
                                      <>
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Queued for Approval</span>
                                      </>
                                    ) : (
                                      <>
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                        <span>Prepare for Approval</span>
                                      </>
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigateTarget(act.targetSection, act.targetBuildingIds)
                                  }
                                  className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 flex items-center gap-1"
                                >
                                  <span>Open Module</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prompt Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runCommand(input);
          }}
          className="p-4 border-t border-zinc-200 bg-white flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask AI Growth Manager anything across pipeline, Tirupati localities, marketing or adoption..."
            className="flex-1 h-9 px-3 text-xs border border-zinc-200 rounded-md bg-zinc-50 focus:bg-white focus:outline-none focus:border-burgundy-700"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="h-9 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Ask</span>
          </button>
        </form>
      </aside>
    </div>
  );
};
