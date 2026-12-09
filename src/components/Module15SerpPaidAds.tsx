import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Globe, Plus, Trash2, X } from 'lucide-react';
import {
  ModuleFieldValue,
  ModulePayload,
  SerpLeadVaultEntry,
  SerpPaidAdEntry,
} from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module15SerpPaidAdsProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const SERP_LOCALE_PRESETS = [
  'US',
  'UK',
  'CA',
  'DE',
  'AU',
  'Global',
  'FR',
  'NL',
  'SG',
  'IN',
  'JP',
  'Custom',
] as const;

export const SERP_QUERY_TYPES = [
  'SLD Phrase',
  'Exact Domain',
  'Both',
] as const;

export type SerpQueryType = (typeof SERP_QUERY_TYPES)[number];

export const SERP_AD_PRESENCE_OPTIONS = [
  'Strong Commercial Ads (Multiple Advertisers)',
  'Single / Few Ads (Low Ad Density)',
  'Exact Brand / Competitor Ad',
  'No Paid Ads',
  'Unchecked',
] as const;

export type SerpAdPresenceOption = (typeof SERP_AD_PRESENCE_OPTIONS)[number];

export const SERP_BUYER_SCALE_OPTIONS = [
  'Unchecked',
  'Solo / Hobby',
  'SME / Local Business',
  'Funded Startup / Enterprise',
  'Custom',
] as const;

const SERP_PAID_ADS_DEFINITIONS = {
  moduleOverview:
    'Manual Google SERP Paid Ads Telemetry: Observes real-time advertiser presence (both sponsored text ads and Google Shopping/product ads) and supports multiple independent collapsible Lead & Intel Vaults per locale check. Strictly factual market-demand telemetry—never an automated score or buy/pass verdict.',
  locale:
    'Select a preset country/region (e.g., US, UK, CA, DE, AU, Global) or choose Custom to type any specific market or country code.',
  queryType:
    'Indicates whether you inspected the spaced/phrase version of the SLD ("SLD Phrase"), the full domain string ("Exact Domain"), or "Both" in Google Search.',
  adPresence:
    'Records observed Google Search sponsored text ads and/or Shopping product ads for the checked locale and query format.',
  leadVaults:
    'Add one or more independent collapsible Lead & Intel Vault instances per locale check to track distinct advertisers or outbound prospects separately—each with URLs, redirect destinations, Estimated Buyer Scale, repeatable emails/phones/social profiles, and intel notes.',
  buyerScale:
    'Observed organizational scale of the advertiser or outbound prospect ("Solo / Hobby", "SME / Local Business", "Funded Startup / Enterprise", or "Custom" for a tailored profile).',
  urls:
    'Record the visible advertiser URL and, when applicable, any final redirect destination URL observed after ad or domain click-through.',
} as const;

const SERP_AD_PRESENCE_DEFINITIONS: Record<SerpAdPresenceOption, string> = {
  'Strong Commercial Ads (Multiple Advertisers)':
    'Multiple distinct advertisers are actively running sponsored text ads and/or Google Shopping product ads on the SERP.',
  'Single / Few Ads (Low Ad Density)':
    'Only one or a small number of sponsored text ads or shopping placements appeared on the checked SERP.',
  'Exact Brand / Competitor Ad':
    'An advertiser is bidding specifically on the exact domain brand term or direct competing brand positioning.',
  'No Paid Ads':
    'Manual SERP inspection returned zero sponsored text ads and zero Google Shopping/product ads for the checked query.',
  Unchecked:
    'Google SERP paid ad presence has not yet been manually checked for this locale.',
};

const DEFAULT_PRIMARY_ENTRY_ID = 'serpad_primary';

function createDefaultEntry(id = DEFAULT_PRIMARY_ENTRY_ID): SerpPaidAdEntry {
  return {
    id,
    locale: 'US',
    localeCustom: '',
    queryType: 'SLD Phrase',
    adPresence: 'Unchecked',
    leadVaults: [],
  };
}

function createDefaultLeadVault(id?: string): SerpLeadVaultEntry {
  return {
    id: id ?? generateId('vault'),
    buyerScale: 'Unchecked',
    buyerScaleCustom: '',
    primaryUrl: '',
    redirectTargetUrl: '',
    emailsList: [''],
    phoneNumbersList: [''],
    socialsProfilesList: [''],
    intelNotes: '',
  };
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function parseStringList(rawList: unknown): string[] {
  if (Array.isArray(rawList)) {
    const cleaned = rawList.filter((v): v is string => typeof v === 'string');
    return cleaned.length > 0 ? cleaned : [''];
  }
  return [''];
}

function hasVaultDetails(vault: SerpLeadVaultEntry): boolean {
  const hasEmails = vault.emailsList.some((v) => v.trim().length > 0);
  const hasPhones = vault.phoneNumbersList.some((v) => v.trim().length > 0);
  const hasSocials = vault.socialsProfilesList.some((v) => v.trim().length > 0);

  return Boolean(
    (vault.buyerScale && vault.buyerScale !== 'Unchecked') ||
      (vault.buyerScaleCustom && vault.buyerScaleCustom.trim()) ||
      vault.primaryUrl.trim() ||
      vault.redirectTargetUrl.trim() ||
      hasEmails ||
      hasPhones ||
      hasSocials ||
      vault.intelNotes.trim()
  );
}

function parseSingleVaultObject(
  raw: Record<string, unknown>,
  fallbackId: string
): SerpLeadVaultEntry {
  const rawBuyerScale =
    typeof raw.buyerScale === 'string' ? raw.buyerScale : 'Unchecked';
  const isKnownScale = (
    SERP_BUYER_SCALE_OPTIONS as readonly string[]
  ).includes(rawBuyerScale);

  const legacyLeadClues =
    typeof raw.advertiserLeadClues === 'string' ? raw.advertiserLeadClues : '';
  const rawIntelNotes =
    typeof raw.intelNotes === 'string' ? raw.intelNotes : '';

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim() ? raw.id : fallbackId,
    buyerScale: isKnownScale ? rawBuyerScale : 'Custom',
    buyerScaleCustom:
      typeof raw.buyerScaleCustom === 'string'
        ? raw.buyerScaleCustom
        : !isKnownScale && rawBuyerScale !== 'Unchecked'
        ? rawBuyerScale
        : '',
    primaryUrl: typeof raw.primaryUrl === 'string' ? raw.primaryUrl : '',
    redirectTargetUrl:
      typeof raw.redirectTargetUrl === 'string' ? raw.redirectTargetUrl : '',
    emailsList: parseStringList(raw.emailsList),
    phoneNumbersList: parseStringList(raw.phoneNumbersList),
    socialsProfilesList: parseStringList(raw.socialsProfilesList),
    intelNotes: rawIntelNotes || legacyLeadClues,
  };
}

function parseSerpAdEntries(raw: unknown): SerpPaidAdEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null && !Array.isArray(item)
    )
    .map((item, idx) => {
      const entryId =
        typeof item.id === 'string' && item.id.trim()
          ? item.id
          : `serpad_${idx}`;

      const rawLocale =
        typeof item.locale === 'string' && item.locale.trim()
          ? item.locale
          : 'US';
      const isPresetLocale = (SERP_LOCALE_PRESETS as readonly string[]).includes(
        rawLocale
      );

      const rawQueryType =
        typeof item.queryType === 'string' &&
        (SERP_QUERY_TYPES as readonly string[]).includes(item.queryType)
          ? item.queryType
          : 'SLD Phrase';

      const rawPresence =
        typeof item.adPresence === 'string' &&
        (SERP_AD_PRESENCE_OPTIONS as readonly string[]).includes(
          item.adPresence
        )
          ? item.adPresence
          : 'Unchecked';

      let leadVaults: SerpLeadVaultEntry[] = [];
      if (Array.isArray(item.leadVaults)) {
        leadVaults = item.leadVaults
          .filter(
            (v): v is Record<string, unknown> =>
              typeof v === 'object' && v !== null && !Array.isArray(v)
          )
          .map((v, vIdx) => parseSingleVaultObject(v, `${entryId}_v_${vIdx}`));
      } else {
        // Backward compatibility for legacy single-vault or advertiserLeadClues shape
        const legacyVault = parseSingleVaultObject(item, `${entryId}_legacy_v0`);
        if (hasVaultDetails(legacyVault)) {
          leadVaults = [legacyVault];
        }
      }

      return {
        id: entryId,
        locale: isPresetLocale ? rawLocale : 'Custom',
        localeCustom:
          typeof item.localeCustom === 'string'
            ? item.localeCustom
            : !isPresetLocale
            ? rawLocale
            : '',
        queryType: rawQueryType,
        adPresence: rawPresence,
        leadVaults,
      };
    });
}

function resolveLocaleLabel(entry: SerpPaidAdEntry): string {
  if (entry.locale === 'Custom') {
    return entry.localeCustom?.trim() || 'Custom';
  }
  return entry.locale || 'US';
}

function isEntryPristineDefault(entry: SerpPaidAdEntry): boolean {
  return (
    entry.locale === 'US' &&
    (entry.localeCustom ?? '').trim() === '' &&
    entry.queryType === 'SLD Phrase' &&
    entry.adPresence === 'Unchecked' &&
    (entry.leadVaults ?? []).length === 0
  );
}

function formatVaultSummaryLabel(vault: SerpLeadVaultEntry): string {
  const parts: string[] = [];
  if (vault.primaryUrl.trim()) {
    parts.push(vault.primaryUrl.trim());
  }
  if (vault.buyerScale && vault.buyerScale !== 'Unchecked') {
    const scale =
      vault.buyerScale === 'Custom'
        ? vault.buyerScaleCustom?.trim() || 'Custom'
        : vault.buyerScale;
    parts.push(scale);
  }
  if (parts.length > 0) return parts.join(' · ');
  if (hasVaultDetails(vault)) return 'Lead details logged';
  return 'Empty — click to expand';
}

export function getModule15HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const entries = parseSerpAdEntries(payload?.fields?.serpAdChecks);
  if (entries.length === 0) return null;

  const checkedEntries = entries.filter((e) => e.adPresence !== 'Unchecked');
  const totalVaults = entries.reduce(
    (sum, e) => sum + (e.leadVaults?.length ?? 0),
    0
  );

  if (checkedEntries.length === 0 && totalVaults === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 text-xs text-slate-300">
        <span>
          {entries.length} {entries.length === 1 ? 'locale' : 'locales'} logged
        </span>
      </span>
    );
  }

  const previewEntries = checkedEntries.slice(0, 2);
  const remaining = checkedEntries.length - previewEntries.length;

  return (
    <>
      {previewEntries.map((entry) => {
        const localeLabel = resolveLocaleLabel(entry);
        const presence = entry.adPresence as SerpAdPresenceOption;
        return (
          <span
            key={entry.id}
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 text-xs font-medium text-blue-200"
          >
            <span className="font-mono-tabular text-slate-300">
              {localeLabel}:
            </span>
            <span>{presence}</span>
            <InfoPopover
              title={`${localeLabel} — ${presence}`}
              definition={SERP_AD_PRESENCE_DEFINITIONS[presence]}
              align="right"
            />
          </span>
        );
      })}
      {remaining > 0 && (
        <span className="inline-flex items-center rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
          +{remaining} more {remaining === 1 ? 'locale' : 'locales'}
        </span>
      )}
      {totalVaults > 0 && (
        <span className="inline-flex items-center rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
          {totalVaults} {totalVaults === 1 ? 'Lead Vault' : 'Lead Vaults'}
        </span>
      )}
    </>
  );
}

export const Module15SerpPaidAds: React.FC<Module15SerpPaidAdsProps> = ({
  domainName,
  payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const [expandedVaultIds, setExpandedVaultIds] = useState<
    Record<string, boolean>
  >({});

  const fields = payload?.fields ?? {};
  const rawChecks: unknown = fields.serpAdChecks;
  const storedEntries = useMemo(
    () => parseSerpAdEntries(rawChecks),
    [rawChecks]
  );

  const displayedEntries: SerpPaidAdEntry[] =
    storedEntries.length > 0 ? storedEntries : [createDefaultEntry()];

  const sampleTerm = useMemo(() => {
    const clean = domainName.trim().toLowerCase();
    if (!clean) return 'target keyword';
    const dotIdx = clean.indexOf('.');
    return dotIdx > 0 ? clean.slice(0, dotIdx) : clean;
  }, [domainName]);

  const persistEntries = (nextEntries: SerpPaidAdEntry[]) => {
    if (disabled) return;
    const nextFields: Record<string, ModuleFieldValue> = { ...fields };

    if (
      nextEntries.length === 0 ||
      (nextEntries.length === 1 && isEntryPristineDefault(nextEntries[0]))
    ) {
      delete nextFields.serpAdChecks;
    } else {
      nextFields.serpAdChecks = nextEntries;
    }

    onUpdatePayload({
      ...payload,
      fields: nextFields,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddLocaleCheck = () => {
    if (disabled) return;
    const base =
      storedEntries.length > 0 ? storedEntries : [createDefaultEntry()];
    const usedLocales = new Set(base.map((e) => resolveLocaleLabel(e)));
    const nextPreset =
      (['US', 'UK', 'CA', 'DE', 'AU', 'Global'] as const).find(
        (loc) => !usedLocales.has(loc)
      ) ?? 'US';

    persistEntries([
      ...base,
      {
        ...createDefaultEntry(generateId('serpad')),
        locale: nextPreset,
      },
    ]);
  };

  const handleUpdateEntry = (
    entryId: string,
    patch: Partial<SerpPaidAdEntry>
  ) => {
    const base =
      storedEntries.length > 0 ? storedEntries : [createDefaultEntry(entryId)];
    const next = base.map((item) =>
      item.id === entryId ? { ...item, ...patch } : item
    );
    persistEntries(next);
  };

  const handleRemoveEntry = (entryId: string) => {
    if (disabled) return;
    if (displayedEntries.length <= 1) {
      persistEntries([]);
      return;
    }
    persistEntries(storedEntries.filter((item) => item.id !== entryId));
  };

  const handleAddLeadVault = (entry: SerpPaidAdEntry) => {
    if (disabled) return;
    const currentVaults = entry.leadVaults ?? [];
    const newVault = createDefaultLeadVault();
    handleUpdateEntry(entry.id, {
      leadVaults: [...currentVaults, newVault],
    });
  };

  const handleUpdateLeadVault = (
    entry: SerpPaidAdEntry,
    vaultId: string,
    patch: Partial<SerpLeadVaultEntry>
  ) => {
    if (disabled) return;
    const currentVaults = entry.leadVaults ?? [];
    const nextVaults = currentVaults.map((v) =>
      v.id === vaultId ? { ...v, ...patch } : v
    );
    handleUpdateEntry(entry.id, { leadVaults: nextVaults });
  };

  const handleRemoveLeadVault = (entry: SerpPaidAdEntry, vaultId: string) => {
    if (disabled) return;
    const currentVaults = entry.leadVaults ?? [];
    handleUpdateEntry(entry.id, {
      leadVaults: currentVaults.filter((v) => v.id !== vaultId),
    });
    setExpandedVaultIds((prev) => {
      if (!(vaultId in prev)) return prev;
      const copy = { ...prev };
      delete copy[vaultId];
      return copy;
    });
  };

  const handleRepeatableListChange = (
    entry: SerpPaidAdEntry,
    vault: SerpLeadVaultEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    index: number,
    value: string
  ) => {
    const nextList = vault[listKey].map((item, i) =>
      i === index ? value : item
    );
    handleUpdateLeadVault(entry, vault.id, { [listKey]: nextList });
  };

  const handleAddRepeatableItem = (
    entry: SerpPaidAdEntry,
    vault: SerpLeadVaultEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList'
  ) => {
    handleUpdateLeadVault(entry, vault.id, {
      [listKey]: [...vault[listKey], ''],
    });
  };

  const handleRemoveRepeatableItem = (
    entry: SerpPaidAdEntry,
    vault: SerpLeadVaultEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    index: number
  ) => {
    const current = vault[listKey];
    const nextList =
      current.length <= 1 ? [''] : current.filter((_, i) => i !== index);
    handleUpdateLeadVault(entry, vault.id, { [listKey]: nextList });
  };

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Multi-Locale SERP Ad Log
          </span>
          <InfoPopover
            title="Google SERP Paid Ads Telemetry"
            definition={SERP_PAID_ADS_DEFINITIONS.moduleOverview}
          />
          {storedEntries.length > 1 && (
            <span className="font-mono-tabular text-[11px] text-slate-400">
              · {storedEntries.length} locales
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={handleAddLocaleCheck}
          className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200 hover:bg-blue-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Locale Check</span>
        </button>
      </div>

      {/* Locale Rows */}
      <div className="space-y-3">
        {displayedEntries.map((entry, idx) => {
          const isSingleRow = displayedEntries.length === 1;
          const canResetSingle = isSingleRow && !isEntryPristineDefault(entry);
          const localeDisplay = resolveLocaleLabel(entry);
          const leadVaults = entry.leadVaults ?? [];

          return (
            <div
              key={entry.id}
              className="rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3.5 space-y-3.5"
            >
              {/* Row Summary Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                    Check #{String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-slate-100">
                    <Globe
                      className="h-3 w-3 text-slate-400"
                      aria-hidden="true"
                    />
                    <span>{localeDisplay}</span>
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-300">{entry.queryType}</span>
                  {leadVaults.length > 0 && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-300">
                        {leadVaults.length}{' '}
                        {leadVaults.length === 1
                          ? 'Lead Vault'
                          : 'Lead Vaults'}
                      </span>
                    </>
                  )}
                </div>

                {(displayedEntries.length > 1 || canResetSingle) && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleRemoveEntry(entry.id)}
                    aria-label={
                      isSingleRow
                        ? 'Clear SERP ad check'
                        : `Remove locale check ${idx + 1}`
                    }
                    className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#111827] px-2 py-1 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>{isSingleRow ? 'Clear' : 'Remove'}</span>
                  </button>
                )}
              </div>

              {/* Locale & Query Type Controls */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                {/* Locale / Region */}
                <div className="md:col-span-5">
                  <div className="flex items-center gap-1.5 mb-1">
                    <label
                      htmlFor={`m15-locale-${entry.id}`}
                      className="text-[11px] font-medium text-slate-400"
                    >
                      Locale / Region
                    </label>
                    <InfoPopover
                      title="Locale / Region"
                      definition={SERP_PAID_ADS_DEFINITIONS.locale}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <select
                      id={`m15-locale-${entry.id}`}
                      disabled={disabled}
                      value={entry.locale}
                      onChange={(e) => {
                        const val = e.target.value;
                        handleUpdateEntry(entry.id, {
                          locale: val,
                          localeCustom:
                            val === 'Custom' ? entry.localeCustom ?? '' : '',
                        });
                      }}
                      className="w-28 shrink-0 rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                    >
                      {SERP_LOCALE_PRESETS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>

                    {entry.locale === 'Custom' && (
                      <input
                        type="text"
                        aria-label={`Custom locale or country for check ${
                          idx + 1
                        }`}
                        disabled={disabled}
                        value={entry.localeCustom ?? ''}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            localeCustom: e.target.value,
                          })
                        }
                        placeholder="e.g., ES, CH, Brazil..."
                        className="min-w-0 flex-1 rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    )}
                  </div>
                </div>

                {/* Query Type */}
                <div className="md:col-span-7">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[11px] font-medium text-slate-400">
                      Query Type
                    </span>
                    <InfoPopover
                      title="Searched Query Format"
                      definition={SERP_PAID_ADS_DEFINITIONS.queryType}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SERP_QUERY_TYPES.map((qType) => {
                      const isSelected = entry.queryType === qType;
                      return (
                        <button
                          key={qType}
                          type="button"
                          disabled={disabled}
                          aria-pressed={isSelected}
                          onClick={() =>
                            handleUpdateEntry(entry.id, { queryType: qType })
                          }
                          className={`rounded border px-2.5 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 ${
                            isSelected
                              ? 'border-blue-500/70 bg-blue-500/15 text-blue-200 font-medium'
                              : 'border-slate-700/80 bg-[#111827] text-slate-300 hover:border-slate-600 hover:text-slate-100'
                          }`}
                        >
                          {qType}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* SERP Ad Presence Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400">
                    SERP Ad Presence (Sponsored Text &amp; Shopping Ads)
                  </span>
                  <InfoPopover
                    title="SERP Ad Presence"
                    definition={SERP_PAID_ADS_DEFINITIONS.adPresence}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {SERP_AD_PRESENCE_OPTIONS.map((option) => {
                    const isSelected = entry.adPresence === option;
                    return (
                      <div
                        key={option}
                        role="button"
                        tabIndex={disabled ? -1 : 0}
                        aria-pressed={isSelected}
                        aria-disabled={disabled}
                        onClick={() => {
                          if (!disabled) {
                            handleUpdateEntry(entry.id, { adPresence: option });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (!disabled) {
                              handleUpdateEntry(entry.id, {
                                adPresence: option,
                              });
                            }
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
                        <span className="whitespace-nowrap">{option}</span>
                        <InfoPopover
                          title={option}
                          definition={SERP_AD_PRESENCE_DEFINITIONS[option]}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Multiple Collapsible Lead & Intel Vaults Per Locale Check */}
              <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-400">
                      Lead &amp; Intel Vaults (Optional)
                    </span>
                    <InfoPopover
                      title="Lead & Intel Vaults"
                      definition={SERP_PAID_ADS_DEFINITIONS.leadVaults}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleAddLeadVault(entry)}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-blue-500/50 hover:text-blue-200 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    <span>Add Lead &amp; Intel Vault</span>
                  </button>
                </div>

                {leadVaults.length > 0 && (
                  <div className="space-y-2">
                    {leadVaults.map((vault, vIdx) => {
                      const isVaultExpanded = Boolean(
                        expandedVaultIds[vault.id]
                      );
                      const vaultPopulated = hasVaultDetails(vault);
                      const summaryLabel = formatVaultSummaryLabel(vault);

                      return (
                        <div
                          key={vault.id}
                          className="rounded border border-slate-800/90 bg-[#111827]/80"
                        >
                          {/* Compact Collapsible Vault Header Bar */}
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedVaultIds((prev) => ({
                                  ...prev,
                                  [vault.id]: !prev[vault.id],
                                }))
                              }
                              aria-expanded={isVaultExpanded}
                              className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                            >
                              {isVaultExpanded ? (
                                <ChevronUp
                                  className="h-3.5 w-3.5 text-slate-400 shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronDown
                                  className="h-3.5 w-3.5 text-slate-400 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="font-semibold text-slate-200 whitespace-nowrap">
                                Lead &amp; Intel Vault #
                                {String(vIdx + 1).padStart(2, '0')}
                              </span>
                              {vaultPopulated && (
                                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300 shrink-0">
                                  Populated
                                </span>
                              )}
                              <span className="truncate text-[11px] text-slate-400">
                                {summaryLabel}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() =>
                                handleRemoveLeadVault(entry, vault.id)
                              }
                              aria-label={`Remove Lead & Intel Vault ${
                                vIdx + 1
                              }`}
                              className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-1 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40 shrink-0"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          </div>

                          {/* Expanded Vault Fields */}
                          {isVaultExpanded && (
                            <div className="border-t border-slate-800/80 p-3 space-y-3">
                              {/* Buyer Scale & URL / Redirect Fields */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-1.5">
                                    <label
                                      htmlFor={`m15-scale-${vault.id}`}
                                      className="text-[11px] font-medium text-slate-400"
                                    >
                                      Estimated Buyer Scale
                                    </label>
                                    <InfoPopover
                                      title="Estimated Buyer Scale"
                                      definition={
                                        SERP_PAID_ADS_DEFINITIONS.buyerScale
                                      }
                                    />
                                  </div>
                                  <select
                                    id={`m15-scale-${vault.id}`}
                                    disabled={disabled}
                                    value={vault.buyerScale}
                                    onChange={(e) =>
                                      handleUpdateLeadVault(entry, vault.id, {
                                        buyerScale: e.target.value,
                                      })
                                    }
                                    className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                  >
                                    {SERP_BUYER_SCALE_OPTIONS.map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                  {vault.buyerScale === 'Custom' && (
                                    <input
                                      type="text"
                                      aria-label="Custom buyer scale"
                                      disabled={disabled}
                                      value={vault.buyerScaleCustom ?? ''}
                                      onChange={(e) =>
                                        handleUpdateLeadVault(entry, vault.id, {
                                          buyerScaleCustom: e.target.value,
                                        })
                                      }
                                      placeholder="Custom buyer scale..."
                                      className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                                    />
                                  )}
                                </div>

                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-1.5">
                                    <label
                                      htmlFor={`m15-url-${vault.id}`}
                                      className="text-[11px] font-medium text-slate-400"
                                    >
                                      Advertiser / Primary URL
                                    </label>
                                    <InfoPopover
                                      title="Advertiser & Redirect URLs"
                                      definition={
                                        SERP_PAID_ADS_DEFINITIONS.urls
                                      }
                                    />
                                  </div>
                                  <input
                                    id={`m15-url-${vault.id}`}
                                    type="text"
                                    disabled={disabled}
                                    value={vault.primaryUrl}
                                    onChange={(e) =>
                                      handleUpdateLeadVault(entry, vault.id, {
                                        primaryUrl: e.target.value,
                                      })
                                    }
                                    placeholder="https://advertiser-domain.com"
                                    className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                  />
                                </div>

                                <div className="space-y-1.5">
                                  <label
                                    htmlFor={`m15-redirect-${vault.id}`}
                                    className="block text-[11px] font-medium text-slate-400"
                                  >
                                    Redirect Destination URL (If Applicable)
                                  </label>
                                  <input
                                    id={`m15-redirect-${vault.id}`}
                                    type="text"
                                    disabled={disabled}
                                    value={vault.redirectTargetUrl}
                                    onChange={(e) =>
                                      handleUpdateLeadVault(entry, vault.id, {
                                        redirectTargetUrl: e.target.value,
                                      })
                                    }
                                    placeholder="https://final-landing-brand.com"
                                    className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                  />
                                </div>
                              </div>

                              {/* Repeatable Contacts & Profiles */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                {/* Emails */}
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-medium text-slate-400">
                                      Emails
                                    </span>
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() =>
                                        handleAddRepeatableItem(
                                          entry,
                                          vault,
                                          'emailsList'
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-slate-500 disabled:opacity-40"
                                    >
                                      <Plus
                                        className="h-2.5 w-2.5"
                                        aria-hidden="true"
                                      />
                                      <span>Add</span>
                                    </button>
                                  </div>
                                  {vault.emailsList.map((val, emailIdx) => (
                                    <div
                                      key={emailIdx}
                                      className="flex items-center gap-1"
                                    >
                                      <input
                                        type="text"
                                        disabled={disabled}
                                        value={val}
                                        onChange={(e) =>
                                          handleRepeatableListChange(
                                            entry,
                                            vault,
                                            'emailsList',
                                            emailIdx,
                                            e.target.value
                                          )
                                        }
                                        placeholder="founders@..."
                                        className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                      />
                                      {(vault.emailsList.length > 1 ||
                                        val.trim()) && (
                                        <button
                                          type="button"
                                          disabled={disabled}
                                          aria-label={`Remove email ${
                                            emailIdx + 1
                                          }`}
                                          onClick={() =>
                                            handleRemoveRepeatableItem(
                                              entry,
                                              vault,
                                              'emailsList',
                                              emailIdx
                                            )
                                          }
                                          className="rounded border border-slate-800 bg-[#0B0F17] p-1 text-slate-400 hover:text-rose-300 disabled:opacity-40"
                                        >
                                          <X
                                            className="h-3 w-3"
                                            aria-hidden="true"
                                          />
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                </div>

                                {/* Phone Numbers */}
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-medium text-slate-400">
                                      Phone Numbers
                                    </span>
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() =>
                                        handleAddRepeatableItem(
                                          entry,
                                          vault,
                                          'phoneNumbersList'
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-slate-500 disabled:opacity-40"
                                    >
                                      <Plus
                                        className="h-2.5 w-2.5"
                                        aria-hidden="true"
                                      />
                                      <span>Add</span>
                                    </button>
                                  </div>
                                  {vault.phoneNumbersList.map(
                                    (val, phoneIdx) => (
                                      <div
                                        key={phoneIdx}
                                        className="flex items-center gap-1"
                                      >
                                        <input
                                          type="text"
                                          disabled={disabled}
                                          value={val}
                                          onChange={(e) =>
                                            handleRepeatableListChange(
                                              entry,
                                              vault,
                                              'phoneNumbersList',
                                              phoneIdx,
                                              e.target.value
                                            )
                                          }
                                          placeholder="+1 ..."
                                          className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                        />
                                        {(vault.phoneNumbersList.length > 1 ||
                                          val.trim()) && (
                                          <button
                                            type="button"
                                            disabled={disabled}
                                            aria-label={`Remove phone ${
                                              phoneIdx + 1
                                            }`}
                                            onClick={() =>
                                              handleRemoveRepeatableItem(
                                                entry,
                                                vault,
                                                'phoneNumbersList',
                                                phoneIdx
                                              )
                                            }
                                            className="rounded border border-slate-800 bg-[#0B0F17] p-1 text-slate-400 hover:text-rose-300 disabled:opacity-40"
                                          >
                                            <X
                                              className="h-3 w-3"
                                              aria-hidden="true"
                                            />
                                          </button>
                                        )}
                                      </div>
                                    )
                                  )}
                                </div>

                                {/* Socials & Key Profiles */}
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-medium text-slate-400">
                                      Socials &amp; Key Profiles
                                    </span>
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() =>
                                        handleAddRepeatableItem(
                                          entry,
                                          vault,
                                          'socialsProfilesList'
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-slate-500 disabled:opacity-40"
                                    >
                                      <Plus
                                        className="h-2.5 w-2.5"
                                        aria-hidden="true"
                                      />
                                      <span>Add</span>
                                    </button>
                                  </div>
                                  {vault.socialsProfilesList.map(
                                    (val, socialIdx) => (
                                      <div
                                        key={socialIdx}
                                        className="flex items-center gap-1"
                                      >
                                        <input
                                          type="text"
                                          disabled={disabled}
                                          value={val}
                                          onChange={(e) =>
                                            handleRepeatableListChange(
                                              entry,
                                              vault,
                                              'socialsProfilesList',
                                              socialIdx,
                                              e.target.value
                                            )
                                          }
                                          placeholder="LinkedIn, X, Linktree, founder..."
                                          className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                        />
                                        {(vault.socialsProfilesList.length >
                                          1 ||
                                          val.trim()) && (
                                          <button
                                            type="button"
                                            disabled={disabled}
                                            aria-label={`Remove profile ${
                                              socialIdx + 1
                                            }`}
                                            onClick={() =>
                                              handleRemoveRepeatableItem(
                                                entry,
                                                vault,
                                                'socialsProfilesList',
                                                socialIdx
                                              )
                                            }
                                            className="rounded border border-slate-800 bg-[#0B0F17] p-1 text-slate-400 hover:text-rose-300 disabled:opacity-40"
                                          >
                                            <X
                                              className="h-3 w-3"
                                              aria-hidden="true"
                                            />
                                          </button>
                                        )}
                                      </div>
                                    )
                                  )}
                                </div>
                              </div>

                              {/* Intel Notes */}
                              <div>
                                <label
                                  htmlFor={`m15-intel-notes-${vault.id}`}
                                  className="block text-[11px] font-medium text-slate-400 mb-1"
                                >
                                  Intel Notes
                                </label>
                                <textarea
                                  id={`m15-intel-notes-${vault.id}`}
                                  rows={2}
                                  disabled={disabled}
                                  value={vault.intelNotes}
                                  onChange={(e) =>
                                    handleUpdateLeadVault(entry, vault.id, {
                                      intelNotes: e.target.value,
                                    })
                                  }
                                  placeholder={`Observed sponsored text/Shopping advertiser, outreach context, or competitor notes for "${sampleTerm}" in ${localeDisplay}...`}
                                  className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50 resize-y"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
