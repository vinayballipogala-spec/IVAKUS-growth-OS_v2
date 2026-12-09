import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  MapPin,
  Phone,
  Video,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import { ContactRole, DemoAppointment, DemoOutcomeLabel } from '../../../types/crm';
import {
  addDaysToKolkataDate,
  formatDateTime,
  memberHasOperationalRole,
  PROTOTYPE_TODAY,
} from '../../../services/crmUtils';

const OUTCOME_LABELS: DemoOutcomeLabel[] = [
  'Demo completed',
  'Interested',
  'Committee discussion required',
  'Customer unavailable',
  'No-show',
  'Rescheduled',
  'Not interested',
];

const FEATURE_OPTIONS = [
  'Money Ledger & UPI Approval',
  'Official Notices & Polls',
  'Documents Vault',
  'Resident Chat',
  'Senior-Friendly Bilingual View',
];

export const SalesExecWorkspaceTab: React.FC = () => {
  const { state, currentUser, openBuilding, recordFieldDemoOutcome } = useCrm();

  const isAdminOrCoordinator =
    memberHasOperationalRole(currentUser, 'Management / Admin') ||
    memberHasOperationalRole(currentUser, 'Appointment Coordinator');

  const salesExecutives = useMemo(
    () =>
      state.teamMembers.filter(
        (m) => m.active && memberHasOperationalRole(m, 'Sales Executive')
      ),
    [state.teamMembers]
  );

  const [execId, setExecId] = useState<string>(() =>
    memberHasOperationalRole(currentUser, 'Sales Executive')
      ? currentUser.id
      : salesExecutives[0]?.id || currentUser.id
  );
  const [scopeFilter, setScopeFilter] = useState<'upcoming' | 'today' | 'completed'>('upcoming');
  const [activeOutcomeDemo, setActiveOutcomeDemo] = useState<DemoAppointment | null>(null);

  // Outcome Form State
  const [outcomeLabel, setOutcomeLabel] = useState<DemoOutcomeLabel>('Demo completed');
  const [attendeeRoles, setAttendeeRoles] = useState<ContactRole[]>(['President']);
  const [featuresShown, setFeaturesShown] = useState<string[]>([
    'Money Ledger & UPI Approval',
    'Official Notices & Polls',
  ]);
  const [objectionsText, setObjectionsText] = useState('');
  const [decisionTimeline, setDecisionTimeline] = useState('Within 3 days after committee meeting');
  const [nextStep, setNextStep] = useState('Follow up with committee for onboarding approval');
  const [followUpDate, setFollowUpDate] = useState(addDaysToKolkataDate(PROTOTYPE_TODAY, 2));
  const [remarks, setRemarks] = useState('');

  const myDemos = useMemo(() => {
    return state.demos
      .filter((d) => {
        if (execId !== 'ALL' && d.runById !== execId) return false;
        if (scopeFilter === 'today') {
          return d.scheduledAt.slice(0, 10) === PROTOTYPE_TODAY && d.status !== 'Cancelled';
        }
        if (scopeFilter === 'completed') {
          return d.status === 'Completed' || d.status === 'No-show';
        }
        return d.status === 'Scheduled' || d.status === 'Rescheduled';
      })
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  }, [state.demos, execId, scopeFilter]);

  const openOutcomeLogger = (demo: DemoAppointment) => {
    setActiveOutcomeDemo(demo);
    setOutcomeLabel('Demo completed');
    setAttendeeRoles(demo.attendeeRoles?.length ? demo.attendeeRoles : ['President']);
    setFeaturesShown(['Money Ledger & UPI Approval', 'Official Notices & Polls']);
    setObjectionsText('');
    setDecisionTimeline('Within 3 days after committee meeting');
    setNextStep('Follow up with committee for onboarding approval');
    setFollowUpDate(addDaysToKolkataDate(PROTOTYPE_TODAY, 2));
    setRemarks('');
  };

  const toggleFeature = (feat: string) => {
    setFeaturesShown((prev) =>
      prev.includes(feat) ? prev.filter((x) => x !== feat) : [...prev, feat]
    );
  };

  const toggleRole = (role: ContactRole) => {
    setAttendeeRoles((prev) =>
      prev.includes(role) ? prev.filter((x) => x !== role) : [...prev, role]
    );
  };

  const handleSaveOutcome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOutcomeDemo) return;
    recordFieldDemoOutcome(activeOutcomeDemo.id, {
      outcomeLabel,
      attendeeRoles,
      featuresShown,
      objectionsRaised: objectionsText
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      decisionTimeline,
      nextStep,
      followUpDate,
      remarks,
    });
    setActiveOutcomeDemo(null);
  };

  const execName =
    execId === 'ALL'
      ? 'All Executives'
      : state.teamMembers.find((m) => m.id === execId)?.name || currentUser.name;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Sales Executive Demo Workspace
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Viewing demos assigned to <span className="font-medium text-zinc-800">{execName}</span> · Prepare context, conduct demo &amp; record structured outcome
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdminOrCoordinator && (
            <select
              value={execId}
              onChange={(e) => setExecId(e.target.value)}
              className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
            >
              <option value="ALL">All Sales Executives</option>
              {salesExecutives.map((exec) => (
                <option key={exec.id} value={exec.id}>
                  {exec.name}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
            {(
              [
                ['upcoming', 'Upcoming / Scheduled'],
                ['today', "Today's Demos"],
                ['completed', 'Completed / Missed'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setScopeFilter(k)}
                className={`px-2.5 py-1 rounded text-xs font-medium ${
                  scopeFilter === k ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Demo Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {myDemos.length === 0 ? (
          <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-500">
            No appointments match this filter. Scheduled demos from the Appointment Coordinator appear here automatically.
          </div>
        ) : (
          myDemos.map((demo) => {
            const building = state.buildings.find((b) => b.id === demo.buildingId);
            const scoutRec = (state.scoutSubmissions || []).find(
              (s) => s.linkedBuildingId === demo.buildingId
            );
            const recentActs = state.activities
              .filter((a) => a.buildingId === demo.buildingId)
              .slice(0, 3);
            const linkedContacts = state.buildingContacts
              .filter((bc) => bc.buildingId === demo.buildingId)
              .map((bc) => ({
                role: bc.role,
                contact: state.contacts.find((c) => c.id === bc.contactId),
              }))
              .filter((x) => x.contact);

            const primaryContactPhone =
              demo.contactPhone || linkedContacts[0]?.contact?.phone || '';
            const primaryContactName =
              demo.contactName || linkedContacts[0]?.contact?.fullName || 'Committee Contact';

            return (
              <div
                key={demo.id}
                className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-semibold text-zinc-900">
                        {building?.name || demo.buildingId}
                      </h3>
                      <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                        {building?.estimatedFlats || '—'} flats · {building?.locality}
                      </span>
                    </div>
                    <div className="text-xs text-burgundy-700 font-medium font-mono mt-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDateTime(demo.scheduledAt)}</span>
                      <span>·</span>
                      <span className="font-sans inline-flex items-center gap-1">
                        {demo.demoType === 'Remote' && <Video className="w-3 h-3" />}
                        {demo.demoType || 'Physical'} Demo
                      </span>
                    </div>
                  </div>

                  <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                    {demo.outcomeLabel || demo.status}
                  </span>
                </div>

                {/* Address, GPS, Contact */}
                <div className="bg-zinc-50 border border-zinc-200/80 rounded-md p-3 space-y-1.5 text-xs">
                  <div className="flex items-start gap-1.5 text-zinc-700">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                    <div>
                      <div>{demo.location || building?.address}</div>
                      {building?.gpsCoords && (
                        <a
                          href={`https://maps.google.com/?q=${building.gpsCoords.lat},${building.gpsCoords.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-burgundy-700 hover:underline font-mono"
                        >
                          Open GPS Pin ({building.gpsCoords.lat}, {building.gpsCoords.lng})
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-200/60">
                    <span className="inline-flex items-center gap-1.5 text-zinc-800 font-medium">
                      <Phone className="w-3.5 h-3.5 text-burgundy-700" />
                      <span>{primaryContactName}</span>
                    </span>
                    {primaryContactPhone && (
                      <a
                        href={`tel:${primaryContactPhone.replace(/\s+/g, '')}`}
                        className="font-mono text-xs text-burgundy-700 hover:underline"
                      >
                        {primaryContactPhone}
                      </a>
                    )}
                  </div>
                </div>

                {/* Scout Observations & Prior Contact History */}
                <div className="space-y-1.5 text-[11px] text-zinc-600">
                  {scoutRec?.observations && (
                    <div>
                      <span className="font-semibold text-zinc-800">Scout Observation:</span>{' '}
                      {scoutRec.observations}
                    </div>
                  )}
                  {scoutRec?.coordinatorRemarks && (
                    <div>
                      <span className="font-semibold text-zinc-800">Coordinator Briefing:</span>{' '}
                      {scoutRec.coordinatorRemarks}
                    </div>
                  )}
                  {recentActs.length > 0 && (
                    <div className="pt-1 border-t border-zinc-100 space-y-1">
                      <div className="font-semibold text-zinc-700">Recent Contact History:</div>
                      {recentActs.map((act) => (
                        <div key={act.id} className="truncate text-zinc-500">
                          <span className="font-mono">{act.timestamp.slice(0, 10)}</span> ·{' '}
                          <span className="text-zinc-700">{act.type}:</span> {act.outcome}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-2">
                  {building && (
                    <button
                      type="button"
                      onClick={() => openBuilding(building.id, 'opportunity')}
                      className="text-xs text-zinc-600 hover:text-zinc-900 font-medium inline-flex items-center gap-1"
                    >
                      <span>Full CRM Record</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openOutcomeLogger(demo)}
                    className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5 ml-auto"
                  >
                    {demo.status === 'Completed' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <ClipboardCheck className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {demo.status === 'Completed' ? 'Update Demo Outcome' : 'Record Demo Outcome'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Outcome Modal */}
      {activeOutcomeDemo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <form
            onSubmit={handleSaveOutcome}
            className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">
                  Record Demo Outcome ·{' '}
                  {state.buildings.find((b) => b.id === activeOutcomeDemo.buildingId)?.name}
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Updates Demo Appointment, CRM Opportunity stage, Activity log &amp; Follow-up Task
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveOutcomeDemo(null)}
                className="text-xs text-zinc-500 hover:text-zinc-900"
              >
                Close
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Demo Outcome *
                </label>
                <select
                  value={outcomeLabel}
                  onChange={(e) => setOutcomeLabel(e.target.value as DemoOutcomeLabel)}
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white font-medium"
                >
                  {OUTCOME_LABELS.map((lbl) => (
                    <option key={lbl} value={lbl}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Attendees Present
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(['President', 'Secretary', 'Treasurer', 'Committee Member', 'Manager'] as ContactRole[]).map(
                    (role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => toggleRole(role)}
                        className={`px-2.5 py-1 rounded text-xs border ${
                          attendeeRoles.includes(role)
                            ? 'bg-burgundy-50 border-burgundy-300 text-burgundy-800 font-medium'
                            : 'border-zinc-200 text-zinc-600'
                        }`}
                      >
                        {role}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Ivakus Features Demonstrated
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FEATURE_OPTIONS.map((feat) => (
                    <button
                      key={feat}
                      type="button"
                      onClick={() => toggleFeature(feat)}
                      className={`px-2.5 py-1 rounded text-xs border ${
                        featuresShown.includes(feat)
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-medium'
                          : 'border-zinc-200 text-zinc-600'
                      }`}
                    >
                      {feat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Objections Raised (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={objectionsText}
                    onChange={(e) => setObjectionsText(e.target.value)}
                    placeholder="e.g. Elderly residents, Committee quorum"
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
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
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Next Action *
                  </label>
                  <input
                    type="text"
                    required
                    value={nextStep}
                    onChange={(e) => setNextStep(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Follow-up Date
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Detailed Remarks
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Committee reaction, treasurer UPI questions, setup blockers..."
                  className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-md"
                />
              </div>
            </div>

            <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveOutcomeDemo(null)}
                className="h-8 px-3 rounded border border-zinc-200 bg-white text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-8 px-4 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-semibold"
              >
                Save Outcome &amp; Sync CRM
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
