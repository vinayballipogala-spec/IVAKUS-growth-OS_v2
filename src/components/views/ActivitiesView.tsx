import React, { useMemo, useState } from 'react';
import { Plus, Search, Clock } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { ActivityType } from '../../types/crm';
import { ACTIVITY_TYPES_22, formatDateTime, isToday, isWithinDays } from '../../services/crmUtils';

const ACTIVITY_TYPES: ActivityType[] = ACTIVITY_TYPES_22;

export const ActivitiesView: React.FC = () => {
  const { state, openBuilding, logActivity } = useCrm();

  const [typeFilter, setTypeFilter] = useState('ALL');
  const [execFilter, setExecFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d'>('all');
  const [search, setSearch] = useState('');

  // Quick log drawer state
  const [showLogForm, setShowLogForm] = useState(false);
  const [buildingId, setBuildingId] = useState(state.buildings[0]?.id || '');
  const [actType, setActType] = useState<ActivityType>('Call');
  const [outcome, setOutcome] = useState('');
  const [notes, setNotes] = useState('');

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.activities
      .filter((a) => {
        if (typeFilter !== 'ALL' && a.type !== typeFilter) return false;
        if (execFilter !== 'ALL' && a.executiveId !== execFilter) return false;
        if (dateFilter === 'today' && !isToday(a.timestamp)) return false;
        if (dateFilter === '7d' && !isWithinDays(a.timestamp, 7)) return false;
        if (q) {
          const b = state.buildings.find((x) => x.id === a.buildingId);
          const hay = [a.outcome, a.notes, a.type, b?.name, b?.locality]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
  }, [state.activities, state.buildings, typeFilter, execFilter, dateFilter, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buildingId || !outcome.trim()) return;
    logActivity({
      buildingId,
      type: actType,
      outcome: outcome.trim(),
      notes: notes.trim() || outcome.trim(),
    });
    setOutcome('');
    setNotes('');
    setShowLogForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search activity notes or building..."
              className="w-full h-8 pl-8 pr-3 text-xs border border-zinc-200 rounded-md"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
          >
            <option value="ALL">All Types</option>
            {ACTIVITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={execFilter}
            onChange={(e) => setExecFilter(e.target.value)}
            className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
          >
            <option value="ALL">All Team Members</option>
            {state.teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
            {(['all', 'today', '7d'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDateFilter(d)}
                className={`px-2.5 py-1 rounded font-medium ${
                  dateFilter === d ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                }`}
              >
                {d === 'all' ? 'All' : d === 'today' ? 'Today' : '7 days'}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowLogForm((v) => !v)}
          className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Log Activity</span>
        </button>
      </div>

      {showLogForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-zinc-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Building
            </label>
            <select
              value={buildingId}
              onChange={(e) => setBuildingId(e.target.value)}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              {state.buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.locality})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Type</label>
            <select
              value={actType}
              onChange={(e) => setActType(e.target.value as ActivityType)}
              className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              {ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Outcome *
            </label>
            <input
              type="text"
              required
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="Summary of interaction"
              className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 h-9 rounded-md bg-burgundy-700 text-white text-xs font-medium"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setShowLogForm(false)}
              className="h-9 px-3 rounded-md border border-zinc-200 text-xs"
            >
              Cancel
            </button>
          </div>
          <div className="sm:col-span-4">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes (optional)"
              className="w-full h-8 px-3 text-xs border border-zinc-200 rounded-md"
            />
          </div>
        </form>
      )}

      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between text-xs">
          <span className="font-semibold text-zinc-900">
            Central Activity Log ({filteredActivities.length})
          </span>
          <span className="text-zinc-500">
            Same live records synced with Building timelines
          </span>
        </div>
        <div className="divide-y divide-zinc-100">
          {filteredActivities.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              No activities match your filters.
            </div>
          ) : (
            filteredActivities.map((act) => {
              const building = state.buildings.find((b) => b.id === act.buildingId);
              const exec = state.teamMembers.find((m) => m.id === act.executiveId);
              const contact = act.contactId
                ? state.contacts.find((c) => c.id === act.contactId)
                : undefined;

              return (
                <div
                  key={act.id}
                  className="p-3.5 hover:bg-zinc-50/70 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Clock className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-zinc-900">{act.type}</span>
                        <span className="text-zinc-300">·</span>
                        {building && (
                          <button
                            type="button"
                            onClick={() => openBuilding(building.id, 'activities')}
                            className="font-medium text-burgundy-700 hover:underline"
                          >
                            {building.name}
                          </button>
                        )}
                        <span className="text-zinc-500">({building?.locality})</span>
                      </div>
                      <div className="text-xs font-medium text-zinc-800">{act.outcome}</div>
                      <div className="text-xs text-zinc-600">{act.notes}</div>
                      <div className="text-[11px] text-zinc-400">
                        By {exec?.name || act.executiveId}
                        {contact ? ` · Contact: ${contact.fullName}` : ''}
                        {act.nextAction ? ` · Next: ${act.nextAction}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-[11px] text-zinc-500 whitespace-nowrap shrink-0">
                    {formatDateTime(act.timestamp)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
