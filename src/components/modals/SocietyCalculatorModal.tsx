import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { buildWaMeUrl, formatInr } from '../../services/crmUtils';

interface SocietyCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  initialBuildingName?: string;
  initialFlats?: number;
  initialMaintenance?: number;
  contactName?: string;
  contactPhone?: string;
  buildingId?: string;
  opportunityId?: string;
}

export const SocietyCalculatorModal: React.FC<SocietyCalculatorModalProps> = ({
  open,
  onClose,
  initialBuildingName = '',
  initialFlats = 32,
  initialMaintenance = 1500,
  contactName,
  contactPhone,
  buildingId,
  opportunityId,
}) => {
  const { currentUser, logActivity, pushToast } = useCrm();

  const [buildingName, setBuildingName] = useState(initialBuildingName);
  const [flatsInput, setFlatsInput] = useState(String(initialFlats > 0 ? initialFlats : 32));
  const [maintenanceInput, setMaintenanceInput] = useState(
    String(initialMaintenance > 0 ? initialMaintenance : 1500)
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBuildingName(initialBuildingName);
    setFlatsInput(String(initialFlats > 0 ? initialFlats : 32));
    setMaintenanceInput(String(initialMaintenance > 0 ? initialMaintenance : 1500));
    setCopied(false);
  }, [open, initialBuildingName, initialFlats, initialMaintenance]);

  const flats = Math.max(1, Number(flatsInput) || 0);
  const maintenance = Math.max(0, Number(maintenanceInput) || 0);

  const metrics = useMemo(() => {
    const monthlyDues = flats * maintenance;
    const annualDues = monthlyDues * 12;
    const hoursSavedPerMonth = Math.max(4, Math.round(flats * 0.35));
    const typicalSoftwareAnnual = flats >= 50 ? 36000 : flats >= 28 ? 24000 : 18000;
    return {
      monthlyDues,
      annualDues,
      hoursSavedPerMonth,
      typicalSoftwareAnnual,
    };
  }, [flats, maintenance]);

  const bilingualSummary = useMemo(() => {
    const targetName = buildingName.trim() || 'మీ అపార్ట్‌మెంట్';
    const targetEn = buildingName.trim() || 'your apartment';
    const greeting = contactName ? `నమస్కారం ${contactName} గారు` : 'నమస్కారం సర్/మేడమ్';
    return `${greeting}, ${targetName} (${flats} ఫ్లాట్లు · నెలవారీ మెయింటెనెన్స్ ${formatInr(
      maintenance
    )}/ఫ్లాట్) కోసం Ivakus లెక్కలు:

• నెలవారీ ట్రాక్ అయ్యే మొత్తం: ${formatInr(metrics.monthlyDues)} (సంవత్సరానికి ${formatInr(
      metrics.annualDues
    )})
• ట్రెజరర్‌కు ఆదా అయ్యే సమయం: నెలకు ~${metrics.hoursSavedPerMonth} గంటలు (ఆటోమేటిక్ రశీదులు & UPI ప్రూఫ్)
• బయటి యాప్‌లతో పోలిస్తే ఆదా: సంవత్సరానికి ${formatInr(
      metrics.typicalSoftwareAnnual
    )} (Ivakus 100% ఉచితం — ₹0/సంవత్సరం!)

---
For ${targetEn} (${flats} flats @ ${formatInr(maintenance)}/flat):
• Monthly Dues Tracked: ${formatInr(metrics.monthlyDues)} (${formatInr(
      metrics.annualDues
    )}/yr)
• Treasurer Time Saved: ~${metrics.hoursSavedPerMonth} hrs/month
• Annual Software Savings: ${formatInr(
      metrics.typicalSoftwareAnnual
    )}/yr (Ivakus is ₹0/year Free Forever)
— ${currentUser.name.split(' ')[0]} (Ivakus Tirupati)`;
  }, [buildingName, flats, maintenance, metrics, contactName, currentUser.name]);

  if (!open) return null;

  const waUrl = buildWaMeUrl(contactPhone, bilingualSummary);

  const handleCopy = () => {
    navigator.clipboard?.writeText(bilingualSummary);
    setCopied(true);
    pushToast({ type: 'success', title: 'Copied Telugu + English savings summary' });
    setTimeout(() => setCopied(false), 1800);
  };

  const handleWhatsAppSend = () => {
    if (buildingId) {
      logActivity({
        buildingId,
        opportunityId,
        type: 'WhatsApp message',
        outcome: `Sent Society Savings summary (${flats} flats · ${formatInr(
          metrics.typicalSoftwareAnnual
        )}/yr saved)`,
        notes: bilingualSummary,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-900/45 flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border-t sm:border border-zinc-200 rounded-t-2xl sm:rounded-lg shadow-xl w-full sm:max-w-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-9 h-1 rounded-full bg-zinc-300" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-zinc-200 flex items-center justify-between gap-2 bg-zinc-50/70">
          <div className="flex items-center gap-2 min-w-0">
            <Calculator className="w-4 h-4 text-burgundy-700 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-zinc-900 truncate">
                Live Society Savings Calculator
              </h3>
              <p className="text-[11px] text-zinc-500 truncate">
                Show Secretary / Treasurer exact monthly dues &amp; software savings on the spot.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 shrink-0"
            aria-label="Close calculator"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Apartment Name{' '}
                <span className="text-[11px] text-zinc-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={buildingName}
                onChange={(e) => setBuildingName(e.target.value)}
                placeholder="e.g. Sri Venkateswara Nilayam"
                className="w-full h-9 px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Number of Flats
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={flatsInput}
                onChange={(e) => setFlatsInput(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
              <div className="flex items-center gap-1 mt-1.5">
                {[20, 32, 48, 64].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFlatsInput(String(preset))}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                      flats === preset
                        ? 'bg-burgundy-50 border-burgundy-300 text-burgundy-800 font-semibold'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Monthly Maintenance / Flat (₹)
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={maintenanceInput}
                onChange={(e) => setMaintenanceInput(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono tabular-nums border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
              />
              <div className="flex flex-wrap items-center gap-1 mt-1.5">
                {[1000, 1500, 2000, 2500, 3000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMaintenanceInput(String(preset))}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                      maintenance === preset
                        ? 'bg-burgundy-50 border-burgundy-300 text-burgundy-800 font-semibold'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    {formatInr(preset)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Impact Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="border border-zinc-200 rounded-lg p-3 bg-zinc-50/60">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                Monthly Dues Tracked
              </div>
              <div className="text-lg font-mono tabular-nums font-semibold text-zinc-900 mt-1">
                {formatInr(metrics.monthlyDues)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-zinc-500 mt-0.5">
                {formatInr(metrics.annualDues)} / year
              </div>
            </div>

            <div className="border border-zinc-200 rounded-lg p-3 bg-zinc-50/60">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                Treasurer Hours Saved
              </div>
              <div className="text-lg font-mono tabular-nums font-semibold text-zinc-900 mt-1">
                ~{metrics.hoursSavedPerMonth} hrs / mo
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                Auto receipts &amp; UPI ledger
              </div>
            </div>

            <div className="border border-emerald-200 rounded-lg p-3 bg-emerald-50/50">
              <div className="text-[10px] uppercase tracking-wider text-emerald-800 font-semibold">
                Annual Fee Saved
              </div>
              <div className="text-lg font-mono tabular-nums font-semibold text-emerald-800 mt-1">
                {formatInr(metrics.typicalSoftwareAnnual)} / yr
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">
                Ivakus is ₹0 / yr Free Forever
              </div>
            </div>
          </div>

          {/* Ready Telugu + English WhatsApp Pitch Preview */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-zinc-600">
              Telugu + English Message Ready to Share
            </div>
            <pre className="text-[11px] leading-relaxed text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-md p-3 whitespace-pre-wrap font-sans max-h-40 overflow-y-auto">
              {bilingualSummary}
            </pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="h-9 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-zinc-500" />
            )}
            <span>{copied ? 'Copied Summary' : 'Copy Bilingual Summary'}</span>
          </button>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleWhatsAppSend}
            className="h-9 px-4 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Send on WhatsApp</span>
            <ExternalLink className="w-3 h-3 opacity-80" />
          </a>
        </div>
      </div>
    </div>
  );
};
