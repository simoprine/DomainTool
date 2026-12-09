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
  HyphenatedTwinEntry,
  ModuleFieldValue,
  ModulePayload,
} from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module6HyphenatedTwinsProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const TWIN_SPLIT_TYPE_OPTIONS = [
  'Unchecked',
  'Multi-Part / Multi-Word',
  'Single-Word Hyphen Split(s)',
] as const;

export const TWIN_OPERATIONAL_STATUS_OPTIONS = [
  'Unchecked',
  'Live Website',
  'Redirects to Another Domain',
  'Coming Soon / Launching',
  'For Sale',
  'Parked',
  'Dead / Unresolved',
] as const;

export const TWIN_NICHE_RELEVANCE_OPTIONS = [
  'Unchecked',
  'Direct Match',
  'Adjacent Niche',
  'Unrelated',
] as const;

export const TWIN_ACTIVITY_RECENCY_OPTIONS = [
  'Unchecked',
  'Active Now',
  'Recently Paused',
  'Stale / Abandoned',
] as const;

export const TWIN_ENTITY_TYPE_OPTIONS = [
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

export const TWIN_BUYER_SCALE_OPTIONS = [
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
  observedCount:
    'Optional flexible count of hyphenated variations observed across registries or search results. Leave blank when unchecked, enter 0 when none observed, or enter a count when observed. Never enforced against the twin entries logged below.',
  splitType:
    'Distinguishes natural word-boundary hyphenations ("Multi-Part / Multi-Word", e.g., cloud-ledger) from hyphen splits placed inside a single word ("Single-Word Hyphen Split(s)", e.g., e-xample or micro-soft).',
  activityRecency:
    'Judge recency by genuine operational activity across the live site, product updates, blog/changelog timestamps, or associated founder/social channels—never rely on surface appearance or copyright-year footers alone.',
  leadVault:
    'Collapsible intelligence vault for storing operator classification, buyer scale, auto-suggested Primary URL, repeatable contact channels, and intel notes.',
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

function extractTwinSld(twinString: string, fallbackSld: string): string {
  const clean = twinString.trim().toLowerCase();
  if (!clean) return fallbackSld;
  const possibleTld = extractTldFromDomain(clean);
  if (possibleTld && clean.endsWith(possibleTld) && clean.length > possibleTld.length) {
    return clean.slice(0, clean.length - possibleTld.length);
  }
  return clean;
}

function buildTwinAutoPrimaryUrl(
  twinString: string,
  fallbackSld: string,
  rawExt: string
): string {
  const sldPart = extractTwinSld(twinString, fallbackSld);
  const normalizedExt = normalizeExtensionForUrl(rawExt);
  if (!sldPart || !normalizedExt) return '';
  return `https://${sldPart}${normalizedExt}`;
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

function parseTldDetails(raw: unknown): CrossTldLeadEntry[] {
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
      const isKnownEntity = (
        TWIN_ENTITY_TYPE_OPTIONS as readonly string[]
      ).includes(rawEntityType);

      const rawBuyerScale =
        typeof item.buyerScale === 'string' ? item.buyerScale : 'Unchecked';
      const isKnownScale = (
        TWIN_BUYER_SCALE_OPTIONS as readonly string[]
      ).includes(rawBuyerScale);

      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `tld_detail_${idx}`,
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
        entityType: isKnownEntity ? rawEntityType : 'Custom',
        entityTypeCustom:
          typeof item.entityTypeCustom === 'string'
            ? item.entityTypeCustom
            : !isKnownEntity && rawEntityType !== 'Unchecked'
            ? rawEntityType
            : '',
        buyerScale: isKnownScale ? rawBuyerScale : 'Custom',
        buyerScaleCustom:
          typeof item.buyerScaleCustom === 'string'
            ? item.buyerScaleCustom
            : !isKnownScale && rawBuyerScale !== 'Unchecked'
            ? rawBuyerScale
            : '',
        primaryUrl: typeof item.primaryUrl === 'string' ? item.primaryUrl : '',
        primaryUrlManuallyEdited: item.primaryUrlManuallyEdited === true,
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

function parseTwins(raw: unknown): HyphenatedTwinEntry[] {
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
          : `twin_${idx}`,
      twinString: typeof item.twinString === 'string' ? item.twinString : '',
      splitType:
        typeof item.splitType === 'string' ? item.splitType : 'Unchecked',
      splitNote: typeof item.splitNote === 'string' ? item.splitNote : '',
      registeredTlds: Array.isArray(item.registeredTlds)
        ? item.registeredTlds.filter((t): t is string => typeof t === 'string')
        : [],
      tldDetails: parseTldDetails(item.tldDetails),
    }));
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function hasVaultDetails(detail: CrossTldLeadEntry): boolean {
  const hasEmails = (detail.emailsList ?? []).some((v) => v.trim().length > 0);
  const hasPhones = (detail.phoneNumbersList ?? []).some(
    (v) => v.trim().length > 0
  );
  const hasSocials = (detail.socialsProfilesList ?? []).some(
    (v) => v.trim().length > 0
  );

  return Boolean(
    (detail.entityType && detail.entityType !== 'Unchecked') ||
      (detail.entityTypeCustom && detail.entityTypeCustom.trim()) ||
      (detail.buyerScale && detail.buyerScale !== 'Unchecked') ||
      (detail.buyerScaleCustom && detail.buyerScaleCustom.trim()) ||
      detail.primaryUrl.trim() ||
      hasEmails ||
      hasPhones ||
      hasSocials ||
      detail.intelNotes.trim()
  );
}

export function getModule6HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const fields = payload?.fields ?? {};
  const observedCount = fields.observedHyphenatedCount;
  const hasCount =
    typeof observedCount === 'number' && !Number.isNaN(observedCount);
  const twins = parseTwins(fields.hyphenatedTwins);

  return (
    <>
      {hasCount && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs font-semibold text-slate-200">
          <span>
            {observedCount === 0
              ? 'Observed: 0 (None)'
              : `Observed: ${observedCount}`}
          </span>
        </span>
      )}

      {twins.length > 0 && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-200">
          <span>
            {twins.length} {twins.length === 1 ? 'Twin' : 'Twins'}
          </span>
        </span>
      )}
    </>
  );
}

export const Module6HyphenatedTwins: React.FC<Module6HyphenatedTwinsProps> = ({
  domainName,
  payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const [expandedTldSections, setExpandedTldSections] = useState<
    Record<string, boolean>
  >({});
  const [expandedVaultIds, setExpandedVaultIds] = useState<
    Record<string, boolean>
  >({});

  const fallbackSld = useMemo(() => extractSld(domainName), [domainName]);
  const fields = payload?.fields ?? {};
  const observedCountStr =
    typeof fields.observedHyphenatedCount === 'number' &&
    !Number.isNaN(fields.observedHyphenatedCount)
      ? String(fields.observedHyphenatedCount)
      : '';
  const twins = parseTwins(fields.hyphenatedTwins);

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

  const handleObservedCountChange = (rawVal: string) => {
    if (disabled) return;
    if (rawVal === '') {
      updateFields({ observedHyphenatedCount: undefined });
      return;
    }
    const parsed = Number.parseInt(rawVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      updateFields({ observedHyphenatedCount: parsed });
    }
  };

  const handleAddTwin = () => {
    if (disabled) return;
    const newTwin: HyphenatedTwinEntry = {
      id: generateId('twin'),
      twinString: '',
      splitType: 'Unchecked',
      splitNote: '',
      registeredTlds: [],
      tldDetails: [],
    };
    updateFields({ hyphenatedTwins: [...twins, newTwin] });
  };

  const handleUpdateTwin = (
    twinId: string,
    patch: Partial<HyphenatedTwinEntry>
  ) => {
    if (disabled) return;
    const next = twins.map((t) => (t.id === twinId ? { ...t, ...patch } : t));
    updateFields({ hyphenatedTwins: next });
  };

  const handleRemoveTwin = (twinId: string) => {
    if (disabled) return;
    const next = twins.filter((t) => t.id !== twinId);
    updateFields({
      hyphenatedTwins: next.length > 0 ? next : undefined,
    });
  };

  const handleAddTldDetail = (twin: HyphenatedTwinEntry) => {
    if (disabled) return;
    const newDetail: CrossTldLeadEntry = {
      id: generateId('tdet'),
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
    handleUpdateTwin(twin.id, {
      tldDetails: [...twin.tldDetails, newDetail],
    });
    setExpandedTldSections((prev) => ({ ...prev, [twin.id]: true }));
  };

  const handleUpdateTldDetail = (
    twinId: string,
    detailId: string,
    patch: Partial<CrossTldLeadEntry>
  ) => {
    if (disabled) return;
    const targetTwin = twins.find((t) => t.id === twinId);
    if (!targetTwin) return;
    const nextDetails = targetTwin.tldDetails.map((d) =>
      d.id === detailId ? { ...d, ...patch } : d
    );
    handleUpdateTwin(twinId, { tldDetails: nextDetails });
  };

  const handleDetailExtensionChange = (
    twin: HyphenatedTwinEntry,
    detail: CrossTldLeadEntry,
    nextExtension: string
  ) => {
    if (disabled) return;
    const nextAutoUrl = buildTwinAutoPrimaryUrl(
      twin.twinString,
      fallbackSld,
      nextExtension
    );
    const prevAutoUrl = buildTwinAutoPrimaryUrl(
      twin.twinString,
      fallbackSld,
      detail.extension
    );
    const extensionChanged =
      normalizeExtensionForUrl(nextExtension) !==
      normalizeExtensionForUrl(detail.extension);

    let nextPrimaryUrl = detail.primaryUrl;
    let nextManualFlag = detail.primaryUrlManuallyEdited;

    if (!detail.primaryUrlManuallyEdited || detail.primaryUrl === prevAutoUrl) {
      nextPrimaryUrl = nextAutoUrl;
      nextManualFlag = false;
    } else if (extensionChanged && nextAutoUrl) {
      nextPrimaryUrl = nextAutoUrl;
      nextManualFlag = false;
    }

    handleUpdateTldDetail(twin.id, detail.id, {
      extension: nextExtension,
      primaryUrl: nextPrimaryUrl,
      primaryUrlManuallyEdited: nextManualFlag,
    });
  };

  const handleRemoveTldDetail = (
    twin: HyphenatedTwinEntry,
    detailId: string
  ) => {
    if (disabled) return;
    handleUpdateTwin(twin.id, {
      tldDetails: twin.tldDetails.filter((d) => d.id !== detailId),
    });
  };

  const handleRepeatableListChange = (
    twin: HyphenatedTwinEntry,
    detail: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    legacyKey: 'emails' | 'phoneNumbers' | 'socialsProfiles',
    index: number,
    value: string
  ) => {
    const current = detail[listKey] ?? [''];
    const nextList = current.map((item, i) => (i === index ? value : item));
    handleUpdateTldDetail(twin.id, detail.id, {
      [listKey]: nextList,
      [legacyKey]: nextList
        .map((v) => v.trim())
        .filter(Boolean)
        .join(', '),
    });
  };

  const handleAddRepeatableItem = (
    twin: HyphenatedTwinEntry,
    detail: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList'
  ) => {
    const current = detail[listKey] ?? [''];
    handleUpdateTldDetail(twin.id, detail.id, {
      [listKey]: [...current, ''],
    });
  };

  const handleRemoveRepeatableItem = (
    twin: HyphenatedTwinEntry,
    detail: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    legacyKey: 'emails' | 'phoneNumbers' | 'socialsProfiles',
    index: number
  ) => {
    const current = detail[listKey] ?? [''];
    const nextList =
      current.length <= 1 ? [''] : current.filter((_, i) => i !== index);
    handleUpdateTldDetail(twin.id, detail.id, {
      [listKey]: nextList,
      [legacyKey]: nextList
        .map((v) => v.trim())
        .filter(Boolean)
        .join(', '),
    });
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Observed Hyphenated Count */}
      <div className="max-w-sm">
        <div className="flex items-center gap-1.5 mb-1.5">
          <label
            htmlFor="m6-observed-count"
            className="text-xs font-semibold text-slate-200"
          >
            Observed Hyphenated Count
          </label>
          <InfoPopover
            title="Observed Hyphenated Count"
            definition={MACRO_DEFINITIONS.observedCount}
          />
        </div>
        <input
          id="m6-observed-count"
          type="number"
          min="0"
          step="1"
          disabled={disabled}
          value={observedCountStr}
          onChange={(e) => handleObservedCountChange(e.target.value)}
          placeholder="Blank = unchecked · 0 = none observed"
          className="w-full rounded-md border border-slate-700 bg-[#0B0F17] px-3 py-2 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
        />
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Hyphenated Twin Entries */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Hyphenated Twin Entries
            </span>
            <InfoPopover
              title="Hyphenated Twin Entries"
              definition="Record specific hyphenated equivalents of the domain string, their split pattern, and optional collapsed extension-level operational and lead telemetry."
            />
            {twins.length > 0 && (
              <span className="font-mono-tabular text-[11px] text-slate-400">
                · {twins.length} {twins.length === 1 ? 'twin' : 'twins'}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={handleAddTwin}
            className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200 hover:bg-blue-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>+ Add Hyphenated Twin</span>
          </button>
        </div>

        {twins.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-800 bg-[#0B0F17]/50 px-4 py-4 text-xs text-slate-400">
            No hyphenated twins logged yet. Click{' '}
            <span className="text-slate-200 font-medium">
              + Add Hyphenated Twin
            </span>{' '}
            to track hyphenated strings, split patterns, and extension-level
            details.
          </div>
        ) : (
          <div className="space-y-3">
            {twins.map((twin, twinIdx) => {
              const isTldSectionExpanded = Boolean(
                expandedTldSections[twin.id]
              );

              return (
                <div
                  key={twin.id}
                  className="rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3.5 space-y-3.5"
                >
                  {/* Twin Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                        Twin #{String(twinIdx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-100">
                        {twin.twinString.trim() || 'Untitled Hyphenated String'}
                      </span>
                      {twin.splitType !== 'Unchecked' && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-300">
                            {twin.splitType}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleRemoveTwin(twin.id)}
                      aria-label={`Remove hyphenated twin ${twinIdx + 1}`}
                      className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#111827] px-2 py-1 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Remove Twin</span>
                    </button>
                  </div>

                  {/* Twin String & Split Pattern */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor={`m6-twin-str-${twin.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Exact Hyphenated String
                      </label>
                      <input
                        id={`m6-twin-str-${twin.id}`}
                        type="text"
                        disabled={disabled}
                        value={twin.twinString}
                        onChange={(e) =>
                          handleUpdateTwin(twin.id, {
                            twinString: e.target.value,
                          })
                        }
                        placeholder="e.g., cloud-ledger or my-cloud-app"
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <label
                          htmlFor={`m6-split-type-${twin.id}`}
                          className="text-[11px] font-medium text-slate-400"
                        >
                          Split Pattern
                        </label>
                        <InfoPopover
                          title="Hyphen Split Pattern"
                          definition={MACRO_DEFINITIONS.splitType}
                        />
                      </div>
                      <select
                        id={`m6-split-type-${twin.id}`}
                        disabled={disabled}
                        value={twin.splitType}
                        onChange={(e) =>
                          handleUpdateTwin(twin.id, {
                            splitType: e.target.value,
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      >
                        {TWIN_SPLIT_TYPE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Compact Collapsible Extension-Level Entries inside the Twin */}
                  <div className="rounded-md border border-slate-800/90 bg-[#111827]/60">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTldSections((prev) => ({
                            ...prev,
                            [twin.id]: !prev[twin.id],
                          }))
                        }
                        aria-expanded={isTldSectionExpanded}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                      >
                        {isTldSectionExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          Extension-Level Details ({twin.tldDetails.length})
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleAddTldDetail(twin)}
                        className="inline-flex items-center gap-1 rounded border border-blue-500/40 bg-blue-500/10 px-2.5 py-1 text-[11px] font-medium text-blue-200 hover:bg-blue-500/20 transition-colors disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>+ Add TLD Detail</span>
                      </button>
                    </div>

                    {isTldSectionExpanded && (
                      <div className="border-t border-slate-800/80 p-3 space-y-3">
                        {twin.tldDetails.length === 0 ? (
                          <p className="text-[11px] text-slate-400">
                            No extension-level details added for this twin yet.
                            Click <span className="text-slate-200">+ Add TLD Detail</span>{' '}
                            to inspect a specific extension.
                          </p>
                        ) : (
                          twin.tldDetails.map((detail, detIdx) => {
                            const isVaultExpanded = Boolean(
                              expandedVaultIds[detail.id]
                            );
                            const vaultPopulated = hasVaultDetails(detail);
                            const isRedirect =
                              detail.operationalStatus ===
                              'Redirects to Another Domain';
                            const isForSale =
                              detail.operationalStatus === 'For Sale';
                            const isParked =
                              detail.operationalStatus === 'Parked';

                            const autoUrlPreview = buildTwinAutoPrimaryUrl(
                              twin.twinString,
                              fallbackSld,
                              detail.extension
                            );

                            const emailsList = detail.emailsList ?? [''];
                            const phoneNumbersList =
                              detail.phoneNumbersList ?? [''];
                            const socialsProfilesList =
                              detail.socialsProfilesList ?? [''];

                            return (
                              <div
                                key={detail.id}
                                className="rounded border border-slate-800 bg-[#0B0F17]/90 p-3 space-y-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 text-xs">
                                    <span className="font-mono-tabular text-[11px] text-slate-400">
                                      #{String(detIdx + 1).padStart(2, '0')}
                                    </span>
                                    <span className="font-mono-tabular font-semibold text-slate-100">
                                      {detail.extension.trim() ||
                                        'Extension Detail'}
                                    </span>
                                    {detail.operationalStatus !== 'Unchecked' && (
                                      <span className="text-slate-400">
                                        · {detail.operationalStatus}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedVaultIds((prev) => ({
                                          ...prev,
                                          [detail.id]: !prev[detail.id],
                                        }))
                                      }
                                      aria-expanded={isVaultExpanded}
                                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#111827] px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-600 transition-colors"
                                    >
                                      <span>
                                        Lead &amp; Intel Vault
                                        {vaultPopulated ? ' (Populated)' : ''}
                                      </span>
                                      {isVaultExpanded ? (
                                        <ChevronUp
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <ChevronDown
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </button>
                                    <InfoPopover
                                      title="Lead & Intel Vault"
                                      definition={MACRO_DEFINITIONS.leadVault}
                                      align="right"
                                    />
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() =>
                                        handleRemoveTldDetail(twin, detail.id)
                                      }
                                      aria-label={`Remove TLD detail ${detIdx + 1}`}
                                      className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#111827] px-2 py-1 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                                    >
                                      <Trash2
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                      <span>Remove</span>
                                    </button>
                                  </div>
                                </div>

                                {/* Primary TLD Detail Row */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                  <div>
                                    <label
                                      htmlFor={`m6-det-ext-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-400 mb-1"
                                    >
                                      Extension
                                    </label>
                                    <input
                                      id={`m6-det-ext-${detail.id}`}
                                      type="text"
                                      disabled={disabled}
                                      value={detail.extension}
                                      onChange={(e) =>
                                        handleDetailExtensionChange(
                                          twin,
                                          detail,
                                          e.target.value
                                        )
                                      }
                                      placeholder="e.g., .com, .io"
                                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    />
                                  </div>

                                  <div>
                                    <label
                                      htmlFor={`m6-det-status-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-400 mb-1"
                                    >
                                      Operational Status
                                    </label>
                                    <select
                                      id={`m6-det-status-${detail.id}`}
                                      disabled={disabled}
                                      value={detail.operationalStatus}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          twin.id,
                                          detail.id,
                                          { operationalStatus: e.target.value }
                                        )
                                      }
                                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    >
                                      {TWIN_OPERATIONAL_STATUS_OPTIONS.map(
                                        (opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        )
                                      )}
                                    </select>
                                  </div>

                                  <div>
                                    <label
                                      htmlFor={`m6-det-niche-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-400 mb-1"
                                    >
                                      Niche Relevance
                                    </label>
                                    <select
                                      id={`m6-det-niche-${detail.id}`}
                                      disabled={disabled}
                                      value={detail.nicheRelevance}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          twin.id,
                                          detail.id,
                                          { nicheRelevance: e.target.value }
                                        )
                                      }
                                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    >
                                      {TWIN_NICHE_RELEVANCE_OPTIONS.map(
                                        (opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        )
                                      )}
                                    </select>
                                  </div>

                                  <div>
                                    <div className="flex items-center gap-1.5 mb-1">
                                      <label
                                        htmlFor={`m6-det-recency-${detail.id}`}
                                        className="text-[11px] font-medium text-slate-400"
                                      >
                                        Activity Recency
                                      </label>
                                      <InfoPopover
                                        title="Judging Activity Recency"
                                        definition={
                                          MACRO_DEFINITIONS.activityRecency
                                        }
                                        align="right"
                                      />
                                    </div>
                                    <select
                                      id={`m6-det-recency-${detail.id}`}
                                      disabled={disabled}
                                      value={detail.activityRecency}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          twin.id,
                                          detail.id,
                                          { activityRecency: e.target.value }
                                        )
                                      }
                                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    >
                                      {TWIN_ACTIVITY_RECENCY_OPTIONS.map(
                                        (opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        )
                                      )}
                                    </select>
                                  </div>
                                </div>

                                {/* Conditional Status Fields: Redirect / For Sale / Parked */}
                                {isRedirect && (
                                  <div className="rounded border border-blue-500/30 bg-[#111827]/70 p-2.5">
                                    <label
                                      htmlFor={`m6-det-redirect-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-300 mb-1"
                                    >
                                      Redirect Target URL
                                    </label>
                                    <input
                                      id={`m6-det-redirect-${detail.id}`}
                                      type="text"
                                      disabled={disabled}
                                      value={detail.redirectTargetUrl}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          twin.id,
                                          detail.id,
                                          { redirectTargetUrl: e.target.value }
                                        )
                                      }
                                      placeholder="https://destinationbrand.com"
                                      className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    />
                                  </div>
                                )}

                                {isForSale && (
                                  <div className="rounded border border-slate-800 bg-[#111827]/70 p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                    <div className="sm:col-span-5">
                                      <label
                                        htmlFor={`m6-det-platform-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Listing Platform / Marketplace
                                      </label>
                                      <input
                                        id={`m6-det-platform-${detail.id}`}
                                        type="text"
                                        disabled={disabled}
                                        value={detail.listingPlatform ?? ''}
                                        onChange={(e) =>
                                          handleUpdateTldDetail(
                                            twin.id,
                                            detail.id,
                                            { listingPlatform: e.target.value }
                                          )
                                        }
                                        placeholder="e.g., Afternic, Sedo, Dan, Atom"
                                        className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                      />
                                    </div>
                                    <div className="sm:col-span-4">
                                      <label
                                        htmlFor={`m6-det-price-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Asking Price
                                      </label>
                                      <input
                                        id={`m6-det-price-${detail.id}`}
                                        type="number"
                                        min="0"
                                        step="any"
                                        disabled={disabled}
                                        value={
                                          detail.askingPrice !== undefined
                                            ? String(detail.askingPrice)
                                            : ''
                                        }
                                        onChange={(e) => {
                                          const raw = e.target.value;
                                          if (raw === '') {
                                            handleUpdateTldDetail(
                                              twin.id,
                                              detail.id,
                                              { askingPrice: undefined }
                                            );
                                            return;
                                          }
                                          const parsed = Number(raw);
                                          if (
                                            !Number.isNaN(parsed) &&
                                            parsed >= 0
                                          ) {
                                            handleUpdateTldDetail(
                                              twin.id,
                                              detail.id,
                                              { askingPrice: parsed }
                                            );
                                          }
                                        }}
                                        placeholder="e.g., 2500"
                                        className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                      />
                                    </div>
                                    <div className="sm:col-span-3">
                                      <label
                                        htmlFor={`m6-det-curr-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Currency
                                      </label>
                                      <input
                                        id={`m6-det-curr-${detail.id}`}
                                        type="text"
                                        disabled={disabled}
                                        value={detail.askingCurrency ?? ''}
                                        onChange={(e) =>
                                          handleUpdateTldDetail(
                                            twin.id,
                                            detail.id,
                                            {
                                              askingCurrency:
                                                e.target.value.slice(0, 12),
                                            }
                                          )
                                        }
                                        placeholder="USD, EUR, GBP..."
                                        maxLength={12}
                                        className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                      />
                                    </div>
                                  </div>
                                )}

                                {isParked && (
                                  <div className="rounded border border-slate-800 bg-[#111827]/70 p-2.5">
                                    <label
                                      htmlFor={`m6-det-park-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-300 mb-1"
                                    >
                                      Parking Platform
                                    </label>
                                    <input
                                      id={`m6-det-park-${detail.id}`}
                                      type="text"
                                      disabled={disabled}
                                      value={detail.parkingPlatform ?? ''}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          twin.id,
                                          detail.id,
                                          { parkingPlatform: e.target.value }
                                        )
                                      }
                                      placeholder="e.g., Bodis, Sedo Parking, ParkingCrew"
                                      className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    />
                                  </div>
                                )}

                                {/* Collapsible Lead & Intel Vault */}
                                {isVaultExpanded && (
                                  <div className="rounded border border-slate-800/90 bg-[#111827]/80 p-3 space-y-3">
                                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                      Lead &amp; Intel Vault
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                      <div className="space-y-1.5">
                                        <label
                                          htmlFor={`m6-det-entity-${detail.id}`}
                                          className="block text-[11px] font-medium text-slate-400"
                                        >
                                          Entity Type
                                        </label>
                                        <select
                                          id={`m6-det-entity-${detail.id}`}
                                          disabled={disabled}
                                          value={detail.entityType}
                                          onChange={(e) =>
                                            handleUpdateTldDetail(
                                              twin.id,
                                              detail.id,
                                              { entityType: e.target.value }
                                            )
                                          }
                                          className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                        >
                                          {TWIN_ENTITY_TYPE_OPTIONS.map(
                                            (opt) => (
                                              <option key={opt} value={opt}>
                                                {opt}
                                              </option>
                                            )
                                          )}
                                        </select>
                                        {detail.entityType === 'Custom' && (
                                          <input
                                            type="text"
                                            aria-label="Custom entity type"
                                            disabled={disabled}
                                            value={detail.entityTypeCustom ?? ''}
                                            onChange={(e) =>
                                              handleUpdateTldDetail(
                                                twin.id,
                                                detail.id,
                                                {
                                                  entityTypeCustom:
                                                    e.target.value,
                                                }
                                              )
                                            }
                                            placeholder="Custom entity type..."
                                            className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                                          />
                                        )}
                                      </div>

                                      <div className="space-y-1.5">
                                        <label
                                          htmlFor={`m6-det-scale-${detail.id}`}
                                          className="block text-[11px] font-medium text-slate-400"
                                        >
                                          Estimated Buyer Scale
                                        </label>
                                        <select
                                          id={`m6-det-scale-${detail.id}`}
                                          disabled={disabled}
                                          value={detail.buyerScale}
                                          onChange={(e) =>
                                            handleUpdateTldDetail(
                                              twin.id,
                                              detail.id,
                                              { buyerScale: e.target.value }
                                            )
                                          }
                                          className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                        >
                                          {TWIN_BUYER_SCALE_OPTIONS.map(
                                            (opt) => (
                                              <option key={opt} value={opt}>
                                                {opt}
                                              </option>
                                            )
                                          )}
                                        </select>
                                        {detail.buyerScale === 'Custom' && (
                                          <input
                                            type="text"
                                            aria-label="Custom buyer scale"
                                            disabled={disabled}
                                            value={detail.buyerScaleCustom ?? ''}
                                            onChange={(e) =>
                                              handleUpdateTldDetail(
                                                twin.id,
                                                detail.id,
                                                {
                                                  buyerScaleCustom:
                                                    e.target.value,
                                                }
                                              )
                                            }
                                            placeholder="Custom buyer scale..."
                                            className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                                          />
                                        )}
                                      </div>

                                      <div className="space-y-1.5">
                                        <div className="flex items-center justify-between gap-2">
                                          <label
                                            htmlFor={`m6-det-url-${detail.id}`}
                                            className="text-[11px] font-medium text-slate-400"
                                          >
                                            Primary URL
                                          </label>
                                          {detail.primaryUrlManuallyEdited &&
                                            autoUrlPreview &&
                                            detail.primaryUrl !==
                                              autoUrlPreview && (
                                              <button
                                                type="button"
                                                disabled={disabled}
                                                onClick={() =>
                                                  handleUpdateTldDetail(
                                                    twin.id,
                                                    detail.id,
                                                    {
                                                      primaryUrl: autoUrlPreview,
                                                      primaryUrlManuallyEdited:
                                                        false,
                                                    }
                                                  )
                                                }
                                                className="text-[10px] text-blue-400 hover:text-blue-300"
                                              >
                                                Reset to {autoUrlPreview}
                                              </button>
                                            )}
                                        </div>
                                        <input
                                          id={`m6-det-url-${detail.id}`}
                                          type="text"
                                          disabled={disabled}
                                          value={detail.primaryUrl}
                                          onChange={(e) =>
                                            handleUpdateTldDetail(
                                              twin.id,
                                              detail.id,
                                              {
                                                primaryUrl: e.target.value,
                                                primaryUrlManuallyEdited:
                                                  e.target.value !==
                                                  autoUrlPreview,
                                              }
                                            )
                                          }
                                          placeholder={
                                            autoUrlPreview ||
                                            'https://<twin><extension>'
                                          }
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
                                                twin,
                                                detail,
                                                'emailsList'
                                              )
                                            }
                                            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-slate-500"
                                          >
                                            <Plus className="h-2.5 w-2.5" />
                                            <span>Add</span>
                                          </button>
                                        </div>
                                        {emailsList.map((val, idx) => (
                                          <div
                                            key={idx}
                                            className="flex items-center gap-1"
                                          >
                                            <input
                                              type="text"
                                              disabled={disabled}
                                              value={val}
                                              onChange={(e) =>
                                                handleRepeatableListChange(
                                                  twin,
                                                  detail,
                                                  'emailsList',
                                                  'emails',
                                                  idx,
                                                  e.target.value
                                                )
                                              }
                                              placeholder="founders@..."
                                              className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                                            />
                                            {(emailsList.length > 1 ||
                                              val.trim()) && (
                                              <button
                                                type="button"
                                                disabled={disabled}
                                                onClick={() =>
                                                  handleRemoveRepeatableItem(
                                                    twin,
                                                    detail,
                                                    'emailsList',
                                                    'emails',
                                                    idx
                                                  )
                                                }
                                                className="rounded border border-slate-800 bg-[#0B0F17] p-1 text-slate-400 hover:text-rose-300"
                                              >
                                                <X className="h-3 w-3" />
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
                                                twin,
                                                detail,
                                                'phoneNumbersList'
                                              )
                                            }
                                            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-slate-500"
                                          >
                                            <Plus className="h-2.5 w-2.5" />
                                            <span>Add</span>
                                          </button>
                                        </div>
                                        {phoneNumbersList.map((val, idx) => (
                                          <div
                                            key={idx}
                                            className="flex items-center gap-1"
                                          >
                                            <input
                                              type="text"
                                              disabled={disabled}
                                              value={val}
                                              onChange={(e) =>
                                                handleRepeatableListChange(
                                                  twin,
                                                  detail,
                                                  'phoneNumbersList',
                                                  'phoneNumbers',
                                                  idx,
                                                  e.target.value
                                                )
                                              }
                                              placeholder="+1 ..."
                                              className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                                            />
                                            {(phoneNumbersList.length > 1 ||
                                              val.trim()) && (
                                              <button
                                                type="button"
                                                disabled={disabled}
                                                onClick={() =>
                                                  handleRemoveRepeatableItem(
                                                    twin,
                                                    detail,
                                                    'phoneNumbersList',
                                                    'phoneNumbers',
                                                    idx
                                                  )
                                                }
                                                className="rounded border border-slate-800 bg-[#0B0F17] p-1 text-slate-400 hover:text-rose-300"
                                              >
                                                <X className="h-3 w-3" />
                                              </button>
                                            )}
                                          </div>
                                        ))}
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
                                                twin,
                                                detail,
                                                'socialsProfilesList'
                                              )
                                            }
                                            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-slate-500"
                                          >
                                            <Plus className="h-2.5 w-2.5" />
                                            <span>Add</span>
                                          </button>
                                        </div>
                                        {socialsProfilesList.map((val, idx) => (
                                          <div
                                            key={idx}
                                            className="flex items-center gap-1"
                                          >
                                            <input
                                              type="text"
                                              disabled={disabled}
                                              value={val}
                                              onChange={(e) =>
                                                handleRepeatableListChange(
                                                  twin,
                                                  detail,
                                                  'socialsProfilesList',
                                                  'socialsProfiles',
                                                  idx,
                                                  e.target.value
                                                )
                                              }
                                              placeholder="LinkedIn, X, Linktree..."
                                              className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                                            />
                                            {(socialsProfilesList.length > 1 ||
                                              val.trim()) && (
                                              <button
                                                type="button"
                                                disabled={disabled}
                                                onClick={() =>
                                                  handleRemoveRepeatableItem(
                                                    twin,
                                                    detail,
                                                    'socialsProfilesList',
                                                    'socialsProfiles',
                                                    idx
                                                  )
                                                }
                                                className="rounded border border-slate-800 bg-[#0B0F17] p-1 text-slate-400 hover:text-rose-300"
                                              >
                                                <X className="h-3 w-3" />
                                              </button>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </div>

                                    <div>
                                      <label
                                        htmlFor={`m6-det-notes-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Intel Notes
                                      </label>
                                      <textarea
                                        id={`m6-det-notes-${detail.id}`}
                                        rows={2}
                                        disabled={disabled}
                                        value={detail.intelNotes}
                                        onChange={(e) =>
                                          handleUpdateTldDetail(
                                            twin.id,
                                            detail.id,
                                            { intelNotes: e.target.value }
                                          )
                                        }
                                        placeholder="Operator observations, product activity, or decision-maker notes..."
                                        className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none resize-y"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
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
