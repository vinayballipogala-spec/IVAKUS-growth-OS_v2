import React, { useMemo, useState } from 'react';
import { X, Upload, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  findDuplicateCandidates,
  isOutOfSegmentFlats,
  normalizeLeadSource,
  TIRUPATI_LOCALITIES,
} from '../../services/crmUtils';
import { LeadSource, TirupatiLocality } from '../../types/crm';

interface CsvImportModalProps {
  open: boolean;
  onClose: () => void;
}

const SAMPLE_CSV = `building_name,locality,estimated_flats,address,contact_name,phone,role,source
Anjanadri Towers,Tiruchanur,36,Near Padmavathi Temple East Gate,Venkateswarlu,9849011223,Secretary,Other
Srinivasa Heights,MR Palli,28,3rd Cross MR Palli Road,K. Madhavi,9849033445,President,Field Sweep
Sri Balaji Nilayam,Korlagunta,12,Lane 4 Korlagunta,,9440122334,Other,Other
Sri Sai Nivas,Tiruchanur,36,Near Rythu Bazaar Tiruchanur,Srinivasa Rao,9849011201,Secretary,Other`;

interface ParsedRow {
  idx: number;
  name: string;
  locality: TirupatiLocality;
  estimatedFlats: number;
  address: string;
  contactName: string;
  phone: string;
  source: LeadSource;
  duplicateReason?: string;
  selected: boolean;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({ open, onClose }) => {
  const { state, currentUser, createBuildingRecord } = useCrm();
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [deselected, setDeselected] = useState<Record<number, boolean>>({});

  const parsedRows: ParsedRow[] = useMemo(() => {
    const lines = csvText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length <= 1) return [];

    return lines.slice(1).map((line, idx) => {
      const cols = line.split(',').map((c) => c.trim());
      const name = cols[0] || `Unnamed Building ${idx + 1}`;
      const rawLoc = cols[1] || 'Tiruchanur';
      const locality = (TIRUPATI_LOCALITIES.find(
        (l) => l.toLowerCase() === rawLoc.toLowerCase()
      ) || 'Tiruchanur') as TirupatiLocality;
      const estimatedFlats = Math.max(1, Number(cols[2]) || 24);
      const address = cols[3] || `${locality}, Tirupati`;
      const contactName = cols[4] || '';
      const phone = cols[5] || '';
      const source = normalizeLeadSource(cols[7]);

      const dups = findDuplicateCandidates(state.buildings, name, locality);
      return {
        idx,
        name,
        locality,
        estimatedFlats,
        address,
        contactName,
        phone,
        source,
        duplicateReason: dups[0]?.reason,
        selected: deselected[idx] === undefined ? !dups.length : !deselected[idx],
      };
    });
  }, [csvText, state.buildings, deselected]);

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

  const handleCommitImport = () => {
    const toImport = parsedRows.filter((r) => r.selected);
    toImport.forEach((row) => {
      createBuildingRecord({
        name: row.name,
        locality: row.locality,
        estimatedFlats: row.estimatedFlats,
        address: row.address,
        prospectSource: row.source,
        sourceCampaignOrReferral: 'CSV Seed Import',
        assignedExecutiveId: currentUser.id,
        contact: row.contactName
          ? {
              fullName: row.contactName,
              phone: row.phone,
              role: 'Secretary',
              isDecisionMaker: true,
              preferredLanguage: 'Telugu',
              preferredChannel: 'Phone',
              contactPurpose: 'Sales follow-up',
              consentStatus: 'Pending',
              consentMethod: 'Not yet asked',
            }
          : undefined,
        discovery: {
          initialSubStage: 'PROSP_BUILDING_IDENTIFIED',
        },
        nextAction: {
          type: 'Schedule call',
          dueDate: '2026-12-08',
        },
      });
    });
    onClose();
  };

  const selectedCount = parsedRows.filter((r) => r.selected).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
      <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Import Buildings CSV (AP RERA / Field Sweep)
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Automatic duplicate check against existing Tirupati buildings before committing
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <label className="text-xs font-medium text-zinc-700">
              Paste CSV Rows or Upload File
            </label>
            <label className="h-7 px-2.5 rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload .csv</span>
              <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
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
            <div className="px-3 py-2 bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-700">
              Preview ({parsedRows.length} rows detected · {selectedCount} selected)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
                  <tr>
                    <th className="py-2 px-3 w-8">Import</th>
                    <th className="py-2 px-3">Building</th>
                    <th className="py-2 px-3">Locality</th>
                    <th className="py-2 px-3 text-right">Flats</th>
                    <th className="py-2 px-3">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {parsedRows.map((row) => (
                    <tr key={row.idx} className={row.duplicateReason ? 'bg-amber-50/50' : ''}>
                      <td className="py-2 px-3">
                        <input
                          type="checkbox"
                          checked={row.selected}
                          onChange={(e) =>
                            setDeselected((prev) => ({ ...prev, [row.idx]: !e.target.checked }))
                          }
                          className="rounded border-zinc-300 text-burgundy-700"
                        />
                      </td>
                      <td className="py-2 px-3 font-medium text-zinc-900">{row.name}</td>
                      <td className="py-2 px-3 text-zinc-600">{row.locality}</td>
                      <td className="py-2 px-3 text-right font-mono">{row.estimatedFlats}</td>
                      <td className="py-2 px-3">
                        {row.duplicateReason ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-800">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>Duplicate candidate: {row.duplicateReason}</span>
                          </span>
                        ) : isOutOfSegmentFlats(row.estimatedFlats) ? (
                          <span className="text-[11px] text-zinc-500">
                            Out of segment (&lt;10 or &gt;100 flats)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>Ready</span>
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

        <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={handleCommitImport}
            className="h-8 px-3.5 rounded-md bg-burgundy-700 hover:bg-burgundy-800 disabled:opacity-40 text-white text-xs font-medium"
          >
            Import {selectedCount} Building{selectedCount === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    </div>
  );
};
