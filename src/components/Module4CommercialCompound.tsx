import React, { useMemo } from 'react';
import { extractTldFromDomain } from '../data/tldDirectory';
import { ModulePayload } from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module4CommercialCompoundProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const COMMERCIAL_USAGE_OPTIONS = [
  'Unchecked',
  'Active Commercial Phrase',
  'Clear Commercial Concept',
  'Niche / Scattered Usage',
  'Fragmented / Low Commercial Traction',
] as const;

export type CommercialUsageOption = (typeof COMMERCIAL_USAGE_OPTIONS)[number];

const WHOLE_UNIT_RULE_DEFINITION =
  'Whole-Unit Evaluation Rule: Evaluate the entire domain SLD strictly as one unified compound or phrase—never score or extrapolate from standalone words in isolation. Distinguish between general language familiarity (words that merely sound grammatical together) and real commercial usage (businesses, products, services, or buyers actively using that exact compound in commerce).';

const COMMERCIAL_USAGE_DEFINITIONS: Record<CommercialUsageOption, string> = {
  Unchecked:
    'Whole-unit commercial compound usage has not yet been manually evaluated for this domain.',
  'Active Commercial Phrase':
    'The exact unified compound is actively used across live businesses, commercial products, SaaS categories, or industry buyer terminology.',
  'Clear Commercial Concept':
    'The unified compound expresses an immediately recognizable commercial product, service, or B2B/B2C category even if exact-match brand adoption is still emerging.',
  'Niche / Scattered Usage':
    'Observed commercial usage of the whole compound is limited to specialized micro-niches, localized operators, or sporadic industry references.',
  'Fragmented / Low Commercial Traction':
    'Even if individual component words are familiar in everyday language, the unified compound shows minimal or fragmented real-world commercial adoption.',
};

function extractSld(domainName: string): string {
  const clean = domainName.trim().toLowerCase();
  if (!clean) return '';
  const tld = extractTldFromDomain(clean);
  return tld && clean.endsWith(tld)
    ? clean.slice(0, clean.length - tld.length)
    : clean;
}

function resolveCommercialUsage(payload?: ModulePayload): CommercialUsageOption {
  const raw = payload?.fields?.commercialUsage;
  if (
    typeof raw === 'string' &&
    (COMMERCIAL_USAGE_OPTIONS as readonly string[]).includes(raw)
  ) {
    return raw as CommercialUsageOption;
  }
  return 'Unchecked';
}

export function getModule4HeaderBadges(params: {
  domainName: string;
  payload?: ModulePayload;
}): React.ReactNode {
  const { domainName, payload } = params;
  const sld = extractSld(domainName);
  const commercialUsage = resolveCommercialUsage(payload);

  return (
    <>
      {sld && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
          <span>Unit: {sld}</span>
        </span>
      )}

      {commercialUsage !== 'Unchecked' && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 text-xs font-medium text-blue-200">
          <span>{commercialUsage}</span>
          <InfoPopover
            title={`Whole-Unit Usage: ${commercialUsage}`}
            definition={COMMERCIAL_USAGE_DEFINITIONS[commercialUsage]}
            align="right"
          />
        </span>
      )}
    </>
  );
}

export const Module4CommercialCompound: React.FC<
  Module4CommercialCompoundProps
> = ({ domainName, payload, disabled = false, onUpdatePayload }) => {
  const sld = useMemo(() => extractSld(domainName), [domainName]);
  const fields = payload?.fields ?? {};

  const commercialUsage = resolveCommercialUsage(payload);
  const observationNote =
    typeof fields.observationNote === 'string' ? fields.observationNote : '';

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

  return (
    <div className="space-y-5">
      {/* Section 1: Whole-Unit Commercial Usage Selector */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Whole-Unit Commercial Usage Classification
            </span>
            <InfoPopover
              title="Whole-Unit Evaluation Rule"
              definition={WHOLE_UNIT_RULE_DEFINITION}
            />
          </div>

          {sld && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Unified Compound:</span>
              <span className="rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-slate-100 font-medium">
                {sld}
              </span>
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Classify the domain strictly as a single unified compound/phrase rather
          than evaluating component words separately, distinguishing real
          commercial adoption from general language familiarity.
        </p>

        <div className="flex flex-wrap gap-2">
          {COMMERCIAL_USAGE_OPTIONS.map((option) => {
            const isSelected = commercialUsage === option;
            return (
              <div
                key={option}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-pressed={isSelected}
                aria-disabled={disabled}
                onClick={() => {
                  if (!disabled) updateFields({ commercialUsage: option });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!disabled) updateFields({ commercialUsage: option });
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
                  definition={COMMERCIAL_USAGE_DEFINITIONS[option]}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Observation Note */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <label
            htmlFor="m4-observation-note"
            className="text-xs font-semibold text-slate-200"
          >
            Observation Note (Optional)
          </label>
          <InfoPopover
            title="Commercial Observation Note"
            definition="Record factual context on where the unified compound was observed in commercial use (e.g., active SaaS listings, industry directories, paid search ads, or company names) or why commercial traction appears low."
          />
        </div>
        <input
          id="m4-observation-note"
          type="text"
          disabled={disabled}
          value={observationNote}
          onChange={(e) => updateFields({ observationNote: e.target.value })}
          placeholder={
            disabled
              ? 'Add or select a domain to record commercial compound observations...'
              : 'e.g., Observed in active B2B accounting platforms and paid search listings, or familiar words with little unified commercial use...'
          }
          className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
        />
      </div>
    </div>
  );
};
