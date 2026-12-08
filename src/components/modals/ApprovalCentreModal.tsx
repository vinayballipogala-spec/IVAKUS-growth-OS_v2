import React, { useMemo, useState } from 'react';
import {
  X,
  ShieldCheck,
  Check,
  XCircle,
  Copy,
  Megaphone,
  ArrowRight,
  Info,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { isAssetPendingApproval, formatShortDate } from '../../services/crmUtils';

export const ApprovalCentreModal: React.FC = () => {
  const {
    state,
    approvalCentreOpen,
    setApprovalCentreOpen,
    approveApprovalItem,
    rejectApprovalItem,
    openMarketingStudioTab,
    pushToast,
  } = useCrm();

  const [tab, setTab] = useState<'pending' | 'history'>('pending');
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const queue = useMemo(() => state.approvalQueue || [], [state.approvalQueue]);
  const pendingItems = useMemo(
    () => queue.filter((q) => q.status === 'Pending'),
    [queue]
  );
  const historyItems = useMemo(
    () => queue.filter((q) => q.status !== 'Pending'),
    [queue]
  );
  const pendingAssets = useMemo(
    () => state.marketingAssets.filter((m) => isAssetPendingApproval(m.status)),
    [state.marketingAssets]
  );

  if (!approvalCentreOpen) return null;

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    pushToast({ type: 'info', title: `${label} copied to clipboard` });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-zinc-900/40"
        onClick={() => setApprovalCentreOpen(false)}
      />
      <div className="relative w-full max-w-3xl max-h-[88vh] bg-white rounded-lg border border-zinc-200 shadow-xl flex flex-col z-10 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-burgundy-700" />
              <h2 className="text-sm font-semibold text-zinc-900">
                Growth OS Approval Centre
              </h2>
              <span className="text-xs font-mono text-zinc-500">
                · {pendingItems.length} pending
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              AI prepares campaigns, calendar slots, and WhatsApp follow-ups; human sign-off is mandatory before external execution.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setApprovalCentreOpen(false)}
            className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
            aria-label="Close Approval Centre"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-nav */}
        <div className="px-5 pt-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setTab('pending')}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors ${
                tab === 'pending'
                  ? 'border-burgundy-700 text-burgundy-800'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Pending Approvals ({pendingItems.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors ${
                tab === 'history'
                  ? 'border-burgundy-700 text-burgundy-800'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Decision History ({historyItems.length})
            </button>
          </div>

          {pendingAssets.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setApprovalCentreOpen(false);
                openMarketingStudioTab('approval');
              }}
              className="mb-2 text-[11px] font-medium text-burgundy-700 hover:text-burgundy-800 flex items-center gap-1"
            >
              <Megaphone className="w-3 h-3" />
              <span>{pendingAssets.length} Assets in Studio Review</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Honest Execution Notice */}
        <div className="mx-5 mt-3 px-3 py-2 rounded-md border border-amber-200 bg-amber-50/70 text-[11px] text-amber-900 flex items-start gap-2">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
          <span>
            External Meta Ads and WhatsApp Business Cloud webhooks are currently <strong>Configured, Not Connected</strong>. Approving queues items cleanly in CRM logs and lets reps copy messages immediately without faking external delivery.
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {tab === 'pending' ? (
            pendingItems.length === 0 ? (
              <div className="border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-500">
                No pending approval requests. Ask the AI Growth Manager or generate a Campaign Package in Marketing Studio to queue work here.
              </div>
            ) : (
              pendingItems.map((item) => (
                <div
                  key={item.id}
                  className="border border-zinc-200 rounded-lg p-4 bg-white space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-mono text-zinc-500">
                        {item.itemType.replace(/_/g, ' ')} · {item.channel} · Proposed by{' '}
                        {item.proposedBy}
                      </div>
                      <h3 className="text-sm font-semibold text-zinc-900 mt-0.5">
                        {item.title}
                      </h3>
                    </div>
                    {item.budgetInr ? (
                      <span className="text-xs font-mono font-semibold text-zinc-800">
                        ₹{item.budgetInr.toLocaleString('en-IN')}/day
                      </span>
                    ) : null}
                  </div>

                  <p className="text-xs text-zinc-700">{item.summary}</p>
                  <div className="text-[11px] text-emerald-700 font-medium">
                    Impact: {item.impactSummary}
                  </div>

                  {(item.previewEn || item.previewTe) && (
                    <div className="border border-zinc-200 rounded-md bg-zinc-50 p-3 space-y-2 text-xs">
                      {item.previewEn && (
                        <div>
                          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            <span>English Copy Preview</span>
                            <button
                              type="button"
                              onClick={() => copyText(item.previewEn!, 'English preview')}
                              className="text-zinc-500 hover:text-zinc-900 flex items-center gap-1 normal-case font-normal"
                            >
                              <Copy className="w-3 h-3" /> Copy
                            </button>
                          </div>
                          <div className="text-zinc-800 whitespace-pre-line mt-0.5">
                            {item.previewEn}
                          </div>
                        </div>
                      )}
                      {item.previewTe && (
                        <div className="pt-2 border-t border-zinc-200">
                          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            <span>Telugu Copy Preview</span>
                            <button
                              type="button"
                              onClick={() => copyText(item.previewTe!, 'Telugu preview')}
                              className="text-zinc-500 hover:text-zinc-900 flex items-center gap-1 normal-case font-normal"
                            >
                              <Copy className="w-3 h-3" /> Copy
                            </button>
                          </div>
                          <div className="text-zinc-800 whitespace-pre-line mt-0.5">
                            {item.previewTe}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                    <input
                      type="text"
                      value={notesById[item.id] || ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Optional approval / revision note..."
                      className="flex-1 h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-zinc-50 focus:bg-white focus:outline-none focus:border-burgundy-700"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => rejectApprovalItem(item.id, notesById[item.id])}
                        className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-medium text-zinc-700 flex items-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => approveApprovalItem(item.id, notesById[item.id])}
                        className="h-8 px-3 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve & Queue</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : historyItems.length === 0 ? (
            <div className="border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-500">
              No past approval decisions logged yet.
            </div>
          ) : (
            historyItems.map((item) => (
              <div
                key={item.id}
                className="border border-zinc-200 rounded-lg p-3.5 bg-zinc-50/60 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-zinc-500">
                    {item.channel} · {item.decidedBy || 'Founder'} ·{' '}
                    {item.decidedAt ? formatShortDate(item.decidedAt) : 'Logged'}
                  </div>
                  <div className="text-xs font-semibold text-zinc-900 mt-0.5">
                    {item.title}
                  </div>
                  {item.decisionNote && (
                    <div className="text-[11px] text-zinc-600 mt-0.5">
                      Note: {item.decisionNote}
                    </div>
                  )}
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    item.status === 'Rejected' ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {item.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
