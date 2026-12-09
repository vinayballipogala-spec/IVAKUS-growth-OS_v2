import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Phone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import { ContactRole, TirupatiLocality } from '../../../types/crm';
import {
  checkScoutDuplicates,
  findClosestTirupatiLocality,
  formatDateTime,
  TIRUPATI_LOCALITIES,
  TIRUPATI_LOCALITY_CENTROIDS,
} from '../../../services/crmUtils';

const compressPhotoToDataUrl = (file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const fallback = String(reader.result || '');
          const idx = fallback.indexOf(',');
          resolve({
            dataUrl: fallback,
            base64: idx >= 0 ? fallback.slice(idx + 1) : fallback,
            mimeType: file.type || 'image/jpeg',
          });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        const idx = dataUrl.indexOf(',');
        resolve({
          dataUrl,
          base64: idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl,
          mimeType: 'image/jpeg',
        });
      };
      img.onerror = reject;
      img.src = String(reader.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const ScoutCaptureTab: React.FC = () => {
  const { state, currentUser, submitScoutBuilding, openBuilding } = useCrm();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoBase64, setPhotoBase64] = useState<string | undefined>(undefined);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanNotice, setScanNotice] = useState('');

  const [buildingName, setBuildingName] = useState('');
  const [estimatedFlats, setEstimatedFlats] = useState('');
  const [locality, setLocality] = useState<TirupatiLocality>('Tiruchanur');
  const [address, setAddress] = useState('');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | undefined>(undefined);
  const [gpsBusy, setGpsBusy] = useState(false);

  const [watchmanName, setWatchmanName] = useState('');
  const [watchmanPhone, setWatchmanPhone] = useState('');
  const [committeeContactName, setCommitteeContactName] = useState('');
  const [committeeContactPhone, setCommitteeContactPhone] = useState('');
  const [committeeContactRole, setCommitteeContactRole] = useState<ContactRole>('President');
  const [observations, setObservations] = useState('');

  const [showAllScouts, setShowAllScouts] = useState(false);

  const parsedFlats = useMemo(() => {
    const n = Number(estimatedFlats);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  }, [estimatedFlats]);

  // Real-time duplicate preview before scout hits submit
  const liveDuplicateFlags = useMemo(() => {
    const hasSignal =
      buildingName.trim().length >= 3 ||
      watchmanPhone.replace(/\D/g, '').length >= 8 ||
      committeeContactPhone.replace(/\D/g, '').length >= 8;
    if (!hasSignal) return [];
    return checkScoutDuplicates({
      buildingName: buildingName.trim(),
      locality,
      gpsCoords,
      phones: [watchmanPhone, committeeContactPhone],
      buildings: state.buildings,
      discoveryPool: state.discoveryPool || [],
      contacts: state.contacts,
      buildingContacts: state.buildingContacts,
    });
  }, [
    buildingName,
    locality,
    gpsCoords,
    watchmanPhone,
    committeeContactPhone,
    state.buildings,
    state.discoveryPool,
    state.contacts,
    state.buildingContacts,
  ]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressPhotoToDataUrl(file);
      setPhotoDataUrl(compressed.dataUrl);
      setPhotoBase64(compressed.base64);
      setScanNotice('Photo attached. Tap "AI Read Nameboard" if gate board is visible.');
    } catch {
      setScanNotice('Could not read selected image.');
    }
  };

  const handleExtractNameboard = async () => {
    if (!photoBase64) return;
    setScanBusy(true);
    setScanNotice('Reading gate nameboard with Gemini Vision...');
    try {
      const res = await fetch('/api/gemini/gate-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: photoBase64,
          imageMimeType: 'image/jpeg',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Could not extract gate details');
      const f = json.fields || {};
      if (f.buildingName) setBuildingName(f.buildingName);
      if (f.estimatedFlats && f.estimatedFlats > 0) setEstimatedFlats(String(f.estimatedFlats));
      if (f.localityGuess) {
        const match = TIRUPATI_LOCALITIES.find(
          (l) => l.toLowerCase() === String(f.localityGuess).toLowerCase()
        );
        if (match) setLocality(match);
      }
      if (f.addressLandmark && !address) setAddress(f.addressLandmark);
      if (f.gatePhone && !watchmanPhone) setWatchmanPhone(f.gatePhone);
      if (f.watchmanName && !watchmanName) setWatchmanName(f.watchmanName);
      if (f.notes && !observations) setObservations(f.notes);
      setScanNotice('Gate details extracted — verify before submitting.');
    } catch (err) {
      setScanNotice(
        err instanceof Error ? err.message : 'Vision extract unavailable — enter details manually.'
      );
    } finally {
      setScanBusy(false);
    }
  };

  const handleCaptureGps = () => {
    setGpsBusy(true);
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          };
          setGpsCoords(coords);
          const closest = findClosestTirupatiLocality(coords);
          setLocality(closest);
          setGpsBusy(false);
        },
        () => {
          const fallback = TIRUPATI_LOCALITY_CENTROIDS[locality];
          setGpsCoords({ lat: fallback.lat, lng: fallback.lng });
          setGpsBusy(false);
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    } else {
      const fallback = TIRUPATI_LOCALITY_CENTROIDS[locality];
      setGpsCoords({ lat: fallback.lat, lng: fallback.lng });
      setGpsBusy(false);
    }
  };

  const resetForm = () => {
    setPhotoDataUrl(undefined);
    setPhotoBase64(undefined);
    setScanNotice('');
    setBuildingName('');
    setEstimatedFlats('');
    setAddress('');
    setGpsCoords(undefined);
    setWatchmanName('');
    setWatchmanPhone('');
    setCommitteeContactName('');
    setCommitteeContactPhone('');
    setObservations('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim() && !buildingName.trim()) return;
    submitScoutBuilding({
      buildingName: buildingName.trim() || undefined,
      estimatedFlats: parsedFlats,
      locality,
      address: address.trim() || `${locality}, Tirupati`,
      gpsCoords,
      photoDataUrl,
      watchmanName: watchmanName.trim() || undefined,
      watchmanPhone: watchmanPhone.trim() || undefined,
      committeeContactName: committeeContactName.trim() || undefined,
      committeeContactPhone: committeeContactPhone.trim() || undefined,
      committeeContactRole,
      observations: observations.trim() || 'Visited apartment gate during field sweep.',
    });
    resetForm();
  };

  const submissions = state.scoutSubmissions || [];
  const displayedSubmissions = useMemo(() => {
    const sorted = [...submissions].sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
    if (showAllScouts) return sorted;
    const mine = sorted.filter((s) => s.scoutId === currentUser.id);
    return mine.length > 0 ? mine : sorted;
  }, [submissions, showAllScouts, currentUser.id]);

  const myScoutCount = submissions.filter((s) => s.scoutId === currentUser.id).length;
  const myQualifiedCount = submissions.filter(
    (s) => s.scoutId === currentUser.id && s.qualificationStatus === 'Qualified'
  ).length;
  const myFlaggedCount = submissions.filter(
    (s) => s.scoutId === currentUser.id && s.verificationStatus === 'Duplicate Flagged'
  ).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Mobile-First Field Capture Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-6 bg-white border border-zinc-200 rounded-lg overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-zinc-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">
              Scout Apartment Capture
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Visit apartment gate · Capture photo, flats &amp; watchman/committee contacts · Coordinator calls next
            </p>
          </div>
          <span className="text-[11px] font-mono text-zinc-500 shrink-0">
            Scout: {currentUser.name}
          </span>
        </div>

        <div className="p-4 space-y-4">
          {/* Camera Photo Section */}
          <div className="border border-dashed border-zinc-300 rounded-lg p-3.5 bg-zinc-50/70 space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSelect}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] flex-1 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>{photoDataUrl ? 'Retake Building Photo' : 'Take Building Photo'}</span>
              </button>
              {photoBase64 && (
                <button
                  type="button"
                  disabled={scanBusy}
                  onClick={handleExtractNameboard}
                  className="min-h-[44px] px-3.5 rounded-md border border-burgundy-200 bg-burgundy-50 hover:bg-burgundy-100/70 text-burgundy-800 text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {scanBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>AI Read Nameboard</span>
                </button>
              )}
            </div>

            {photoDataUrl && (
              <div className="flex items-center gap-3">
                <img
                  src={photoDataUrl}
                  alt="Captured apartment facade"
                  className="w-20 h-16 object-cover rounded border border-zinc-200 bg-white shrink-0"
                />
                <div className="text-[11px] text-zinc-600 leading-relaxed">
                  {scanNotice || 'Photo ready. Original image will be preserved on submission.'}
                </div>
              </div>
            )}
            {!photoDataUrl && scanNotice && (
              <p className="text-[11px] text-zinc-600">{scanNotice}</p>
            )}
          </div>

          {/* Building Name + Approximate Flats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Building Name (if visible)
              </label>
              <input
                type="text"
                value={buildingName}
                onChange={(e) => setBuildingName(e.target.value)}
                placeholder="e.g. Sri Balaji Residency (optional if no board)"
                className="w-full min-h-[44px] px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Approx. Flats
              </label>
              <input
                type="number"
                min={1}
                max={300}
                value={estimatedFlats}
                onChange={(e) => setEstimatedFlats(e.target.value)}
                placeholder="e.g. 32"
                className="w-full min-h-[44px] px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
            </div>
          </div>

          {/* Live Duplicate Check Banner */}
          {liveDuplicateFlags.length > 0 && (
            <div className="border border-amber-300 bg-amber-50/80 rounded-md p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  Possible Duplicate Detected ({liveDuplicateFlags.length})
                </span>
              </div>
              <p className="text-[11px] text-amber-800">
                You can still submit — your original capture will be preserved and flagged for Coordinator verification before creating a CRM record.
              </p>
              <ul className="space-y-1 pt-0.5">
                {liveDuplicateFlags.map((flag, i) => (
                  <li key={`${flag.targetId}_${i}`} className="text-[11px] text-amber-900">
                    <span className="font-semibold">{flag.targetType}:</span> {flag.targetName} —{' '}
                    <span className="text-amber-800">{flag.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Locality + GPS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Tirupati Locality *
              </label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value as TirupatiLocality)}
                className="w-full min-h-[44px] px-3 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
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
                GPS Location Tag
              </label>
              <button
                type="button"
                onClick={handleCaptureGps}
                disabled={gpsBusy}
                className="w-full min-h-[44px] px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  {gpsBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy-700" />
                  ) : (
                    <LocateFixed className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                  )}
                  <span className="font-mono text-[11px] truncate">
                    {gpsCoords
                      ? `${gpsCoords.lat}, ${gpsCoords.lng}`
                      : 'Tap to capture GPS'}
                  </span>
                </span>
                {gpsCoords && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
              </button>
            </div>
          </div>

          {/* Building Street Address */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Street Address / Landmark *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. 2nd Cross, near Annamayya Circle, Tirupati"
              className="w-full min-h-[44px] px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
            />
          </div>

          {/* Watchman Details */}
          <div className="pt-2 border-t border-zinc-100 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Gate / Watchman Contact
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={watchmanName}
                onChange={(e) => setWatchmanName(e.target.value)}
                placeholder="Watchman Name"
                className="w-full min-h-[44px] px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
              <input
                type="tel"
                value={watchmanPhone}
                onChange={(e) => setWatchmanPhone(e.target.value)}
                placeholder="Watchman Phone (+91 ...)"
                className="w-full min-h-[44px] px-3 text-xs font-mono border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
            </div>
          </div>

          {/* President / Committee Contact */}
          <div className="pt-2 border-t border-zinc-100 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              President / Committee Contact (if obtained)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={committeeContactName}
                onChange={(e) => setCommitteeContactName(e.target.value)}
                placeholder="Contact Name"
                className="w-full min-h-[44px] px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
              <input
                type="tel"
                value={committeeContactPhone}
                onChange={(e) => setCommitteeContactPhone(e.target.value)}
                placeholder="Phone (+91 ...)"
                className="w-full min-h-[44px] px-3 text-xs font-mono border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
              <select
                value={committeeContactRole}
                onChange={(e) => setCommitteeContactRole(e.target.value as ContactRole)}
                className="w-full min-h-[44px] px-3 text-xs border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-burgundy-700"
              >
                <option value="President">President</option>
                <option value="Secretary">Secretary</option>
                <option value="Treasurer">Treasurer</option>
                <option value="Committee Member">Committee Member</option>
              </select>
            </div>
          </div>

          {/* Observations */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Observations &amp; Gate Remarks
            </label>
            <textarea
              rows={2}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Notice board visible, watchman said committee meets on Sunday, maintenance WhatsApp issues..."
              className="w-full px-3 py-2.5 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
            />
          </div>

          <div className="pt-1 flex items-center justify-between gap-3">
            <p className="text-[11px] text-zinc-500">
              No demo scheduling required here — Coordinator calls committee next.
            </p>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Submit Prospect
            </button>
          </div>
        </div>
      </form>

      {/* Right: Scout Personal Scorecard + Submitted Buildings Log */}
      <div className="lg:col-span-6 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white border border-zinc-200 rounded-lg p-3.5">
            <div className="text-[11px] text-zinc-500">My Submissions</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-zinc-900 mt-1">
              {myScoutCount}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-lg p-3.5">
            <div className="text-[11px] text-zinc-500">Qualified Prospects</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
              {myQualifiedCount}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-lg p-3.5">
            <div className="text-[11px] text-zinc-500">Duplicate Flagged</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
              {myFlaggedCount}
            </div>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">
                Submitted Scout Captures ({displayedSubmissions.length})
              </h3>
              <p className="text-[11px] text-zinc-500">
                Original scout entries preserved with verification &amp; coordinator handoff status
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAllScouts((v) => !v)}
              className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700 whitespace-nowrap"
            >
              {showAllScouts ? 'My Captures Only' : 'All Scouts'}
            </button>
          </div>

          <div className="divide-y divide-zinc-100 max-h-[680px] overflow-y-auto">
            {displayedSubmissions.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-500">
                No scout captures yet. Use the form on the left to submit your first apartment.
              </div>
            ) : (
              displayedSubmissions.map((sub) => {
                const statusColor =
                  sub.verificationStatus === 'Duplicate Flagged'
                    ? 'text-amber-700'
                    : sub.verificationStatus === 'Merged'
                      ? 'text-zinc-600'
                      : 'text-emerald-700';

                return (
                  <div key={sub.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {sub.photoDataUrl ? (
                          <img
                            src={sub.photoDataUrl}
                            alt={sub.buildingName}
                            className="w-14 h-12 rounded object-cover border border-zinc-200 shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-12 rounded border border-zinc-200 bg-zinc-50 flex items-center justify-center text-zinc-400 shrink-0">
                            <MapPin className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-zinc-900 truncate">
                            {sub.buildingName}
                          </div>
                          <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                            {sub.locality} ·{' '}
                            <span className="font-mono tabular-nums">
                              {sub.estimatedFlats ? `${sub.estimatedFlats} flats` : 'Flats TBD'}
                            </span>{' '}
                            · {sub.scoutName}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-mono mt-0.5">
                            {formatDateTime(sub.submittedAt)}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className={`text-[11px] font-semibold ${statusColor}`}>
                          {sub.verificationStatus}
                        </div>
                        <div className="text-[10px] text-zinc-500 mt-0.5">
                          Lead: {sub.qualificationStatus}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-zinc-600 leading-relaxed">
                      {sub.observations}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-600">
                      {sub.watchmanPhone && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3 text-zinc-400" />
                          Gate: {sub.watchmanName || 'Watchman'} ({sub.watchmanPhone})
                        </span>
                      )}
                      {sub.committeeContactPhone && (
                        <span className="inline-flex items-center gap-1 font-mono text-zinc-800">
                          <UserCheck className="w-3 h-3 text-burgundy-700" />
                          {sub.committeeContactRole || 'Committee'}:{' '}
                          {sub.committeeContactName || 'Contact'} ({sub.committeeContactPhone})
                        </span>
                      )}
                    </div>

                    {sub.duplicateFlags.length > 0 && (
                      <div className="bg-amber-50/70 border border-amber-200 rounded px-2.5 py-1.5 text-[11px] text-amber-900">
                        {sub.duplicateFlags.map((f, idx) => (
                          <div key={idx}>
                            Flagged match: <span className="font-medium">{f.targetName}</span> ({f.reason})
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-1 flex items-center justify-between gap-2 text-[11px] border-t border-zinc-100">
                      <span className="text-zinc-500">
                        Coordinator:{' '}
                        <span className="text-zinc-800 font-medium">
                          {sub.coordinatorInterestedInDemo || 'Pending'}
                        </span>
                        {sub.coordinatorCallCount ? ` (${sub.coordinatorCallCount} calls)` : ''}
                      </span>
                      {sub.linkedBuildingId && (
                        <button
                          type="button"
                          onClick={() => openBuilding(sub.linkedBuildingId!)}
                          className="text-burgundy-700 hover:underline font-medium inline-flex items-center gap-1"
                        >
                          <span>Open CRM Record</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
