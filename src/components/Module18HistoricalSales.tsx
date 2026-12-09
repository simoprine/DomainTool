import React, { useMemo, useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import {
  HistoricalSaleEntry,
  HistoricalWordSaleCountEntry,
  ModuleFieldValue,
  ModulePayload,
} from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module18HistoricalSalesProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const SALES_RECENCY_OPTIONS = [
  'Recent',
  'Historical / Legacy',
  'Date / Range',
  'Unknown / Unspecified',
] as const;

export type SalesRecencyOption = (typeof SALES_RECENCY_OPTIONS)[number];

export const SALES_COVERAGE_CHIPS = [
  'Exact Target Domain Sales',
  'Exact-Match Twin Sales (Other TLDs)',
  'Hyphenated Twin Sales',
  'Affix / Variant / Reversed Twin Sales',
  'Component Word Sales',
  'No Recorded Sales Found',
] as const;

export type SalesCoverageChip = (typeof SALES_COVERAGE_CHIPS)[number];

export const SALE_ENTRY_SCOPE_OPTIONS = [
  'Unset',
  'Exact Target Domain',
  'Exact-Match Twin (Other TLD)',
  'Hyphenated Twin',
  'Affix / Variant / Reversed Twin',
  'Component Word',
] as const;

export const SALE_BASIS_TAG_OPTIONS = [
  'Unset',
  'Disclosed',
  'Est.',
  'Retail',
  'Wholesale',
  'Auction',
  'Undisclosed',
  'Custom',
] as const;

export const SALE_VENUE_PRESETS = [
  'Unset',
  'NameBio',
  'Afternic',
  'Sedo',
  'DropCatch',
  'Atom',
  'DNJournal',
  'GoDaddy Auctions',
  'SnapNames',
  'Private / Direct',
  'Custom',
] as const;

const HISTORICAL_SALES_DEFINITIONS = {
  moduleOverview:
    'Manual Historical Sales Telemetry: Records factual historical transaction evidence across the exact target domain, twin variations, and component words. Historical sales provide objective market context only and are never an automated score, price guarantee, or buy/pass verdict.',
  lastChecked:
    'Date when historical sales databases (e.g., NameBio, DNJournal, venue records) were last manually audited so stale checks remain visible.',
  recencyWindow:
    'Indicates whether the observed sales occurred recently, in an older historical/legacy period, within a specific Date / Range, or with unknown/unspecified timing.',
  coverageScopes:
    'Multi-select observed sales layers across the exact domain, TLD twins, hyphenated/affix/reversed twins, component words, or confirmed no recorded sales. Selecting "Unchecked" clears all layer chips; selecting any layer chip clears "Unchecked".',
  wordCounts:
    'Optional repeatable count of reported sales for individual component words or root terms (e.g., "cloud" or "ledger") with optional timeframe or context notes.',
  saleEntries:
    'Optional repeatable log of individual verified or reported sales with scope, target domain/word, price/currency, basis tag (Disclosed, Est., Retail, Wholesale, Auction, Undisclosed), year/date, and venue/source.',
} as const;

const SALES_COVERAGE_CHIP_DEFINITIONS: Record<
  SalesCoverageChip | 'Unchecked',
  string
> = {
  'Exact Target Domain Sales':
    'Prior recorded sale(s) of the exact target domain name itself, including repeat transactions over time.',
  'Exact-Match Twin Sales (Other TLDs)':
    'Recorded sales of the exact same SLD across other extensions (e.g., .com, .ai, .io, .co, .net).',
  'Hyphenated Twin Sales':
    'Recorded sales of hyphenated equivalents matching the target SLD.',
  'Affix / Variant / Reversed Twin Sales':
    'Recorded sales of plural/singular, prefixed/suffixed, character-shifted, or reversed word-order twin domains.',
  'Component Word Sales':
    'Broader comparable sales involving key component words or root terms inside the domain.',
  'No Recorded Sales Found':
    'Manual lookup across inspected sales databases returned zero recorded transactions across the checked scopes.',
  Unchecked:
    'Historical sales databases have not yet been manually checked for this domain.',
};

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function getLocalTodayIsoDate(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}`;
}

function parseWordCounts(raw: unknown): HistoricalWordSaleCountEntry[] {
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
          : `hwc_${idx}`,
      wordOrComponent:
        typeof item.wordOrComponent === 'string' ? item.wordOrComponent : '',
      saleCount:
        typeof item.saleCount === 'number' &&
        !Number.isNaN(item.saleCount) &&
        item.saleCount >= 0
          ? item.saleCount
          : undefined,
      timeframeOrNote:
        typeof item.timeframeOrNote === 'string' ? item.timeframeOrNote : '',
    }));
}

function parseSaleEntries(raw: unknown): HistoricalSaleEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null && !Array.isArray(item)
    )
    .map((item, idx) => {
      const rawScope =
        typeof item.scope === 'string' &&
        (SALE_ENTRY_SCOPE_OPTIONS as readonly string[]).includes(item.scope)
          ? item.scope
          : 'Unset';

      const rawBasis =
        typeof item.basisTag === 'string' ? item.basisTag : 'Unset';
      const isKnownBasis = (
        SALE_BASIS_TAG_OPTIONS as readonly string[]
      ).includes(rawBasis);

      const rawVenue = typeof item.venue === 'string' ? item.venue : 'Unset';
      const isKnownVenue = (SALE_VENUE_PRESETS as readonly string[]).includes(
        rawVenue
      );

      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `hse_${idx}`,
        scope: rawScope,
        targetDomainOrTerm:
          typeof item.targetDomainOrTerm === 'string'
            ? item.targetDomainOrTerm
            : '',
        price:
          typeof item.price === 'number' &&
          !Number.isNaN(item.price) &&
          item.price >= 0
            ? item.price
            : undefined,
        currency:
          typeof item.currency === 'string'
            ? item.currency
            : 'USD',
        basisTag: isKnownBasis ? rawBasis : 'Custom',
        basisTagCustom:
          typeof item.basisTagCustom === 'string'
            ? item.basisTagCustom
            : !isKnownBasis && rawBasis !== 'Unset'
            ? rawBasis
            : '',
        saleDateOrYear:
          typeof item.saleDateOrYear === 'string' ? item.saleDateOrYear : '',
        venue: isKnownVenue ? rawVenue : 'Custom',
        venueCustom:
          typeof item.venueCustom === 'string'
            ? item.venueCustom
            : !isKnownVenue && rawVenue !== 'Unset'
            ? rawVenue
            : '',
        note: typeof item.note === 'string' ? item.note : '',
      };
    });
}

function resolveCoverageChips(
  fields: Record<string, ModuleFieldValue>
): SalesCoverageChip[] {
  const raw = fields.salesCoverageScopes;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is SalesCoverageChip =>
      typeof item === 'string' &&
      (SALES_COVERAGE_CHIPS as readonly string[]).includes(item)
  );
}

function resolveRecencyWindow(
  fields: Record<string, ModuleFieldValue>
): SalesRecencyOption | undefined {
  const raw = fields.salesRecencyWindow;
  if (
    typeof raw === 'string' &&
    (SALES_RECENCY_OPTIONS as readonly string[]).includes(raw)
  ) {
    return raw as SalesRecencyOption;
  }
  return undefined;
}

export function getModule18HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const fields = payload?.fields ?? {};
  const lastChecked =
    typeof fields.salesLastCheckedDate === 'string'
      ? fields.salesLastCheckedDate.trim()
      : '';
  const recency = resolveRecencyWindow(fields);
  const recencyRange =
    typeof fields.salesRecencyRange === 'string'
      ? fields.salesRecencyRange.trim()
      : '';
  const chips = resolveCoverageChips(fields);
  const wordCounts = parseWordCounts(fields.salesWordCounts);
  const saleEntries = parseSaleEntries(fields.historicalSaleEntries);

  if (
    !lastChecked &&
    !recency &&
    chips.length === 0 &&
    wordCounts.length === 0 &&
    saleEntries.length === 0
  ) {
    return null;
  }

  return (
    <>
      {lastChecked && (
        <span className="inline-flex items-center rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
          Checked: {lastChecked}
        </span>
      )}
      {recency && (
        <span className="inline-flex items-center rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 text-xs text-slate-200">
          {recency === 'Date / Range' && recencyRange
            ? `Window: ${recencyRange}`
            : recency}
        </span>
      )}
      {chips.length > 0 && (
        <span className="inline-flex items-center rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 text-xs font-medium text-blue-200">
          {chips.length === 1
            ? chips[0]
            : `${chips.length} Sales Scopes Logged`}
        </span>
      )}
      {wordCounts.length > 0 && (
        <span className="inline-flex items-center rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
          {wordCounts.length}{' '}
          {wordCounts.length === 1 ? 'Word Count' : 'Word Counts'}
        </span>
      )}
      {saleEntries.length > 0 && (
        <span className="inline-flex items-center rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-200">
          {saleEntries.length} {saleEntries.length === 1 ? 'Sale' : 'Sales'}
        </span>
      )}
    </>
  );
}

export const Module18HistoricalSales: React.FC<Module18HistoricalSalesProps> = ({
  domainName,
  payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const fields = payload?.fields ?? {};
  const lastCheckedDate =
    typeof fields.salesLastCheckedDate === 'string'
      ? fields.salesLastCheckedDate
      : '';
  const recencyWindow = resolveRecencyWindow(fields);
  const recencyRange =
    typeof fields.salesRecencyRange === 'string'
      ? fields.salesRecencyRange
      : '';
  const coverageChips = useMemo(
    () => resolveCoverageChips(fields),
    [fields]
  );
  const isUncheckedActive = coverageChips.length === 0;

  const rawWordCounts: unknown = fields.salesWordCounts;
  const wordCounts = useMemo(
    () => parseWordCounts(rawWordCounts),
    [rawWordCounts]
  );

  const rawSaleEntries: unknown = fields.historicalSaleEntries;
  const saleEntries = useMemo(
    () => parseSaleEntries(rawSaleEntries),
    [rawSaleEntries]
  );

  const sampleTerm = useMemo(() => {
    const clean = domainName.trim().toLowerCase();
    if (!clean) return 'domain';
    const dotIdx = clean.indexOf('.');
    return dotIdx > 0 ? clean.slice(0, dotIdx) : clean;
  }, [domainName]);

  const updateFields = (patch: Record<string, ModuleFieldValue | undefined>) => {
    if (disabled) return;
    const nextFields: Record<string, ModuleFieldValue> = { ...fields };
    for (const [k, v] of Object.entries(patch)) {
      if (
        v === undefined ||
        v === '' ||
        (Array.isArray(v) && v.length === 0)
      ) {
        delete nextFields[k];
      } else {
        nextFields[k] = v;
      }
    }
    onUpdatePayload({
      ...payload,
      fields: nextFields,
      updatedAt: new Date().toISOString(),
    });
  };

  // Multi-Scope Coverage Chips with Mutually Exclusive "Unchecked"
  const handleToggleCoverageChip = (chip: SalesCoverageChip) => {
    if (disabled) return;
    const exists = coverageChips.includes(chip);
    const next = exists
      ? coverageChips.filter((c) => c !== chip)
      : [...coverageChips, chip];
    updateFields({ salesCoverageScopes: next });
  };

  const handleSelectUnchecked = () => {
    if (disabled) return;
    updateFields({ salesCoverageScopes: undefined });
  };

  // Word Sale Counts handlers
  const handleAddWordCount = () => {
    if (disabled) return;
    const newEntry: HistoricalWordSaleCountEntry = {
      id: generateId('hwc'),
      wordOrComponent: '',
      saleCount: undefined,
      timeframeOrNote: '',
    };
    updateFields({ salesWordCounts: [...wordCounts, newEntry] });
  };

  const handleUpdateWordCount = (
    entryId: string,
    patch: Partial<HistoricalWordSaleCountEntry>
  ) => {
    if (disabled) return;
    updateFields({
      salesWordCounts: wordCounts.map((w) =>
        w.id === entryId ? { ...w, ...patch } : w
      ),
    });
  };

  const handleRemoveWordCount = (entryId: string) => {
    if (disabled) return;
    updateFields({
      salesWordCounts: wordCounts.filter((w) => w.id !== entryId),
    });
  };

  // Individual Sale Entries handlers
  const handleAddSaleEntry = () => {
    if (disabled) return;
    const newSale: HistoricalSaleEntry = {
      id: generateId('hse'),
      scope: 'Unset',
      targetDomainOrTerm: '',
      price: undefined,
      currency: 'USD',
      basisTag: 'Unset',
      basisTagCustom: '',
      saleDateOrYear: '',
      venue: 'Unset',
      venueCustom: '',
      note: '',
    };
    updateFields({ historicalSaleEntries: [...saleEntries, newSale] });
  };

  const handleUpdateSaleEntry = (
    entryId: string,
    patch: Partial<HistoricalSaleEntry>
  ) => {
    if (disabled) return;
    updateFields({
      historicalSaleEntries: saleEntries.map((s) =>
        s.id === entryId ? { ...s, ...patch } : s
      ),
    });
  };

  const handleRemoveSaleEntry = (entryId: string) => {
    if (disabled) return;
    setPriceDrafts((prev) => {
      if (!(entryId in prev)) return prev;
      const copy = { ...prev };
      delete copy[entryId];
      return copy;
    });
    updateFields({
      historicalSaleEntries: saleEntries.filter((s) => s.id !== entryId),
    });
  };

  const handleSalePriceChange = (entryId: string, rawVal: string) => {
    if (disabled) return;
    if (rawVal === '') {
      setPriceDrafts((prev) => {
        const copy = { ...prev };
        delete copy[entryId];
        return copy;
      });
      handleUpdateSaleEntry(entryId, { price: undefined });
      return;
    }

    if (!/^\d*(\.\d*)?$/.test(rawVal)) {
      return;
    }

    setPriceDrafts((prev) => ({ ...prev, [entryId]: rawVal }));
    if (rawVal === '.') return;

    const parsed = Number(rawVal);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      handleUpdateSaleEntry(entryId, { price: parsed });
    }
  };

  const handleSalePriceBlur = (entryId: string) => {
    setPriceDrafts((prev) => {
      if (!(entryId in prev)) return prev;
      const copy = { ...prev };
      delete copy[entryId];
      return copy;
    });
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Audit Date & Recency Window */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Last Checked Date */}
        <div className="lg:col-span-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="m18-last-checked"
                className="text-xs font-semibold text-slate-200"
              >
                Last Checked
              </label>
              <InfoPopover
                title="Sales Audit Date"
                definition={HISTORICAL_SALES_DEFINITIONS.lastChecked}
              />
            </div>
            {lastCheckedDate && !disabled && (
              <button
                type="button"
                onClick={() => updateFields({ salesLastCheckedDate: undefined })}
                className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              id="m18-last-checked"
              type="date"
              disabled={disabled}
              value={lastCheckedDate}
              onChange={(e) =>
                updateFields({ salesLastCheckedDate: e.target.value })
              }
              className="min-w-0 flex-1 rounded-md border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50 [color-scheme:dark]"
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                updateFields({ salesLastCheckedDate: getLocalTodayIsoDate() })
              }
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/60 hover:text-blue-200 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              <span>Today</span>
            </button>
          </div>
        </div>

        {/* Recency / Timeframe Selector */}
        <div className="lg:col-span-8 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-200">
                Recency / Timeframe
              </span>
              <InfoPopover
                title="Sales Recency / Timeframe"
                definition={HISTORICAL_SALES_DEFINITIONS.recencyWindow}
                align="right"
              />
            </div>
            {recencyWindow && !disabled && (
              <button
                type="button"
                onClick={() =>
                  updateFields({
                    salesRecencyWindow: undefined,
                    salesRecencyRange: undefined,
                  })
                }
                className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SALES_RECENCY_OPTIONS.map((option) => {
              const isSelected = recencyWindow === option;
              return (
                <button
                  key={option}
                  type="button"
                  disabled={disabled}
                  aria-pressed={isSelected}
                  onClick={() =>
                    updateFields({
                      salesRecencyWindow: isSelected ? undefined : option,
                      ...(isSelected || option !== 'Date / Range'
                        ? { salesRecencyRange: undefined }
                        : {}),
                    })
                  }
                  className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-40 ${
                    isSelected
                      ? 'border-blue-500/70 bg-blue-500/15 text-blue-200 font-medium'
                      : 'border-slate-700/80 bg-[#0D131E] text-slate-300 hover:border-slate-600 hover:text-slate-100'
                  }`}
                >
                  {option}
                </button>
              );
            })}

            {recencyWindow === 'Date / Range' && (
              <input
                type="text"
                aria-label="Observed sales date range or since year"
                disabled={disabled}
                value={recencyRange}
                onChange={(e) =>
                  updateFields({ salesRecencyRange: e.target.value })
                }
                placeholder="e.g., 2021–2025 or Since 2023"
                className="min-w-[190px] flex-1 rounded-md border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
              />
            )}
          </div>
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Multi-Scope Sales Coverage Chips with Mutually Exclusive "Unchecked" */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Sales Coverage Scopes
          </span>
          <InfoPopover
            title="Historical Sales Telemetry"
            definition={HISTORICAL_SALES_DEFINITIONS.moduleOverview}
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {SALES_COVERAGE_CHIPS.map((chip) => {
              const isSelected = coverageChips.includes(chip);
              return (
                <div
                  key={chip}
                  role="button"
                  tabIndex={disabled ? -1 : 0}
                  aria-pressed={isSelected}
                  aria-disabled={disabled}
                  onClick={() => handleToggleCoverageChip(chip)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggleCoverageChip(chip);
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    disabled
                      ? 'cursor-not-allowed border-slate-800 bg-[#0D131E] text-slate-500'
                      : isSelected
                      ? 'cursor-pointer border-blue-500/70 bg-blue-500/15 text-blue-200 font-medium'
                      : 'cursor-pointer border-slate-700/80 bg-[#0D131E] text-slate-300 hover:border-slate-600 hover:text-slate-100'
                  }`}
                >
                  <span className="whitespace-nowrap">{chip}</span>
                  <InfoPopover
                    title={chip}
                    definition={SALES_COVERAGE_CHIP_DEFINITIONS[chip]}
                  />
                </div>
              );
            })}

            {/* Mutually Exclusive Unchecked State */}
            <div
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-pressed={isUncheckedActive}
              aria-disabled={disabled}
              onClick={handleSelectUnchecked}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelectUnchecked();
                }
              }}
              className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                disabled
                  ? 'cursor-not-allowed border-slate-800 bg-[#0D131E] text-slate-500'
                  : isUncheckedActive
                  ? 'cursor-pointer border-blue-500/70 bg-blue-500/15 text-blue-200 font-medium'
                  : 'cursor-pointer border-slate-700/80 bg-[#0D131E] text-slate-300 hover:border-slate-600 hover:text-slate-100'
              }`}
            >
              <span className="whitespace-nowrap">Unchecked</span>
              <InfoPopover
                title="Unchecked (Exclusive)"
                definition={SALES_COVERAGE_CHIP_DEFINITIONS.Unchecked}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 3: Optional Repeatable Per-Word Sale Counts */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Per-Word Sale Counts (Optional)
            </span>
            <InfoPopover
              title="Per-Word Sale Counts"
              definition={HISTORICAL_SALES_DEFINITIONS.wordCounts}
            />
            {wordCounts.length > 0 && (
              <span className="font-mono-tabular text-[11px] text-slate-400">
                · {wordCounts.length}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={handleAddWordCount}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B0F17] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-blue-500/50 hover:text-blue-200 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Word Count</span>
          </button>
        </div>

        {wordCounts.length > 0 && (
          <div className="space-y-2">
            {wordCounts.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
              >
                <div className="md:col-span-4">
                  <label
                    htmlFor={`m18-word-${item.id}`}
                    className="block text-[11px] font-medium text-slate-400 mb-1"
                  >
                    Word / Component #{idx + 1}
                  </label>
                  <input
                    id={`m18-word-${item.id}`}
                    type="text"
                    disabled={disabled}
                    value={item.wordOrComponent}
                    onChange={(e) =>
                      handleUpdateWordCount(item.id, {
                        wordOrComponent: e.target.value,
                      })
                    }
                    placeholder={`e.g., ${sampleTerm} component word`}
                    className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor={`m18-wcount-${item.id}`}
                    className="block text-[11px] font-medium text-slate-400 mb-1"
                  >
                    Sale Count
                  </label>
                  <input
                    id={`m18-wcount-${item.id}`}
                    type="number"
                    min={0}
                    step={1}
                    disabled={disabled}
                    value={
                      item.saleCount !== undefined ? String(item.saleCount) : ''
                    }
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      if (raw === '') {
                        handleUpdateWordCount(item.id, {
                          saleCount: undefined,
                        });
                        return;
                      }
                      const parsed = Number.parseInt(raw, 10);
                      if (!Number.isNaN(parsed) && parsed >= 0) {
                        handleUpdateWordCount(item.id, { saleCount: parsed });
                      }
                    }}
                    placeholder="e.g., 24"
                    className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div className="md:col-span-5">
                  <label
                    htmlFor={`m18-wnote-${item.id}`}
                    className="block text-[11px] font-medium text-slate-400 mb-1"
                  >
                    Timeframe / Note (Optional)
                  </label>
                  <input
                    id={`m18-wnote-${item.id}`}
                    type="text"
                    disabled={disabled}
                    value={item.timeframeOrNote}
                    onChange={(e) =>
                      handleUpdateWordCount(item.id, {
                        timeframeOrNote: e.target.value,
                      })
                    }
                    placeholder="e.g., Last 3 yrs · NameBio >= $500"
                    className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleRemoveWordCount(item.id)}
                    aria-label={`Remove word count ${idx + 1}`}
                    className="inline-flex items-center justify-center rounded border border-slate-800 bg-[#111827] p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 4: Optional Repeatable Individual Sale Entries */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Individual Sale Entries (Optional)
            </span>
            <InfoPopover
              title="Individual Sale Entries"
              definition={HISTORICAL_SALES_DEFINITIONS.saleEntries}
            />
            {saleEntries.length > 0 && (
              <span className="font-mono-tabular text-[11px] text-slate-400">
                · {saleEntries.length}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={handleAddSaleEntry}
            className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200 hover:bg-blue-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Sale Entry</span>
          </button>
        </div>

        {saleEntries.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-800 bg-[#0B0F17]/50 px-4 py-3.5 text-xs text-slate-400">
            No individual historical sales logged yet. Click{' '}
            <span className="text-slate-200 font-medium">+ Add Sale Entry</span>{' '}
            to record specific exact-domain, twin, or component-word comps.
          </div>
        ) : (
          <div className="space-y-3">
            {saleEntries.map((entry, idx) => {
              const priceDisplay =
                entry.id in priceDrafts
                  ? priceDrafts[entry.id]
                  : entry.price !== undefined
                  ? String(entry.price)
                  : '';

              return (
                <div
                  key={entry.id}
                  className="rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3.5 space-y-3"
                >
                  {/* Entry Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                        Sale #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono-tabular font-medium text-slate-100">
                        {entry.targetDomainOrTerm.trim() || 'Untitled Comp'}
                      </span>
                      {entry.scope !== 'Unset' && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-300">{entry.scope}</span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleRemoveSaleEntry(entry.id)}
                      aria-label={`Remove sale entry ${idx + 1}`}
                      className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#111827] px-2 py-1 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  {/* Row 1: Scope & Target */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                    <div className="md:col-span-5">
                      <label
                        htmlFor={`m18-scope-${entry.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Sales Layer Scope
                      </label>
                      <select
                        id={`m18-scope-${entry.id}`}
                        disabled={disabled}
                        value={entry.scope}
                        onChange={(e) =>
                          handleUpdateSaleEntry(entry.id, {
                            scope: e.target.value,
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      >
                        {SALE_ENTRY_SCOPE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-7">
                      <label
                        htmlFor={`m18-target-${entry.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Target Domain / Twin / Word / TLD
                      </label>
                      <input
                        id={`m18-target-${entry.id}`}
                        type="text"
                        disabled={disabled}
                        value={entry.targetDomainOrTerm}
                        onChange={(e) =>
                          handleUpdateSaleEntry(entry.id, {
                            targetDomainOrTerm: e.target.value,
                          })
                        }
                        placeholder="e.g., cloudledger.io, cloud-ledger.com, or ledger"
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {/* Row 2: Price, Currency, Basis/Type Tag, Year/Date, Venue */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-start">
                    {/* Price + Currency */}
                    <div className="lg:col-span-4">
                      <label
                        htmlFor={`m18-price-${entry.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Price &amp; Currency
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          id={`m18-price-${entry.id}`}
                          type="text"
                          inputMode="decimal"
                          disabled={disabled}
                          value={priceDisplay}
                          onChange={(e) =>
                            handleSalePriceChange(entry.id, e.target.value)
                          }
                          onBlur={() => handleSalePriceBlur(entry.id)}
                          placeholder="Price (blank if undisclosed)"
                          className="min-w-0 flex-1 rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                        />

                        <input
                          type="text"
                          aria-label={`Sale currency for entry ${idx + 1}`}
                          disabled={disabled}
                          value={entry.currency}
                          onChange={(e) =>
                            handleUpdateSaleEntry(entry.id, {
                              currency: e.target.value.slice(0, 12),
                            })
                          }
                          placeholder="USD"
                          maxLength={12}
                          className="w-24 shrink-0 rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                        />
                      </div>
                    </div>

                    {/* Basis / Type Tag */}
                    <div className="lg:col-span-3">
                      <label
                        htmlFor={`m18-basis-${entry.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Basis / Type Tag (Opt.)
                      </label>
                      <div className="space-y-1.5">
                        <select
                          id={`m18-basis-${entry.id}`}
                          disabled={disabled}
                          value={entry.basisTag}
                          onChange={(e) =>
                            handleUpdateSaleEntry(entry.id, {
                              basisTag: e.target.value,
                            })
                          }
                          className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                        >
                          {SALE_BASIS_TAG_OPTIONS.map((tag) => (
                            <option key={tag} value={tag}>
                              {tag}
                            </option>
                          ))}
                        </select>
                        {entry.basisTag === 'Custom' && (
                          <input
                            type="text"
                            aria-label="Custom basis tag"
                            disabled={disabled}
                            value={entry.basisTagCustom ?? ''}
                            onChange={(e) =>
                              handleUpdateSaleEntry(entry.id, {
                                basisTagCustom: e.target.value,
                              })
                            }
                            placeholder="Custom tag..."
                            className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                          />
                        )}
                      </div>
                    </div>

                    {/* Year / Date */}
                    <div className="lg:col-span-2">
                      <label
                        htmlFor={`m18-date-${entry.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Year / Date
                      </label>
                      <input
                        id={`m18-date-${entry.id}`}
                        type="text"
                        disabled={disabled}
                        value={entry.saleDateOrYear}
                        onChange={(e) =>
                          handleUpdateSaleEntry(entry.id, {
                            saleDateOrYear: e.target.value,
                          })
                        }
                        placeholder="e.g., 2024 or 2024-09"
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>

                    {/* Source / Venue */}
                    <div className="lg:col-span-3">
                      <label
                        htmlFor={`m18-venue-${entry.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Source / Venue
                      </label>
                      <div className="space-y-1.5">
                        <select
                          id={`m18-venue-${entry.id}`}
                          disabled={disabled}
                          value={entry.venue}
                          onChange={(e) =>
                            handleUpdateSaleEntry(entry.id, {
                              venue: e.target.value,
                            })
                          }
                          className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                        >
                          {SALE_VENUE_PRESETS.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                        {entry.venue === 'Custom' && (
                          <input
                            type="text"
                            aria-label="Custom source or venue"
                            disabled={disabled}
                            value={entry.venueCustom ?? ''}
                            onChange={(e) =>
                              handleUpdateSaleEntry(entry.id, {
                                venueCustom: e.target.value,
                              })
                            }
                            placeholder="Custom venue/source..."
                            className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
