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
  ReversedTwinEntry,
} from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module8ReversedTwinsProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const REVERSE_VARIANT_TYPE_OPTIONS = [
  'Unset',
  'Direct Reversed',
  'Reversed + Hyphen(s)',
  'Reversed + Affix / Plural / Char or Digit Shift',
] as const;

export const REVERSED_OPERATIONAL_STATUS_OPTIONS = [
  'Unchecked',
  'Live Website',
  'Redirects to Another Domain',
  'Coming Soon / Launching',
  'For Sale',
  'Parked',
  'Dead / Unresolved',
] as const;

export const REVERSED_NICHE_RELEVANCE_OPTIONS = [
  'Unchecked',
  'Direct Match',
  'Adjacent Niche',
  'Unrelated',
] as const;

export const REVERSED_ACTIVITY_RECENCY_OPTIONS = [
  'Unchecked',
  'Active Now',
  'Recently Paused',
  'Stale / Abandoned',
] as const;

export const REVERSED_ENTITY_TYPE_OPTIONS = [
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

export const REVERSED_BUYER_SCALE_OPTIONS = [
  'Unchecked',
  'Solo',
  'Hobby',
  'SME',
  'Local Business',
  'Funded Startup',
  'Enterprise',
  'Custom',
] as const;

const REVERSED_DEFINITIONS = {
  observedCount:
    'Optional flexible count of reversed word-order twins observed across registries or search results. Leave blank when unchecked, enter 0 when none observed, or enter a numeric count when observed. Never enforced against the twin cards logged below.',
  reverseVariantType:
    'Optional classification of the reversed string: direct reversal (e.g., ledgercloud), reversed with hyphen(s) (e.g., ledger-cloud), or reversed with added/omitted words, affixes, plural/singular shifts, or characters/digits.',
  activityRecency:
    'Judge recency by genuine operational activity across the live site, product updates, blog/changelog timestamps, or associated founder/social channels—never rely on surface appearance or copyright-year footers alone.',
  redirectTarget:
    'Record the destination URL and note whether this reversed twin redirects to the target domain itself (defensive/branded redirect) or to a separate third-party entity/domain.',
  leadVault:
    'Collapsible intelligence vault storing auto-populated Primary URL, buyer scale, entity type, repeatable direct contacts, social profiles, and intel notes.',
  buyerScale:
    'Observed organizational scale of the reversed twin operator recorded as separate unbundled choices (Solo, Hobby, SME, Local Business, Funded Startup, Enterprise), or select Custom for a manual profile.',
  entityType:
    'Specific operator or site classification recorded as separate choices, or select Custom to type a specialized entity type manually.',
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

function extractReversedSldPart(
  reversedSld: string,
  fallbackSld: string
): string {
  const clean = reversedSld.trim().toLowerCase();
  if (!clean) return fallbackSld;
  const possibleTld = extractTldFromDomain(clean);
  if (possibleTld && clean.endsWith(possibleTld) && clean.length > possibleTld.length) {
    return clean.slice(0, clean.length - possibleTld.length);
  }
  return clean;
}

function buildReversedAutoPrimaryUrl(
  reversedSld: string,
  fallbackSld: string,
  rawExt: string
): string {
  const sldPart = extractReversedSldPart(reversedSld, fallbackSld);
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
        REVERSED_ENTITY_TYPE_OPTIONS as readonly string[]
      ).includes(rawEntityType);

      const rawBuyerScale =
        typeof item.buyerScale === 'string' ? item.buyerScale : 'Unchecked';
      const isKnownScale = (
        REVERSED_BUYER_SCALE_OPTIONS as readonly string[]
      ).includes(rawBuyerScale);

      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `r_det_${idx}`,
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

function parseReversedTwins(raw: unknown): ReversedTwinEntry[] {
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
          : `rev_${idx}`,
      reversedSld:
        typeof item.reversedSld === 'string' ? item.reversedSld : '',
      reverseVariantType:
        typeof item.reverseVariantType === 'string'
          ? item.reverseVariantType
          : 'Unset',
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

export function getModule8HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const fields = payload?.fields ?? {};
  const observedCount = fields.observedReversedCount;
  const hasCount =
    typeof observedCount === 'number' && !Number.isNaN(observedCount);
  const twins = parseReversedTwins(fields.reversedTwins);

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
            {twins.length} {twins.length === 1 ? 'Reversed Twin' : 'Reversed Twins'}
          </span>
        </span>
      )}
    </>
  );
}

export const Module8ReversedTwins: React.FC<Module8ReversedTwinsProps> = ({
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
    typeof fields.observedReversedCount === 'number' &&
    !Number.isNaN(fields.observedReversedCount)
      ? String(fields.observedReversedCount)
      : '';
  const twins = parseReversedTwins(fields.reversedTwins);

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
      updateFields({ observedReversedCount: undefined });
      return;
    }
    const parsed = Number.parseInt(rawVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      updateFields({ observedReversedCount: parsed });
    }
  };

  const handleAddTwin = () => {
    if (disabled) return;
    const newTwin: ReversedTwinEntry = {
      id: generateId('rev'),
      reversedSld: '',
      reverseVariantType: 'Unset',
      tldDetails: [],
    };
    updateFields({ reversedTwins: [...twins, newTwin] });
  };

  const handleUpdateTwin = (
    twinId: string,
    patch: Partial<ReversedTwinEntry>
  ) => {
    if (disabled) return;
    const next = twins.map((t) => (t.id === twinId ? { ...t, ...patch } : t));
    updateFields({ reversedTwins: next });
  };

  const handleRemoveTwin = (twinId: string) => {
    if (disabled) return;
    const next = twins.filter((t) => t.id !== twinId);
    updateFields({
      reversedTwins: next.length > 0 ? next : undefined,
    });
  };

  const handleAddTldDetail = (twin: ReversedTwinEntry) => {
    if (disabled) return;
    const newDetail: CrossTldLeadEntry = {
      id: generateId('rdet'),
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
    twin: ReversedTwinEntry,
    detail: CrossTldLeadEntry,
    nextExtension: string
  ) => {
    if (disabled) return;
    const nextAutoUrl = buildReversedAutoPrimaryUrl(
      twin.reversedSld,
      fallbackSld,
      nextExtension
    );
    const prevAutoUrl = buildReversedAutoPrimaryUrl(
      twin.reversedSld,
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

  const handleRemoveTldDetail = (twin: ReversedTwinEntry, detailId: string) => {
    if (disabled) return;
    handleUpdateTwin(twin.id, {
      tldDetails: twin.tldDetails.filter((d) => d.id !== detailId),
    });
  };

  const handleRepeatableListChange = (
    twinId: string,
    detail: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    legacyKey: 'emails' | 'phoneNumbers' | 'socialsProfiles',
    index: number,
    value: string
  ) => {
    const current = detail[listKey] ?? [''];
    const nextList = current.map((item, i) => (i === index ? value : item));
    handleUpdateTldDetail(twinId, detail.id, {
      [listKey]: nextList,
      [legacyKey]: nextList
        .map((v) => v.trim())
        .filter(Boolean)
        .join(', '),
    });
  };

  const handleAddRepeatableItem = (
    twinId: string,
    detail: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList'
  ) => {
    const current = detail[listKey] ?? [''];
    handleUpdateTldDetail(twinId, detail.id, {
      [listKey]: [...current, ''],
    });
  };

  const handleRemoveRepeatableItem = (
    twinId: string,
    detail: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    legacyKey: 'emails' | 'phoneNumbers' | 'socialsProfiles',
    index: number
  ) => {
    const current = detail[listKey] ?? [''];
    const nextList =
      current.length <= 1 ? [''] : current.filter((_, i) => i !== index);
    handleUpdateTldDetail(twinId, detail.id, {
      [listKey]: nextList,
      [legacyKey]: nextList
        .map((v) => v.trim())
        .filter(Boolean)
        .join(', '),
    });
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Macro Reversed Footprint Summary */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Macro Reversed Footprint Summary
          </span>
          <InfoPopover
            title="Macro Reversed Footprint Summary"
            definition={REVERSED_DEFINITIONS.observedCount}
          />
        </div>

        <div className="max-w-xs">
          <div className="flex items-center gap-1.5 mb-1">
            <label
              htmlFor="m8-observed-count"
              className="text-[11px] font-medium text-slate-400"
            >
              Observed Reversed Count (Optional)
            </label>
            <InfoPopover
              title="Observed Reversed Count"
              definition={REVERSED_DEFINITIONS.observedCount}
            />
          </div>
          <input
            id="m8-observed-count"
            type="number"
            min="0"
            step="1"
            disabled={disabled}
            value={observedCountStr}
            onChange={(e) => handleObservedCountChange(e.target.value)}
            placeholder="Blank = Unchecked, 0 = None"
            className="w-full rounded-md border border-slate-700 bg-[#0B0F17] px-3 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
          />
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Reversed Twin Entries */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Reversed Twin Entries
            </span>
            <InfoPopover
              title="Reversed Twin Entries"
              definition="Log exact reversed word-order strings (direct reversal, hyphenated reversal, or reversed with affixes/plurals/character shifts) alongside collapsible extension-level operational and lead telemetry."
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
            <span>+ Add Reversed Twin</span>
          </button>
        </div>

        {twins.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-800 bg-[#0B0F17]/50 px-4 py-4 text-xs text-slate-400">
            No reversed word-order twins logged yet. Click{' '}
            <span className="text-slate-200 font-medium">
              + Add Reversed Twin
            </span>{' '}
            to record direct, hyphenated, or shifted reversed equivalents and
            their extension-level details.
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
                  {/* Reversed Twin Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                        Reversed #{String(twinIdx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-100">
                        {twin.reversedSld.trim() || 'Untitled Reversed SLD'}
                      </span>
                      {twin.reverseVariantType !== 'Unset' && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-300">
                            {twin.reverseVariantType}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleRemoveTwin(twin.id)}
                      aria-label={`Remove reversed twin ${twinIdx + 1}`}
                      className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#111827] px-2 py-1 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Remove Twin</span>
                    </button>
                  </div>

                  {/* Reversed SLD String & Reverse Variant Type */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor={`m8-rev-sld-${twin.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Reversed SLD String
                      </label>
                      <input
                        id={`m8-rev-sld-${twin.id}`}
                        type="text"
                        disabled={disabled}
                        value={twin.reversedSld}
                        onChange={(e) =>
                          handleUpdateTwin(twin.id, {
                            reversedSld: e.target.value,
                          })
                        }
                        placeholder="e.g., ledgercloud, ledger-cloud, ledgerclouds"
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <label
                          htmlFor={`m8-rev-type-${twin.id}`}
                          className="text-[11px] font-medium text-slate-400"
                        >
                          Reverse Variant Type (Optional)
                        </label>
                        <InfoPopover
                          title="Reverse Variant Type"
                          definition={REVERSED_DEFINITIONS.reverseVariantType}
                        />
                      </div>
                      <select
                        id={`m8-rev-type-${twin.id}`}
                        disabled={disabled}
                        value={twin.reverseVariantType}
                        onChange={(e) =>
                          handleUpdateTwin(twin.id, {
                            reverseVariantType: e.target.value,
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      >
                        {REVERSE_VARIANT_TYPE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt === 'Unset' ? 'Unset (Optional)' : opt}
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
                            No extension-level details added for this reversed
                            twin yet. Click{' '}
                            <span className="text-slate-200">+ Add TLD Detail</span>{' '}
                            to log an extension's status and lead details.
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

                            const autoUrlPreview = buildReversedAutoPrimaryUrl(
                              twin.reversedSld,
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
                                      definition={REVERSED_DEFINITIONS.leadVault}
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
                                      htmlFor={`m8-det-ext-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-400 mb-1"
                                    >
                                      Extension
                                    </label>
                                    <input
                                      id={`m8-det-ext-${detail.id}`}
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
                                      placeholder="e.g., .com, .ai, .io"
                                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    />
                                  </div>

                                  <div>
                                    <label
                                      htmlFor={`m8-det-status-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-400 mb-1"
                                    >
                                      Operational Status
                                    </label>
                                    <select
                                      id={`m8-det-status-${detail.id}`}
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
                                      {REVERSED_OPERATIONAL_STATUS_OPTIONS.map(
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
                                      htmlFor={`m8-det-niche-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-400 mb-1"
                                    >
                                      Niche Relevance
                                    </label>
                                    <select
                                      id={`m8-det-niche-${detail.id}`}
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
                                      {REVERSED_NICHE_RELEVANCE_OPTIONS.map(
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
                                        htmlFor={`m8-det-recency-${detail.id}`}
                                        className="text-[11px] font-medium text-slate-400"
                                      >
                                        Activity Recency
                                      </label>
                                      <InfoPopover
                                        title="Judging Activity Recency"
                                        definition={
                                          REVERSED_DEFINITIONS.activityRecency
                                        }
                                        align="right"
                                      />
                                    </div>
                                    <select
                                      id={`m8-det-recency-${detail.id}`}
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
                                      {REVERSED_ACTIVITY_RECENCY_OPTIONS.map(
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
                                    <div className="flex items-center gap-1.5 mb-1">
                                      <label
                                        htmlFor={`m8-det-redirect-${detail.id}`}
                                        className="text-[11px] font-medium text-slate-300"
                                      >
                                        Redirect Target URL
                                      </label>
                                      <InfoPopover
                                        title="Redirect Target Context"
                                        definition={
                                          REVERSED_DEFINITIONS.redirectTarget
                                        }
                                      />
                                    </div>
                                    <input
                                      id={`m8-det-redirect-${detail.id}`}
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
                                        htmlFor={`m8-det-platform-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Listing Platform / Marketplace
                                      </label>
                                      <input
                                        id={`m8-det-platform-${detail.id}`}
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
                                        htmlFor={`m8-det-price-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Asking Price
                                      </label>
                                      <input
                                        id={`m8-det-price-${detail.id}`}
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
                                        htmlFor={`m8-det-curr-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Currency
                                      </label>
                                      <input
                                        id={`m8-det-curr-${detail.id}`}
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
                                      htmlFor={`m8-det-park-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-300 mb-1"
                                    >
                                      Parking Platform
                                    </label>
                                    <input
                                      id={`m8-det-park-${detail.id}`}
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
                                        <div className="flex items-center gap-1.5">
                                          <label
                                            htmlFor={`m8-det-entity-${detail.id}`}
                                            className="text-[11px] font-medium text-slate-400"
                                          >
                                            Entity Type
                                          </label>
                                          <InfoPopover
                                            title="Entity Type"
                                            definition={
                                              REVERSED_DEFINITIONS.entityType
                                            }
                                          />
                                        </div>
                                        <select
                                          id={`m8-det-entity-${detail.id}`}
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
                                          {REVERSED_ENTITY_TYPE_OPTIONS.map(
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
                                        <div className="flex items-center gap-1.5">
                                          <label
                                            htmlFor={`m8-det-scale-${detail.id}`}
                                            className="text-[11px] font-medium text-slate-400"
                                          >
                                            Estimated Buyer Scale
                                          </label>
                                          <InfoPopover
                                            title="Estimated Buyer Scale"
                                            definition={
                                              REVERSED_DEFINITIONS.buyerScale
                                            }
                                          />
                                        </div>
                                        <select
                                          id={`m8-det-scale-${detail.id}`}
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
                                          {REVERSED_BUYER_SCALE_OPTIONS.map(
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
                                            htmlFor={`m8-det-url-${detail.id}`}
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
                                          id={`m8-det-url-${detail.id}`}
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
                                            'https://<reversed><extension>'
                                          }
                                          className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                        />
                                      </div>
                                    </div>

                                    {isRedirect && (
                                      <div className="rounded border border-blue-500/20 bg-[#0B0F17]/70 p-2.5">
                                        <div className="flex items-center gap-1.5 mb-1">
                                          <label
                                            htmlFor={`m8-vault-redirect-${detail.id}`}
                                            className="text-[11px] font-medium text-slate-300"
                                          >
                                            Redirect Target URL
                                          </label>
                                          <InfoPopover
                                            title="Redirect Target Context"
                                            definition={
                                              REVERSED_DEFINITIONS.redirectTarget
                                            }
                                          />
                                        </div>
                                        <input
                                          id={`m8-vault-redirect-${detail.id}`}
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
                                          className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                        />
                                      </div>
                                    )}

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
                                                twin.id,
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
                                                  twin.id,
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
                                                    twin.id,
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
                                                twin.id,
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
                                                  twin.id,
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
                                                    twin.id,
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
                                                twin.id,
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
                                                  twin.id,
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
                                                    twin.id,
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
                                        htmlFor={`m8-det-notes-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Intel Notes
                                      </label>
                                      <textarea
                                        id={`m8-det-notes-${detail.id}`}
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
