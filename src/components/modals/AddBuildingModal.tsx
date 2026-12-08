import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  AlertTriangle,
  UserCheck,
  Building2,
  ArrowRight,
  Camera,
  LocateFixed,
  Mic,
  Square,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  ContactRole,
  LeadSource,
  TirupatiLocality,
} from '../../types/crm';
import {
  COMMITTEE_ROLES,
  computeDiscoveryPriorityScore,
  computeSegment,
  CONTACT_ROLES,
  findClosestTirupatiLocality,
  findContactByPhone,
  findDuplicateCandidates,
  isOutOfSegmentFlats,
  LEAD_SOURCES,
  PROTOTYPE_TODAY,
  addWorkingDaysKolkata,
  TIRUPATI_LOCALITIES,
} from '../../services/crmUtils';

interface AddBuildingModalProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_NEXT_ACTIONS = [
  'Capture flat count & contact',
  'Call enquirer',
  'Field visit & watchman check',
  'Find committee contact',
  'Call committee member',
  'Send approved WhatsApp info',
];

const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

export const AddBuildingModal: React.FC<AddBuildingModalProps> = ({ open, onClose }) => {
  const { state, currentUser, createBuildingRecord, openBuilding, pushToast } = useCrm();

  // Essential Lead Details
  const [name, setName] = useState('');
  const [prospectSource, setProspectSource] = useState<LeadSource>('Field Sweep');
  const [sourceDetail, setSourceDetail] = useState('');
  const [locality, setLocality] = useState<TirupatiLocality>('Tiruchanur');
  const [assignedExecutiveId, setAssignedExecutiveId] = useState(currentUser.id);

  // Optional Progressive Info ("fill whatever you know now")
  const [estimatedFlats, setEstimatedFlats] = useState('');
  const [completionYear, setCompletionYear] = useState('');
  const [address, setAddress] = useState('');
  const [mapPinUrl, setMapPinUrl] = useState('');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | undefined>(undefined);

  // 15-Second Gate Quick-Capture state
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gateScanBusy, setGateScanBusy] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [showQuickNoteBar, setShowQuickNoteBar] = useState(false);
  const [quickGateNote, setQuickGateNote] = useState('');
  const [gateStatusText, setGateStatusText] = useState('');

  // Optional Contact / Enquirer
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<ContactRole>('Secretary');
  const [roleOther, setRoleOther] = useState('');
  const [reuseContactId, setReuseContactId] = useState<string | undefined>(undefined);

  // Next Action & Notes
  const [nextActionType, setNextActionType] = useState('Call enquirer');
  const [nextActionDate, setNextActionDate] = useState(
    addWorkingDaysKolkata(PROTOTYPE_TODAY, 1)
  );
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const duplicateMatches = useMemo(
    () => findDuplicateCandidates(state.buildings, name, locality),
    [state.buildings, name, locality]
  );

  const matchedExistingContact = useMemo(
    () => findContactByPhone(state.contacts, phone),
    [state.contacts, phone]
  );

  if (!open) return null;

  const parsedFlats = estimatedFlats.trim() ? Number(estimatedFlats) || 0 : 0;
  const outOfSegment = isOutOfSegmentFlats(parsedFlats);
  const segment = computeSegment(parsedFlats);
  const priorityPreview = computeDiscoveryPriorityScore({
    name,
    estimatedFlats: parsedFlats > 0 ? parsedFlats : null,
    completionYear: completionYear ? Number(completionYear) : undefined,
  });

  const resetForm = () => {
    setName('');
    setProspectSource('Field Sweep');
    setSourceDetail('');
    setLocality('Tiruchanur');
    setAssignedExecutiveId(currentUser.id);
    setEstimatedFlats('');
    setCompletionYear('');
    setAddress('');
    setMapPinUrl('');
    setGpsCoords(undefined);
    setQuickGateNote('');
    setShowQuickNoteBar(false);
    setGateStatusText('');
    setPhone('');
    setFullName('');
    setRole('Secretary');
    setRoleOther('');
    setReuseContactId(undefined);
    setNextActionType('Call enquirer');
    setNextActionDate(addWorkingDaysKolkata(PROTOTYPE_TODAY, 1));
    setNotes('');
    setErrorMsg('');
  };

  const applyGateScanFields = (data: {
    buildingName?: string | null;
    estimatedFlats?: number | null;
    localityGuess?: string | null;
    addressLandmark?: string | null;
    contactName?: string | null;
    contactPhone?: string | null;
    contactRole?: string | null;
    gatePhone?: string | null;
    watchmanName?: string | null;
    completionYear?: number | null;
    buildingType?: string | null;
    notes?: string | null;
    transcript?: string | null;
  }) => {
    if (data.buildingName) setName(data.buildingName);
    if (data.estimatedFlats && data.estimatedFlats > 0) {
      setEstimatedFlats(String(data.estimatedFlats));
    }
    if (data.completionYear && data.completionYear >= 1980) {
      setCompletionYear(String(data.completionYear));
    }
    if (data.localityGuess) {
      const matchedLoc = TIRUPATI_LOCALITIES.find(
        (loc) => loc.toLowerCase() === String(data.localityGuess).toLowerCase()
      );
      if (matchedLoc) setLocality(matchedLoc);
    }
    if (data.addressLandmark) setAddress(data.addressLandmark);
    const resolvedName = data.contactName || data.watchmanName;
    const resolvedPhone = data.contactPhone || data.gatePhone;
    if (resolvedName) setFullName(resolvedName);
    if (resolvedPhone) {
      setPhone(resolvedPhone);
      setReuseContactId(undefined);
    }
    if (data.contactRole) {
      const matchedRole = CONTACT_ROLES.find(
        (r) => r.toLowerCase() === String(data.contactRole).toLowerCase()
      );
      if (matchedRole) setRole(matchedRole);
    } else if (data.watchmanName && !data.contactName) {
      setRole('Watchman');
    }
    const mergedNote = data.notes || data.transcript;
    if (mergedNote) {
      setNotes((prev) => (prev.trim() ? `${prev.trim()} · ${mergedNote}` : mergedNote));
    }
  };

  const runGateScanApi = async (payload: {
    imageBase64?: string;
    imageMimeType?: string;
    audioBase64?: string;
    audioMimeType?: string;
    noteText?: string;
  }) => {
    setGateScanBusy(true);
    setGateStatusText('Reading building details...');
    try {
      const res = await fetch('/api/gemini/gate-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'Could not extract gate details');
      }
      applyGateScanFields({
        ...(json.fields || {}),
        transcript: json.transcript,
      });
      setGateStatusText('Fields auto-filled — review & save');
      pushToast({ type: 'success', title: 'Gate details extracted into form' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Quick scan failed';
      setGateStatusText(msg);
      pushToast({ type: 'error', title: msg });
    } finally {
      setGateScanBusy(false);
    }
  };

  const handleUseMyGps = () => {
    if (!navigator.geolocation) {
      pushToast({ type: 'error', title: 'GPS not available on this device' });
      return;
    }
    setGpsLoading(true);
    setGateStatusText('Locking GPS location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const nearestLocality = findClosestTirupatiLocality({ lat, lng });
        setGpsCoords({ lat, lng });
        setMapPinUrl(`https://maps.google.com/?q=${lat},${lng}`);
        setLocality(nearestLocality);
        setGpsLoading(false);
        setGateStatusText(`GPS locked · Snapped to ${nearestLocality}`);
        pushToast({ type: 'success', title: `GPS pin saved (${nearestLocality})` });
      },
      () => {
        setGpsLoading(false);
        setGateStatusText('GPS permission blocked — enter locality manually');
        pushToast({ type: 'error', title: 'Could not read GPS location' });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePhotoPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imageBase64 = await blobToBase64(file);
      await runGateScanApi({
        imageBase64,
        imageMimeType: file.type || 'image/jpeg',
      });
    } catch {
      pushToast({ type: 'error', title: 'Could not read image file' });
    }
  };

  const handleToggleVoiceRecord = async () => {
    if (isRecordingVoice && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingVoice(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setShowQuickNoteBar(true);
      setGateStatusText('Mic unavailable — type 1-line gate note below');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size > 0) {
          const audioBase64 = await blobToBase64(blob);
          await runGateScanApi({ audioBase64, audioMimeType: mimeType });
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingVoice(true);
      setGateStatusText('Listening... tap Stop when done speaking');
    } catch {
      setShowQuickNoteBar(true);
      setGateStatusText('Mic permission needed — or type quick gate note below');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim()) {
      setErrorMsg('Building name is required.');
      return;
    }
    if (role === 'Other' && fullName.trim() && !roleOther.trim()) {
      setErrorMsg('Please specify the contact role.');
      return;
    }

    const created = createBuildingRecord({
      name: name.trim(),
      locality,
      estimatedFlats: parsedFlats,
      flatCountSource: parsedFlats > 0 ? 'Physical Visit' : undefined,
      completionYear: completionYear.trim() ? Number(completionYear) || undefined : undefined,
      address: address.trim() || undefined,
      mapPinUrl: mapPinUrl.trim() || undefined,
      gpsCoords,
      prospectSource,
      sourceCampaignOrReferral: sourceDetail.trim() || prospectSource,
      assignedExecutiveId,
      notes: notes.trim() || undefined,
      contact: fullName.trim()
        ? {
            existingContactId: reuseContactId,
            fullName: fullName.trim(),
            phone: phone.trim(),
            role,
            roleOther: role === 'Other' ? roleOther.trim() : undefined,
            isDecisionMaker: COMMITTEE_ROLES.has(role),
            preferredLanguage: 'Telugu',
            preferredChannel: 'WhatsApp',
            contactPurpose: 'Sales follow-up',
            consentStatus: 'Granted',
            consentMethod:
              prospectSource === 'Meta' || prospectSource === 'Website'
                ? 'Web form'
                : prospectSource === 'WhatsApp'
                  ? 'WhatsApp reply'
                  : 'Verbal in person',
          }
        : undefined,
      nextAction: {
        type: nextActionType,
        dueDate: nextActionDate || PROTOTYPE_TODAY,
      },
    });

    resetForm();
    onClose();
    openBuilding(created.building.id, 'overview');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-2xl overflow-hidden my-4">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/70">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-burgundy-700" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">Add Building</h2>
              <p className="text-[11px] text-zinc-500">
                15-sec gate capture with GPS + nameboard snap, or fill manually below
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="text-zinc-400 hover:text-zinc-700 p-1"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* 15-Second Gate Quick-Capture Bar */}
          <div className="border border-zinc-200 rounded-lg bg-zinc-50/70 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-burgundy-700" />
                <span>15-Second Gate Quick-Capture</span>
              </div>
              {gateStatusText && (
                <span className="text-[11px] font-mono text-zinc-600 truncate">
                  {gateStatusText}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseMyGps}
                disabled={gpsLoading}
                className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {gpsLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy-700" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5 text-burgundy-700" />
                )}
                <span>{gpsCoords ? 'GPS Locked' : 'Use My GPS'}</span>
              </button>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoPicked}
                className="hidden"
              />
              <button
                type="button"
                disabled={gateScanBusy}
                onClick={() => photoInputRef.current?.click()}
                className="h-9 sm:h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {gateScanBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy-700" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-burgundy-700" />
                )}
                <span>Snap Nameboard / Card</span>
              </button>

              <button
                type="button"
                disabled={gateScanBusy}
                onClick={handleToggleVoiceRecord}
                className={`h-9 sm:h-8 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  isRecordingVoice
                    ? 'bg-rose-700 border-rose-700 text-white'
                    : 'border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800'
                }`}
              >
                {isRecordingVoice ? (
                  <Square className="w-3 h-3 fill-current" />
                ) : (
                  <Mic className="w-3.5 h-3.5 text-burgundy-700" />
                )}
                <span>{isRecordingVoice ? 'Stop Voice' : 'Voice Note'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowQuickNoteBar((v) => !v)}
                className="h-9 sm:h-8 px-2.5 rounded-md text-xs text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 whitespace-nowrap"
              >
                {showQuickNoteBar ? 'Hide text fill' : 'Or type 1 line'}
              </button>
            </div>

            {showQuickNoteBar && (
              <div className="flex items-center gap-2 pt-0.5">
                <input
                  type="text"
                  value={quickGateNote}
                  onChange={(e) => setQuickGateNote(e.target.value)}
                  placeholder="e.g. Sri Sai Arcade 32 flats Tiruchanur, watchman Venkat 9849012345"
                  className="flex-1 h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
                />
                <button
                  type="button"
                  disabled={gateScanBusy || !quickGateNote.trim()}
                  onClick={() => runGateScanApi({ noteText: quickGateNote.trim() })}
                  className="h-8 px-3 rounded-md bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-medium whitespace-nowrap shrink-0"
                >
                  Auto-Fill
                </button>
              </div>
            )}
          </div>

          {/* Core Required Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Building Name <span className="text-burgundy-700">*</span>
              </label>
              <input
                type="text"
                autoFocus
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sri Venkateswara Nilayam"
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Lead Source <span className="text-burgundy-700">*</span>
              </label>
              <select
                value={prospectSource}
                onChange={(e) => setProspectSource(e.target.value as LeadSource)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {LEAD_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Locality <span className="text-burgundy-700">*</span>
              </label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value as TirupatiLocality)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {TIRUPATI_LOCALITIES.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Campaign / Referrer{' '}
                <span className="text-[11px] text-zinc-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={sourceDetail}
                onChange={(e) => setSourceDetail(e.target.value)}
                placeholder="e.g. Dec Meta Ad / Referred by Sri Sai Secretary"
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Assigned Executive
              </label>
              <select
                value={assignedExecutiveId}
                onChange={(e) => setAssignedExecutiveId(e.target.value)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {state.teamMembers
                  .filter((m) => m.active && m.role !== 'Technical Lead')
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* Live Duplicate Warning */}
          {duplicateMatches.length > 0 && (
            <div className="p-2.5 rounded-md bg-amber-50 border border-amber-200 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-amber-900">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>Possible duplicate already in CRM</span>
              </div>
              {duplicateMatches.slice(0, 2).map((m) => (
                <div
                  key={m.building.id}
                  className="flex items-center justify-between text-[11px] text-amber-900 pl-5"
                >
                  <span>
                    {m.building.name} · {m.building.locality} ({m.building.estimatedFlats || '?'} flats)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      onClose();
                      openBuilding(m.building.id);
                    }}
                    className="underline font-medium hover:text-burgundy-700"
                  >
                    Open existing
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Optional Location & Size */}
          <div className="pt-3 border-t border-zinc-100 space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Building Size &amp; Location (Optional — leave blank if unknown)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Number of Flats
                </label>
                <input
                  type="number"
                  min={0}
                  value={estimatedFlats}
                  onChange={(e) => setEstimatedFlats(e.target.value)}
                  placeholder="Unknown"
                  className="w-full h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md"
                />
                <div
                  className={`mt-1 text-[10px] ${
                    outOfSegment ? 'text-amber-700 font-medium' : 'text-zinc-500'
                  }`}
                >
                  {parsedFlats > 0 ? segment : 'Segment: Unknown'} ·{' '}
                  <span
                    className={`font-semibold ${
                      priorityPreview.tier === 'A'
                        ? 'text-emerald-700'
                        : priorityPreview.tier === 'B'
                          ? 'text-amber-700'
                          : 'text-zinc-500'
                    }`}
                  >
                    Priority {priorityPreview.tier} ({priorityPreview.score}/100)
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Address / Landmark
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street or landmark..."
                  className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Map Pin URL
                </label>
                <input
                  type="text"
                  value={mapPinUrl}
                  onChange={(e) => setMapPinUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
                />
              </div>
            </div>
          </div>

          {/* Optional Initial Contact */}
          <div className="pt-3 border-t border-zinc-100 space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Initial Contact / Enquirer (Optional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setReuseContactId(undefined);
                  }}
                  placeholder="+91 98490 ..."
                  className="w-full h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Contact Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Name or Enquirer"
                  className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as ContactRole)}
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                >
                  {CONTACT_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {role === 'Other' && (
              <input
                type="text"
                value={roleOther}
                onChange={(e) => setRoleOther(e.target.value)}
                placeholder="Specify contact role..."
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            )}

            {matchedExistingContact && !reuseContactId && (
              <div className="p-2.5 rounded-md bg-sky-50 border border-sky-200 flex items-center justify-between gap-2 text-xs text-sky-900">
                <div className="flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                  <span>
                    Existing contact found: <strong>{matchedExistingContact.fullName}</strong> (
                    {matchedExistingContact.phone})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReuseContactId(matchedExistingContact.id);
                    setFullName(matchedExistingContact.fullName);
                    setPhone(matchedExistingContact.phone);
                  }}
                  className="px-2 py-1 rounded bg-sky-700 text-white text-[11px] font-medium shrink-0"
                >
                  Link Contact
                </button>
              </div>
            )}
          </div>

          {/* Next Action & Notes */}
          <div className="pt-3 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Next Action
              </label>
              <select
                value={nextActionType}
                onChange={(e) => setNextActionType(e.target.value)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {QUICK_NEXT_ACTIONS.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={nextActionDate}
                onChange={(e) => setNextActionDate(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Notes <span className="text-[11px] text-zinc-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any initial context from call, gate visit, or WhatsApp message..."
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-zinc-200 flex items-center justify-between gap-2">
            <span className="text-[11px] text-zinc-500">
              Starts in <strong>Prospecting</strong> and opens its sub-stage checklist immediately.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                className="h-9 px-3.5 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <span>Create Lead &amp; Open Pipeline</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
