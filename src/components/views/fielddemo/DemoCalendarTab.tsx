import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import { ContactRole, DemoAppointment } from '../../../types/crm';
import {
  addDaysToKolkataDate,
  checkExecutiveSlotAvailability,
  DEMO_STANDARD_SLOTS,
  formatDateTime,
  formatShortDate,
  getExecutiveDemoAvailability,
  memberHasOperationalRole,
  PROTOTYPE_TODAY,
} from '../../../services/crmUtils';

export const DemoCalendarTab: React.FC = () => {
  const {
    state,
    currentUser,
    openBuilding,
    setApprovalCentreOpen,
    openMarketingStudioTab,
    bookFieldDemoAppointment,
    rescheduleOrUpdateDemo,
    updateDemoReminderConfig,
  } = useCrm();

  const isCoordinatorOrAdmin =
    memberHasOperationalRole(currentUser, 'Appointment Coordinator') ||
    memberHasOperationalRole(currentUser, 'Management / Admin');

  const salesExecutives = useMemo(
    () =>
      state.teamMembers.filter(
        (m) => m.active && memberHasOperationalRole(m, 'Sales Executive')
      ),
    [state.teamMembers]
  );

  const [selectedExecFilter, setSelectedExecFilter] = useState<string>(
    isCoordinatorOrAdmin ? 'ALL' : currentUser.id
  );
  const [startDateStr, setStartDateStr] = useState<string>(PROTOTYPE_TODAY);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Quick-book modal triggered when clicking an open slot
  const [slotModal, setSlotModal] = useState<{
    execId: string;
    execName: string;
    dateStr: string;
    timeSlot: string;
  } | null>(null);
  const [quickBuildingId, setQuickBuildingId] = useState<string>(state.buildings[0]?.id || '');
  const [quickDemoType, setQuickDemoType] = useState<'Physical' | 'Remote'>('Physical');
  const [quickContactName, setQuickContactName] = useState('');
  const [quickContactPhone, setQuickContactPhone] = useState('');

  const calendarDays = useMemo(
    () => [
      startDateStr,
      addDaysToKolkataDate(startDateStr, 1),
      addDaysToKolkataDate(startDateStr, 2),
      addDaysToKolkataDate(startDateStr, 3),
    ],
    [startDateStr]
  );

  const visibleExecutives = useMemo(() => {
    if (selectedExecFilter === 'ALL') return salesExecutives;
    const found = salesExecutives.filter((e) => e.id === selectedExecFilter);
    return found.length > 0 ? found : salesExecutives;
  }, [salesExecutives, selectedExecFilter]);

  const filteredDemos = useMemo(() => {
    return [...state.demos]
      .filter((d) => {
        if (selectedExecFilter !== 'ALL' && d.runById !== selectedExecFilter) return false;
        if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  }, [state.demos, selectedExecFilter, statusFilter]);

  const reminderCfg = state.demoReminderConfig || {
    defaultReminderMinutes: 120 as const,
    autoQueueConfirmationOnBooking: true,
    autoQueueReminderBeforeDemo: true,
  };

  const pendingDemoApprovals = (state.approvalQueue || []).filter(
    (a) =>
      a.status === 'Pending' &&
      (a.title.toLowerCase().includes('demo') || a.title.toLowerCase().includes('reminder'))
  ).length;

  const handleQuickBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotModal || !quickBuildingId) return;
    const b = state.buildings.find((x) => x.id === quickBuildingId);
    const res = bookFieldDemoAppointment({
      buildingId: quickBuildingId,
      contactName: quickContactName,
      contactPhone: quickContactPhone,
      attendeeRoles: ['President'] as ContactRole[],
      demoType: quickDemoType,
      dateStr: slotModal.dateStr,
      timeSlot: slotModal.timeSlot,
      location:
        quickDemoType === 'Remote'
          ? 'Google Meet / WhatsApp Video Demo'
          : `${b?.name || 'Apartment'} Lobby, ${b?.locality || 'Tirupati'}`,
      runById: slotModal.execId,
    });
    if (res.ok) {
      setSlotModal(null);
      setQuickContactName('');
      setQuickContactPhone('');
    }
  };

  const statusTone = (status: DemoAppointment['status']) => {
    if (status === 'Completed') return 'text-emerald-700';
    if (status === 'Cancelled' || status === 'No-show') return 'text-rose-700';
    if (status === 'Rescheduled') return 'text-amber-700';
    return 'text-burgundy-700';
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Central Demo Scheduling Calendar
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            {isCoordinatorOrAdmin
              ? 'All Sales Executives · Click any open slot to schedule · Double-booking strictly prevented'
              : `Personal Calendar for ${currentUser.name}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedExecFilter}
            disabled={!isCoordinatorOrAdmin}
            onChange={(e) => setSelectedExecFilter(e.target.value)}
            className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white disabled:opacity-70"
          >
            {isCoordinatorOrAdmin && <option value="ALL">All Sales Executives</option>}
            {salesExecutives.map((exec) => (
              <option key={exec.id} value={exec.id}>
                {exec.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={startDateStr}
            onChange={(e) => setStartDateStr(e.target.value)}
            className="h-8 px-2.5 text-xs font-mono border border-zinc-200 rounded-md bg-white"
          />

          <button
            type="button"
            onClick={() => setStartDateStr(PROTOTYPE_TODAY)}
            className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700"
          >
            Today
          </button>
        </div>
      </div>

      {/* Multi-Day Executive Slot Grid */}
      <div className="space-y-4">
        {visibleExecutives.map((exec) => {
          const avail = getExecutiveDemoAvailability(exec);
          return (
            <div
              key={exec.id}
              className="bg-white border border-zinc-200 rounded-lg overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-burgundy-700" />
                  <div>
                    <span className="text-xs font-semibold text-zinc-900">{exec.name}</span>
                    <span className="text-[11px] text-zinc-500 ml-2 font-mono">
                      {avail.workingDays.join(', ')} · {avail.startTime}–{avail.endTime} ·{' '}
                      {avail.slotDurationMinutes}m slots
                    </span>
                  </div>
                </div>
                <span className="text-[11px] text-zinc-500">
                  Territories: {exec.assignedLocalities.slice(0, 4).join(', ')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-zinc-200">
                {calendarDays.map((dayStr) => {
                  const dayDemos = state.demos.filter(
                    (d) =>
                      d.runById === exec.id &&
                      d.scheduledAt.slice(0, 10) === dayStr &&
                      d.status !== 'Cancelled'
                  );
                  return (
                    <div key={dayStr} className="p-3 space-y-2">
                      <div className="flex items-center justify-between pb-1.5 border-b border-zinc-100">
                        <span className="text-xs font-semibold text-zinc-900 font-mono">
                          {formatShortDate(dayStr)}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500">
                          {dayDemos.length} booked
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {DEMO_STANDARD_SLOTS.map((slot) => {
                          const check = checkExecutiveSlotAvailability({
                            executive: exec,
                            dateStr: dayStr,
                            timeSlot: slot,
                            demos: state.demos,
                          });
                          const matchedDemo = check.conflictingDemo;
                          const matchedBuilding = matchedDemo
                            ? state.buildings.find((b) => b.id === matchedDemo.buildingId)
                            : undefined;

                          if (matchedDemo) {
                            return (
                              <div
                                key={slot}
                                className="p-2 rounded border border-burgundy-200 bg-burgundy-50/60 text-[11px] space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-1 font-mono">
                                  <span className="font-semibold text-burgundy-900">{slot}</span>
                                  <span className={`font-sans font-semibold ${statusTone(matchedDemo.status)}`}>
                                    {matchedDemo.status}
                                  </span>
                                </div>
                                <div className="font-medium text-zinc-900 truncate">
                                  {matchedBuilding?.name || matchedDemo.buildingId}
                                </div>
                                <div className="text-[10px] text-zinc-600 truncate">
                                  {matchedDemo.demoType || 'Physical'} ·{' '}
                                  {matchedDemo.confirmationStatus || 'Confirmed'}
                                </div>
                              </div>
                            );
                          }

                          if (!check.available) {
                            return (
                              <div
                                key={slot}
                                className="px-2 py-1 rounded border border-zinc-100 bg-zinc-50 text-[11px] font-mono text-zinc-400 flex items-center justify-between"
                              >
                                <span>{slot}</span>
                                <span className="font-sans text-[10px]">Off / Closed</span>
                              </div>
                            );
                          }

                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() =>
                                setSlotModal({
                                  execId: exec.id,
                                  execName: exec.name,
                                  dateStr: dayStr,
                                  timeSlot: slot,
                                })
                              }
                              className="w-full px-2 py-1.5 rounded border border-zinc-200 bg-white hover:border-burgundy-300 hover:bg-burgundy-50/30 text-[11px] font-mono text-zinc-700 flex items-center justify-between transition-colors"
                            >
                              <span>{slot}</span>
                              <span className="font-sans text-[10px] text-emerald-700 font-medium">
                                + Open Slot
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Appointment Communication & Reminder Automation Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-burgundy-700" />
              <h3 className="text-xs font-semibold text-zinc-900">
                Confirmation &amp; Pre-Demo Reminder Settings
              </h3>
            </div>
            <Settings2 className="w-3.5 h-3.5 text-zinc-400" />
          </div>

          <div className="space-y-2.5 text-xs">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                Pre-Demo Reminder Lead Time
              </label>
              <select
                value={reminderCfg.defaultReminderMinutes}
                onChange={(e) =>
                  updateDemoReminderConfig({
                    defaultReminderMinutes: Number(e.target.value) as 30 | 60 | 120 | 1440,
                  })
                }
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                <option value={30}>30 minutes before demo</option>
                <option value={60}>1 hour before demo</option>
                <option value={120}>2 hours before demo</option>
                <option value={1440}>24 hours before demo</option>
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-zinc-700">
              <input
                type="checkbox"
                checked={reminderCfg.autoQueueConfirmationOnBooking}
                onChange={(e) =>
                  updateDemoReminderConfig({ autoQueueConfirmationOnBooking: e.target.checked })
                }
                className="rounded border-zinc-300"
              />
              <span>Queue WhatsApp confirmation draft when demo is booked (RUL-07)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-zinc-700">
              <input
                type="checkbox"
                checked={reminderCfg.autoQueueReminderBeforeDemo}
                onChange={(e) =>
                  updateDemoReminderConfig({ autoQueueReminderBeforeDemo: e.target.checked })
                }
                className="rounded border-zinc-300"
              />
              <span>Queue pre-demo reminder nudge before appointment (RUL-08)</span>
            </label>
          </div>

          <div className="pt-2.5 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-amber-700 font-medium">
              WhatsApp Cloud: Configured, Not Connected ({pendingDemoApprovals} drafts queued)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setApprovalCentreOpen(true)}
                className="text-burgundy-700 hover:underline font-medium inline-flex items-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Approval Centre</span>
              </button>
              <button
                type="button"
                onClick={() => openMarketingStudioTab('automation')}
                className="text-zinc-600 hover:text-zinc-900 underline"
              >
                Automation Rules
              </button>
            </div>
          </div>
        </div>

        {/* All Booked Appointments Registry Table */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-zinc-900">
              Appointments Ledger ({filteredDemos.length})
            </h3>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-7 px-2 text-[11px] border border-zinc-200 rounded bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Rescheduled">Rescheduled</option>
              <option value="Completed">Completed</option>
              <option value="No-show">No-show</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-medium">
                  <th className="py-2 px-3">Date &amp; Time</th>
                  <th className="py-2 px-3">Apartment</th>
                  <th className="py-2 px-3">Executive</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredDemos.map((demo) => {
                  const b = state.buildings.find((x) => x.id === demo.buildingId);
                  const exec = state.teamMembers.find((m) => m.id === demo.runById);
                  return (
                    <tr key={demo.id} className="hover:bg-zinc-50/70">
                      <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap">
                        {formatDateTime(demo.scheduledAt)}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => b && openBuilding(b.id, 'opportunity')}
                          className="font-medium text-zinc-900 hover:text-burgundy-700 inline-flex items-center gap-1"
                        >
                          <span>{b?.name || demo.buildingId}</span>
                          <ExternalLink className="w-3 h-3 text-zinc-400" />
                        </button>
                        <div className="text-[10px] text-zinc-500">
                          {demo.contactName || 'Committee'} · {demo.contactPhone || b?.locality}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-zinc-700">{exec?.name}</td>
                      <td className="py-2.5 px-3 text-zinc-700">{demo.demoType || 'Physical'}</td>
                      <td className="py-2.5 px-3">
                        <span className={`font-semibold text-[11px] ${statusTone(demo.status)}`}>
                          {demo.outcomeLabel || demo.status}
                        </span>
                        <div className="text-[10px] text-zinc-500">
                          {demo.confirmationStatus || 'Confirmed'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                        {demo.status !== 'Completed' && demo.status !== 'Cancelled' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                rescheduleOrUpdateDemo(demo.id, {
                                  confirmationStatus: 'Confirmed',
                                })
                              }
                              className="text-[11px] text-emerald-700 hover:underline font-medium inline-flex items-center gap-0.5"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Confirm</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                rescheduleOrUpdateDemo(demo.id, {
                                  status: 'Cancelled',
                                  confirmationStatus: 'Declined',
                                })
                              }
                              className="text-[11px] text-rose-700 hover:underline font-medium inline-flex items-center gap-0.5"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Cancel</span>
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Quick Book Slot Modal */}
      {slotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <form
            onSubmit={handleQuickBookSubmit}
            className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">
                  Book Demo Slot · {slotModal.execName}
                </h3>
                <p className="text-[11px] text-zinc-500 font-mono">
                  <Clock className="w-3 h-3 inline mr-1" />
                  {slotModal.dateStr} at {slotModal.timeSlot}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSlotModal(null)}
                className="p-1 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Prospect Apartment *
                </label>
                <select
                  required
                  value={quickBuildingId}
                  onChange={(e) => setQuickBuildingId(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                >
                  {state.buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.estimatedFlats} flats · {b.locality})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Demo Type
                </label>
                <div className="grid grid-cols-2 gap-1 bg-zinc-50 p-0.5 rounded border border-zinc-200">
                  {(['Physical', 'Remote'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setQuickDemoType(mode)}
                      className={`h-8 rounded text-xs font-medium ${
                        quickDemoType === mode ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={quickContactName}
                  onChange={(e) => setQuickContactName(e.target.value)}
                  placeholder="Contact Name"
                  className="h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                />
                <input
                  type="tel"
                  value={quickContactPhone}
                  onChange={(e) => setQuickContactPhone(e.target.value)}
                  placeholder="Phone (+91...)"
                  className="h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
                />
              </div>
            </div>
            <div className="px-4 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSlotModal(null)}
                className="h-8 px-3 rounded border border-zinc-200 bg-white text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-8 px-3.5 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium"
              >
                Book Slot
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
