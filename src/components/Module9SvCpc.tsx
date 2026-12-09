import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Globe, MapPin, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ModuleFieldValue,
  ModulePayload,
  SvCpcEntry,
} from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module9SvCpcProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const MATCH_CONTEXT_OPTIONS = [
  'Unset',
  'Exact Domain Phrase',
  'Core / Related Term',
] as const;

const PRIORITY_COUNTRIES: readonly string[] = [
  'United States (US)',
  'United Kingdom (GB)',
  'Canada (CA)',
  'Australia (AU)',
  'Germany (DE)',
  'France (FR)',
  'Netherlands (NL)',
  'Switzerland (CH)',
  'Singapore (SG)',
  'United Arab Emirates (AE)',
  'India (IN)',
  'Japan (JP)',
  'Spain (ES)',
  'Italy (IT)',
  'Sweden (SE)',
  'Norway (NO)',
  'Denmark (DK)',
  'Ireland (IE)',
  'New Zealand (NZ)',
  'Brazil (BR)',
  'Mexico (MX)',
];

const OTHER_COUNTRIES: readonly string[] = [
  'Afghanistan (AF)',
  'Albania (AL)',
  'Algeria (DZ)',
  'Andorra (AD)',
  'Angola (AO)',
  'Argentina (AR)',
  'Armenia (AM)',
  'Austria (AT)',
  'Azerbaijan (AZ)',
  'Bahamas (BS)',
  'Bahrain (BH)',
  'Bangladesh (BD)',
  'Barbados (BB)',
  'Belarus (BY)',
  'Belgium (BE)',
  'Belize (BZ)',
  'Benin (BJ)',
  'Bhutan (BT)',
  'Bolivia (BO)',
  'Bosnia and Herzegovina (BA)',
  'Botswana (BW)',
  'Brunei (BN)',
  'Bulgaria (BG)',
  'Burkina Faso (BF)',
  'Cambodia (KH)',
  'Cameroon (CM)',
  'Chile (CL)',
  'China (CN)',
  'Colombia (CO)',
  'Costa Rica (CR)',
  'Croatia (HR)',
  'Cuba (CU)',
  'Cyprus (CY)',
  'Czechia (CZ)',
  'Dominican Republic (DO)',
  'Ecuador (EC)',
  'Egypt (EG)',
  'El Salvador (SV)',
  'Estonia (EE)',
  'Ethiopia (ET)',
  'Fiji (FJ)',
  'Finland (FI)',
  'Georgia (GE)',
  'Ghana (GH)',
  'Greece (GR)',
  'Guatemala (GT)',
  'Honduras (HN)',
  'Hong Kong (HK)',
  'Hungary (HU)',
  'Iceland (IS)',
  'Indonesia (ID)',
  'Iran (IR)',
  'Iraq (IQ)',
  'Israel (IL)',
  'Jamaica (JM)',
  'Jordan (JO)',
  'Kazakhstan (KZ)',
  'Kenya (KE)',
  'Kuwait (KW)',
  'Kyrgyzstan (KG)',
  'Laos (LA)',
  'Latvia (LV)',
  'Lebanon (LB)',
  'Libya (LY)',
  'Liechtenstein (LI)',
  'Lithuania (LT)',
  'Luxembourg (LU)',
  'Macau (MO)',
  'Madagascar (MG)',
  'Malaysia (MY)',
  'Maldives (MV)',
  'Mali (ML)',
  'Malta (MT)',
  'Mauritius (MU)',
  'Moldova (MD)',
  'Monaco (MC)',
  'Mongolia (MN)',
  'Montenegro (ME)',
  'Morocco (MA)',
  'Mozambique (MZ)',
  'Myanmar (MM)',
  'Namibia (NA)',
  'Nepal (NP)',
  'Nicaragua (NI)',
  'Nigeria (NG)',
  'North Macedonia (MK)',
  'Oman (OM)',
  'Pakistan (PK)',
  'Panama (PA)',
  'Papua New Guinea (PG)',
  'Paraguay (PY)',
  'Peru (PE)',
  'Philippines (PH)',
  'Poland (PL)',
  'Portugal (PT)',
  'Puerto Rico (PR)',
  'Qatar (QA)',
  'Romania (RO)',
  'Russia (RU)',
  'Rwanda (RW)',
  'Saudi Arabia (SA)',
  'Senegal (SN)',
  'Serbia (RS)',
  'Slovakia (SK)',
  'Slovenia (SI)',
  'South Africa (ZA)',
  'South Korea (KR)',
  'Sri Lanka (LK)',
  'Sudan (SD)',
  'Taiwan (TW)',
  'Tanzania (TZ)',
  'Thailand (TH)',
  'Trinidad and Tobago (TT)',
  'Tunisia (TN)',
  'Turkey (TR)',
  'Uganda (UG)',
  'Ukraine (UA)',
  'Uruguay (UY)',
  'Uzbekistan (UZ)',
  'Venezuela (VE)',
  'Vietnam (VN)',
  'Zambia (ZM)',
  'Zimbabwe (ZW)',
];

const ALL_COUNTRIES: readonly string[] = [
  ...PRIORITY_COUNTRIES,
  ...OTHER_COUNTRIES,
];

const SV_CPC_DEFINITIONS = {
  moduleOverview:
    'Monthly Search Volume (SV) reflects raw search demand within the selected geographic scope (Global or a specific country), while Cost-Per-Click (CPC) reflects advertiser competition and commercial intent as raw manual telemetry. Leaving a field blank means Unchecked; entering 0 or 0.00 explicitly records a verified zero result.',
  geographicScope:
    'Select "Global" or pick/type any target country (e.g., United States (US), United Kingdom (GB), Germany (DE)). Add extra rows optionally when tracking multiple markets.',
  sv:
    'Raw monthly search volume inside the selected geographic scope. Leave blank if unchecked; enter 0 when checked with zero observed search volume (common for coined or novel brandables).',
  cpc:
    'Raw advertiser Cost-Per-Click reflecting paid-search competition and commercial intent in the selected scope. Leave blank if unchecked; enter 0 or 0.00 when checked with zero bid telemetry.',
  matchContext:
    'Clarifies whether the SV & CPC figures were pulled for the exact domain phrase (e.g., "cloud ledger") or a core/related commercial term.',
} as const;

const DEFAULT_PRIMARY_ENTRY_ID = 'svcpc_primary';

function createDefaultEntry(id = DEFAULT_PRIMARY_ENTRY_ID): SvCpcEntry {
  return {
    id,
    geographicScope: 'Global',
    sv: undefined,
    cpc: undefined,
    cpcCurrency: 'USD',
    matchContext: 'Unset',
    notes: '',
  };
}

function generateEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `svcpc_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `svcpc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function parseSvCpcEntries(raw: unknown): SvCpcEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null && !Array.isArray(item)
    )
    .map((item, idx) => ({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id
          : `svcpc_${idx}`,
      geographicScope:
        typeof item.geographicScope === 'string' && item.geographicScope.trim()
          ? item.geographicScope
          : 'Global',
      sv:
        typeof item.sv === 'number' && !Number.isNaN(item.sv) && item.sv >= 0
          ? item.sv
          : undefined,
      cpc:
        typeof item.cpc === 'number' && !Number.isNaN(item.cpc) && item.cpc >= 0
          ? item.cpc
          : undefined,
      cpcCurrency:
        typeof item.cpcCurrency === 'string'
          ? item.cpcCurrency
          : 'USD',
      matchContext:
        typeof item.matchContext === 'string' && item.matchContext.trim()
          ? item.matchContext
          : 'Unset',
      notes: typeof item.notes === 'string' ? item.notes : '',
    }));
}

function isEntryPristineDefault(entry: SvCpcEntry): boolean {
  return (
    entry.geographicScope === 'Global' &&
    entry.sv === undefined &&
    entry.cpc === undefined &&
    (entry.cpcCurrency === 'USD' || entry.cpcCurrency.trim() === '') &&
    entry.matchContext === 'Unset' &&
    entry.notes.trim() === ''
  );
}

function formatSvValue(sv: number): string {
  return sv.toLocaleString();
}

function formatCpcDisplay(cpc: number): string {
  if (cpc === 0) return '0.00';
  return Number.isInteger(cpc) ? cpc.toFixed(2) : String(cpc);
}

export function getModule9HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const entries = parseSvCpcEntries(payload?.fields?.svCpcEntries);
  if (entries.length === 0) return null;

  const meaningful = entries.filter((e) => !isEntryPristineDefault(e));
  if (meaningful.length === 0) return null;

  const primary = meaningful[0];
  const hasSv = primary.sv !== undefined;
  const hasCpc = primary.cpc !== undefined;

  return (
    <>
      <span className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-200">
        <span className="font-sans font-medium text-slate-300">
          {primary.geographicScope}
        </span>
        {hasSv && (
          <>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>
              SV: {primary.sv === 0 ? '0 (Zero)' : formatSvValue(primary.sv!)}
            </span>
          </>
        )}
        {hasCpc && (
          <>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>
              CPC: {primary.cpcCurrency.trim() || 'USD'}{' '}
              {formatCpcDisplay(primary.cpc!)}
            </span>
          </>
        )}
      </span>

      {meaningful.length > 1 && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
          <span>+{meaningful.length - 1} more scope</span>
        </span>
      )}
    </>
  );
}

interface GeographicScopeSelectorProps {
  id: string;
  value: string;
  disabled?: boolean;
  onChange: (nextScope: string) => void;
}

const GeographicScopeSelector: React.FC<GeographicScopeSelectorProps> = ({
  id,
  value,
  disabled = false,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filterText, setFilterText] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 0);
    } else {
      setFilterText('');
    }
  }, [isOpen]);

  const filteredCountries = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return ALL_COUNTRIES;
    return ALL_COUNTRIES.filter((c) => c.toLowerCase().includes(q));
  }, [filterText]);

  const trimmedCustom = filterText.trim();
  const hasExactMatch =
    trimmedCustom.toLowerCase() === 'global' ||
    ALL_COUNTRIES.some((c) => c.toLowerCase() === trimmedCustom.toLowerCase());

  const handleSelect = (nextVal: string) => {
    onChange(nextVal);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-left text-xs text-slate-100 hover:border-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
          {value === 'Global' ? (
            <Globe
              className="h-3.5 w-3.5 text-blue-400 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <MapPin
              className="h-3.5 w-3.5 text-emerald-400 shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="truncate">{value || 'Global'}</span>
        </span>
        <ChevronDown
          className="h-3.5 w-3.5 text-slate-400 shrink-0"
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-40 mt-1 w-full min-w-[260px] rounded-md border border-slate-700 bg-[#0F1623] shadow-xl shadow-black/60">
          <div className="p-2 border-b border-slate-800">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                aria-label="Search country or enter custom scope"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && trimmedCustom) {
                    e.preventDefault();
                    if (filteredCountries.length === 1) {
                      handleSelect(filteredCountries[0]);
                    } else if (trimmedCustom.toLowerCase() === 'global') {
                      handleSelect('Global');
                    } else {
                      handleSelect(trimmedCustom);
                    }
                  }
                }}
                placeholder="Search country or type custom..."
                className="w-full rounded border border-slate-700 bg-[#0B0F17] py-1.5 pl-8 pr-7 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
              {filterText && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setFilterText('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div
            role="listbox"
            aria-label="Geographic scopes"
            className="max-h-56 overflow-y-auto p-1 space-y-0.5"
          >
            {(!trimmedCustom || 'global'.includes(trimmedCustom.toLowerCase())) && (
              <button
                type="button"
                role="option"
                aria-selected={value === 'Global'}
                onClick={() => handleSelect('Global')}
                className={`flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                  value === 'Global'
                    ? 'bg-blue-500/15 text-blue-200 font-medium'
                    : 'text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Globe className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                <span>Global</span>
              </button>
            )}

            <div className="my-1 h-px bg-slate-800/80" />

            {filteredCountries.map((country) => (
              <button
                key={country}
                type="button"
                role="option"
                aria-selected={value === country}
                onClick={() => handleSelect(country)}
                className={`flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                  value === country
                    ? 'bg-blue-500/15 text-blue-200 font-medium'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <MapPin className="h-3 w-3 text-slate-500 shrink-0" />
                <span>{country}</span>
              </button>
            ))}

            {trimmedCustom && !hasExactMatch && (
              <button
                type="button"
                onClick={() => handleSelect(trimmedCustom)}
                className="flex w-full items-center gap-2 rounded border border-dashed border-blue-500/40 bg-blue-500/10 px-2.5 py-1.5 text-left text-xs text-blue-200 hover:bg-blue-500/20"
              >
                <Plus className="h-3 w-3 shrink-0" />
                <span>Use custom scope: &ldquo;{trimmedCustom}&rdquo;</span>
              </button>
            )}

            {filteredCountries.length === 0 && !trimmedCustom && (
              <div className="px-2.5 py-2 text-[11px] text-slate-500">
                No matching countries.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const Module9SvCpc: React.FC<Module9SvCpcProps> = ({
  domainName,
  payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const [cpcDrafts, setCpcDrafts] = useState<Record<string, string>>({});

  const fields = payload?.fields ?? {};
  const storedEntries = useMemo(
    () => parseSvCpcEntries(fields.svCpcEntries),
    [fields.svCpcEntries]
  );

  // Present one fast-screening row by default without polluting persisted payload until edited
  const displayedEntries: SvCpcEntry[] =
    storedEntries.length > 0 ? storedEntries : [createDefaultEntry()];

  const persistEntries = (nextEntries: SvCpcEntry[]) => {
    if (disabled) return;
    const nextFields: Record<string, ModuleFieldValue> = { ...fields };

    if (
      nextEntries.length === 0 ||
      (nextEntries.length === 1 && isEntryPristineDefault(nextEntries[0]))
    ) {
      delete nextFields.svCpcEntries;
    } else {
      nextFields.svCpcEntries = nextEntries;
    }

    onUpdatePayload({
      ...payload,
      fields: nextFields,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateEntry = (
    entryId: string,
    patch: Partial<SvCpcEntry>
  ) => {
    const base =
      storedEntries.length > 0 ? storedEntries : [createDefaultEntry(entryId)];
    const next = base.map((e) => (e.id === entryId ? { ...e, ...patch } : e));
    persistEntries(next);
  };

  const handleAddEntry = () => {
    if (disabled) return;
    const base =
      storedEntries.length > 0 ? storedEntries : [createDefaultEntry()];
    const nextDefaultScope =
      base.some((e) => e.geographicScope === 'Global')
        ? 'United States (US)'
        : 'Global';
    const newEntry: SvCpcEntry = {
      ...createDefaultEntry(generateEntryId()),
      geographicScope: nextDefaultScope,
    };
    persistEntries([...base, newEntry]);
  };

  const handleRemoveEntry = (entryId: string) => {
    if (disabled) return;
    setCpcDrafts((prev) => {
      const copy = { ...prev };
      delete copy[entryId];
      return copy;
    });
    const remaining = storedEntries.filter((e) => e.id !== entryId);
    persistEntries(remaining);
  };

  const handleSvChange = (entryId: string, rawVal: string) => {
    if (disabled) return;
    if (rawVal.trim() === '') {
      handleUpdateEntry(entryId, { sv: undefined });
      return;
    }
    const parsed = Number.parseInt(rawVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      handleUpdateEntry(entryId, { sv: parsed });
    }
  };

  const handleCpcChange = (entryId: string, rawVal: string) => {
    if (disabled) return;
    if (rawVal === '') {
      setCpcDrafts((prev) => {
        const copy = { ...prev };
        delete copy[entryId];
        return copy;
      });
      handleUpdateEntry(entryId, { cpc: undefined });
      return;
    }

    if (!/^\d*(\.\d*)?$/.test(rawVal)) {
      return;
    }

    setCpcDrafts((prev) => ({ ...prev, [entryId]: rawVal }));
    if (rawVal === '.') return;

    const parsed = Number(rawVal);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      handleUpdateEntry(entryId, { cpc: parsed });
    }
  };

  const handleCpcBlur = (entry: SvCpcEntry) => {
    setCpcDrafts((prev) => {
      if (!(entry.id in prev)) return prev;
      const copy = { ...prev };
      delete copy[entry.id];
      return copy;
    });
  };

  const sampleTerm = useMemo(() => {
    const clean = domainName.trim().toLowerCase();
    if (!clean) return 'target term';
    const dotIdx = clean.indexOf('.');
    return dotIdx > 0 ? clean.slice(0, dotIdx) : clean;
  }, [domainName]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Search Volume &amp; CPC Market Entries
          </span>
          <InfoPopover
            title="SV & CPC Telemetry"
            definition={SV_CPC_DEFINITIONS.moduleOverview}
          />
          {storedEntries.length > 1 && (
            <span className="font-mono-tabular text-[11px] text-slate-400">
              · {storedEntries.length} scopes
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={handleAddEntry}
          className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200 hover:bg-blue-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>+ Add Entry</span>
        </button>
      </div>

      <div className="space-y-3">
        {displayedEntries.map((entry, idx) => {
          const svDisplay = entry.sv !== undefined ? String(entry.sv) : '';
          const cpcDisplay =
            entry.id in cpcDrafts
              ? cpcDrafts[entry.id]
              : entry.cpc !== undefined
              ? formatCpcDisplay(entry.cpc)
              : '';

          const isPrimaryOnly = displayedEntries.length === 1;
          const canResetPrimary =
            isPrimaryOnly && !isEntryPristineDefault(entry);

          return (
            <div
              key={entry.id}
              className="rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3.5 space-y-3"
            >
              {/* Row Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                    Scope #{String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="font-medium text-slate-100">
                    {entry.geographicScope}
                  </span>
                  {entry.matchContext !== 'Unset' && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-300">
                        {entry.matchContext}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {(displayedEntries.length > 1 || canResetPrimary) && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleRemoveEntry(entry.id)}
                      aria-label={
                        isPrimaryOnly
                          ? 'Clear primary SV & CPC entry'
                          : `Remove entry ${idx + 1}`
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#111827] px-2 py-1 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>{isPrimaryOnly ? 'Clear' : 'Remove'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Main Inputs Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                {/* Geographic Scope */}
                <div className="md:col-span-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <label
                      htmlFor={`m9-scope-${entry.id}`}
                      className="text-[11px] font-medium text-slate-400"
                    >
                      Geographic Scope
                    </label>
                    <InfoPopover
                      title="Geographic Scope"
                      definition={SV_CPC_DEFINITIONS.geographicScope}
                    />
                  </div>
                  <GeographicScopeSelector
                    id={`m9-scope-${entry.id}`}
                    value={entry.geographicScope}
                    disabled={disabled}
                    onChange={(nextScope) =>
                      handleUpdateEntry(entry.id, {
                        geographicScope: nextScope,
                      })
                    }
                  />
                </div>

                {/* Monthly Search Volume (SV) */}
                <div className="md:col-span-3">
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor={`m9-sv-${entry.id}`}
                        className="text-[11px] font-medium text-slate-400"
                      >
                        Monthly SV
                      </label>
                      <InfoPopover
                        title="Monthly Search Volume (SV)"
                        definition={SV_CPC_DEFINITIONS.sv}
                      />
                    </div>
                    <span
                      className={`font-mono-tabular text-[10px] ${
                        entry.sv === undefined
                          ? 'text-slate-500'
                          : entry.sv === 0
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {entry.sv === undefined
                        ? 'Unchecked'
                        : entry.sv === 0
                        ? '0 (Zero)'
                        : 'Checked'}
                    </span>
                  </div>
                  <input
                    id={`m9-sv-${entry.id}`}
                    type="number"
                    min="0"
                    step="1"
                    disabled={disabled}
                    value={svDisplay}
                    onChange={(e) => handleSvChange(entry.id, e.target.value)}
                    placeholder="Blank = Unchecked, 0 = Zero"
                    className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                  />
                </div>

                {/* Cost-Per-Click (CPC) + Currency */}
                <div className="md:col-span-4">
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor={`m9-cpc-${entry.id}`}
                        className="text-[11px] font-medium text-slate-400"
                      >
                        CPC &amp; Currency
                      </label>
                      <InfoPopover
                        title="Cost-Per-Click (CPC)"
                        definition={SV_CPC_DEFINITIONS.cpc}
                      />
                    </div>
                    <span
                      className={`font-mono-tabular text-[10px] ${
                        entry.cpc === undefined
                          ? 'text-slate-500'
                          : entry.cpc === 0
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {entry.cpc === undefined
                        ? 'Unchecked'
                        : entry.cpc === 0
                        ? '0.00 (Zero)'
                        : 'Checked'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      id={`m9-cpc-${entry.id}`}
                      type="text"
                      inputMode="decimal"
                      disabled={disabled}
                      value={cpcDisplay}
                      onChange={(e) => handleCpcChange(entry.id, e.target.value)}
                      onBlur={() => handleCpcBlur(entry)}
                      placeholder="Blank = Unchecked, 0.00 = Zero"
                      className="min-w-0 flex-1 rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                    />

                    <input
                      type="text"
                      aria-label={`CPC currency for entry ${idx + 1}`}
                      disabled={disabled}
                      value={entry.cpcCurrency}
                      onChange={(e) =>
                        handleUpdateEntry(entry.id, {
                          cpcCurrency: e.target.value.slice(0, 12),
                        })
                      }
                      placeholder="USD"
                      maxLength={12}
                      className="w-24 shrink-0 rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Query / Match Context */}
                <div className="md:col-span-2">
                  <div className="flex items-center gap-1.5 mb-1">
                    <label
                      htmlFor={`m9-context-${entry.id}`}
                      className="text-[11px] font-medium text-slate-400"
                    >
                      Query Context
                    </label>
                    <InfoPopover
                      title="Query Match Context"
                      definition={SV_CPC_DEFINITIONS.matchContext}
                      align="right"
                    />
                  </div>
                  <select
                    id={`m9-context-${entry.id}`}
                    disabled={disabled}
                    value={entry.matchContext}
                    onChange={(e) =>
                      handleUpdateEntry(entry.id, {
                        matchContext: e.target.value,
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                  >
                    {MATCH_CONTEXT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === 'Unset' ? 'Unset (Opt.)' : opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Notes */}
              <div>
                <label
                  htmlFor={`m9-notes-${entry.id}`}
                  className="block text-[11px] font-medium text-slate-400 mb-1"
                >
                  Notes (Optional)
                </label>
                <input
                  id={`m9-notes-${entry.id}`}
                  type="text"
                  disabled={disabled}
                  value={entry.notes}
                  onChange={(e) =>
                    handleUpdateEntry(entry.id, { notes: e.target.value })
                  }
                  placeholder={`Source tool, keyword variant, or demand observation for "${sampleTerm}"...`}
                  className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
