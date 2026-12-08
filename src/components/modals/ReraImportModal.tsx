import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Building, TirupatiLocality } from '../../types/crm';
import {
  computeDiscoveryPriorityScore,
  isFutureConstruction,
  matchDiscoveryDuplicate,
  PROTOTYPE_TODAY,
  TIRUPATI_LOCALITIES,
  TIRUPATI_LOCALITY_CENTROIDS,
} from '../../services/crmUtils';

interface ReraImportModalProps {
  open: boolean;
  onClose: () => void;
}

const SAMPLE_AP_RERA_CSV = `rera_id,project_name,locality,total_flats,completion_year,address,building_type,promoter_phone
P10200005114,Sri Venkateswara Vaibhavam,MR Palli,40,2022,3rd Cross Vidya Nagar MR Palli Tirupati,Standalone Apartment,9849122001
P10200005208,Padmavathi Lotus Enclave,Tiruchanur,32,2023,Temple Bypass Cross Tiruchanur Tirupati,Standalone Apartment,9849122002
P10200005344,Surya Prakash Arcade,Renigunta Road,60,2024,22-1-90 Bypass Road Renigunta Road Tirupati,Multi-block Apartment,9704489012
P10200005419,Haritha Brindavan Residency,KT Road,46,2021,Behind Municipal Office KT Road Tirupati,Standalone Apartment,9849122004
P10200006425,Srinivasa Heights Phase 2,Tiruchanur,44,2027,Padmavathi Temple Link Tiruchanur Tirupati,Standalone Apartment,9849122009
P10200005502,Tirupati Emerald Mega City,Renigunta Road,180,2024,Airport Link Highway Renigunta Road Tirupati,Multi-block Apartment,9849122005
P10200005611,Kalyani Corner Flats,Balaji Colony,10,2018,Lane 2 Housing Board Balaji Colony Tirupati,Builder Floor Society,`;

interface ParsedReraRow {
  idx: number;
  reraId: string;
  name: string;
  locality: TirupatiLocality;
  estimatedFlats: number | null;
  completionYear?: number;
  address: string;
  buildingType: Building['buildingType'];
  gatePhone?: string;
  isUnderConstruction: boolean;
  tier: 'A' | 'B' | 'C';
  score: number;
  reason: string;
  duplicateReason?: string;
  selected: boolean;
}

export const ReraImportModal: React.FC<ReraImportModalProps> = ({ open, onClose }) => {
  const {
    state,
    currentUser,
    addDiscoveryPoolItems,
    createBuildingRecord,
    openDiscoveryPool,
  } = useCrm();

  const [csvText, setCsvText] = useState(SAMPLE_AP_RERA_CSV);
  const [deselected, setDeselected] = useState<Record<number, boolean>>({});
  const [destination, setDestination] = useState<'pool' | 'crm'>('pool');
  const [quarantineFuture, setQuarantineFuture] = useState(true);

  const parsedRows: ParsedReraRow[] = useMemo(() => {
    const lines = csvText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length <= 1) return [];

    return lines.slice(1).map((line, idx) => {
      const cols = line.split(',').map((c) => c.trim());
      const reraId = cols[0] || '';
      const name = cols[1] || `RERA Project ${idx + 1}`;
      const rawLoc = cols[2] || 'Tiruchanur';
      const locality = (TIRUPATI_LOCALITIES.find(
        (l) => l.toLowerCase() === rawLoc.toLowerCase()
      ) || 'Tiruchanur') as TirupatiLocality;
      const flatsRaw = Number(cols[3]);
      const estimatedFlats =
        Number.isFinite(flatsRaw) && flatsRaw > 0 ? Math.round(flatsRaw) : null;
      const yearRaw = Number(cols[4]);
      const completionYear =
        Number.isFinite(yearRaw) && yearRaw >= 1985 && yearRaw <= 2030
          ? Math.round(yearRaw)
          : undefined;
      const address = cols[5] || `${locality}, Tirupati`;
      const rawType = (cols[6] || '').toLowerCase();
      const buildingType: Building['buildingType'] = rawType.includes('multi')
        ? 'Multi-block Apartment'
        : rawType.includes('builder')
          ? 'Builder Floor Society'
          : 'Standalone Apartment';
      const gatePhone = cols[7] || undefined;

      const isUnderConstruction = isFutureConstruction(completionYear);
      const scored = computeDiscoveryPriorityScore({
        name,
        estimatedFlats,
        buildingType,
        source: 'AP RERA Import',
        completionYear,
        readinessStatus:
          quarantineFuture && isUnderConstruction
            ? 'Under Construction'
            : 'Occupied / Ready',
      });

      const dup = matchDiscoveryDuplicate(
        { name, locality, reraId: reraId || undefined },
        state.buildings,
        state.discoveryPool || []
      );

      return {
        idx,
        reraId,
        name,
        locality,
        estimatedFlats,
        completionYear,
        address,
        buildingType,
        gatePhone,
        isUnderConstruction,
        tier: scored.tier,
        score: scored.score,
        reason: scored.reason,
        duplicateReason: dup.isDuplicate ? dup.reason : undefined,
        selected:
          deselected[idx] === undefined ? !dup.isDuplicate : !deselected[idx],
      };
    });
  }, [csvText, state.buildings, state.discoveryPool, deselected, quarantineFuture]);

  if (!open) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setDeselected({});
      }
    };
    reader.readAsText(file);
  };

  const selectedRows = parsedRows.filter((r) => r.selected);

  const handleImport = () => {
    if (selectedRows.length === 0) return;

    if (destination === 'pool') {
      addDiscoveryPoolItems(
        selectedRows.map((row) => ({
          name: row.name,
          locality: row.locality,
          address: row.address,
          estimatedFlats: row.estimatedFlats,
          completionYear: row.completionYear,
          reraId: row.reraId || undefined,
          buildingType: row.buildingType,
          source: 'AP RERA Import',
          gpsCoords: TIRUPATI_LOCALITY_CENTROIDS[row.locality],
          gatePhone: row.gatePhone,
          readinessStatus:
            quarantineFuture && row.isUnderConstruction
              ? 'Under Construction'
              : 'Occupied / Ready',
          skipFutureQuarantine: !quarantineFuture,
          notes: row.reraId
            ? `AP RERA Reg: ${row.reraId}${
                row.completionYear ? ` · Completion ${row.completionYear}` : ''
              }`
            : undefined,
        }))
      );
      onClose();
      openDiscoveryPool();
    } else {
      selectedRows.forEach((row) => {
        createBuildingRecord({
          name: row.name,
          locality: row.locality,
          estimatedFlats: row.estimatedFlats || 0,
          address: row.address,
          buildingType: row.buildingType,
          flatCountSource: 'AP RERA',
          completionYear: row.completionYear,
          reraId: row.reraId || undefined,
          gpsCoords: TIRUPATI_LOCALITY_CENTROIDS[row.locality],
          prospectSource: 'Other',
          sourceCampaignOrReferral: row.reraId
            ? `AP RERA (${row.reraId})`
            : 'AP RERA Import',
          assignedExecutiveId: currentUser.id,
          notes: `Imported from AP RERA Tirupati registry (${row.tier}-Priority, ${row.score}/100)`,
          nextAction: {
            type: 'Schedule visit',
            dueDate: PROTOTYPE_TODAY,
          },
        });
      });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/45">
      <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/70">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-burgundy-700 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">
                AP RERA &amp; Municipal Registry Import (Tirupati)
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Auto-scores 20–60 flat standalone projects as Priority A and skips existing CRM buildings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-700"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-zinc-600">
              Columns:{' '}
              <span className="font-mono text-[11px] text-zinc-800">
                rera_id, project_name, locality, total_flats, completion_year, address, building_type
              </span>
            </div>
            <label className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload RERA CSV</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => {
              setCsvText(e.target.value);
              setDeselected({});
            }}
            className="w-full p-2.5 font-mono text-[11px] border border-zinc-200 rounded-md bg-zinc-50 focus:bg-white focus:outline-none focus:border-burgundy-700"
          />

          <div className="border border-zinc-200 rounded-md overflow-hidden">
            <div className="px-3.5 py-2 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-zinc-800">
                Registry Preview ({parsedRows.length} rows · {selectedRows.length} selected)
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-zinc-600">
                <span>Tier A: {parsedRows.filter((r) => r.tier === 'A').length}</span>
                <span>Tier B: {parsedRows.filter((r) => r.tier === 'B').length}</span>
                <span>Tier C: {parsedRows.filter((r) => r.tier === 'C').length}</span>
                <span className="text-sky-700">
                  Future (2027+): {parsedRows.filter((r) => r.isUnderConstruction).length}
                </span>
                <span className="text-amber-700">
                  Duplicates: {parsedRows.filter((r) => Boolean(r.duplicateReason)).length}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
                  <tr>
                    <th className="py-2 px-3 w-8">Pick</th>
                    <th className="py-2 px-3">Priority</th>
                    <th className="py-2 px-3">Project &amp; RERA ID</th>
                    <th className="py-2 px-3">Locality</th>
                    <th className="py-2 px-3 text-right">Flats</th>
                    <th className="py-2 px-3 text-right">Year</th>
                    <th className="py-2 px-3">Deduplication</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {parsedRows.map((row) => (
                    <tr
                      key={row.idx}
                      className={row.duplicateReason ? 'bg-amber-50/40' : 'hover:bg-zinc-50/60'}
                    >
                      <td className="py-2 px-3">
                        <input
                          type="checkbox"
                          checked={row.selected}
                          onChange={(e) =>
                            setDeselected((prev) => ({
                              ...prev,
                              [row.idx]: !e.target.checked,
                            }))
                          }
                          className="rounded border-zinc-300 text-burgundy-700"
                        />
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            row.tier === 'A'
                              ? 'text-emerald-700'
                              : row.tier === 'B'
                                ? 'text-amber-700'
                                : 'text-zinc-500'
                          }`}
                        >
                          Tier {row.tier} · {row.score}
                        </span>
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-medium text-zinc-900">{row.name}</div>
                        <div className="text-[11px] font-mono text-zinc-500">
                          {row.reraId || 'Municipal'} · {row.buildingType}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-zinc-700 whitespace-nowrap">
                        {row.locality}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-800">
                        {row.estimatedFlats ?? '?'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-600">
                        {row.completionYear ?? '—'}
                      </td>
                      <td className="py-2 px-3">
                        {row.duplicateReason ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-800">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>{row.duplicateReason}</span>
                          </span>
                        ) : quarantineFuture && row.isUnderConstruction ? (
                          <span className="text-[11px] font-medium text-sky-700">
                            Future Watch ({row.completionYear || '2027+'})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>Unique · Ready</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-zinc-600 font-medium">Destination:</span>
              <select
                value={destination}
                onChange={(e) => setDestination(e.target.value as 'pool' | 'crm')}
                className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white text-zinc-800"
              >
                <option value="pool">Unscouted Discovery Pool (Recommended)</option>
                <option value="crm">Direct to CRM Prospecting</option>
              </select>
            </div>
            {destination === 'pool' && (
              <label className="inline-flex items-center gap-1.5 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quarantineFuture}
                  onChange={(e) => setQuarantineFuture(e.target.checked)}
                  className="rounded border-zinc-300 text-burgundy-700"
                />
                <span>Park 2027+ projects in Future Watch</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedRows.length === 0}
              onClick={handleImport}
              className="h-8 px-4 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-40 text-white text-xs font-medium whitespace-nowrap"
            >
              Import {selectedRows.length} Project{selectedRows.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
