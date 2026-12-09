import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Edit3, Plus } from 'lucide-react';
import {
  FINANCIAL_AUDIT_DEFINITIONS,
  RENEWAL_PHILOSOPHY_DEFINITIONS,
  extractTldFromDomain,
  normalizeTld,
} from '../data/tldDirectory';
import {
  ModulePayload,
  TLD_RENEWAL_PHILOSOPHIES,
  TldDirectoryEntry,
  TldRenewalPhilosophy,
} from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module1TldTelemetryProps {
  domainName: string;
  payload?: ModulePayload;
  tldDirectory: TldDirectoryEntry[];
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
  onUpsertTldEntry: (entry: Omit<TldDirectoryEntry, 'updatedAt'>) => void;
}

export function getModule1HeaderBadges(params: {
  domainName: string;
  payload?: ModulePayload;
  tldDirectory: TldDirectoryEntry[];
}): React.ReactNode {
  const { domainName, payload, tldDirectory } = params;
  const extractedTld = extractTldFromDomain(domainName);
  const directoryMatch = tldDirectory.find((e) => e.tld === extractedTld);
  const renewalPhilosophy: TldRenewalPhilosophy =
    directoryMatch?.renewalPhilosophy ?? 'Standard Renewal';

  const fields = payload?.fields ?? {};
  const verified = fields.verifiedRegistrarRenewalFee === true;

  return (
    <>
      <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs font-semibold text-slate-100">
        <span>{extractedTld || '—'}</span>
        {extractedTld && !directoryMatch && (
          <span className="text-[11px] font-sans font-normal text-amber-300">
            · Unlisted / Custom
          </span>
        )}
      </span>

      <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 text-xs text-slate-300">
        <span>{renewalPhilosophy}</span>
        <InfoPopover
          title={`Renewal Philosophy: ${renewalPhilosophy}`}
          definition={RENEWAL_PHILOSOPHY_DEFINITIONS[renewalPhilosophy]}
        />
      </span>

      <span
        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${
          verified
            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
            : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
        }`}
      >
        <span>{verified ? '✅ Audit Verified' : '⚠️ Renewal Unverified'}</span>
        <InfoPopover
          title={verified ? 'Audit Verified' : 'Renewal Unverified'}
          definition={
            verified
              ? FINANCIAL_AUDIT_DEFINITIONS.verified
              : FINANCIAL_AUDIT_DEFINITIONS.unverified
          }
          align="right"
        />
      </span>
    </>
  );
}

export const Module1TldTelemetry: React.FC<Module1TldTelemetryProps> = ({
  domainName,
  payload,
  tldDirectory,
  disabled = false,
  onUpdatePayload,
  onUpsertTldEntry,
}) => {
  const extractedTld = useMemo(
    () => extractTldFromDomain(domainName),
    [domainName]
  );

  const directoryEntry = useMemo(
    () => tldDirectory.find((e) => e.tld === extractedTld),
    [tldDirectory, extractedTld]
  );

  const activePhilosophy: TldRenewalPhilosophy =
    directoryEntry?.renewalPhilosophy ?? 'Standard Renewal';

  // Inline Directory Manager state (add or edit any TLD entry)
  const [isDirectoryOpen, setIsDirectoryOpen] = useState(false);
  const [customTldInput, setCustomTldInput] = useState('');
  const [customPhilosophy, setCustomPhilosophy] =
    useState<TldRenewalPhilosophy>('Standard Renewal');
  const [directoryError, setDirectoryError] = useState<string | null>(null);
  const [directorySavedNotice, setDirectorySavedNotice] = useState<string | null>(
    null
  );

  const fields = payload?.fields ?? {};
  const registrationCost =
    fields.registrationCost !== undefined && fields.registrationCost !== null
      ? String(fields.registrationCost)
      : '';
  const annualRenewalCost =
    fields.annualRenewalCost !== undefined && fields.annualRenewalCost !== null
      ? String(fields.annualRenewalCost)
      : '';

  const storedCurrency =
    typeof fields.currency === 'string' ? fields.currency : undefined;
  const activeCurrency =
    storedCurrency && storedCurrency.trim().length > 0 ? storedCurrency : 'USD';

  const verifiedRenewal = fields.verifiedRegistrarRenewalFee === true;
  const notes = payload?.notes ?? '';

  const updateFields = (patch: Record<string, string | number | boolean>) => {
    if (disabled) return;
    onUpdatePayload({
      ...payload,
      fields: {
        ...fields,
        ...patch,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCurrencyChange = (rawCurrency: string) => {
    if (disabled) return;
    const trimmed = rawCurrency.slice(0, 12);
    if (!trimmed.trim()) {
      const nextFields = { ...fields };
      delete nextFields.currency;
      onUpdatePayload({
        ...payload,
        fields: nextFields,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    updateFields({ currency: trimmed });
  };

  const handleCostChange = (
    key: 'registrationCost' | 'annualRenewalCost',
    rawVal: string
  ) => {
    if (disabled) return;
    if (rawVal === '') {
      const nextFields = { ...fields };
      delete nextFields[key];
      onUpdatePayload({
        ...payload,
        fields: nextFields,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    const parsed = Number(rawVal);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      updateFields({ [key]: parsed });
    }
  };

  const handleActiveTldPhilosophyChange = (
    nextPhilosophy: TldRenewalPhilosophy
  ) => {
    if (disabled || !extractedTld) return;
    onUpsertTldEntry({
      tld: extractedTld,
      renewalPhilosophy: nextPhilosophy,
    });
  };

  const handleCustomTldSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeTld(customTldInput);
    if (!normalized || !/^\.[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(normalized)) {
      setDirectoryError('Enter a valid extension (e.g., .bot or .co.uk).');
      return;
    }
    setDirectoryError(null);
    onUpsertTldEntry({
      tld: normalized,
      renewalPhilosophy: customPhilosophy,
    });
    setDirectorySavedNotice(`Saved ${normalized} to local TLD directory.`);
    setCustomTldInput('');
    window.setTimeout(() => setDirectorySavedNotice(null), 2400);
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Auto-Extracted TLD & Local Editable Directory Classification */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-xs font-medium text-slate-400">
              Extracted TLD:
            </span>
            <span className="font-mono-tabular text-sm font-semibold text-white">
              {extractedTld || 'Add domain to extract'}
            </span>
            {extractedTld && !directoryEntry && (
              <span className="text-xs text-amber-300">
                · Unlisted / Custom TLD (select renewal philosophy below to save)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsDirectoryOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700/80 bg-[#0B0F17] px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
            <span>
              {isDirectoryOpen
                ? 'Hide TLD Directory'
                : `Edit TLD Directory (${tldDirectory.length})`}
            </span>
          </button>
        </div>

        {/* Renewal Philosophy Selector (with InfoPopover on every option) */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-slate-400">
            Renewal Philosophy for{' '}
            <span className="font-mono-tabular text-slate-200">
              {extractedTld || 'TLD'}
            </span>{' '}
            (saves directly to local TLD directory)
          </div>
          <div className="flex flex-wrap gap-2">
            {TLD_RENEWAL_PHILOSOPHIES.map((philosophy) => {
              const isSelected = activePhilosophy === philosophy;
              return (
                <div
                  key={philosophy}
                  role="button"
                  tabIndex={disabled || !extractedTld ? -1 : 0}
                  aria-pressed={isSelected}
                  aria-disabled={disabled || !extractedTld}
                  onClick={() => handleActiveTldPhilosophyChange(philosophy)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleActiveTldPhilosophyChange(philosophy);
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    disabled || !extractedTld
                      ? 'cursor-not-allowed border-slate-800 bg-[#0D131E] text-slate-500'
                      : isSelected
                      ? 'cursor-pointer border-blue-500/70 bg-blue-500/15 text-blue-200 font-medium'
                      : 'cursor-pointer border-slate-700/80 bg-[#0D131E] text-slate-300 hover:border-slate-600 hover:text-slate-100'
                  }`}
                >
                  <span className="whitespace-nowrap">{philosophy}</span>
                  <InfoPopover
                    title={philosophy}
                    definition={RENEWAL_PHILOSOPHY_DEFINITIONS[philosophy]}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Inline Local TLD Directory Drawer */}
        {isDirectoryOpen && (
          <div className="pt-3.5 border-t border-slate-800/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Local Editable TLD Directory
              </span>
              {directorySavedNotice && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{directorySavedNotice}</span>
                </span>
              )}
            </div>

            <form
              onSubmit={handleCustomTldSubmit}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
            >
              <div className="sm:col-span-4">
                <label
                  htmlFor="custom-tld-input"
                  className="block text-[11px] font-medium text-slate-400 mb-1"
                >
                  Add / Update TLD
                </label>
                <input
                  id="custom-tld-input"
                  type="text"
                  value={customTldInput}
                  onChange={(e) => {
                    setCustomTldInput(e.target.value);
                    if (directoryError) setDirectoryError(null);
                  }}
                  placeholder=".bot"
                  className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-5">
                <label
                  htmlFor="custom-tld-philosophy"
                  className="block text-[11px] font-medium text-slate-400 mb-1"
                >
                  Renewal Philosophy
                </label>
                <select
                  id="custom-tld-philosophy"
                  value={customPhilosophy}
                  onChange={(e) =>
                    setCustomPhilosophy(e.target.value as TldRenewalPhilosophy)
                  }
                  className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
                >
                  {TLD_RENEWAL_PHILOSOPHIES.map((phil) => (
                    <option key={phil} value={phil}>
                      {phil}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1 rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save TLD</span>
                </button>
              </div>
            </form>
            {directoryError && (
              <p role="alert" className="text-xs text-rose-400">
                {directoryError}
              </p>
            )}

            {/* Compact Editable Directory Table */}
            <div className="max-h-52 overflow-y-auto rounded border border-slate-800 bg-[#0B0F17]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#0F1623] text-[11px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-3 py-2 font-medium">TLD</th>
                    <th className="px-3 py-2 font-medium">Renewal Philosophy</th>
                    <th className="px-3 py-2 font-medium text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {tldDirectory.map((entry) => (
                    <tr
                      key={entry.tld}
                      className={`hover:bg-slate-800/40 ${
                        entry.tld === extractedTld ? 'bg-blue-500/10' : ''
                      }`}
                    >
                      <td className="px-3 py-1.5 font-mono-tabular font-semibold text-slate-200">
                        {entry.tld}
                      </td>
                      <td className="px-3 py-1.5">
                        <select
                          aria-label={`Renewal philosophy for ${entry.tld}`}
                          value={entry.renewalPhilosophy}
                          onChange={(e) =>
                            onUpsertTldEntry({
                              tld: entry.tld,
                              renewalPhilosophy: e.target
                                .value as TldRenewalPhilosophy,
                            })
                          }
                          className="rounded border border-slate-800 bg-[#111827] px-2 py-0.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                        >
                          {TLD_RENEWAL_PHILOSOPHIES.map((phil) => (
                            <option key={phil} value={phil}>
                              {phil}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setCustomTldInput(entry.tld);
                            setCustomPhilosophy(entry.renewalPhilosophy);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-blue-300"
                          title={`Load ${entry.tld} into editor`}
                        >
                          <Edit3 className="h-3 w-3" aria-hidden="true" />
                          <span>Load</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Pricing & Financial Audit Status */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Pricing &amp; Financial Audit Status
          </span>
          <div className="inline-flex items-center gap-1.5">
            <span
              className={`text-xs font-medium ${
                verifiedRenewal ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {verifiedRenewal ? '✅ Audit Verified' : '⚠️ Renewal Unverified'}
            </span>
            <InfoPopover
              title={
                verifiedRenewal ? 'Audit Verified' : 'Renewal Unverified'
              }
              definition={
                verifiedRenewal
                  ? FINANCIAL_AUDIT_DEFINITIONS.verified
                  : FINANCIAL_AUDIT_DEFINITIONS.unverified
              }
              align="right"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label
              htmlFor="m1-registration-cost"
              className="block text-[11px] font-medium text-slate-400 mb-1"
            >
              Registration Cost ({activeCurrency})
            </label>
            <div className="flex items-center rounded-md border border-slate-800 bg-[#0B0F17] focus-within:border-blue-500">
              <span className="px-2.5 py-1.5 font-mono-tabular text-[11px] text-slate-400 border-r border-slate-800 select-none shrink-0">
                {activeCurrency}
              </span>
              <input
                id="m1-registration-cost"
                type="number"
                min="0"
                step="0.01"
                disabled={disabled}
                value={registrationCost}
                onChange={(e) =>
                  handleCostChange('registrationCost', e.target.value)
                }
                placeholder="0.00"
                className="w-full bg-transparent px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="m1-annual-renewal-cost"
              className="block text-[11px] font-medium text-slate-400 mb-1"
            >
              Annual Renewal Cost ({activeCurrency})
            </label>
            <div className="flex items-center rounded-md border border-slate-800 bg-[#0B0F17] focus-within:border-blue-500">
              <span className="px-2.5 py-1.5 font-mono-tabular text-[11px] text-slate-400 border-r border-slate-800 select-none shrink-0">
                {activeCurrency}
              </span>
              <input
                id="m1-annual-renewal-cost"
                type="number"
                min="0"
                step="0.01"
                disabled={disabled}
                value={annualRenewalCost}
                onChange={(e) =>
                  handleCostChange('annualRenewalCost', e.target.value)
                }
                placeholder="0.00"
                className="w-full bg-transparent px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="m1-currency-custom"
              className="block text-[11px] font-medium text-slate-400 mb-1"
            >
              Currency (Code / Symbol)
            </label>
            <input
              id="m1-currency-custom"
              type="text"
              aria-label="Currency code or symbol"
              disabled={disabled}
              value={storedCurrency ?? ''}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              placeholder="USD, EUR, GBP..."
              maxLength={12}
              className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <label
            className={`inline-flex items-center gap-2.5 rounded-md border px-3 py-2 text-xs transition-colors select-none ${
              disabled
                ? 'cursor-not-allowed border-slate-800 bg-[#0D131E] text-slate-500'
                : verifiedRenewal
                ? 'cursor-pointer border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'cursor-pointer border-slate-700/80 bg-[#0D131E] text-slate-200 hover:border-slate-600'
            }`}
          >
            <input
              type="checkbox"
              disabled={disabled}
              checked={verifiedRenewal}
              onChange={(e) =>
                updateFields({ verifiedRegistrarRenewalFee: e.target.checked })
              }
              className="h-3.5 w-3.5 rounded border-slate-600 bg-[#0B0F17] text-emerald-500 focus:ring-blue-500"
            />
            <span className="font-medium">Verified Registrar Renewal Fee</span>
            <InfoPopover
              title="Verified Registrar Renewal Fee"
              definition={FINANCIAL_AUDIT_DEFINITIONS.verified}
            />
          </label>
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 3: Notes */}
      <div>
        <label
          htmlFor="m1-notes"
          className="block text-xs font-semibold text-slate-200 mb-1.5"
        >
          Notes
        </label>
        <textarea
          id="m1-notes"
          rows={2}
          disabled={disabled}
          value={notes}
          onChange={(e) => {
            if (disabled) return;
            onUpdatePayload({
              ...payload,
              notes: e.target.value,
              updatedAt: new Date().toISOString(),
            });
          }}
          placeholder={
            disabled
              ? 'Add or select a domain to record notes...'
              : 'Log registrar promo restrictions, multi-year renewal minimums, transfer lock dates, or premium tier notes...'
          }
          className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed resize-y"
        />
      </div>
    </div>
  );
};
