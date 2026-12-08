import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  History,
  Loader2,
  MapPin,
  Radar,
  Search,
  Sparkles,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  DiscoveryPoolStatus,
  DiscoverySourceType,
  PriorityTier,
  TirupatiLocality,
} from '../../types/crm';
import {
  computeLocalityCoverageStats,
  DEFAULT_DISCOVERY_LOCALITIES,
  DISCOVERY_KEYWORDS,
  formatDateTime,
  TIRUPATI_LOCALITIES,
  TIRUPATI_LOCALITY_CENTROIDS,
} from '../../services/crmUtils';
import { ReraImportModal } from '../modals/ReraImportModal';

interface GroundingLink {
  title: string;
  uri: string;
  placeId?: string;
  locality?: string;
}

type DiscoveryScannerMode = 'osm' | 'web' | 'maps';

const WEB_DIRECTORY_SOURCES = ['99acres', 'MagicBricks', 'Justdial', 'Housing.com'] as const;

export const DiscoveryPoolView: React.FC = () => {
  const {
    state,
    currentUser,
    setIsGateScannerOpen,
    addDiscoveryPoolItems,
    assignDiscoveryPoolItems,
    activateFutureWatchItem,
    skipDiscoveryPoolItem,
    promoteDiscoveryItemToBuilding,
    openBuilding,
    launchAiManagerWithCommand,
    pushToast,
  } = useCrm();

  const pool = state.discoveryPool || [];
  const discoveryHistory = state.discoveryHistory || [];

  // Filters
  const [tierFilter, setTierFilter] = useState<'ALL' | PriorityTier>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ACTIVE' | DiscoveryPoolStatus | 'ALL'>('ACTIVE');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | DiscoverySourceType>('ALL');
  const [search, setSearch] = useState('');

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkRepId, setBulkRepId] = useState<string>(
    state.teamMembers.find((m) => m.active && m.role === 'Field Executive')?.id || currentUser.id
  );

  // Tirupati Market Coverage & Run History Boards
  const [coverageOpen, setCoverageOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showAllLocalities, setShowAllLocalities] = useState(false);

  // Multi-source Discovery Scanner Panel
  const [scanPanelOpen, setScanPanelOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState<DiscoveryScannerMode>('osm');
  const [scanLocalities, setScanLocalities] = useState<TirupatiLocality[]>(
    DEFAULT_DISCOVERY_LOCALITIES.slice(0, 2)
  );
  const [osmPullAll, setOsmPullAll] = useState(true);
  const [scanKeywords, setScanKeywords] = useState<string[]>([...DISCOVERY_KEYWORDS]);
  const [webSources, setWebSources] = useState<string[]>(['99acres', 'MagicBricks', 'Justdial']);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanError, setScanError] = useState('');
  const [lastScanReport, setLastScanReport] = useState<{
    modeLabel: string;
    addedCount: number;
    futureWatchCount: number;
    skippedCrmCount: number;
    skippedPoolCount: number;
    scannedAreas: string[];
    groundingLinks: GroundingLink[];
  } | null>(null);

  // AP RERA Modal
  const [reraOpen, setReraOpen] = useState(false);

  const stats = useMemo(() => {
    const active = pool.filter((p) => p.status === 'Unscouted' || p.status === 'Assigned');
    return {
      activeTotal: active.length,
      tierA: active.filter((p) => p.priorityTier === 'A').length,
      tierB: active.filter((p) => p.priorityTier === 'B').length,
      tierC: active.filter((p) => p.priorityTier === 'C').length,
      futureWatch: pool.filter((p) => p.status === 'Future Watch').length,
      promoted: pool.filter((p) => p.status === 'Promoted').length,
    };
  }, [pool]);

  const coverageRows = useMemo(
    () =>
      computeLocalityCoverageStats({
        buildings: state.buildings,
        opportunities: state.opportunities,
        discoveryPool: pool,
      }),
    [state.buildings, state.opportunities, pool]
  );

  const coverageTotals = useMemo(() => {
    const totalTam = coverageRows.reduce((s, r) => s + r.estimatedTam, 0);
    const totalMapped = coverageRows.reduce((s, r) => s + r.totalMapped, 0);
    const totalCrm = coverageRows.reduce((s, r) => s + r.inCrm, 0);
    const totalOnboarded = coverageRows.reduce((s, r) => s + r.onboarded, 0);
    const overallPct = Math.min(100, Math.round((totalMapped / Math.max(1, totalTam)) * 100));
    return { totalTam, totalMapped, totalCrm, totalOnboarded, overallPct };
  }, [coverageRows]);

  const visibleCoverageRows = showAllLocalities ? coverageRows : coverageRows.slice(0, 8);

  const filteredPool = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...pool]
      .filter((item) => {
        if (statusFilter === 'ACTIVE') {
          if (item.status !== 'Unscouted' && item.status !== 'Assigned') return false;
        } else if (statusFilter !== 'ALL' && item.status !== statusFilter) {
          return false;
        }
        if (tierFilter !== 'ALL' && item.priorityTier !== tierFilter) return false;
        if (localityFilter !== 'ALL' && item.locality !== localityFilter) return false;
        if (sourceFilter !== 'ALL' && item.source !== sourceFilter) return false;

        if (q) {
          const hay = [
            item.name,
            item.locality,
            item.address,
            item.reraId,
            item.priorityReason,
            item.notes,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.priorityScore !== b.priorityScore) return b.priorityScore - a.priorityScore;
        return new Date(b.discoveredAt).getTime() - new Date(a.discoveredAt).getTime();
      });
  }, [pool, statusFilter, tierFilter, localityFilter, sourceFilter, search]);

  const toggleScanLocality = (loc: TirupatiLocality) => {
    const maxAllowed = scannerMode === 'web' ? 4 : 6;
    setScanLocalities((prev) =>
      prev.includes(loc) ? prev.filter((x) => x !== loc) : [...prev, loc].slice(0, maxAllowed)
    );
  };

  const toggleScanKeyword = (kw: string) => {
    setScanKeywords((prev) =>
      prev.includes(kw) ? prev.filter((x) => x !== kw) : [...prev, kw]
    );
  };

  const toggleWebSource = (src: string) => {
    setWebSources((prev) =>
      prev.includes(src) ? prev.filter((x) => x !== src) : [...prev, src]
    );
  };

  // 1. Free OpenStreetMap Overpass Pull (Zero Gemini Quota)
  const handleRunOsmPull = async (overrideLocalities?: TirupatiLocality[]) => {
    const targetLocalities =
      overrideLocalities && overrideLocalities.length > 0
        ? overrideLocalities
        : osmPullAll
          ? []
          : scanLocalities;

    if (!overrideLocalities && !osmPullAll && targetLocalities.length === 0) {
      setScanError('Select at least 1 Tirupati pocket or enable "All Tirupati".');
      return;
    }

    setScanBusy(true);
    setScanError('');
    try {
      const res = await fetch('/api/discovery/osm-overpass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ localities: targetLocalities }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'OpenStreetMap Overpass pull failed');
      }

      const rawItems = Array.isArray(json.items) ? json.items : [];
      const candidates = rawItems.map(
        (raw: {
          name: string;
          locality: string;
          address?: string;
          estimatedFlats?: number | null;
          buildingType?: string;
          gpsCoords?: { lat: number; lng: number };
          mapsUri?: string;
          sourceUrls?: Array<{ title: string; uri: string }>;
          placeId?: string;
          notes?: string;
        }) => {
          const matchedLoc = (TIRUPATI_LOCALITIES.find(
            (l) => l.toLowerCase() === String(raw.locality || '').toLowerCase()
          ) || 'Tiruchanur') as TirupatiLocality;
          const bType =
            raw.buildingType === 'Multi-block Apartment' ||
            raw.buildingType === 'Builder Floor Society'
              ? raw.buildingType
              : 'Standalone Apartment';
          return {
            name: raw.name,
            locality: matchedLoc,
            address: raw.address || `${matchedLoc}, Tirupati`,
            estimatedFlats: raw.estimatedFlats ?? null,
            buildingType: bType,
            source: 'OpenStreetMap Overpass' as const,
            gpsCoords: raw.gpsCoords || TIRUPATI_LOCALITY_CENTROIDS[matchedLoc],
            mapsUri: raw.mapsUri,
            sourceUrls: raw.sourceUrls,
            placeId: raw.placeId,
            notes: raw.notes,
          };
        }
      );

      const dedupResult = addDiscoveryPoolItems(candidates, {
        source: 'OpenStreetMap Overpass',
        areasScanned: Array.isArray(json.scannedAreas) ? json.scannedAreas : ['All Tirupati Pockets'],
        notes: json.cached ? 'Cached Overpass pull (0 quota)' : 'Live OpenStreetMap Overpass pull',
      });
      setLastScanReport({
        modeLabel: json.cached
          ? 'OpenStreetMap Overpass (Cached · 0 Quota)'
          : 'OpenStreetMap Overpass (Live · 0 Quota)',
        addedCount: dedupResult.addedCount,
        futureWatchCount: dedupResult.futureWatchCount,
        skippedCrmCount: dedupResult.skippedCrmCount,
        skippedPoolCount: dedupResult.skippedPoolCount,
        scannedAreas: Array.isArray(json.scannedAreas) ? json.scannedAreas : ['Tirupati'],
        groundingLinks: [],
      });
      if (overrideLocalities?.length === 1) {
        setLocalityFilter(overrideLocalities[0]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OpenStreetMap Overpass pull failed';
      setScanError(msg);
      pushToast({ type: 'error', title: msg });
    } finally {
      setScanBusy(false);
    }
  };

  // 2. Web Directory Harvester (Gemini Google Search Grounding)
  const handleRunWebSearchScan = async () => {
    if (scanLocalities.length === 0 || webSources.length === 0) {
      setScanError('Select 1–4 Tirupati pockets and at least 1 directory source.');
      return;
    }
    setScanBusy(true);
    setScanError('');
    try {
      const res = await fetch('/api/gemini/web-discovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          localities: scanLocalities.slice(0, 4),
          sources: webSources,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'Web directory search failed');
      }

      const rawItems = Array.isArray(json.items) ? json.items : [];
      const candidates = rawItems.map(
        (raw: {
          name: string;
          locality: string;
          address?: string;
          searchKeyword?: string;
          estimatedFlats?: number | null;
          completionYear?: number;
          readinessStatus?: 'Occupied / Ready' | 'Under Construction';
          buildingType?: string;
          sourceUrls?: Array<{ title: string; uri: string }>;
          notes?: string;
        }) => {
          const matchedLoc = (TIRUPATI_LOCALITIES.find(
            (l) => l.toLowerCase() === String(raw.locality || '').toLowerCase()
          ) || scanLocalities[0]) as TirupatiLocality;
          const bType =
            raw.buildingType === 'Multi-block Apartment' ||
            raw.buildingType === 'Builder Floor Society'
              ? raw.buildingType
              : 'Standalone Apartment';
          return {
            name: raw.name,
            locality: matchedLoc,
            address: raw.address || `${matchedLoc}, Tirupati`,
            estimatedFlats: raw.estimatedFlats ?? null,
            completionYear: raw.completionYear,
            readinessStatus: raw.readinessStatus,
            buildingType: bType,
            source: 'Web Directory Search' as const,
            searchKeyword: raw.searchKeyword,
            gpsCoords: TIRUPATI_LOCALITY_CENTROIDS[matchedLoc],
            sourceUrls: raw.sourceUrls,
            notes: raw.notes,
          };
        }
      );

      const dedupResult = addDiscoveryPoolItems(candidates, {
        source: 'Web Directory Search',
        areasScanned: Array.isArray(json.scannedAreas)
          ? json.scannedAreas
          : scanLocalities.slice(0, 4),
        notes: `Directories: ${webSources.join(', ')}`,
      });
      setLastScanReport({
        modeLabel: `Web Directory Harvester (${json.model || 'Search Grounded'})`,
        addedCount: dedupResult.addedCount,
        futureWatchCount: dedupResult.futureWatchCount,
        skippedCrmCount: dedupResult.skippedCrmCount,
        skippedPoolCount: dedupResult.skippedPoolCount,
        scannedAreas: Array.isArray(json.scannedAreas)
          ? json.scannedAreas
          : scanLocalities.slice(0, 4),
        groundingLinks: Array.isArray(json.groundingLinks) ? json.groundingLinks : [],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Web directory search failed';
      setScanError(msg);
      pushToast({ type: 'error', title: msg });
    } finally {
      setScanBusy(false);
    }
  };

  // 3. Google Maps Grounding Grid Scan
  const handleRunMapsGridScan = async () => {
    if (scanLocalities.length === 0 || scanKeywords.length === 0) {
      setScanError('Select at least 1 Tirupati locality and 1 search keyword.');
      return;
    }
    setScanBusy(true);
    setScanError('');
    try {
      const res = await fetch('/api/gemini/maps-discovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          localities: scanLocalities,
          keywords: scanKeywords,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'Google Maps discovery scan failed');
      }

      const rawItems = Array.isArray(json.items) ? json.items : [];
      const candidates = rawItems.map(
        (raw: {
          name: string;
          locality: string;
          address?: string;
          searchKeyword?: string;
          mapsUri?: string;
          placeId?: string;
          estimatedFlats?: number | null;
          buildingType?: string;
          notes?: string;
        }) => {
          const matchedLoc = (TIRUPATI_LOCALITIES.find(
            (l) => l.toLowerCase() === String(raw.locality || '').toLowerCase()
          ) || scanLocalities[0]) as TirupatiLocality;
          const bType =
            raw.buildingType === 'Multi-block Apartment' ||
            raw.buildingType === 'Builder Floor Society'
              ? raw.buildingType
              : 'Standalone Apartment';
          return {
            name: raw.name,
            locality: matchedLoc,
            address: raw.address || `${matchedLoc}, Tirupati`,
            estimatedFlats: raw.estimatedFlats ?? null,
            buildingType: bType,
            source: 'Google Maps Scan' as const,
            searchKeyword: raw.searchKeyword,
            gpsCoords: TIRUPATI_LOCALITY_CENTROIDS[matchedLoc],
            mapsUri: raw.mapsUri,
            placeId: raw.placeId,
            notes: raw.notes,
          };
        }
      );

      const dedupResult = addDiscoveryPoolItems(candidates, {
        source: 'Google Maps Scan',
        areasScanned: Array.isArray(json.scannedAreas) ? json.scannedAreas : scanLocalities,
        notes: `Keywords: ${scanKeywords.join(', ')}`,
      });
      setLastScanReport({
        modeLabel: 'Google Maps Grid Scan',
        addedCount: dedupResult.addedCount,
        futureWatchCount: dedupResult.futureWatchCount,
        skippedCrmCount: dedupResult.skippedCrmCount,
        skippedPoolCount: dedupResult.skippedPoolCount,
        scannedAreas: Array.isArray(json.scannedAreas) ? json.scannedAreas : scanLocalities,
        groundingLinks: Array.isArray(json.groundingLinks) ? json.groundingLinks : [],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Maps grid scan failed';
      setScanError(msg);
      pushToast({ type: 'error', title: msg });
    } finally {
      setScanBusy(false);
    }
  };

  const selectableVisible = filteredPool.filter((p) => p.status !== 'Promoted');
  const allVisibleSelected =
    selectableVisible.length > 0 && selectableVisible.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableVisible.map((p) => p.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Action & KPI Header */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-zinc-900">
              Tirupati Apartment Discovery &amp; Territory Pool
            </h2>
            <div className="text-[11px] text-zinc-500 mt-0.5 font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{stats.activeTotal} active unscouted</span>
              <span className="text-zinc-300">·</span>
              <span className="text-emerald-700 font-semibold">
                {stats.tierA} Priority A (20–60 flats)
              </span>
              <span className="text-zinc-300">·</span>
              <span className="text-amber-700">{stats.tierB} Priority B</span>
              <span className="text-zinc-300">·</span>
              <span className="text-sky-700">{stats.futureWatch} Future Watch (2027+)</span>
              <span className="text-zinc-300">·</span>
              <span>{stats.promoted} promoted to CRM</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setScanPanelOpen((v) => !v);
                setScanError('');
              }}
              className="h-8 px-3 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Radar className="w-3.5 h-3.5" />
              <span>Discovery Pulls</span>
            </button>

            <button
              type="button"
              onClick={() => setCoverageOpen((v) => !v)}
              className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <BarChart3 className="w-3.5 h-3.5 text-zinc-600" />
              <span>Market Coverage</span>
              {coverageOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <History className="w-3.5 h-3.5 text-zinc-600" />
              <span>Run History ({discoveryHistory.length})</span>
            </button>

            <button
              type="button"
              onClick={() =>
                launchAiManagerWithCommand(
                  'Identify the best Tirupati localities to target next and prioritise our top unscouted Discovery Pool apartments'
                )
              }
              className="h-8 px-3 rounded-md border border-burgundy-200 bg-burgundy-50 hover:bg-burgundy-100/70 text-xs font-medium text-burgundy-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Prioritise Pool</span>
            </button>

            <button
              type="button"
              onClick={() => setReraOpen(true)}
              className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-burgundy-700" />
              <span>AP RERA Import</span>
            </button>

            <button
              type="button"
              onClick={() => setIsGateScannerOpen(true)}
              className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Snap Gate Photo</span>
            </button>
          </div>
        </div>

        {/* Multi-Source Discovery Panel (OSM Free | Web Directory Search | Maps Grid) */}
        {scanPanelOpen && (
          <div className="pt-3 border-t border-zinc-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
                {(
                  [
                    { id: 'osm', label: 'OpenStreetMap (Free · 0 Quota)' },
                    { id: 'web', label: 'Web Directories (Search)' },
                    { id: 'maps', label: 'Google Maps Grid' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setScannerMode(tab.id);
                      setScanError('');
                    }}
                    className={`h-7 px-3 rounded font-medium whitespace-nowrap transition-colors ${
                      scannerMode === tab.id
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <span className="text-[11px] text-zinc-500">
                {scannerMode === 'osm'
                  ? 'Queries live OpenStreetMap Overpass footprints across Tirupati · Zero API quota'
                  : scannerMode === 'web'
                    ? 'Harvests 99acres / MagicBricks / Justdial via Search grounding · Auto-quarantines 2027+ projects'
                    : 'Batched Google Maps Places grounding · Skips CRM & Pool duplicates automatically'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-medium text-zinc-600">
                    Tirupati Pockets (
                    {scannerMode === 'osm' && osmPullAll
                      ? 'All 22 Pockets'
                      : `${scanLocalities.length}/${scannerMode === 'web' ? 4 : 6} selected`}
                    )
                  </span>
                  {scannerMode === 'osm' && (
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={osmPullAll}
                        onChange={(e) => setOsmPullAll(e.target.checked)}
                        className="rounded border-zinc-300 text-burgundy-700"
                      />
                      <span>Scan all Tirupati pockets at once</span>
                    </label>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {TIRUPATI_LOCALITIES.slice(0, 14).map((loc) => {
                    const active =
                      (scannerMode === 'osm' && osmPullAll) ||
                      scanLocalities.includes(loc);
                    return (
                      <button
                        key={loc}
                        type="button"
                        disabled={scannerMode === 'osm' && osmPullAll}
                        onClick={() => toggleScanLocality(loc)}
                        className={`h-7 px-2.5 rounded border text-[11px] font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-burgundy-700 text-white border-burgundy-700'
                            : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                        } ${scannerMode === 'osm' && osmPullAll ? 'opacity-75 cursor-default' : ''}`}
                      >
                        {loc}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                {scannerMode === 'osm' && (
                  <div className="flex flex-col justify-between h-full gap-2">
                    <div className="text-[11px] text-zinc-600 leading-relaxed">
                      Pulls tagged <span className="font-mono text-zinc-800">building=apartments</span>{' '}
                      and named residential towers/enclaves from OpenStreetMap with verified lat/lng coordinates.
                      Hotels, lodges, and duplicates already in your CRM are filtered automatically.
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={scanBusy}
                        onClick={() => handleRunOsmPull()}
                        className="h-8 px-4 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        {scanBusy ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Querying Overpass...</span>
                          </>
                        ) : (
                          <>
                            <Globe className="w-3.5 h-3.5" />
                            <span>
                              {osmPullAll
                                ? 'Pull All Tirupati OSM Buildings (Free)'
                                : `Pull ${scanLocalities.length} OSM Pockets (Free)`}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {scannerMode === 'web' && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-zinc-600">
                      Target Web Directories ({webSources.length} selected)
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {WEB_DIRECTORY_SOURCES.map((src) => {
                          const active = webSources.includes(src);
                          return (
                            <button
                              key={src}
                              type="button"
                              onClick={() => toggleWebSource(src)}
                              className={`h-7 px-2.5 rounded border text-[11px] font-medium whitespace-nowrap transition-colors ${
                                active
                                  ? 'bg-zinc-900 text-white border-zinc-900'
                                  : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                              }`}
                            >
                              {src}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={scanBusy}
                        onClick={handleRunWebSearchScan}
                        className="h-8 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        {scanBusy ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Searching Web...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Harvest {Math.min(4, scanLocalities.length)} Pockets</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {scannerMode === 'maps' && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-zinc-600">
                      Discovery Keywords
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {DISCOVERY_KEYWORDS.map((kw) => {
                          const active = scanKeywords.includes(kw);
                          return (
                            <button
                              key={kw}
                              type="button"
                              onClick={() => toggleScanKeyword(kw)}
                              className={`h-7 px-2.5 rounded border text-[11px] font-medium whitespace-nowrap transition-colors ${
                                active
                                  ? 'bg-zinc-900 text-white border-zinc-900'
                                  : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                              }`}
                            >
                              {kw}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={scanBusy}
                        onClick={handleRunMapsGridScan}
                        className="h-8 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        {scanBusy ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Scanning Maps...</span>
                          </>
                        ) : (
                          <>
                            <Radar className="w-3.5 h-3.5" />
                            <span>Scan {scanLocalities.length} Pockets</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {scanError && (
              <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1.5">
                <div>{scanError}</div>
                {(/429|quota|rate limit/i.test(scanError)) && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-rose-900">
                    <span>Zero-quota alternatives ready right now:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setScannerMode('osm');
                        setScanError('');
                      }}
                      className="underline font-medium hover:text-burgundy-700"
                    >
                      Switch to Free OpenStreetMap Pull
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => setReraOpen(true)}
                      className="underline font-medium hover:text-burgundy-700"
                    >
                      Import AP RERA List
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => setIsGateScannerOpen(true)}
                      className="underline font-medium hover:text-burgundy-700"
                    >
                      Snap Gate Photo
                    </button>
                  </div>
                )}
              </div>
            )}

            {lastScanReport && (
              <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-zinc-900 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>
                      {lastScanReport.modeLabel} ({lastScanReport.scannedAreas.join(', ')}): +
                      {lastScanReport.addedCount} added
                      {lastScanReport.futureWatchCount > 0
                        ? ` (${lastScanReport.futureWatchCount} Future Watch)`
                        : ''}
                    </span>
                  </span>
                  <span className="text-[11px] font-mono text-zinc-600 tabular-nums">
                    Skipped {lastScanReport.skippedCrmCount} CRM ·{' '}
                    {lastScanReport.skippedPoolCount} Pool duplicates
                  </span>
                </div>

                {lastScanReport.groundingLinks.length > 0 && (
                  <div className="pt-1.5 border-t border-zinc-200">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                      Verified Grounding Sources ({lastScanReport.groundingLinks.length})
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {lastScanReport.groundingLinks.slice(0, 12).map((link) => (
                        <a
                          key={link.uri}
                          href={link.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-burgundy-700 hover:underline inline-flex items-center gap-1"
                        >
                          <span>{link.title}</span>
                          {link.locality && (
                            <span className="text-zinc-400">({link.locality})</span>
                          )}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tirupati Neighborhood Market Coverage Board */}
      {coverageOpen && (
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-zinc-900">
                Tirupati Neighborhood Market Coverage (Estimated TAM vs Mapped Inventory)
              </div>
              <div className="text-[11px] text-zinc-500 font-mono tabular-nums mt-0.5">
                {coverageTotals.totalMapped} / {coverageTotals.totalTam} est. apartments mapped (
                {coverageTotals.overallPct}% city coverage) · {coverageTotals.totalCrm} in CRM ·{' '}
                {coverageTotals.totalOnboarded} onboarded
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAllLocalities((v) => !v)}
              className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-700 whitespace-nowrap"
            >
              {showAllLocalities ? 'Show Top 8 Blind Spots' : `Show All ${coverageRows.length} Pockets`}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] text-zinc-500 bg-white">
                  <th className="py-2 px-3 font-medium">Neighborhood</th>
                  <th className="py-2 px-3 font-medium text-right">Est. TAM</th>
                  <th className="py-2 px-3 font-medium text-right">Active Pool</th>
                  <th className="py-2 px-3 font-medium text-right">Future (2027+)</th>
                  <th className="py-2 px-3 font-medium text-right">In CRM</th>
                  <th className="py-2 px-3 font-medium text-right">Onboarded</th>
                  <th className="py-2 px-3 font-medium w-44">Coverage</th>
                  <th className="py-2 px-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {visibleCoverageRows.map((row) => (
                  <tr
                    key={row.locality}
                    className={`hover:bg-zinc-50/70 ${
                      localityFilter === row.locality ? 'bg-burgundy-50/40' : ''
                    }`}
                  >
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className="font-medium text-zinc-900">{row.locality}</span>
                      <span className="text-[11px] text-zinc-400 ml-1.5">· {row.zone}</span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-700">
                      {row.estimatedTam}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-800">
                      {row.inPoolActive}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-sky-700">
                      {row.inPoolFuture}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-zinc-900">
                      {row.inCrm}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700">
                      {row.onboarded}
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              row.coveragePct >= 25
                                ? 'bg-emerald-600'
                                : row.coveragePct >= 10
                                  ? 'bg-burgundy-600'
                                  : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.max(row.coveragePct, row.totalMapped > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                        <span className="font-mono tabular-nums text-[11px] text-zinc-600 w-9 text-right">
                          {row.coveragePct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setLocalityFilter((prev) =>
                              prev === row.locality ? 'ALL' : row.locality
                            )
                          }
                          className="h-6 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] text-zinc-700 whitespace-nowrap"
                        >
                          {localityFilter === row.locality ? 'Clear' : 'Filter'}
                        </button>
                        <button
                          type="button"
                          disabled={scanBusy}
                          onClick={() => handleRunOsmPull([row.locality])}
                          className="h-6 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-emerald-700 whitespace-nowrap disabled:opacity-40"
                          title={`Run free OpenStreetMap Overpass pull for ${row.locality}`}
                        >
                          OSM Pull
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Discovery Run History Log */}
      {historyOpen && (
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-burgundy-700" />
                <span>Discovery Run History &amp; Deduplication Audit ({discoveryHistory.length})</span>
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                Every scan, CSV import, and gate scan logged with areas scanned, new additions, Future Watch quarantines, and duplicates skipped.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="h-7 px-2.5 rounded border border-zinc-200 bg-white text-[11px] text-zinc-600 hover:bg-zinc-50"
            >
              Hide
            </button>
          </div>

          {discoveryHistory.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              No discovery pulls logged yet. Run OpenStreetMap Pull, Web Directory Search, or AP RERA Import above.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-[11px] text-zinc-500 bg-white">
                    <th className="py-2 px-3 font-medium">Run Timestamp</th>
                    <th className="py-2 px-3 font-medium">Source &amp; Notes</th>
                    <th className="py-2 px-3 font-medium">Areas Scanned</th>
                    <th className="py-2 px-3 font-medium text-right">Added</th>
                    <th className="py-2 px-3 font-medium text-right">Future Watch</th>
                    <th className="py-2 px-3 font-medium text-right">Dedup Skipped</th>
                    <th className="py-2 px-3 font-medium text-right">Run By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {discoveryHistory.map((log) => (
                    <tr key={log.id} className="hover:bg-zinc-50/70">
                      <td className="py-2 px-3 font-mono text-[11px] text-zinc-600 whitespace-nowrap">
                        {formatDateTime(log.runAt)}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-medium text-zinc-900">{log.source}</div>
                        {log.notes && <div className="text-[11px] text-zinc-500">{log.notes}</div>}
                      </td>
                      <td className="py-2 px-3 text-[11px] text-zinc-700 max-w-[220px]">
                        {log.areasScanned.join(', ')}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        +{log.addedCount}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-sky-700">
                        {log.futureWatchCount}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-600">
                        {log.dedupSkippedCount}
                      </td>
                      <td className="py-2 px-3 text-right text-[11px] text-zinc-600 whitespace-nowrap">
                        {log.runBy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Filter & Bulk Action Bar */}
      <div className="bg-white border border-zinc-200 rounded-lg p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
            {(
              [
                { id: 'ALL', label: 'All Tiers' },
                { id: 'A', label: 'Tier A (20–60)' },
                { id: 'B', label: 'Tier B' },
                { id: 'C', label: 'Tier C' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTierFilter(opt.id)}
                className={`h-7 px-2.5 rounded font-medium whitespace-nowrap ${
                  tierFilter === opt.id
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setStatusFilter((prev) => (prev === 'Future Watch' ? 'ACTIVE' : 'Future Watch'));
              setTierFilter('ALL');
            }}
            className={`h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              statusFilter === 'Future Watch'
                ? 'bg-sky-700 text-white border-sky-700'
                : 'bg-white text-sky-800 border-zinc-200 hover:bg-zinc-50'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">Future Watch ({stats.futureWatch})</span>
          </button>

          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pool name, RERA ID, address..."
              className="w-full h-8 pl-8 pr-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ACTIVE' | DiscoveryPoolStatus | 'ALL')
            }
            className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
          >
            <option value="ACTIVE">Unscouted &amp; Assigned</option>
            <option value="Unscouted">Unscouted Only</option>
            <option value="Assigned">Assigned Only</option>
            <option value="Future Watch">Future Watch (2027+)</option>
            <option value="Promoted">Promoted to CRM</option>
            <option value="Skipped">Skipped</option>
            <option value="ALL">All Statuses</option>
          </select>

          <select
            value={localityFilter}
            onChange={(e) => setLocalityFilter(e.target.value)}
            className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
          >
            <option value="ALL">All Localities</option>
            {TIRUPATI_LOCALITIES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'ALL' | DiscoverySourceType)}
            className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-700"
          >
            <option value="ALL">All Sources</option>
            <option value="OpenStreetMap Overpass">OpenStreetMap Overpass</option>
            <option value="Web Directory Search">Web Directory Search</option>
            <option value="Google Maps Scan">Google Maps Scan</option>
            <option value="AP RERA Import">AP RERA Import</option>
            <option value="Gate Photo Scan">Gate Photo Scan</option>
            <option value="Municipal / Geo CSV">Municipal / Geo CSV</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-zinc-800 font-mono tabular-nums">
              {selectedIds.length} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkRepId}
                onChange={(e) => setBulkRepId(e.target.value)}
                className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
              >
                {state.teamMembers
                  .filter((m) => m.active && m.role !== 'Technical Lead')
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  assignDiscoveryPoolItems(selectedIds, bulkRepId);
                  setSelectedIds([]);
                }}
                className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5 text-burgundy-700" />
                <span>Assign Rep</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  selectedIds.forEach((id) => promoteDiscoveryItemToBuilding(id, bulkRepId));
                  setSelectedIds([]);
                }}
                className="h-8 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Promote All to CRM</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Discovery Pool Table */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-medium">
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all unscouted buildings"
                    className="rounded border-zinc-300 text-burgundy-700"
                  />
                </th>
                <th className="py-2.5 px-3 whitespace-nowrap">Priority Score</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Building &amp; Locality</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Flats &amp; Type</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Source &amp; Registry</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Pool Status</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredPool.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-zinc-500">
                    No discovery pool buildings match the selected filters. Try a Free OpenStreetMap Pull or AP RERA Import above.
                  </td>
                </tr>
              ) : (
                filteredPool.map((item) => {
                  const assignedRep = item.assignedExecutiveId
                    ? state.teamMembers.find((m) => m.id === item.assignedExecutiveId)
                    : undefined;
                  const mapLink =
                    item.mapsUri ||
                    (item.gpsCoords
                      ? `https://www.google.com/maps/search/?api=1&query=${item.gpsCoords.lat},${item.gpsCoords.lng}`
                      : undefined);
                  const tierColor =
                    item.priorityTier === 'A'
                      ? 'text-emerald-700 font-semibold'
                      : item.priorityTier === 'B'
                        ? 'text-amber-700 font-semibold'
                        : 'text-zinc-500 font-medium';

                  return (
                    <tr key={item.id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="py-3 px-3 align-top">
                        {item.status !== 'Promoted' && (
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(item.id)}
                            onChange={() => toggleRow(item.id)}
                            aria-label={`Select ${item.name}`}
                            className="rounded border-zinc-300 text-burgundy-700 mt-0.5"
                          />
                        )}
                      </td>
                      <td className="py-3 px-3 align-top max-w-[230px]">
                        <div className={`font-mono tabular-nums ${tierColor}`}>
                          Priority {item.priorityTier} · {item.priorityScore}/100
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                          {item.priorityReason}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top max-w-[260px]">
                        <div className="font-semibold text-zinc-900">{item.name}</div>
                        <div className="text-[11px] text-zinc-600 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                          <span className="font-medium text-zinc-800">{item.locality}</span>
                          {mapLink && (
                            <>
                              <span className="text-zinc-300">·</span>
                              <a
                                href={mapLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-burgundy-700 hover:underline inline-flex items-center gap-0.5"
                              >
                                <MapPin className="w-3 h-3" />
                                <span>{item.source === 'OpenStreetMap Overpass' ? 'OSM' : 'Maps'}</span>
                              </a>
                            </>
                          )}
                          {item.sourceUrls && item.sourceUrls[0] && (
                            <>
                              <span className="text-zinc-300">·</span>
                              <a
                                href={item.sourceUrls[0].uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-zinc-600 hover:text-burgundy-700 hover:underline inline-flex items-center gap-0.5"
                              >
                                <span>Source</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-500 truncate mt-0.5" title={item.address}>
                          {item.address}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="font-mono tabular-nums font-medium text-zinc-900">
                          {item.estimatedFlats !== null ? `${item.estimatedFlats} flats` : 'Flats ?'}
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">
                          {item.buildingType}
                          {item.completionYear ? ` · ${item.completionYear}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="text-zinc-800">{item.source}</div>
                        <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                          {item.reraId
                            ? `RERA ${item.reraId}`
                            : item.searchKeyword
                              ? `Source: ${item.searchKeyword}`
                              : item.gatePhone || 'Tirupati Grid'}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div
                          className={`font-medium ${
                            item.status === 'Promoted'
                              ? 'text-emerald-700'
                              : item.status === 'Assigned'
                                ? 'text-burgundy-700'
                                : item.status === 'Future Watch'
                                  ? 'text-sky-700'
                                  : item.status === 'Skipped'
                                    ? 'text-zinc-400'
                                    : 'text-zinc-700'
                          }`}
                        >
                          {item.status}
                        </div>
                        {assignedRep && (
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            Rep: {assignedRep.name.split(' ')[0]}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {item.status === 'Promoted' && item.promotedBuildingId ? (
                            <button
                              type="button"
                              onClick={() => openBuilding(item.promotedBuildingId!)}
                              className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-medium text-zinc-800 whitespace-nowrap"
                            >
                              Open in CRM
                            </button>
                          ) : item.status === 'Future Watch' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => skipDiscoveryPoolItem(item.id)}
                                className="h-7 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] text-zinc-600 inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>Skip</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => activateFutureWatchItem(item.id)}
                                className="h-7 px-2.5 rounded bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap"
                                title="Handover completed — move into active scouting pool"
                              >
                                <ArrowUpRight className="w-3 h-3" />
                                <span>Move to Active</span>
                              </button>
                            </>
                          ) : (
                            <>
                              {item.status !== 'Skipped' && (
                                <button
                                  type="button"
                                  onClick={() => skipDiscoveryPoolItem(item.id)}
                                  className="h-7 px-2 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] text-zinc-600 inline-flex items-center gap-1 whitespace-nowrap"
                                  title="Deprioritize / skip"
                                >
                                  <XCircle className="w-3 h-3" />
                                  <span>Skip</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => promoteDiscoveryItemToBuilding(item.id)}
                                className="h-7 px-2.5 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <span>Promote to CRM</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ReraImportModal open={reraOpen} onClose={() => setReraOpen(false)} />
    </div>
  );
};
