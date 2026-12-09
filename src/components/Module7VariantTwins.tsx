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
  VariantTwinEntry,
} from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module7VariantTwinsProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const MODIFICATION_PATTERN_OPTIONS = [
  'Unset',
  'Added Word / Affix',
  'Plural / Singular',
  'Added / Omitted Chars or Digits',
] as const;

export const VARIANT_OPERATIONAL_STATUS_OPTIONS = [
  'Unchecked',
  'Live Website',
  'Redirects to Another Domain',
  'Coming Soon / Launching',
  'For Sale',
  'Parked',
  'Dead / Unresolved',
] as const;

export const VARIANT_NICHE_RELEVANCE_OPTIONS = [
  'Unchecked',
  'Direct Match',
  'Adjacent Niche',
  'Unrelated',
] as const;

export const VARIANT_ACTIVITY_RECENCY_OPTIONS = [
  'Unchecked',
  'Active Now',
  'Recently Paused',
  'Stale / Abandoned',
] as const;

export const VARIANT_ENTITY_TYPE_OPTIONS = [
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

export const VARIANT_BUYER_SCALE_OPTIONS = [
  'Unchecked',
  'Solo',
  'Hobby',
  'SME',
  'Local Business',
  'Funded Startup',
  'Enterprise',
  'Custom',
] as const;

const VARIANT_DEFINITIONS = {
  observedCount:
    'Optional flexible count of affix, plural/singular, or character/digit variant twins observed across searches or registries. Leave blank when unchecked, enter 0 when none observed, or enter a count when observed. Never enforced against the detailed variant twin cards logged below.',
  modificationPattern:
    'Optional lightweight classification describing how the variant differs from the target SLD: an added prefix/suffix word (e.g., get-, my-, -app, -hq), plural vs. singular shift, or added/omitted letters or digits.',
  activityRecency:
    'Judge recency by genuine operational activity across the live site, product updates, blog/changelog timestamps, or associated founder/social channels—never rely on surface appearance or copyright-year footers alone.',
  redirectTarget:
    'Record the destination URL and note whether this variant redirects defensively/branded to the target domain itself or to a separate third-party entity/domain.',
  leadVault:
    'Collapsible intelligence drawer storing auto-populated Primary URL, buyer scale, entity profile, repeatable direct contacts, social profiles, and intel notes.',
  buyerScale:
    'Observed organizational scale of the variant operator recorded as separate unbundled choices, or select Custom to enter a manual buyer profile.',
  entityType:
    'Specific operator or site classification recorded as separate distinct choices, or select Custom to type a specialized entity type manually.',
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

function extractVariantSldPart(variantSld: string, fallbackSld: string): string {
  const clean = variantSld.trim().toLowerCase();
  if (!clean) return fallbackSld;
  const possibleTld = extractTldFromDomain(clean);
  if (possibleTld && clean.endsWith(possibleTld) && clean.length > possibleTld.length) {
    return clean.slice(0, clean.length - possibleTld.length);
  }
  return clean;
}

function buildVariantAutoPrimaryUrl(
  variantSld: string,
  fallbackSld: string,
  rawExt: string
): string {
  const sldPart = extractVariantSldPart(variantSld, fallbackSld);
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
        VARIANT_ENTITY_TYPE_OPTIONS as readonly string[]
      ).includes(rawEntityType);

      const rawBuyerScale =
        typeof item.buyerScale === 'string' ? item.buyerScale : 'Unchecked';
      const isKnownScale = (
        VARIANT_BUYER_SCALE_OPTIONS as readonly string[]
      ).includes(rawBuyerScale);

      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `v_det_${idx}`,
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

function parseVariantTwins(raw: unknown): VariantTwinEntry[] {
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
          : `variant_${idx}`,
      variantSld:
        typeof item.variantSld === 'string' ? item.variantSld : '',
      modificationPattern:
        typeof item.modificationPattern === 'string'
          ? item.modificationPattern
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

export function getModule7HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const fields = payload?.fields ?? {};
  const observedCount = fields.observedVariantCount;
  const hasCount =
    typeof observedCount === 'number' && !Number.isNaN(observedCount);
  const variants = parseVariantTwins(fields.variantTwins);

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

      {variants.length > 0 && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-200">
          <span>
            {variants.length} {variants.length === 1 ? 'Variant' : 'Variants'}
          </span>
        </span>
      )}
    </>
  );
}

export const Module7VariantTwins: React.FC<Module7VariantTwinsProps> = ({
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
    typeof fields.observedVariantCount === 'number' &&
    !Number.isNaN(fields.observedVariantCount)
      ? String(fields.observedVariantCount)
      : '';
  const variants = parseVariantTwins(fields.variantTwins);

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
      updateFields({ observedVariantCount: undefined });
      return;
    }
    const parsed = Number.parseInt(rawVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      updateFields({ observedVariantCount: parsed });
    }
  };

  const handleAddVariant = () => {
    if (disabled) return;
    const newVariant: VariantTwinEntry = {
      id: generateId('var'),
      variantSld: '',
      modificationPattern: 'Unset',
      tldDetails: [],
    };
    updateFields({ variantTwins: [...variants, newVariant] });
  };

  const handleUpdateVariant = (
    variantId: string,
    patch: Partial<VariantTwinEntry>
  ) => {
    if (disabled) return;
    const next = variants.map((v) =>
      v.id === variantId ? { ...v, ...patch } : v
    );
    updateFields({ variantTwins: next });
  };

  const handleRemoveVariant = (variantId: string) => {
    if (disabled) return;
    const next = variants.filter((v) => v.id !== variantId);
    updateFields({
      variantTwins: next.length > 0 ? next : undefined,
    });
  };

  const handleAddTldDetail = (variant: VariantTwinEntry) => {
    if (disabled) return;
    const newDetail: CrossTldLeadEntry = {
      id: generateId('vdet'),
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
    handleUpdateVariant(variant.id, {
      tldDetails: [...variant.tldDetails, newDetail],
    });
    setExpandedTldSections((prev) => ({ ...prev, [variant.id]: true }));
  };

  const handleUpdateTldDetail = (
    variantId: string,
    detailId: string,
    patch: Partial<CrossTldLeadEntry>
  ) => {
    if (disabled) return;
    const targetVariant = variants.find((v) => v.id === variantId);
    if (!targetVariant) return;
    const nextDetails = targetVariant.tldDetails.map((d) =>
      d.id === detailId ? { ...d, ...patch } : d
    );
    handleUpdateVariant(variantId, { tldDetails: nextDetails });
  };

  const handleDetailExtensionChange = (
    variant: VariantTwinEntry,
    detail: CrossTldLeadEntry,
    nextExtension: string
  ) => {
    if (disabled) return;
    const nextAutoUrl = buildVariantAutoPrimaryUrl(
      variant.variantSld,
      fallbackSld,
      nextExtension
    );
    const prevAutoUrl = buildVariantAutoPrimaryUrl(
      variant.variantSld,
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

    handleUpdateTldDetail(variant.id, detail.id, {
      extension: nextExtension,
      primaryUrl: nextPrimaryUrl,
      primaryUrlManuallyEdited: nextManualFlag,
    });
  };

  const handleRemoveTldDetail = (
    variant: VariantTwinEntry,
    detailId: string
  ) => {
    if (disabled) return;
    handleUpdateVariant(variant.id, {
      tldDetails: variant.tldDetails.filter((d) => d.id !== detailId),
    });
  };

  const handleRepeatableListChange = (
    variantId: string,
    detail: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    legacyKey: 'emails' | 'phoneNumbers' | 'socialsProfiles',
    index: number,
    value: string
  ) => {
    const current = detail[listKey] ?? [''];
    const nextList = current.map((item, i) => (i === index ? value : item));
    handleUpdateTldDetail(variantId, detail.id, {
      [listKey]: nextList,
      [legacyKey]: nextList
        .map((v) => v.trim())
        .filter(Boolean)
        .join(', '),
    });
  };

  const handleAddRepeatableItem = (
    variantId: string,
    detail: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList'
  ) => {
    const current = detail[listKey] ?? [''];
    handleUpdateTldDetail(variantId, detail.id, {
      [listKey]: [...current, ''],
    });
  };

  const handleRemoveRepeatableItem = (
    variantId: string,
    detail: CrossTldLeadEntry,
    listKey: 'emailsList' | 'phoneNumbersList' | 'socialsProfilesList',
    legacyKey: 'emails' | 'phoneNumbers' | 'socialsProfiles',
    index: number
  ) => {
    const current = detail[listKey] ?? [''];
    const nextList =
      current.length <= 1 ? [''] : current.filter((_, i) => i !== index);
    handleUpdateTldDetail(variantId, detail.id, {
      [listKey]: nextList,
      [legacyKey]: nextList
        .map((v) => v.trim())
        .filter(Boolean)
        .join(', '),
    });
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Macro Variant Footprint Summary */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Macro Variant Footprint Summary
          </span>
          <InfoPopover
            title="Macro Variant Footprint Summary"
            definition={VARIANT_DEFINITIONS.observedCount}
          />
        </div>

        <div className="max-w-xs">
          <div className="flex items-center gap-1.5 mb-1">
            <label
              htmlFor="m7-observed-count"
              className="text-[11px] font-medium text-slate-400"
            >
              Observed Variant Count (Optional)
            </label>
            <InfoPopover
              title="Observed Variant Count"
              definition={VARIANT_DEFINITIONS.observedCount}
            />
          </div>
          <input
            id="m7-observed-count"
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

      {/* Section 2: Variant Twin Entries */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Variant Twin Entries
            </span>
            <InfoPopover
              title="Variant Twin Entries"
              definition="Log exact affix, plural/singular, or character/digit variants alongside collapsible extension-level operational & lead telemetry."
            />
            {variants.length > 0 && (
              <span className="font-mono-tabular text-[11px] text-slate-400">
                · {variants.length}{' '}
                {variants.length === 1 ? 'variant' : 'variants'}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={handleAddVariant}
            className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200 hover:bg-blue-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>+ Add Variant Twin</span>
          </button>
        </div>

        {variants.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-800 bg-[#0B0F17]/50 px-4 py-4 text-xs text-slate-400">
            No variant twins logged yet. Click{' '}
            <span className="text-slate-200 font-medium">
              + Add Variant Twin
            </span>{' '}
            to record affix, plural/singular, or character/digit variations and
            their active extensions.
          </div>
        ) : (
          <div className="space-y-3">
            {variants.map((variant, varIdx) => {
              const isTldSectionExpanded = Boolean(
                expandedTldSections[variant.id]
              );

              return (
                <div
                  key={variant.id}
                  className="rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3.5 space-y-3.5"
                >
                  {/* Variant Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                        Variant #{String(varIdx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-100">
                        {variant.variantSld.trim() || 'Untitled Variant SLD'}
                      </span>
                      {variant.modificationPattern !== 'Unset' && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-300">
                            {variant.modificationPattern}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleRemoveVariant(variant.id)}
                      aria-label={`Remove variant twin ${varIdx + 1}`}
                      className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#111827] px-2 py-1 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Remove Variant</span>
                    </button>
                  </div>

                  {/* Variant SLD & Modification Pattern */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor={`m7-var-sld-${variant.id}`}
                        className="block text-[11px] font-medium text-slate-400 mb-1"
                      >
                        Variant SLD String
                      </label>
                      <input
                        id={`m7-var-sld-${variant.id}`}
                        type="text"
                        disabled={disabled}
                        value={variant.variantSld}
                        onChange={(e) =>
                          handleUpdateVariant(variant.id, {
                            variantSld: e.target.value,
                          })
                        }
                        placeholder="e.g., getcloudledger, cloudledgers, cloudledger2"
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <label
                          htmlFor={`m7-mod-pattern-${variant.id}`}
                          className="text-[11px] font-medium text-slate-400"
                        >
                          Modification Pattern (Optional)
                        </label>
                        <InfoPopover
                          title="Modification Pattern"
                          definition={VARIANT_DEFINITIONS.modificationPattern}
                        />
                      </div>
                      <select
                        id={`m7-mod-pattern-${variant.id}`}
                        disabled={disabled}
                        value={variant.modificationPattern}
                        onChange={(e) =>
                          handleUpdateVariant(variant.id, {
                            modificationPattern: e.target.value,
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      >
                        {MODIFICATION_PATTERN_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt === 'Unset' ? 'Unset (Optional)' : opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Compact Collapsible Extension-Level Entries inside the Variant */}
                  <div className="rounded-md border border-slate-800/90 bg-[#111827]/60">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTldSections((prev) => ({
                            ...prev,
                            [variant.id]: !prev[variant.id],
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
                          Extension-Level Details ({variant.tldDetails.length})
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleAddTldDetail(variant)}
                        className="inline-flex items-center gap-1 rounded border border-blue-500/40 bg-blue-500/10 px-2.5 py-1 text-[11px] font-medium text-blue-200 hover:bg-blue-500/20 transition-colors disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>+ Add TLD Detail</span>
                      </button>
                    </div>

                    {isTldSectionExpanded && (
                      <div className="border-t border-slate-800/80 p-3 space-y-3">
                        {variant.tldDetails.length === 0 ? (
                          <p className="text-[11px] text-slate-400">
                            No extension-level details added for this variant yet.
                            Click{' '}
                            <span className="text-slate-200">+ Add TLD Detail</span>{' '}
                            to log an extension's status and lead details.
                          </p>
                        ) : (
                          variant.tldDetails.map((detail, detIdx) => {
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

                            const autoUrlPreview = buildVariantAutoPrimaryUrl(
                              variant.variantSld,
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
                                      definition={VARIANT_DEFINITIONS.leadVault}
                                      align="right"
                                    />
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() =>
                                        handleRemoveTldDetail(
                                          variant,
                                          detail.id
                                        )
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
                                      htmlFor={`m7-det-ext-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-400 mb-1"
                                    >
                                      Extension
                                    </label>
                                    <input
                                      id={`m7-det-ext-${detail.id}`}
                                      type="text"
                                      disabled={disabled}
                                      value={detail.extension}
                                      onChange={(e) =>
                                        handleDetailExtensionChange(
                                          variant,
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
                                      htmlFor={`m7-det-status-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-400 mb-1"
                                    >
                                      Operational Status
                                    </label>
                                    <select
                                      id={`m7-det-status-${detail.id}`}
                                      disabled={disabled}
                                      value={detail.operationalStatus}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          variant.id,
                                          detail.id,
                                          { operationalStatus: e.target.value }
                                        )
                                      }
                                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    >
                                      {VARIANT_OPERATIONAL_STATUS_OPTIONS.map(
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
                                      htmlFor={`m7-det-niche-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-400 mb-1"
                                    >
                                      Niche Relevance
                                    </label>
                                    <select
                                      id={`m7-det-niche-${detail.id}`}
                                      disabled={disabled}
                                      value={detail.nicheRelevance}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          variant.id,
                                          detail.id,
                                          { nicheRelevance: e.target.value }
                                        )
                                      }
                                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    >
                                      {VARIANT_NICHE_RELEVANCE_OPTIONS.map(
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
                                        htmlFor={`m7-det-recency-${detail.id}`}
                                        className="text-[11px] font-medium text-slate-400"
                                      >
                                        Activity Recency
                                      </label>
                                      <InfoPopover
                                        title="Judging Activity Recency"
                                        definition={
                                          VARIANT_DEFINITIONS.activityRecency
                                        }
                                        align="right"
                                      />
                                    </div>
                                    <select
                                      id={`m7-det-recency-${detail.id}`}
                                      disabled={disabled}
                                      value={detail.activityRecency}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          variant.id,
                                          detail.id,
                                          { activityRecency: e.target.value }
                                        )
                                      }
                                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                    >
                                      {VARIANT_ACTIVITY_RECENCY_OPTIONS.map(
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
                                        htmlFor={`m7-det-redirect-${detail.id}`}
                                        className="text-[11px] font-medium text-slate-300"
                                      >
                                        Redirect Target URL
                                      </label>
                                      <InfoPopover
                                        title="Redirect Target Context"
                                        definition={
                                          VARIANT_DEFINITIONS.redirectTarget
                                        }
                                      />
                                    </div>
                                    <input
                                      id={`m7-det-redirect-${detail.id}`}
                                      type="text"
                                      disabled={disabled}
                                      value={detail.redirectTargetUrl}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          variant.id,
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
                                        htmlFor={`m7-det-platform-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Listing Platform / Marketplace
                                      </label>
                                      <input
                                        id={`m7-det-platform-${detail.id}`}
                                        type="text"
                                        disabled={disabled}
                                        value={detail.listingPlatform ?? ''}
                                        onChange={(e) =>
                                          handleUpdateTldDetail(
                                            variant.id,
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
                                        htmlFor={`m7-det-price-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Asking Price
                                      </label>
                                      <input
                                        id={`m7-det-price-${detail.id}`}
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
                                              variant.id,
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
                                              variant.id,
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
                                        htmlFor={`m7-det-curr-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Currency
                                      </label>
                                      <input
                                        id={`m7-det-curr-${detail.id}`}
                                        type="text"
                                        disabled={disabled}
                                        value={detail.askingCurrency ?? ''}
                                        onChange={(e) =>
                                          handleUpdateTldDetail(
                                            variant.id,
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
                                      htmlFor={`m7-det-park-${detail.id}`}
                                      className="block text-[11px] font-medium text-slate-300 mb-1"
                                    >
                                      Parking Platform
                                    </label>
                                    <input
                                      id={`m7-det-park-${detail.id}`}
                                      type="text"
                                      disabled={disabled}
                                      value={detail.parkingPlatform ?? ''}
                                      onChange={(e) =>
                                        handleUpdateTldDetail(
                                          variant.id,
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
                                            htmlFor={`m7-det-entity-${detail.id}`}
                                            className="text-[11px] font-medium text-slate-400"
                                          >
                                            Entity Type
                                          </label>
                                          <InfoPopover
                                            title="Entity Type"
                                            definition={
                                              VARIANT_DEFINITIONS.entityType
                                            }
                                          />
                                        </div>
                                        <select
                                          id={`m7-det-entity-${detail.id}`}
                                          disabled={disabled}
                                          value={detail.entityType}
                                          onChange={(e) =>
                                            handleUpdateTldDetail(
                                              variant.id,
                                              detail.id,
                                              { entityType: e.target.value }
                                            )
                                          }
                                          className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                        >
                                          {VARIANT_ENTITY_TYPE_OPTIONS.map(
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
                                                variant.id,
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
                                            htmlFor={`m7-det-scale-${detail.id}`}
                                            className="text-[11px] font-medium text-slate-400"
                                          >
                                            Estimated Buyer Scale
                                          </label>
                                          <InfoPopover
                                            title="Estimated Buyer Scale"
                                            definition={
                                              VARIANT_DEFINITIONS.buyerScale
                                            }
                                          />
                                        </div>
                                        <select
                                          id={`m7-det-scale-${detail.id}`}
                                          disabled={disabled}
                                          value={detail.buyerScale}
                                          onChange={(e) =>
                                            handleUpdateTldDetail(
                                              variant.id,
                                              detail.id,
                                              { buyerScale: e.target.value }
                                            )
                                          }
                                          className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                        >
                                          {VARIANT_BUYER_SCALE_OPTIONS.map(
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
                                                variant.id,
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
                                            htmlFor={`m7-det-url-${detail.id}`}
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
                                                    variant.id,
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
                                          id={`m7-det-url-${detail.id}`}
                                          type="text"
                                          disabled={disabled}
                                          value={detail.primaryUrl}
                                          onChange={(e) =>
                                            handleUpdateTldDetail(
                                              variant.id,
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
                                            'https://<variant><extension>'
                                          }
                                          className="w-full rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                        />
                                      </div>
                                    </div>

                                    {isRedirect && (
                                      <div className="rounded border border-blue-500/20 bg-[#0B0F17]/70 p-2.5">
                                        <div className="flex items-center gap-1.5 mb-1">
                                          <label
                                            htmlFor={`m7-vault-redirect-${detail.id}`}
                                            className="text-[11px] font-medium text-slate-300"
                                          >
                                            Redirect Target URL
                                          </label>
                                          <InfoPopover
                                            title="Redirect Target Context"
                                            definition={
                                              VARIANT_DEFINITIONS.redirectTarget
                                            }
                                          />
                                        </div>
                                        <input
                                          id={`m7-vault-redirect-${detail.id}`}
                                          type="text"
                                          disabled={disabled}
                                          value={detail.redirectTargetUrl}
                                          onChange={(e) =>
                                            handleUpdateTldDetail(
                                              variant.id,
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
                                                variant.id,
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
                                                  variant.id,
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
                                                    variant.id,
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
                                                variant.id,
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
                                                  variant.id,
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
                                                    variant.id,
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
                                                variant.id,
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
                                                  variant.id,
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
                                                    variant.id,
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
                                        htmlFor={`m7-det-notes-${detail.id}`}
                                        className="block text-[11px] font-medium text-slate-400 mb-1"
                                      >
                                        Intel Notes
                                      </label>
                                      <textarea
                                        id={`m7-det-notes-${detail.id}`}
                                        rows={2}
                                        disabled={disabled}
                                        value={detail.intelNotes}
                                        onChange={(e) =>
                                          handleUpdateTldDetail(
                                            variant.id,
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
