import React, { useMemo } from 'react';
import { Check } from 'lucide-react';
import { extractTldFromDomain } from '../data/tldDirectory';
import { ModulePayload } from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module2StructureProfileProps {
  domainName: string;
  payload?: ModulePayload;
  legacyModule3Payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const RADIO_CLARITY_OPTIONS = [
  'Unchecked',
  'Clear / Low Friction',
  'Minor Friction / B2B Tolerable',
  'High Spelling Risk / Friction',
] as const;

export type RadioClarityOption = (typeof RADIO_CLARITY_OPTIONS)[number];

interface CharacterMetrics {
  sld: string;
  tld: string;
  sldCharCount: number;
  fullCharCount: number;
  lettersOnly: boolean;
  hasHyphens: boolean;
  hyphenCount: number;
  hasDigits: boolean;
  digitCount: number;
  hasSpecialChars: boolean;
  isPunycode: boolean;
  hasDoubleLetters: boolean;
  doubleLetters: string[];
}

const COMPOSITION_FLAG_DEFINITIONS = {
  lettersOnly:
    'Factual indicator showing whether the second-level domain (SLD) consists solely of alphabetic characters (A–Z) with no hyphens, digits, or symbols.',
  hyphens:
    'Factual indicator showing whether one or more hyphen (-) characters appear in the SLD. Reported neutrally without automated penalty.',
  digits:
    'Factual indicator showing whether numeric digits (0–9) appear in the SLD. Reported neutrally without automated penalty.',
  specialChars:
    'Factual indicator showing whether non-ASCII, punycode (xn--), or non-alphanumeric characters outside standard letters, digits, and hyphens appear in the SLD.',
  doubleLetters:
    'Factual structural signal: detects adjacent identical consecutive letters (e.g., "ll", "dd", "ee", "ss") in the SLD. Reported neutrally as a descriptive fact with zero numeric scores, penalties, or automated buy/pass verdicts.',
  manualWordCount:
    'Explicit human-entered count of words in the SLD (never auto-guessed by code), since compound boundaries, acronyms, and coined strings require human judgment.',
} as const;

const RADIO_TEST_OVERVIEW_DEFINITION =
  'The Radio Test evaluates how accurately someone can spell a domain after hearing it spoken once aloud. B2C consumer brands typically require minimal spelling friction for broad word-of-mouth recall, whereas B2B or technical contexts often tolerate minor spelling clarification or acronyms.';

const RADIO_CLARITY_DEFINITIONS: Record<RadioClarityOption, string> = {
  Unchecked:
    'Auditory clarity and spoken spelling friction have not yet been evaluated for this domain.',
  'Clear / Low Friction':
    'Listeners hearing the domain spoken aloud once can spell it unambiguously without asking for clarification.',
  'Minor Friction / B2B Tolerable':
    'Contains mild phonetic or structural ambiguity (e.g., double letters or alternate spelling) that is generally manageable in B2B, technical, or written-link workflows.',
  'High Spelling Risk / Friction':
    'Significant homophone, pronunciation, or spelling ambiguity when spoken aloud, creating notable word-of-mouth risk for B2C or voice-first use.',
};

const STRUCTURAL_PATTERN_OPTIONS = [
  {
    id: 'single-word',
    label: 'Single Word',
    definition:
      'SLD represents one standalone word without modifiers or concatenation.',
  },
  {
    id: 'multi-word-compound',
    label: 'Multi-Word Compound',
    definition:
      'SLD joins two or more distinct words (e.g., modifier + noun or verb + noun).',
  },
  {
    id: 'acronym-initialism',
    label: 'Acronym / Initialism',
    definition:
      'SLD is a short letter combination representing initials or an abbreviation.',
  },
  {
    id: 'coined-abstract',
    label: 'Coined / Abstract',
    definition:
      'SLD is an invented brandable string or portmanteau rather than a standard dictionary term.',
  },
  {
    id: 'alphanumeric-pattern',
    label: 'Alphanumeric / Numeric',
    definition:
      'SLD intentionally combines letters and numbers or consists purely of numeric characters.',
  },
  {
    id: 'hyphenated-structure',
    label: 'Hyphenated Structure',
    definition:
      'SLD explicitly separates tokens using one or more hyphen delimiters.',
  },
] as const;

export function analyzeDomainStructure(domainName: string): CharacterMetrics {
  const trimmed = domainName.trim().toLowerCase();
  if (!trimmed) {
    return {
      sld: '',
      tld: '',
      sldCharCount: 0,
      fullCharCount: 0,
      lettersOnly: false,
      hasHyphens: false,
      hyphenCount: 0,
      hasDigits: false,
      digitCount: 0,
      hasSpecialChars: false,
      isPunycode: false,
      hasDoubleLetters: false,
      doubleLetters: [],
    };
  }

  const tld = extractTldFromDomain(trimmed);
  const sld =
    tld && trimmed.endsWith(tld)
      ? trimmed.slice(0, trimmed.length - tld.length)
      : trimmed;

  const hyphenMatches = sld.match(/-/g);
  const digitMatches = sld.match(/[0-9]/g);
  const specialMatches = sld.match(/[^a-z0-9-]/g);
  const isPunycode = sld.startsWith('xn--');

  const doubleLetters: string[] = [];
  for (let i = 0; i < sld.length - 1; i++) {
    const curr = sld[i];
    const next = sld[i + 1];
    if (/[a-z]/.test(curr) && curr === next) {
      const pair = `${curr}${next}`;
      if (!doubleLetters.includes(pair)) {
        doubleLetters.push(pair);
      }
    }
  }

  const hasHyphens = Boolean(hyphenMatches && hyphenMatches.length > 0);
  const hasDigits = Boolean(digitMatches && digitMatches.length > 0);
  const hasSpecialChars =
    Boolean(specialMatches && specialMatches.length > 0) || isPunycode;
  const lettersOnly = sld.length > 0 && /^[a-z]+$/.test(sld);

  return {
    sld,
    tld,
    sldCharCount: sld.length,
    fullCharCount: trimmed.length,
    lettersOnly,
    hasHyphens,
    hyphenCount: hyphenMatches?.length ?? 0,
    hasDigits,
    digitCount: digitMatches?.length ?? 0,
    hasSpecialChars,
    isPunycode,
    hasDoubleLetters: doubleLetters.length > 0,
    doubleLetters,
  };
}

function resolveRadioClarity(
  payload?: ModulePayload,
  legacyModule3Payload?: ModulePayload
): RadioClarityOption {
  const primaryVal = payload?.fields?.radioClarity;
  if (
    typeof primaryVal === 'string' &&
    (RADIO_CLARITY_OPTIONS as readonly string[]).includes(primaryVal)
  ) {
    return primaryVal as RadioClarityOption;
  }
  const legacyVal = legacyModule3Payload?.fields?.radioClarity;
  if (
    typeof legacyVal === 'string' &&
    (RADIO_CLARITY_OPTIONS as readonly string[]).includes(legacyVal)
  ) {
    return legacyVal as RadioClarityOption;
  }
  return 'Unchecked';
}

export function getModule2HeaderBadges(params: {
  domainName: string;
  payload?: ModulePayload;
  legacyModule3Payload?: ModulePayload;
}): React.ReactNode {
  const { domainName, payload, legacyModule3Payload } = params;
  const metrics = analyzeDomainStructure(domainName);
  const manualWordCount = payload?.fields?.manualWordCount;
  const hasWordCount =
    manualWordCount !== undefined &&
    manualWordCount !== null &&
    String(manualWordCount).trim() !== '';

  const radioClarity = resolveRadioClarity(payload, legacyModule3Payload);

  const compositionParts: string[] = [];
  if (metrics.lettersOnly) compositionParts.push('Letters Only');
  if (metrics.hasHyphens) compositionParts.push('Hyphens');
  if (metrics.hasDigits) compositionParts.push('Digits');
  if (metrics.hasSpecialChars) compositionParts.push('Special Chars');
  if (metrics.hasDoubleLetters) {
    compositionParts.push(`Double Letters (${metrics.doubleLetters.join(', ')})`);
  }

  return (
    <>
      <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs font-semibold text-slate-100">
        <span>SLD: {metrics.sldCharCount} chars</span>
      </span>

      <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
        <span>Full: {metrics.fullCharCount} chars</span>
      </span>

      {hasWordCount && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-200">
          <span>Words: {String(manualWordCount)}</span>
        </span>
      )}

      {compositionParts.length > 0 && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 text-xs text-slate-300">
          <span>{compositionParts.join(' · ')}</span>
        </span>
      )}

      {radioClarity !== 'Unchecked' && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 text-xs text-slate-300">
          <span>Radio: {radioClarity}</span>
          <InfoPopover
            title={`Radio Test: ${radioClarity}`}
            definition={RADIO_CLARITY_DEFINITIONS[radioClarity]}
            align="right"
          />
        </span>
      )}
    </>
  );
}

export const Module2StructureProfile: React.FC<
  Module2StructureProfileProps
> = ({
  domainName,
  payload,
  legacyModule3Payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const metrics = useMemo(
    () => analyzeDomainStructure(domainName),
    [domainName]
  );

  const fields = payload?.fields ?? {};
  const manualWordCount =
    fields.manualWordCount !== undefined && fields.manualWordCount !== null
      ? String(fields.manualWordCount)
      : '';
  const selectedOptions = payload?.selectedOptions ?? [];
  const notes = payload?.notes ?? '';

  const radioClarity = resolveRadioClarity(payload, legacyModule3Payload);
  const auditoryNote =
    typeof fields.auditoryNote === 'string'
      ? fields.auditoryNote
      : typeof legacyModule3Payload?.fields?.auditoryNote === 'string'
      ? legacyModule3Payload.fields.auditoryNote
      : '';

  const updateFields = (patch: Record<string, string>) => {
    if (disabled) return;
    const nextFields = { ...fields };
    for (const [k, v] of Object.entries(patch)) {
      if (v === '') {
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

  const handleWordCountChange = (rawVal: string) => {
    if (disabled) return;
    if (rawVal === '') {
      const nextFields = { ...fields };
      delete nextFields.manualWordCount;
      onUpdatePayload({
        ...payload,
        fields: nextFields,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    const parsed = Number.parseInt(rawVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onUpdatePayload({
        ...payload,
        fields: {
          ...fields,
          manualWordCount: parsed,
        },
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleToggleOption = (optionId: string) => {
    if (disabled) return;
    const exists = selectedOptions.includes(optionId);
    const nextSelected = exists
      ? selectedOptions.filter((id) => id !== optionId)
      : [...selectedOptions, optionId];

    onUpdatePayload({
      ...payload,
      selectedOptions: nextSelected,
      updatedAt: new Date().toISOString(),
    });
  };

  const compositionFlags = [
    {
      id: 'letters-only',
      label: 'Letters Only (A–Z)',
      active: metrics.lettersOnly,
      statusText: metrics.sld
        ? metrics.lettersOnly
          ? 'Yes — Purely Alphabetic'
          : 'No — Mixed Characters'
        : '—',
      definition: COMPOSITION_FLAG_DEFINITIONS.lettersOnly,
    },
    {
      id: 'hyphens',
      label: 'Hyphens (-)',
      active: metrics.hasHyphens,
      statusText: metrics.sld
        ? metrics.hasHyphens
          ? `Detected (${metrics.hyphenCount})`
          : 'None'
        : '—',
      definition: COMPOSITION_FLAG_DEFINITIONS.hyphens,
    },
    {
      id: 'digits',
      label: 'Digits (0–9)',
      active: metrics.hasDigits,
      statusText: metrics.sld
        ? metrics.hasDigits
          ? `Detected (${metrics.digitCount})`
          : 'None'
        : '—',
      definition: COMPOSITION_FLAG_DEFINITIONS.digits,
    },
    {
      id: 'special-chars',
      label: 'Special / Non-ASCII Chars',
      active: metrics.hasSpecialChars,
      statusText: metrics.sld
        ? metrics.hasSpecialChars
          ? metrics.isPunycode
            ? 'Detected (Punycode / IDN)'
            : 'Detected'
          : 'None'
        : '—',
      definition: COMPOSITION_FLAG_DEFINITIONS.specialChars,
    },
    {
      id: 'double-letters',
      label: 'Adjacent Double Letters',
      active: metrics.hasDoubleLetters,
      statusText: metrics.sld
        ? metrics.hasDoubleLetters
          ? `Detected (${metrics.doubleLetters.join(', ')})`
          : 'None'
        : '—',
      definition: COMPOSITION_FLAG_DEFINITIONS.doubleLetters,
    },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Section 1: Automatic Character Counts & Manual Word Count */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4 rounded-md border border-slate-800 bg-[#0B0F17]/80 px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-400">
            SLD Character Count (excl. dot &amp; TLD)
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-lg font-semibold text-slate-100">
              {metrics.sld ? metrics.sldCharCount : '—'}
            </span>
            {metrics.sld && (
              <span className="font-mono-tabular text-xs text-slate-400 truncate max-w-[160px]">
                {metrics.sld}
              </span>
            )}
          </div>
        </div>

        <div className="md:col-span-4 rounded-md border border-slate-800 bg-[#0B0F17]/80 px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-400">
            Full Domain Character Count
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-lg font-semibold text-slate-100">
              {metrics.sld ? metrics.fullCharCount : '—'}
            </span>
            {domainName && (
              <span className="font-mono-tabular text-xs text-slate-400 truncate max-w-[160px]">
                {domainName}
              </span>
            )}
          </div>
        </div>

        <div className="md:col-span-4">
          <div className="flex items-center gap-1.5 mb-1">
            <label
              htmlFor="m2-manual-word-count"
              className="text-[11px] font-medium text-slate-300"
            >
              Manual Word Count
            </label>
            <InfoPopover
              title="Manual Word Count"
              definition={COMPOSITION_FLAG_DEFINITIONS.manualWordCount}
              align="right"
            />
          </div>
          <input
            id="m2-manual-word-count"
            type="number"
            min="0"
            step="1"
            disabled={disabled}
            value={manualWordCount}
            onChange={(e) => handleWordCountChange(e.target.value)}
            placeholder="Enter exact word count..."
            className="w-full rounded-md border border-slate-700 bg-[#0B0F17] px-3 py-2 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
          />
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Structural Composition Flags (Neutral Factual Facts) */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-slate-200">
          Structural Composition Flags (Factual SLD Breakdown)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
          {compositionFlags.map((flag) => (
            <div
              key={flag.id}
              className="flex items-start justify-between gap-2 rounded-md border border-slate-800 bg-[#0B0F17]/70 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-slate-400">
                  {flag.label}
                </div>
                <div
                  className={`mt-1 font-mono-tabular text-xs font-medium ${
                    flag.active ? 'text-blue-300' : 'text-slate-300'
                  }`}
                >
                  {flag.statusText}
                </div>
              </div>
              <InfoPopover
                title={flag.label}
                definition={flag.definition}
                align="right"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 3: Radio Test & Auditory Clarity */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Radio Test &amp; Auditory Clarity
          </span>
          <InfoPopover
            title="Radio Test & Context Tolerance"
            definition={RADIO_TEST_OVERVIEW_DEFINITION}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {RADIO_CLARITY_OPTIONS.map((option) => {
            const isSelected = radioClarity === option;
            return (
              <div
                key={option}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-pressed={isSelected}
                aria-disabled={disabled}
                onClick={() => {
                  if (!disabled) updateFields({ radioClarity: option });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!disabled) updateFields({ radioClarity: option });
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
                  title={`Radio Test: ${option}`}
                  definition={RADIO_CLARITY_DEFINITIONS[option]}
                />
              </div>
            );
          })}
        </div>

        <div>
          <label
            htmlFor="m2-auditory-note"
            className="block text-[11px] font-medium text-slate-400 mb-1"
          >
            Auditory / Spelling Note (Optional)
          </label>
          <input
            id="m2-auditory-note"
            type="text"
            disabled={disabled}
            value={auditoryNote}
            onChange={(e) => updateFields({ auditoryNote: e.target.value })}
            placeholder={
              disabled
                ? 'Add or select a domain to log spoken spelling observations...'
                : 'e.g., Spoken ph/f ambiguity, double-s requires clarification, or crisp spoken syllables...'
            }
            className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
          />
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 4: Selectable Structural Profile Indicators */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-200">
          Structural Pattern Classification (Manual Selection)
        </div>
        <div className="flex flex-wrap gap-2">
          {STRUCTURAL_PATTERN_OPTIONS.map((opt) => {
            const isSelected = selectedOptions.includes(opt.id);
            return (
              <div
                key={opt.id}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-pressed={isSelected}
                aria-disabled={disabled}
                onClick={() => handleToggleOption(opt.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleToggleOption(opt.id);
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
                <span
                  className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm border ${
                    isSelected
                      ? 'border-blue-400 bg-blue-500 text-white'
                      : 'border-slate-600 bg-transparent'
                  }`}
                  aria-hidden="true"
                >
                  {isSelected && <Check className="h-2.5 w-2.5" />}
                </span>
                <span className="whitespace-nowrap">{opt.label}</span>
                <InfoPopover title={opt.label} definition={opt.definition} />
              </div>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 5: Notes */}
      <div>
        <label
          htmlFor="m2-notes"
          className="block text-xs font-semibold text-slate-200 mb-1.5"
        >
          Notes
        </label>
        <textarea
          id="m2-notes"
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
              ? 'Add or select a domain to record structural notes...'
              : 'Record word-boundary notes, acronym expansion, or character-pattern observations...'
          }
          className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed resize-y"
        />
      </div>
    </div>
  );
};
