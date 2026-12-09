import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  GitMerge,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import { ContactRole, DemoAppointment, ScoutSubmission } from '../../../types/crm';
import {
  addDaysToKolkataDate,
  checkExecutiveSlotAvailability,
  DEMO_STANDARD_SLOTS,
  formatDateTime,
  getPrimaryOpportunity,
  memberHasOperationalRole,
  PROTOTYPE_TODAY,
} from '../../../services/crmUtils';

export const CoordinatorWorkspaceTab: React.FC = () => {
  const {
    state,
    currentUser,
    openBuilding,
    setApprovalCentreOpen,
    verifyScoutSubmissionAsNew,
    mergeScoutSubmissionIntoExisting,
    recordCoordinatorOutreach,
    bookFieldDemoAppointment,
    rescheduleOrUpdateDemo,
  } = useCrm();

  const [filterMode, setFilterMode] = useState<'awaiting' | 'interested' | 'duplicates' | 'all'>('awaiting');
  const [selectedSubId, setSelectedSubId] = useState<string>(
    () => (state.scoutSubmissions || [])[0]?.id || ''
  );

  // Outreach editor state (synced when clicking a row)
  const [remarksDraft, setRemarksDraft] = useState<Record<string, string>>({});

  // Booking form state for selected prospect
  const salesExecutives = useMemo(
    () =>
      state.teamMembers.filter(
        (m) => m.active && memberHasOperationalRole(m, 'Sales Executive')
      ),
    [state.teamMembers]
  );

  const [bookBuildingId, setBookBuildingId] = useState<string>('');
  const [bookSubmissionId, setBookSubmissionId] = useState<string>('');
  const [bookDemoType, setBookDemoType] = useState<'Physical' | 'Remote'>('Physical');
  const [bookExecId, setBookExecId] = useState<string>(salesExecutives[0]?.id || 'usr_ramesh');
  const [bookDateStr, setBookDateStr] = useState<string>(addDaysToKolkataDate(PROTOTYPE_TODAY, 1));
  const [bookTimeSlot, setBookTimeSlot] = useState<string>('11:30');
  const [bookLocation, setBookLocation] = useState<string>('');
  const [bookContactName, setBookContactName] = useState<string>('');
  const [bookContactPhone, setBookContactPhone] = useState<string>('');
  const [bookNotes, setBookNotes] = useState<string>('');
  const [bookError, setBookError] = useState<string>('');

  const [rescheduleTarget, setRescheduleTarget] = useState<DemoAppointment | null>(null);
  const [reschedDate, setReschedDate] = useState<string>(addDaysToKolkataDate(PROTOTYPE_TODAY, 1));
  const [reschedSlot, setReschedSlot] = useState<string>('11:30');
  const [reschedExecId, setReschedExecId] = useState<string>(salesExecutives[0]?.id || 'usr_ramesh');

  const submissions = state.scoutSubmissions || [];

  const filteredSubmissions = useMemo(() => {
    const sorted = [...submissions].sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
    if (filterMode === 'duplicates') {
      return sorted.filter((s) => s.verificationStatus === 'Duplicate Flagged');
    }
    if (filterMode === 'interested') {
      return sorted.filter((s) => s.coordinatorInterestedInDemo === 'Interested');
    }
    if (filterMode === 'awaiting') {
      return sorted.filter(
        (s) =>
          s.verificationStatus !== 'Merged' &&
          (!s.coordinatorPresidentContacted ||
            s.coordinatorInterestedInDemo === 'Pending' ||
            s.coordinatorInterestedInDemo === 'Callback Later')
      );
    }
    return sorted;
  }, [submissions, filterMode]);

  const selectedSub: ScoutSubmission | undefined = useMemo(
    () => submissions.find((s) => s.id === selectedSubId) || filteredSubmissions[0],
    [submissions, selectedSubId, filteredSubmissions]
  );

  // Also list unscheduled open CRM prospects (non-scout or website requests)
  const unscheduledCrmProspects = useMemo(() => {
    const scheduledBldIds = new Set(
      state.demos
        .filter((d) => d.status === 'Scheduled' || d.status === 'Rescheduled')
        .map((d) => d.buildingId)
    );
    return state.buildings
      .filter((b) => {
        const opp = getPrimaryOpportunity(state.opportunities, b.id);
        return (
          opp &&
          opp.disposition === 'OPEN' &&
          opp.stage !== 'VERIFIED_ONBOARDED' &&
          !scheduledBldIds.has(b.id)
        );
      })
      .slice(0, 20);
  }, [state.buildings, state.opportunities, state.demos]);

  const selectedBookExec =
    salesExecutives.find((m) => m.id === bookExecId) || salesExecutives[0];

  const availableSlotsForSelected = useMemo(() => {
    if (!selectedBookExec) return [];
    return DEMO_STANDARD_SLOTS.map((slot) => ({
      slot,
      ...checkExecutiveSlotAvailability({
        executive: selectedBookExec,
        dateStr: bookDateStr,
        timeSlot: slot,
        demos: state.demos,
      }),
    }));
  }, [selectedBookExec, bookDateStr, state.demos]);

  const openBookingForSubmission = (sub: ScoutSubmission) => {
    setSelectedSubId(sub.id);
    if (!sub.linkedBuildingId) return;
    const b = state.buildings.find((x) => x.id === sub.linkedBuildingId);
    setBookBuildingId(sub.linkedBuildingId);
    setBookSubmissionId(sub.id);
    setBookContactName(sub.committeeContactName || '');
    setBookContactPhone(sub.committeeContactPhone || sub.watchmanPhone || '');
    setBookLocation(
      bookDemoType === 'Remote'
        ? 'Google Meet / WhatsApp Video Demo'
        : `${b?.name || sub.buildingName} Lobby, ${sub.locality}`
    );
    setBookError('');
  };

  const openBookingForCrmBuilding = (buildingId: string) => {
    const b = state.buildings.find((x) => x.id === buildingId);
    if (!b) return;
    const links = state.buildingContacts.filter((bc) => bc.buildingId === b.id);
    const dmLink = links.find((l) => l.isDecisionMaker) || links[0];
    const contact = dmLink ? state.contacts.find((c) => c.id === dmLink.contactId) : undefined;
    setBookBuildingId(b.id);
    setBookSubmissionId('');
    setBookContactName(contact?.fullName || '');
    setBookContactPhone(contact?.phone || '');
    setBookLocation(
      bookDemoType === 'Remote'
        ? 'Google Meet / WhatsApp Video Demo'
        : `${b.name} Lobby, ${b.locality}`
    );
    setBookError('');
  };

  const handleBookDemo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookBuildingId) {
      setBookError('Select a prospect building first.');
      return;
    }
    const res = bookFieldDemoAppointment({
      buildingId: bookBuildingId,
      submissionId: bookSubmissionId || undefined,
      contactName: bookContactName,
      contactPhone: bookContactPhone,
      attendeeRoles: ['President'] as ContactRole[],
      demoType: bookDemoType,
      dateStr: bookDateStr,
      timeSlot: bookTimeSlot,
      location:
        bookLocation.trim() ||
        (bookDemoType === 'Remote' ? 'Google Meet / WhatsApp Video Demo' : 'Building Lobby'),
      runById: bookExecId,
      notes: bookNotes,
    });
    if (!res.ok) {
      setBookError(res.error || 'Unable to book slot.');
      return;
    }
    setBookError('');
    setBookNotes('');
  };

  const activeBookedDemos = useMemo(
    () =>
      state.demos
        .filter((d) => d.status === 'Scheduled' || d.status === 'Rescheduled')
        .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
    [state.demos]
  );

  const pendingApprovalsCount = (state.approvalQueue || []).filter((a) => a.status === 'Pending').length;

  return (
    <div className="space-y-5">
      {/* Top Coordinator Summary Bar */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Appointment Coordination Desk
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Coordinator: <span className="font-medium text-zinc-800">{currentUser.name}</span> · Verify scouted prospects, speak with President/Committee &amp; book conflict-free Sales Executive demos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
            {(
              [
                ['awaiting', `Awaiting Call (${submissions.filter((s) => s.verificationStatus !== 'Merged' && (!s.coordinatorPresidentContacted || s.coordinatorInterestedInDemo === 'Pending' || s.coordinatorInterestedInDemo === 'Callback Later')).length})`],
                ['duplicates', `Duplicates (${submissions.filter((s) => s.verificationStatus === 'Duplicate Flagged').length})`],
                ['interested', `Interested (${submissions.filter((s) => s.coordinatorInterestedInDemo === 'Interested').length})`],
                ['all', `All (${submissions.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterMode(k)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  filterMode === k
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setApprovalCentreOpen(true)}
            className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 whitespace-nowrap"
          >
            Approval Centre ({pendingApprovalsCount})
          </button>
        </div>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Scout Prospect Outreach Queue */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900">
                Scouted Buildings &amp; Outreach Log ({filteredSubmissions.length})
              </span>
              <span className="text-[11px] text-zinc-500">
                WhatsApp Cloud: Configured, Not Connected (drafts route to Approval Centre)
              </span>
            </div>

            <div className="divide-y divide-zinc-100 max-h-[620px] overflow-y-auto">
              {filteredSubmissions.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500">
                  No submissions in this filter. Scouts can capture new apartments in the Scout Capture tab.
                </div>
              ) : (
                filteredSubmissions.map((sub) => {
                  const currentRemark =
                    remarksDraft[sub.id] !== undefined
                      ? remarksDraft[sub.id]
                      : sub.coordinatorRemarks || '';
                  const isDup = sub.verificationStatus === 'Duplicate Flagged';
                  const isSelected = selectedSub?.id === sub.id;

                  return (
                    <div
                      key={sub.id}
                      onClick={() => setSelectedSubId(sub.id)}
                      className={`p-4 space-y-3 transition-colors ${
                        isSelected ? 'bg-burgundy-50/30' : 'hover:bg-zinc-50/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          {sub.photoDataUrl && (
                            <img
                              src={sub.photoDataUrl}
                              alt={sub.buildingName}
                              className="w-14 h-12 rounded object-cover border border-zinc-200 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold text-zinc-900">
                                {sub.buildingName}
                              </span>
                              <span className="text-[11px] text-zinc-500 font-mono tabular-nums">
                                {sub.estimatedFlats ? `${sub.estimatedFlats} flats` : 'Flats TBD'} · {sub.locality}
                              </span>
                            </div>
                            <div className="text-[11px] text-zinc-500 mt-0.5">
                              {sub.address} · Scout: {sub.scoutName} ({formatDateTime(sub.submittedAt)})
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`text-[11px] font-semibold ${
                              isDup
                                ? 'text-amber-700'
                                : sub.verificationStatus === 'Merged'
                                  ? 'text-zinc-500'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {sub.verificationStatus}
                          </span>
                          <div className="text-[10px] text-zinc-500 mt-0.5">
                            Calls: <span className="font-mono font-semibold">{sub.coordinatorCallCount || 0}</span>
                          </div>
                        </div>
                      </div>

                      {/* Contacts & Scout Observations */}
                      <div className="text-[11px] text-zinc-700 bg-zinc-50 border border-zinc-200/80 rounded p-2.5 space-y-1">
                        <div>
                          <span className="font-medium text-zinc-900">Scout Note:</span> {sub.observations}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 font-mono text-[11px]">
                          {sub.committeeContactPhone && (
                            <span className="text-zinc-900">
                              {sub.committeeContactRole || 'Committee'}:{' '}
                              {sub.committeeContactName || 'Name TBD'} · {sub.committeeContactPhone}
                            </span>
                          )}
                          {sub.watchmanPhone && (
                            <span className="text-zinc-600">
                              Gate: {sub.watchmanName || 'Watchman'} · {sub.watchmanPhone}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Duplicate Verification Actions */}
                      {isDup && (
                        <div className="border border-amber-300 bg-amber-50/70 rounded p-3 space-y-2">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                            <span>Duplicate Review Required — Raw Scout Record Preserved</span>
                          </div>
                          {sub.duplicateFlags.map((flag, i) => (
                            <div key={i} className="text-[11px] text-amber-900 flex items-center justify-between gap-2">
                              <span>
                                Match: <strong>{flag.targetName}</strong> ({flag.reason})
                              </span>
                              {flag.targetId.startsWith('bld_') && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    mergeScoutSubmissionIntoExisting(sub.id, flag.targetId);
                                  }}
                                  className="h-7 px-2.5 rounded border border-amber-300 bg-white hover:bg-amber-100 text-[11px] font-medium text-amber-900 inline-flex items-center gap-1 shrink-0"
                                >
                                  <GitMerge className="w-3 h-3" />
                                  <span>Merge into {flag.targetName.split(' ')[0]}</span>
                                </button>
                              )}
                            </div>
                          ))}
                          <div className="pt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                verifyScoutSubmissionAsNew(sub.id);
                              }}
                              className="h-7 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-[11px] font-medium"
                            >
                              Not a Duplicate — Create CRM Building
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Coordinator Outreach Controls */}
                      {!isDup && sub.verificationStatus !== 'Merged' && (
                        <div className="space-y-2 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                recordCoordinatorOutreach(sub.id, {
                                  logCallAttempt: true,
                                  presidentContacted: true,
                                  remarks: currentRemark,
                                });
                              }}
                              className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-800 inline-flex items-center gap-1"
                            >
                              <PhoneCall className="w-3 h-3 text-burgundy-700" />
                              <span>Log Call (+1)</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                recordCoordinatorOutreach(sub.id, {
                                  presidentContacted: !sub.coordinatorPresidentContacted,
                                  remarks: currentRemark,
                                });
                              }}
                              className={`h-7 px-2.5 rounded border text-[11px] font-medium inline-flex items-center gap-1 ${
                                sub.coordinatorPresidentContacted
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                  : 'border-zinc-200 bg-white text-zinc-700'
                              }`}
                            >
                              <UserCheck className="w-3 h-3" />
                              <span>President Spoken</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                recordCoordinatorOutreach(sub.id, {
                                  whatsappSent: !sub.coordinatorWhatsappSent,
                                  remarks: currentRemark,
                                });
                              }}
                              className={`h-7 px-2.5 rounded border text-[11px] font-medium inline-flex items-center gap-1 ${
                                sub.coordinatorWhatsappSent
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                  : 'border-zinc-200 bg-white text-zinc-700'
                              }`}
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>WhatsApp Shared</span>
                            </button>

                            <select
                              value={sub.coordinatorInterestedInDemo || 'Pending'}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                recordCoordinatorOutreach(sub.id, {
                                  interestedInDemo: e.target.value as ScoutSubmission['coordinatorInterestedInDemo'],
                                  remarks: currentRemark,
                                })
                              }
                              className="h-7 px-2 rounded border border-zinc-200 bg-white text-[11px] font-medium text-zinc-800"
                            >
                              <option value="Pending">Demo Interest: Pending</option>
                              <option value="Interested">Interested in Demo</option>
                              <option value="Callback Later">Callback Later</option>
                              <option value="Not Interested">Not Interested</option>
                            </select>

                            {sub.linkedBuildingId && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openBookingForSubmission(sub);
                                }}
                                className="h-7 px-2.5 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-[11px] font-medium inline-flex items-center gap-1 ml-auto"
                              >
                                <CalendarPlus className="w-3 h-3" />
                                <span>Book Demo Slot</span>
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={currentRemark}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                setRemarksDraft((prev) => ({
                                  ...prev,
                                  [sub.id]: e.target.value,
                                }))
                              }
                              placeholder="Coordinator notes (committee availability, objections, next call time)..."
                              className="flex-1 h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                recordCoordinatorOutreach(sub.id, { remarks: currentRemark });
                              }}
                              className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700"
                            >
                              Save Note
                            </button>
                            {sub.linkedBuildingId && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openBuilding(sub.linkedBuildingId!);
                                }}
                                className="h-8 px-2 text-burgundy-700 hover:underline text-[11px] font-medium inline-flex items-center gap-1"
                              >
                                <span>CRM</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Unscheduled Open CRM Prospects Quick Picker */}
          <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-900">
                All Open Unscheduled CRM Prospects ({unscheduledCrmProspects.length})
              </h3>
              <span className="text-[11px] text-zinc-500">Click to load into Demo Slot Booker</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {unscheduledCrmProspects.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => openBookingForCrmBuilding(b.id)}
                  className={`px-2.5 py-1.5 rounded border text-[11px] font-medium transition-colors ${
                    bookBuildingId === b.id
                      ? 'bg-burgundy-50 border-burgundy-300 text-burgundy-800'
                      : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {b.name} · {b.locality}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Slot-Checked Demo Booker + Active Bookings Control */}
        <div className="lg:col-span-5 space-y-4">
          <form
            onSubmit={handleBookDemo}
            className="bg-white border border-zinc-200 rounded-lg overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-zinc-200">
              <h3 className="text-sm font-semibold text-zinc-900">
                Schedule Sales Executive Demo
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Double-booking blocked automatically · Queues WhatsApp confirmation &amp; reminder in Approval Centre
              </p>
            </div>

            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Apartment Building *
                </label>
                <select
                  required
                  value={bookBuildingId}
                  onChange={(e) => openBookingForCrmBuilding(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                >
                  <option value="">Select apartment to schedule demo...</option>
                  {state.buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.estimatedFlats} flats · {b.locality})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Contact Name
                  </label>
                  <input
                    type="text"
                    value={bookContactName}
                    onChange={(e) => setBookContactName(e.target.value)}
                    placeholder="President / Secretary"
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={bookContactPhone}
                    onChange={(e) => setBookContactPhone(e.target.value)}
                    placeholder="+91 98480..."
                    className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Demo Mode
                  </label>
                  <div className="grid grid-cols-2 gap-1 bg-zinc-50 p-0.5 rounded-md border border-zinc-200">
                    {(['Physical', 'Remote'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setBookDemoType(mode);
                          if (mode === 'Remote') {
                            setBookLocation('Google Meet / WhatsApp Video Demo');
                          }
                        }}
                        className={`h-8 rounded text-xs font-medium ${
                          bookDemoType === mode
                            ? 'bg-white text-zinc-900 shadow-xs'
                            : 'text-zinc-500'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Assign Sales Executive
                  </label>
                  <select
                    value={bookExecId}
                    onChange={(e) => setBookExecId(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                  >
                    {salesExecutives.map((exec) => (
                      <option key={exec.id} value={exec.id}>
                        {exec.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Demo Date
                </label>
                <input
                  type="date"
                  value={bookDateStr}
                  min={PROTOTYPE_TODAY}
                  onChange={(e) => setBookDateStr(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
                />
              </div>

              {/* Slot Picker showing live conflict vs available */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-zinc-700">
                    Select Available Time Slot ({selectedBookExec?.name})
                  </label>
                  <span className="text-[10px] text-zinc-500">Red = Booked / Off</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {availableSlotsForSelected.map(({ slot, available, reason }) => {
                    const selected = bookTimeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={!available}
                        title={reason || 'Available slot'}
                        onClick={() => setBookTimeSlot(slot)}
                        className={`h-8 rounded text-xs font-mono tabular-nums border transition-colors ${
                          !available
                            ? 'border-rose-200 bg-rose-50 text-rose-400 line-through cursor-not-allowed'
                            : selected
                              ? 'border-burgundy-700 bg-burgundy-700 text-white font-semibold'
                              : 'border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Meeting Location / Video Link
                </label>
                <input
                  type="text"
                  value={bookLocation}
                  onChange={(e) => setBookLocation(e.target.value)}
                  placeholder="Apartment Lobby / Google Meet link"
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Briefing for Sales Executive
                </label>
                <input
                  type="text"
                  value={bookNotes}
                  onChange={(e) => setBookNotes(e.target.value)}
                  placeholder="President wants to see UPI ledger + Telugu notices"
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                />
              </div>

              {bookError && (
                <div className="p-2.5 rounded border border-rose-200 bg-rose-50 text-xs text-rose-800 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{bookError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full h-9 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-semibold"
              >
                Confirm &amp; Book Demo Slot
              </button>
            </div>
          </form>

          {/* Upcoming Booked Demos Quick Reschedule / Cancel */}
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-200">
              <h3 className="text-xs font-semibold text-zinc-900">
                Scheduled &amp; Upcoming Demos ({activeBookedDemos.length})
              </h3>
            </div>
            <div className="divide-y divide-zinc-100 max-h-72 overflow-y-auto">
              {activeBookedDemos.map((demo) => {
                const b = state.buildings.find((x) => x.id === demo.buildingId);
                const exec = state.teamMembers.find((m) => m.id === demo.runById);
                return (
                  <div key={demo.id} className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-zinc-900 truncate">
                          {b?.name || demo.buildingId}
                        </div>
                        <div className="text-[11px] text-zinc-500 font-mono mt-0.5">
                          {formatDateTime(demo.scheduledAt)} · {demo.demoType || 'Physical'} · {exec?.name}
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-emerald-700 shrink-0">
                        {demo.confirmationStatus || 'Confirmed'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(demo);
                          setReschedDate(demo.scheduledAt.slice(0, 10));
                          setReschedSlot(demo.scheduledAt.slice(11, 16));
                          setReschedExecId(demo.runById);
                        }}
                        className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700 inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Reschedule</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          rescheduleOrUpdateDemo(demo.id, {
                            status: 'Cancelled',
                            confirmationStatus: 'Declined',
                            reason: 'Cancelled by Coordinator',
                          })
                        }
                        className="h-7 px-2.5 rounded border border-rose-200 bg-white hover:bg-rose-50 text-[11px] font-medium text-rose-700 inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                      {demo.confirmationStatus !== 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() =>
                            rescheduleOrUpdateDemo(demo.id, {
                              confirmationStatus: 'Confirmed',
                            })
                          }
                          className="h-7 px-2.5 rounded border border-emerald-200 bg-emerald-50 text-[11px] font-medium text-emerald-800 inline-flex items-center gap-1 ml-auto"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Mark Confirmed</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">
                Reschedule Demo ·{' '}
                {state.buildings.find((b) => b.id === rescheduleTarget.buildingId)?.name}
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="text-xs text-zinc-500 hover:text-zinc-900"
              >
                Close
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Sales Executive
                </label>
                <select
                  value={reschedExecId}
                  onChange={(e) => setReschedExecId(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                >
                  {salesExecutives.map((exec) => (
                    <option key={exec.id} value={exec.id}>
                      {exec.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    New Date
                  </label>
                  <input
                    type="date"
                    value={reschedDate}
                    min={PROTOTYPE_TODAY}
                    onChange={(e) => setReschedDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    New Time Slot
                  </label>
                  <select
                    value={reschedSlot}
                    onChange={(e) => setReschedSlot(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md bg-white"
                  >
                    {DEMO_STANDARD_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="h-8 px-3 rounded border border-zinc-200 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = rescheduleOrUpdateDemo(rescheduleTarget.id, {
                    dateStr: reschedDate,
                    timeSlot: reschedSlot,
                    runById: reschedExecId,
                    status: 'Rescheduled',
                    reason: 'Rescheduled by Appointment Coordinator',
                  });
                  if (res.ok) setRescheduleTarget(null);
                }}
                className="h-8 px-3.5 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium"
              >
                Save New Slot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
