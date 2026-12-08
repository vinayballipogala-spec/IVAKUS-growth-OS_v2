import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  LocateFixed,
  Mic,
  Sparkles,
  Square,
  AlertTriangle,
  X,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Building, TirupatiLocality } from '../../types/crm';
import {
  computeDiscoveryPriorityScore,
  findClosestTirupatiLocality,
  matchDiscoveryDuplicate,
  PROTOTYPE_TODAY,
  TIRUPATI_LOCALITIES,
  TIRUPATI_LOCALITY_CENTROIDS,
} from '../../services/crmUtils';

interface GateScannerModalProps {
  open: boolean;
  onClose: () => void;
}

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

export const GateScannerModal: React.FC<GateScannerModalProps> = ({ open, onClose }) => {
  const {
    state,
    currentUser,
    createBuildingRecord,
    addDiscoveryPoolItems,
    openBuilding,
    openDiscoveryPool,
    pushToast,
  } = useCrm();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanStatus, setScanStatus] = useState('Snap apartment nameboard, notice board, or visiting card');
  const [confidenceNote, setConfidenceNote] = useState('');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [quickTextNote, setQuickTextNote] = useState('');

  // Editable extracted fields
  const [name, setName] = useState('');
  const [locality, setLocality] = useState<TirupatiLocality>('Tiruchanur');
  const [estimatedFlats, setEstimatedFlats] = useState('');
  const [gatePhone, setGatePhone] = useState('');
  const [watchmanName, setWatchmanName] = useState('');
  const [completionYear, setCompletionYear] = useState('');
  const [buildingType, setBuildingType] = useState<Building['buildingType']>('Standalone Apartment');
  const [address, setAddress] = useState('');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | undefined>(undefined);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [notes, setNotes] = useState('');
  const [assignedExecId, setAssignedExecId] = useState(currentUser.id);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    };
  }, [photoPreviewUrl]);

  const parsedFlats = useMemo(() => {
    const n = Number(estimatedFlats);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  }, [estimatedFlats]);

  const parsedYear = useMemo(() => {
    const y = Number(completionYear);
    return Number.isFinite(y) && y >= 1980 && y <= 2030 ? Math.round(y) : undefined;
  }, [completionYear]);

  const priorityEval = useMemo(
    () =>
      computeDiscoveryPriorityScore({
        name: name || 'Standalone Apartment',
        estimatedFlats: parsedFlats,
        buildingType,
        source: 'Gate Photo Scan',
        completionYear: parsedYear,
      }),
    [name, parsedFlats, buildingType, parsedYear]
  );

  const duplicateCheck = useMemo(() => {
    if (!name.trim()) return { isDuplicate: false };
    return matchDiscoveryDuplicate(
      { name: name.trim(), locality, gpsCoords },
      state.buildings,
      state.discoveryPool || []
    );
  }, [name, locality, gpsCoords, state.buildings, state.discoveryPool]);

  if (!open) return null;

  const resetAll = () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoPreviewUrl(null);
    setScanBusy(false);
    setScanStatus('Snap apartment nameboard, notice board, or visiting card');
    setConfidenceNote('');
    setQuickTextNote('');
    setName('');
    setLocality('Tiruchanur');
    setEstimatedFlats('');
    setGatePhone('');
    setWatchmanName('');
    setCompletionYear('');
    setBuildingType('Standalone Apartment');
    setAddress('');
    setGpsCoords(undefined);
    setNotes('');
    setAssignedExecId(currentUser.id);
    setErrorMsg('');
  };

  const applyExtractedFields = (
    fields: {
      buildingName?: string | null;
      estimatedFlats?: number | null;
      localityGuess?: string | null;
      addressLandmark?: string | null;
      contactName?: string | null;
      contactPhone?: string | null;
      gatePhone?: string | null;
      watchmanName?: string | null;
      completionYear?: number | null;
      buildingType?: string | null;
      confidenceNote?: string | null;
      notes?: string | null;
    },
    transcript?: string
  ) => {
    if (fields.buildingName) setName(fields.buildingName);
    if (fields.estimatedFlats && fields.estimatedFlats > 0) {
      setEstimatedFlats(String(fields.estimatedFlats));
    }
    if (fields.localityGuess) {
      const matched = TIRUPATI_LOCALITIES.find(
        (l) => l.toLowerCase() === String(fields.localityGuess).toLowerCase()
      );
      if (matched) setLocality(matched);
    }
    if (fields.addressLandmark) setAddress(fields.addressLandmark);
    const bestPhone = fields.gatePhone || fields.contactPhone;
    if (bestPhone) setGatePhone(bestPhone);
    const bestContact = fields.watchmanName || fields.contactName;
    if (bestContact) setWatchmanName(bestContact);
    if (fields.completionYear && fields.completionYear >= 1980) {
      setCompletionYear(String(fields.completionYear));
    }
    if (
      fields.buildingType === 'Standalone Apartment' ||
      fields.buildingType === 'Multi-block Apartment' ||
      fields.buildingType === 'Builder Floor Society'
    ) {
      setBuildingType(fields.buildingType);
    }
    if (fields.confidenceNote) setConfidenceNote(fields.confidenceNote);
    const mergedNotes = [fields.notes, transcript].filter(Boolean).join(' · ');
    if (mergedNotes) setNotes(mergedNotes);
  };

  const callGateScan = async (payload: {
    imageBase64?: string;
    imageMimeType?: string;
    audioBase64?: string;
    audioMimeType?: string;
    noteText?: string;
  }) => {
    setScanBusy(true);
    setErrorMsg('');
    setScanStatus('Extracting name, flat count & gate phone with Gemini Vision...');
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
      applyExtractedFields(json.fields || {}, json.transcript);
      setScanStatus('Extracted in ~3s — review score & save');
      pushToast({ type: 'success', title: 'Gate nameboard extracted' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gate scan failed';
      setScanStatus(msg);
      setErrorMsg(msg);
      pushToast({ type: 'error', title: msg });
    } finally {
      setScanBusy(false);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoPreviewUrl(URL.createObjectURL(file));
    try {
      const imageBase64 = await blobToBase64(file);
      await callGateScan({
        imageBase64,
        imageMimeType: file.type || 'image/jpeg',
        noteText: quickTextNote.trim() || undefined,
      });
    } catch {
      pushToast({ type: 'error', title: 'Could not read image file' });
    }
  };

  const handleLockGps = () => {
    if (!navigator.geolocation) {
      pushToast({ type: 'error', title: 'Geolocation unavailable on this browser' });
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const nearest = findClosestTirupatiLocality({ lat, lng });
        setGpsCoords({ lat, lng });
        setLocality(nearest);
        setGpsBusy(false);
        pushToast({ type: 'success', title: `GPS pinned in ${nearest}` });
      },
      () => {
        setGpsBusy(false);
        pushToast({ type: 'error', title: 'GPS permission blocked' });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleToggleVoice = async () => {
    if (isRecordingVoice && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingVoice(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Microphone recording is unavailable in this browser — type a quick note below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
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
          await callGateScan({ audioBase64, audioMimeType: mimeType });
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingVoice(true);
      setScanStatus('Listening... tap Stop when finished');
    } catch {
      setErrorMsg('Microphone permission denied.');
    }
  };

  const hasQuotaGuardrailEvidence = Boolean(
    photoPreviewUrl || (parsedFlats && parsedFlats > 0) || gatePhone.trim()
  );

  const handleSaveToCrm = () => {
    if (!name.trim()) {
      setErrorMsg('Building name is required before saving.');
      return;
    }
    const coords = gpsCoords || TIRUPATI_LOCALITY_CENTROIDS[locality];
    const created = createBuildingRecord({
      name: name.trim(),
      locality,
      estimatedFlats: parsedFlats || 0,
      address: address.trim() || `${locality}, Tirupati`,
      buildingType,
      flatCountSource: 'Name Board',
      completionYear: parsedYear,
      prospectSource: 'Field Sweep',
      sourceCampaignOrReferral: 'Gate Photo Scanner',
      assignedExecutiveId: assignedExecId,
      gpsCoords: coords,
      mapPinUrl: `https://maps.google.com/?q=${coords.lat},${coords.lng}`,
      notes: [
        notes.trim(),
        `Gate Scanner Priority ${priorityEval.tier} (${priorityEval.score}/100)`,
      ]
        .filter(Boolean)
        .join(' · '),
      contact:
        gatePhone.trim() || watchmanName.trim()
          ? {
              fullName: watchmanName.trim() || `${name.trim()} Gate`,
              phone: gatePhone.trim() || '+91 00000 00000',
              role: 'Watchman',
              isDecisionMaker: false,
              preferredLanguage: 'Telugu',
              preferredChannel: 'Phone',
              contactPurpose: 'General enquiry',
              consentStatus: 'Pending',
              consentMethod: 'Not yet asked',
            }
          : undefined,
      nextAction: {
        type: 'Schedule visit',
        dueDate: PROTOTYPE_TODAY,
      },
    });
    resetAll();
    onClose();
    openBuilding(created.building.id, 'overview');
  };

  const handleSaveToPool = () => {
    if (!name.trim()) {
      setErrorMsg('Building name is required before saving.');
      return;
    }
    const coords = gpsCoords || TIRUPATI_LOCALITY_CENTROIDS[locality];
    const res = addDiscoveryPoolItems([
      {
        name: name.trim(),
        locality,
        address: address.trim() || `${locality}, Tirupati`,
        estimatedFlats: parsedFlats,
        completionYear: parsedYear,
        buildingType,
        source: 'Gate Photo Scan',
        gpsCoords: coords,
        mapsUri: `https://maps.google.com/?q=${coords.lat},${coords.lng}`,
        gatePhone: gatePhone.trim() || undefined,
        watchmanName: watchmanName.trim() || undefined,
        notes: notes.trim() || undefined,
      },
    ]);
    resetAll();
    onClose();
    if (res.addedCount > 0) {
      openDiscoveryPool();
    }
  };

  const tierStyle =
    priorityEval.tier === 'A'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : priorityEval.tier === 'B'
        ? 'bg-amber-50 border-amber-200 text-amber-800'
        : 'bg-zinc-100 border-zinc-200 text-zinc-700';

  return (
    <div className="fixed inset-0 z-50 bg-zinc-900/45 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto">
      <div className="bg-white border-t sm:border border-zinc-200 rounded-t-2xl sm:rounded-lg shadow-xl w-full max-w-xl overflow-hidden my-0 sm:my-4">
        <div className="sm:hidden flex justify-center pt-2 pb-0.5">
          <div className="w-9 h-1 rounded-full bg-zinc-300" />
        </div>

        {/* Header */}
        <div className="px-5 py-3 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/70">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-burgundy-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-zinc-900 truncate">
                Snap Gate / Nameboard Scanner
              </h2>
              <p className="text-[11px] text-zinc-500 truncate">{scanStatus}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              resetAll();
              onClose();
            }}
            className="p-1 text-zinc-400 hover:text-zinc-700"
            aria-label="Close gate scanner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* 1-Tap Capture Strip */}
          <div className="border border-zinc-200 rounded-lg bg-zinc-50/70 p-3 space-y-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSelect}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={scanBusy}
                onClick={() => fileInputRef.current?.click()}
                className="h-10 sm:h-9 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {scanBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                <span>{photoPreviewUrl ? 'Retake Gate Photo' : 'Snap Gate Photo'}</span>
              </button>

              <button
                type="button"
                disabled={gpsBusy}
                onClick={handleLockGps}
                className="h-10 sm:h-9 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {gpsBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy-700" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5 text-burgundy-700" />
                )}
                <span>{gpsCoords ? 'GPS Locked' : 'Lock GPS'}</span>
              </button>

              <button
                type="button"
                disabled={scanBusy}
                onClick={handleToggleVoice}
                className={`h-10 sm:h-9 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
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
            </div>

            {photoPreviewUrl && (
              <div className="flex items-start gap-3 pt-1">
                <img
                  src={photoPreviewUrl}
                  alt="Captured apartment gate board"
                  className="w-20 h-20 object-cover rounded border border-zinc-200 shrink-0"
                />
                <div className="text-[11px] text-zinc-600 space-y-1 min-w-0">
                  <div className="font-medium text-zinc-800 inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-burgundy-700" />
                    <span>Photo attached · Satisfies Scout Guardrail</span>
                  </div>
                  {confidenceNote && <p className="text-zinc-600">{confidenceNote}</p>}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={quickTextNote}
                onChange={(e) => setQuickTextNote(e.target.value)}
                placeholder="Or paste/type gate board text: e.g. Sri Sai Nivas 32 flats KT Rd gate 9849012345"
                className="flex-1 h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
              />
              <button
                type="button"
                disabled={scanBusy || !quickTextNote.trim()}
                onClick={() => callGateScan({ noteText: quickTextNote.trim() })}
                className="h-8 px-3 rounded-md bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-medium whitespace-nowrap"
              >
                Extract
              </button>
            </div>
          </div>

          {/* Live A/B/C Target Score Banner */}
          <div className={`px-3 py-2 rounded-md border flex items-center justify-between gap-2 text-xs ${tierStyle}`}>
            <div className="min-w-0">
              <span className="font-semibold">
                Target Priority {priorityEval.tier} ·{' '}
                <span className="font-mono tabular-nums">{priorityEval.score}/100</span>
              </span>
              <span className="ml-1.5 opacity-90">{priorityEval.reason}</span>
            </div>
            {hasQuotaGuardrailEvidence && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Quota Valid</span>
              </span>
            )}
          </div>

          {duplicateCheck.isDuplicate && (
            <div className="p-2.5 rounded-md bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{duplicateCheck.reason}</span>
            </div>
          )}

          {/* Extracted Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Building Name <span className="text-burgundy-700">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sri Sai Nivas Residency"
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Locality</label>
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
                Estimated Flats
              </label>
              <input
                type="number"
                min={0}
                value={estimatedFlats}
                onChange={(e) => setEstimatedFlats(e.target.value)}
                placeholder="e.g. 32"
                className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Gate / Board Phone
              </label>
              <input
                type="text"
                value={gatePhone}
                onChange={(e) => setGatePhone(e.target.value)}
                placeholder="+91 98490 ..."
                className="w-full h-9 px-3 text-xs font-mono border border-zinc-200 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Watchman / Contact Name
              </label>
              <input
                type="text"
                value={watchmanName}
                onChange={(e) => setWatchmanName(e.target.value)}
                placeholder="Optional"
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Building Type
              </label>
              <select
                value={buildingType}
                onChange={(e) => setBuildingType(e.target.value as Building['buildingType'])}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                <option value="Standalone Apartment">Standalone Apartment</option>
                <option value="Multi-block Apartment">Multi-block Apartment</option>
                <option value="Builder Floor Society">Builder Floor Society</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Assign Scout / Owner
              </label>
              <select
                value={assignedExecId}
                onChange={(e) => setAssignedExecId(e.target.value)}
                className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {state.teamMembers
                  .filter((m) => m.active && m.role !== 'Technical Lead')
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Street / Landmark
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Cross street or landmark"
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Completion Year
              </label>
              <input
                type="number"
                min={1985}
                max={2030}
                value={completionYear}
                onChange={(e) => setCompletionYear(e.target.value)}
                placeholder="e.g. 2020"
                className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSaveToPool}
            disabled={!name.trim()}
            className="h-9 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-40 text-xs font-medium text-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-zinc-600" />
            <span>Save to Discovery Pool</span>
          </button>

          <button
            type="button"
            onClick={handleSaveToCrm}
            disabled={!name.trim()}
            className="h-9 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-40 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Save to CRM &amp; Start Prospecting</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
