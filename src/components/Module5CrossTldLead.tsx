import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { extractTldFromDomain } from '../data/tldDirectory';
import {
  CrossTldLeadEntry,
  ModuleFieldValue,
  ModulePayload,
} from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module5CrossTldLeadProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const OPERATIONAL_STATUS_OPTIONS = [
  'Unchecked',
  'Live Website',
  'Redirects to Another Domain',
  'Coming Soon / Launching',
  'For Sale',
  'Parked',
  'Dead / Unresolved',
] as const;

export const NICHE_RELEVANCE_OPTIONS = [
  'Unchecked',
  'Direct Match',
  'Adjacent Niche',
  'Unrelated',
] as const;

export const ACTIVITY_RECENCY_OPTIONS = [
  'Unchecked',
  'Active Now',
  'Recently Paused',
  'Stale / Abandoned',
] as const;

export const ENTITY_TYPE_OPTIONS = [
  'Unchecked',
  'SaaS',
  'Tech',
  'Service',
  'Agency',
  'E-commerce',
  'Blog',
  'Directory',
  'Personal',
  'Spam',
  'Gambling',
  'Adult',
  'Custom',
] as const;

export const BUYER_SCALE_OPTIONS = [
  'Unchecked',
  'Solo',
  'Hobby',
  'SME',
  'Local Business',
  'Funded Startup',
  'Enterprise',
  'Custom',
] as const;

const MACRO_DEFINITIONS = {
  totalTakenTlds:
    'Total count of registered TLDs sharing this exact SLD (e.g., as reported by dotDB or a cross-TLD lookup). Recorded as raw market telemetry without synthetic scoring.',
} as const;

const ENTRY_DEFINITIONS = {
  operationalStatus:
    'Current observable web behavior of this extension: active live site, domain redirect, launching placeholder, aftermarket For Sale listing, Parked lander, or dead/NXDOMAIN.',
  nicheRelevance:
    'How closely the operator on this extension aligns with the target commercial niche (Direct Match, Adjacent Niche, or Unrelated).',
  activityRecency:
    'Judge recency by genuine operational activity across the live site, product updates, blog/changelog timestamps, or associated founder/social channels—never rely on surface visual appearance or copyright-year footers alone.',
  leadVault:
    'Collapsible intelligence drawer for recording entity profile, buyer scale, primary URL, repeatable direct contacts, and founder/social profiles for potential outbound or risk context.',
  entityType:
    'Specific operator or site classification recorded as a distinct category, or choose Custom to type any specialized entity type manually.',
  buyerScale:
    'Observed organizational scale of the extension operator, or choose Custom to record a tailored buyer profile manually.',
  forSaleListing:
    'Record the aftermarket marketplace or registrar lander hosting the listing along with the observed asking price and currency.',
  parkedPlatform:
    'Record the parking or monetization provider hosting the parked extension (e.g., Bodis, Sedo Parking, ParkingCrew, Afternic Lander).',
} as const;

function extractSld(domainName: string): string {
  const clean = domainName.trim().toLowerCase();
  if (!clean) return '';
  const tld = extractTldFromDomain(clean);
  return tld && clean.endsWith(tld)
    ? clean.slice(0, clean.length - tld.length)
    : clean;
}

function normalizeExtensionForUrl(rawExt: string): string {
  const trimmed = rawExt.trim().toLowerCase();
  if (!trimmed) return '';
  return trimmed.startsWith('.') ? trimmed : `.${trimmed}`;
}

function buildAutoPrimaryUrl(sld: string, rawExt: string): string {
  const normalizedExt = normalizeExtensionForUrl(rawExt);
  if (!sld || !normalizedExt) return '';
  return `https://${sld}${normalizedExt}`;
}

function parseStringList(rawList: unknown, legacyString: string): string[] {
  if (Array.isArray(rawList)) {
    const cleaned = rawList.filter((v): v is string => typeof v === 'string');
    return cleaned.length > 0 ? cleaned : [''];
  }
  if (legacyString.trim().length > 0) {
    return [legacyString];
  }
  return [''];
}

function parseEntries(raw: unknown): CrossTldLeadEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null && !Array.isArray(item)
    )
    .map((item, idx) => {
      const legacyEmails = typeof item.emails === 'string' ? item.emails : '';
      const legacyPhones =
        typeof item.phoneNumbers === 'string' ? item.phoneNumbers : '';
      const legacySocials =
        typeof item.socialsProfiles === 'string' ? item.socialsProfiles : '';

      const rawEntityType =
        typeof item.entityType === 'string' ? item.entityType : 'Unchecked';
      const isKnownEntityPreset = (
        ENTITY_TYPE_OPTIONS as readonly string[]
      ).includes(rawEntityType);

      const rawBuyerScale =
        typeof item.buyerScale === 'string' ? item.buyerScale : 'Unchecked';
      const isKnownScalePreset = (
        BUYER_SCALE_OPTIONS as readonly string[]
      ).includes(rawBuyerScale);

      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `entry_${idx}`,
        extension: typeof item.extension === 'string' ? item.extension : '',
        operationalStatus:
          typeof item.operationalStatus === 'string'
            ? item.operationalStatus
            : 'Unchecked',
        nicheRelevance:
          typeof item.nicheRelevance === 'string'
            ? item.nicheRelevance
            : 'Unchecked',
        activityRecency:
          typeof item.activityRecency === 'string'
            ? item.activityRecency
            : 'Unchecked',
        entityType: isKnownEntityPreset ? rawEntityType : 'Custom',
        entityTypeCustom:
          typeof item.entityTypeCustom === 'string'
            ? item.entityTypeCustom
            : !isKnownEntityPreset && rawEntityType !== 'Unchecked'
            ? rawEntityType
            : '',
        buyerScale: isKnownScalePreset ? rawBuyerScale : 'Custom',
        buyerScaleCustom:
          typeof item.buyerScaleCustom === 'string'
            ? item.buyerScaleCustom
            : !isKnownScalePreset && rawBuyerScale !== 'Unchecked'
            ? rawBuyerScale
            : '',
        primaryUrl: typeof item.primaryUrl === 'string' ? item.primaryUrl : '',
        primaryUrlManuallyEdited:
          item.primaryUrlManuallyEdited === true ? true : false,
        redirectTargetUrl:
          typeof item.redirectTargetUrl === 'string'
            ? item.redirectTargetUrl
            : '',
        listingPlatform:
          typeof item.listingPlatform === 'string' ? item.listingPlatform : '',
        askingPrice:
          typeof item.askingPrice === 'number' && !Number.isNaN(item.askingPrice)
            ? item.askingPrice
            : undefined,
        askingCurrency:
          typeof item.askingCurrency === 'string'
            ? item.askingCurrency
            : 'USD',
        parkingPlatform:
          typeof item.parkingPlatform === 'string' ? item.parkingPlatform : '',
        emails: legacyEmails,
        emailsList: parseStringList(item.emailsList, legacyEmails),
        phoneNumbers: legacyPhones,
        phoneNumbersList: parseStringList(item.phoneNumbersList, legacyPhones),
        socialsProfiles: legacySocials,
        socialsProfilesList: parseStringList(
          item.socialsProfilesList,
          legacySocials
        ),
        intelNotes: typeof item.intelNotes === 'string' ? item.intelNotes : '',
      };
    });
}

function generateEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `xtld_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `xtld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function hasVaultDetails(entry: CrossTldLeadEntry): boolean {
  const hasEmails = (entry.emailsList ?? []).some((v) => v.trim().length > 0);
  const hasPhones = (entry.phoneNumbersList ?? []).some(
    (v) => v.trim().length > 0
  );
  const hasSocials = (entry.socialsProfilesList ?? []).some(
    (v) => v.trim().length > 0
  );

  return Boolean(
    (entry.entityType && entry.entityType !== 'Unchecked') ||
      (entry.entityTypeCustom && entry.entityTypeCustom.trim()) ||
      (entry.buyerScale && entry.buyerScale !== 'Unchecked') ||
      (entry.buyerScaleCustom && entry.buyerScaleCustom.trim()) ||
      entry.primaryUrl.trim() ||
      hasEmails ||
      hasPhones ||
      hasSocials ||
      entry.intelNotes.trim()
  );
}

export function getModule5HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const fields = payload?.fields ?? {};
  const totalTaken = fields.totalTakenTlds;
  const hasTotalTaken =
    typeof totalTaken === 'number' && !Number.isNaN(totalTaken);
  const entries = parseEntries(fields.extensionEntries);

  return (
    <>
      {hasTotalTaken && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs font-semibold text-slate-100">
          <span>Taken: {totalTaken} TLDs</span>
        </span>
      )}

      {entries.length > 0 && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-200">
          <span>
            {entries.length} {entries.length === 1 ? 'Lead Entry' : 'Lead Entries'}
          </span>
        </span>
      )}
    </>
  );
}

export const Module5CrossTldLead: React.FC<Module5CrossTldLeadProps> = ({
  domainName,
  payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const [expandedVaultIds, setExpandedVaultIds] = useState<
    Record<string, boolean>
  >({});

  const sld = useMemo(() => extractSld(domainName), [domainName]);
  const fields = payload?.fields ?? {};
  const entries = parseEntries(fields.extensionEntries);

  const getNumStr = (key: string): string => {
    const val = fields[key];
    return typeof val === 'number' && !Number.isNaN(val) ? String(val) : '';
  };

  const updateFields = (patch: Record<string, ModuleFieldValue | undefined>) => {
    if (disabled) return;
    const nextFields: Record<string, ModuleFieldValue> = { ...fields };
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) {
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

  const handleNumericInput = (key: string, rawVal: string) => {
    if (disabled) return;
    if (rawVal === '') {
      updateFields({ [key]: undefined });
      return;
    }
    const parsed = Number.parseInt(rawVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      updateFields({ [key]: parsed });
    }
  };

  const handleAddEntry = () => {
    if (disabled) return;
    const newEntry: CrossTldLeadEntry = {
      id: generateEntryId(),
      extension: '',
      operationalStatus: 'Unchecked',
      nicheRelevance: 'Unchecked',
      activityRecency: 'Unchecked',
      entityType: 'Unchecked',
      entityTypeCustom: '',
      buyerScale: 'Unchecked',
      buyerScaleCustom: '',
      primaryUrl: '',
      primaryUrlManuallyEdited: false,
      redirectTargetUrl: '',
      listingPlatform: '',
      askingPrice: undefined,
      askingCurrency: 'USD',
      parkingPlatform: '',
      emails: '',
      emailsList: [''],
      phoneNumbers: '',
      phoneNumbersList: [''],
      socialsProfiles: '',
      socialsProfilesList: [''],
      intelNotes: '',
    };
    updateFields({ extensionEntries: [...entries, newEntry] });
  };

  const handleUpdateEntry = (
    entryId: string,
    patch: Partial<CrossTldLeadEntry>
  ) => {
    if (disabled) return;
    const next = entries.map((e) => (e.id === entryId ? { ...e, ...patch } : e));
    updateFields({ extensionEntries: next });
  };

  const handleExtensionChange = (entry: CrossTldLeadEntry, nextExtension: string) => {
    if (disabled) return;
    const nextAutoUrl = buildAutoPrimaryUrl(sld, nextExtension);
    const prevAutoUrl = buildAutoPrimaryUrl(sld, entry.extension);

    // Intentionally changing extension updates Primary URL automatically unless user kept a custom URL
    // Wait: if the user explicitly changes the extension, reset auto-population when either:
    // - not manually edited, OR
    // - extension actually changed (intentional extension change)
    const extensionChanged =
      normalizeExtensionForUrl(nextExtension) !==
      normalizeExtensionForUrl(entry.extension);

    let nextPrimaryUrl = entry.primaryUrl;
    let nextManualFlag = entry.primaryUrlManuallyEdited;

    if (!entry.primaryUrlManuallyEdited || entry.primaryUrl === prevAutoUrl) {
      nextPrimaryUrl = nextAutoUrl;
      nextManualFlag = false;
    } else if (extensionChanged && nextAutoUrl) {
      nextPrimaryUrl = nextAutoUrl;
      nextManualFlag = false;
    }

    handleUpdateEntry(entry.id, {
      extension: nextExtension,
      primaryUrl: nextPrimaryUrl,
      primaryUrlManuallyEdited: nextManualFlag,
    });
  };

  const handleRemoveEntry = (entryId: string) => {
    if (disabled) return;
    const next = entries.filter((e) => e.id !== entryId);
    updateFields({
      extensionEntries: next.length > 0 ? next : undefined,
    });
  };

  const toggleVault = (entryId: string) => {
    setExpandedVaultIds((prev) => ({
      ...prev,
      [entryId]: !prev[entryId],
    }));
  };

  const handleRepeatableListChange = (
    entry: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    legacyKey: 'emails' | 'phoneNumbers' | 'socialsProfiles',
    index: number,
    value: string
  ) => {
    const current = entry[listKey] ?? [''];
    const nextList = current.map((item, i) => (i === index ? value : item));
    handleUpdateEntry(entry.id, {
      [listKey]: nextList,
      [legacyKey]: nextList
        .map((v) => v.trim())
        .filter(Boolean)
        .join(', '),
    });
  };

  const handleAddRepeatableItem = (
    entry: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList'
  ) => {
    const current = entry[listKey] ?? [''];
    handleUpdateEntry(entry.id, {
      [listKey]: [...current, ''],
    });
  };

  const handleRemoveRepeatableItem = (
    entry: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    legacyKey: 'emails' | 'phoneNumbers' | 'socialsProfiles',
    index: number
  ) => {
    const current = entry[listKey] ?? [''];
    const nextList =
      current.length <= 1 ? [''] : current.filter((_, i) => i !== index);
    handleUpdateEntry(entry.id, {
      [listKey]: nextList,
      [legacyKey]: nextList
        .map((v) => v.trim())
        .filter(Boolean)
        .join(', '),
    });
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Total Taken TLDs */}
      <div className="max-w-sm">
        <div className="flex items-center gap-1.5 mb-1.5">
          <label
            htmlFor="m5-total-taken-tlds"
            className="text-xs font-semibold text-slate-200"
          >
            Total Taken TLDs (e.g., dotDB)
          </label>
          <InfoPopover
            title="Total Taken TLDs"
            definition={MACRO_DEFINITIONS.totalTakenTlds}
          />
        </div>
        <input
          id="m5-total-taken-tlds"
          type="number"
          min="0"
          step="1"
          disabled={disabled}
          value={getNumStr('totalTakenTlds')}
          onChange={(e) => handleNumericInput('totalTakenTlds', e.target.value)}
          placeholder="e.g., 24"
          className="w-full rounded-md border border-slate-700 bg-[#0B0F17] px-3 py-2 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
        />
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Granular Active Extension & Lead Cards */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Granular Extension &amp; End-User Lead Entries
            </span>
            <InfoPopover
              title="Granular Extension & Lead Intelligence"
              definition="Log individual active or notable extensions alongside operational status, niche relevance, genuine activity recency, and an optional collapsible Lead Vault for buyer contact details."
            />
            {entries.length > 0 && (
              <span className="font-mono-tabular text-[11px] text-slate-400">
                · {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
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
            <span>+ Add Extension Entry</span>
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-800 bg-[#0B0F17]/50 px-4 py-4 text-xs text-slate-400">
            No extension entries added yet. Click{' '}
            <span className="text-slate-200 font-medium">
              + Add Extension Entry
            </span>{' '}
            to log individual active extensions, redirect targets, listing/parking
            platforms, and end-user lead intelligence.
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry, index) => {
              const isVaultExpanded = Boolean(expandedVaultIds[entry.id]);
              const vaultPopulated = hasVaultDetails(entry);
              const isRedirectStatus =
                entry.operationalStatus === 'Redirects to Another Domain';
              const isForSaleStatus = entry.operationalStatus === 'For Sale';
              const isParkedStatus = entry.operationalStatus === 'Parked';
              const isLegacyStatus =
                entry.operationalStatus === 'For Sale / Parked';

              const autoUrlPreview = buildAutoPrimaryUrl(sld, entry.extension);

              const emailsList = entry.emailsList ?? [''];
              const phoneNumbersList = entry.phoneNumbersList ?? [''];
              const socialsProfilesList = entry.socialsProfilesList ?? [''];

              return (
                <div
                  key={entry.id}
                  className="rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3.5 space-y-3"
                >
                  {/* Card Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                        #{String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-100">
                        {entry.extension.trim() || 'New Extension'}
                      </span>
                      {entry.operationalStatus !== 'Unchecked' && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-300">
                            {entry.operationalStatus}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleVault(entry.id)}
                        aria-expanded={isVaultExpanded}
                        className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-600 hover:text-white transition-colors"
                      >
                        <span>
                          Entity &amp; Lead Vault
                          {vaultPopulated ? ' (Populated)' : ''}
                        </span>
                        {isVaultExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>

                      <InfoPopover
                        title="Entity & Lead Vault"
                        definition={ENTRY_DEFINITIONS.leadVault}
                        align="right"
                      />

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleRemoveEntry(entry.id)}
                        aria-label={`Remove extension entry ${index + 1}`}
                        className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#111827] px-2 py-1 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  {/* Primary Telemetry Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div>
                      <label
                        htmlFor={`m5-ext-${entry.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Extension
                      </label>
                      <input
                        id={`m5-ext-${entry.id}`}
                        type="text"
                        disabled={disabled}
                        value={entry.extension}
                        onChange={(e) =>
                          handleExtensionChange(entry, e.target.value)
                        }
                        placeholder="e.g., .io, .ai, .co, .net, .de"
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <label
                          htmlFor={`m5-status-${entry.id}`}
                          className="text-[11px] font-medium text-slate-400"
                        >
                          Operational Status
                        </label>
                        <InfoPopover
                          title="Operational Status"
                          definition={ENTRY_DEFINITIONS.operationalStatus}
                        />
                      </div>
                      <select
                        id={`m5-status-${entry.id}`}
                        disabled={disabled}
                        value={entry.operationalStatus}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            operationalStatus: e.target.value,
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      >
                        {OPERATIONAL_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                        {isLegacyStatus && (
                          <option value="For Sale / Parked">
                            For Sale / Parked (Legacy)
                          </option>
                        )}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <label
                          htmlFor={`m5-niche-${entry.id}`}
                          className="text-[11px] font-medium text-slate-400"
                        >
                          Niche Relevance
                        </label>
                        <InfoPopover
                          title="Niche Relevance"
                          definition={ENTRY_DEFINITIONS.nicheRelevance}
                        />
                      </div>
                      <select
                        id={`m5-niche-${entry.id}`}
                        disabled={disabled}
                        value={entry.nicheRelevance}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            nicheRelevance: e.target.value,
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      >
                        {NICHE_RELEVANCE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <label
                          htmlFor={`m5-recency-${entry.id}`}
                          className="text-[11px] font-medium text-slate-400"
                        >
                          Activity Recency
                        </label>
                        <InfoPopover
                          title="Judging Activity Recency"
                          definition={ENTRY_DEFINITIONS.activityRecency}
                          align="right"
                        />
                      </div>
                      <select
                        id={`m5-recency-${entry.id}`}
                        disabled={disabled}
                        value={entry.activityRecency}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            activityRecency: e.target.value,
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      >
                        {ACTIVITY_RECENCY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Conditional Status Inputs: Redirect / For Sale / Parked */}
                  {isRedirectStatus && (
                    <div className="rounded border border-blue-500/30 bg-[#111827]/70 p-2.5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <label
                          htmlFor={`m5-redirect-url-${entry.id}`}
                          className="text-[11px] font-medium text-slate-300"
                        >
                          Redirect Target URL
                        </label>
                        <InfoPopover
                          title="Redirect Target URL"
                          definition="Destination domain or URL that this extension forwards traffic to."
                        />
                      </div>
                      <input
                        id={`m5-redirect-url-${entry.id}`}
                        type="text"
                        disabled={disabled}
                        value={entry.redirectTargetUrl}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            redirectTargetUrl: e.target.value,
                          })
                        }
                        placeholder="https://destinationbrand.com"
                        className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>
                  )}

                  {isForSaleStatus && (
                    <div className="rounded border border-slate-800 bg-[#111827]/70 p-2.5 space-y-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-300">
                          For Sale Listing Details
                        </span>
                        <InfoPopover
                          title="For Sale Listing Telemetry"
                          definition={ENTRY_DEFINITIONS.forSaleListing}
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <div className="sm:col-span-5">
                          <label
                            htmlFor={`m5-listing-platform-${entry.id}`}
                            className="block text-[11px] font-medium text-slate-400 mb-1"
                          >
                            Listing Platform / Marketplace
                          </label>
                          <input
                            id={`m5-listing-platform-${entry.id}`}
                            type="text"
                            disabled={disabled}
                            value={entry.listingPlatform ?? ''}
                            onChange={(e) =>
                              handleUpdateEntry(entry.id, {
                                listingPlatform: e.target.value,
                              })
                            }
                            placeholder="e.g., Afternic, Sedo, Dan, Atom, Spaceship"
                            className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`m5-asking-price-${entry.id}`}
                            className="block text-[11px] font-medium text-slate-400 mb-1"
                          >
                            Asking Price
                          </label>
                          <input
                            id={`m5-asking-price-${entry.id}`}
                            type="number"
                            min="0"
                            step="any"
                            disabled={disabled}
                            value={
                              entry.askingPrice !== undefined
                                ? String(entry.askingPrice)
                                : ''
                            }
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw === '') {
                                handleUpdateEntry(entry.id, {
                                  askingPrice: undefined,
                                });
                                return;
                              }
                              const parsed = Number(raw);
                              if (!Number.isNaN(parsed) && parsed >= 0) {
                                handleUpdateEntry(entry.id, {
                                  askingPrice: parsed,
                                });
                              }
                            }}
                            placeholder="e.g., 4500"
                            className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label
                            htmlFor={`m5-asking-currency-${entry.id}`}
                            className="block text-[11px] font-medium text-slate-400 mb-1"
                          >
                            Currency
                          </label>
                          <input
                            id={`m5-asking-currency-${entry.id}`}
                            type="text"
                            disabled={disabled}
                            value={entry.askingCurrency ?? ''}
                            onChange={(e) =>
                              handleUpdateEntry(entry.id, {
                                askingCurrency: e.target.value.slice(0, 12),
                              })
                            }
                            placeholder="USD, EUR, GBP..."
                            maxLength={12}
                            className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {isParkedStatus && (
                    <div className="rounded border border-slate-800 bg-[#111827]/70 p-2.5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <label
                          htmlFor={`m5-parking-platform-${entry.id}`}
                          className="text-[11px] font-medium text-slate-300"
                        >
                          Parking Platform
                        </label>
                        <InfoPopover
                          title="Parking Platform"
                          definition={ENTRY_DEFINITIONS.parkedPlatform}
                        />
                      </div>
                      <input
                        id={`m5-parking-platform-${entry.id}`}
                        type="text"
                        disabled={disabled}
                        value={entry.parkingPlatform ?? ''}
                        onChange={(e) =>
                          handleUpdateEntry(entry.id, {
                            parkingPlatform: e.target.value,
                          })
                        }
                        placeholder="e.g., Bodis, Sedo Parking, ParkingCrew, Registrar Parking"
                        className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>
                  )}

                  {/* Collapsible Entity & Lead Vault */}
                  {isVaultExpanded && (
                    <div className="mt-2 rounded-md border border-slate-800/90 bg-[#111827]/75 p-3 space-y-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Entity &amp; Lead Vault
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Entity Type (Separate Options + Custom Manual Input) */}
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <label
                              htmlFor={`m5-entity-${entry.id}`}
                              className="text-[11px] font-medium text-slate-400"
                            >
                              Entity Type
                            </label>
                            <InfoPopover
                              title="Entity Type"
                              definition={ENTRY_DEFINITIONS.entityType}
                            />
                          </div>
                          <select
                            id={`m5-entity-${entry.id}`}
                            disabled={disabled}
                            value={entry.entityType}
                            onChange={(e) =>
                              handleUpdateEntry(entry.id, {
                                entityType: e.target.value,
                              })
                            }
                            className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                          >
                            {ENTITY_TYPE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          {entry.entityType === 'Custom' && (
                            <input
                              type="text"
                              aria-label="Custom entity type"
                              disabled={disabled}
                              value={entry.entityTypeCustom ?? ''}
                              onChange={(e) =>
                                handleUpdateEntry(entry.id, {
                                  entityTypeCustom: e.target.value,
                                })
                              }
                              placeholder="Enter custom entity type..."
                              className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                            />
                          )}
                        </div>

                        {/* Estimated Buyer Scale (Separate Options + Custom Manual Input) */}
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <label
                              htmlFor={`m5-scale-${entry.id}`}
                              className="text-[11px] font-medium text-slate-400"
                            >
                              Estimated Buyer Scale
                            </label>
                            <InfoPopover
                              title="Estimated Buyer Scale"
                              definition={ENTRY_DEFINITIONS.buyerScale}
                            />
                          </div>
                          <select
                            id={`m5-scale-${entry.id}`}
                            disabled={disabled}
                            value={entry.buyerScale}
                            onChange={(e) =>
                              handleUpdateEntry(entry.id, {
                                buyerScale: e.target.value,
                              })
                            }
                            className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                          >
                            {BUYER_SCALE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          {entry.buyerScale === 'Custom' && (
                            <input
                              type="text"
                              aria-label="Custom buyer scale"
                              disabled={disabled}
                              value={entry.buyerScaleCustom ?? ''}
                              onChange={(e) =>
                                handleUpdateEntry(entry.id, {
                                  buyerScaleCustom: e.target.value,
                                })
                              }
                              placeholder="Enter custom buyer scale..."
                              className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                            />
                          )}
                        </div>

                        {/* Primary URL (Auto-populated from SLD + Extension, Editable) */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor={`m5-primary-url-${entry.id}`}
                              className="text-[11px] font-medium text-slate-400"
                            >
                              Primary URL
                            </label>
                            {entry.primaryUrlManuallyEdited &&
                              autoUrlPreview &&
                              entry.primaryUrl !== autoUrlPreview && (
                                <button
                                  type="button"
                                  disabled={disabled}
                                  onClick={() =>
                                    handleUpdateEntry(entry.id, {
                                      primaryUrl: autoUrlPreview,
                                      primaryUrlManuallyEdited: false,
                                    })
                                  }
                                  className="text-[10px] text-blue-400 hover:text-blue-300 transition-colors"
                                >
                                  Reset to {autoUrlPreview}
                                </button>
                              )}
                          </div>
                          <input
                            id={`m5-primary-url-${entry.id}`}
                            type="text"
                            disabled={disabled}
                            value={entry.primaryUrl}
                            onChange={(e) =>
                              handleUpdateEntry(entry.id, {
                                primaryUrl: e.target.value,
                                primaryUrlManuallyEdited:
                                  e.target.value !== autoUrlPreview,
                              })
                            }
                            placeholder={
                              autoUrlPreview || 'https://<sld><extension>'
                            }
                            className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                          />
                        </div>
                      </div>

                      {/* Repeatable Contact & Profile Lists */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Emails */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-slate-400">
                              Emails
                            </span>
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() =>
                                handleAddRepeatableItem(entry, 'emailsList')
                              }
                              aria-label="Add email field"
                              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors disabled:opacity-40"
                            >
                              <Plus className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>Add</span>
                            </button>
                          </div>
                          <div className="space-y-1.5">
                            {emailsList.map((emailVal, idx) => (
                              <div key={idx} className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  aria-label={`Email ${idx + 1}`}
                                  disabled={disabled}
                                  value={emailVal}
                                  onChange={(e) =>
                                    handleRepeatableListChange(
                                      entry,
                                      'emailsList',
                                      'emails',
                                      idx,
                                      e.target.value
                                    )
                                  }
                                  placeholder="founders@..., hello@..."
                                  className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                />
                                {(emailsList.length > 1 || emailVal.trim()) && (
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() =>
                                      handleRemoveRepeatableItem(
                                        entry,
                                        'emailsList',
                                        'emails',
                                        idx
                                      )
                                    }
                                    aria-label={`Remove email ${idx + 1}`}
                                    className="rounded border border-slate-800 bg-[#0B0F17] p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                                  >
                                    <X className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Phone Numbers */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-slate-400">
                              Phone Numbers
                            </span>
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() =>
                                handleAddRepeatableItem(
                                  entry,
                                  'phoneNumbersList'
                                )
                              }
                              aria-label="Add phone number field"
                              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors disabled:opacity-40"
                            >
                              <Plus className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>Add</span>
                            </button>
                          </div>
                          <div className="space-y-1.5">
                            {phoneNumbersList.map((phoneVal, idx) => (
                              <div key={idx} className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  aria-label={`Phone number ${idx + 1}`}
                                  disabled={disabled}
                                  value={phoneVal}
                                  onChange={(e) =>
                                    handleRepeatableListChange(
                                      entry,
                                      'phoneNumbersList',
                                      'phoneNumbers',
                                      idx,
                                      e.target.value
                                    )
                                  }
                                  placeholder="+1 ..., +44 ..."
                                  className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                />
                                {(phoneNumbersList.length > 1 ||
                                  phoneVal.trim()) && (
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() =>
                                      handleRemoveRepeatableItem(
                                        entry,
                                        'phoneNumbersList',
                                        'phoneNumbers',
                                        idx
                                      )
                                    }
                                    aria-label={`Remove phone number ${idx + 1}`}
                                    className="rounded border border-slate-800 bg-[#0B0F17] p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                                  >
                                    <X className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Socials & Key Profiles */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-slate-400">
                              Socials &amp; Key Profiles
                            </span>
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() =>
                                handleAddRepeatableItem(
                                  entry,
                                  'socialsProfilesList'
                                )
                              }
                              aria-label="Add social or key profile field"
                              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors disabled:opacity-40"
                            >
                              <Plus className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>Add</span>
                            </button>
                          </div>
                          <div className="space-y-1.5">
                            {socialsProfilesList.map((socialVal, idx) => (
                              <div key={idx} className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  aria-label={`Social or profile ${idx + 1}`}
                                  disabled={disabled}
                                  value={socialVal}
                                  onChange={(e) =>
                                    handleRepeatableListChange(
                                      entry,
                                      'socialsProfilesList',
                                      'socialsProfiles',
                                      idx,
                                      e.target.value
                                    )
                                  }
                                  placeholder="LinkedIn, X/Twitter, Linktree..."
                                  className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                />
                                {(socialsProfilesList.length > 1 ||
                                  socialVal.trim()) && (
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() =>
                                      handleRemoveRepeatableItem(
                                        entry,
                                        'socialsProfilesList',
                                        'socialsProfiles',
                                        idx
                                      )
                                    }
                                    aria-label={`Remove social or profile ${idx + 1}`}
                                    className="rounded border border-slate-800 bg-[#0B0F17] p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                                  >
                                    <X className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`m5-intel-notes-${entry.id}`}
                          className="block text-[11px] font-medium text-slate-400 mb-1"
                        >
                          Intel Notes
                        </label>
                        <textarea
                          id={`m5-intel-notes-${entry.id}`}
                          rows={2}
                          disabled={disabled}
                          value={entry.intelNotes}
                          onChange={(e) =>
                            handleUpdateEntry(entry.id, {
                              intelNotes: e.target.value,
                            })
                          }
                          placeholder="Funding stage, recent product launches, social posting cadence, or decision-maker notes..."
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
};
