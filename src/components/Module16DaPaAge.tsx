import React from 'react';
import { ModuleFieldValue, ModulePayload } from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module16DaPaAgeProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

const DAPA_AGE_DEFINITIONS = {
  moduleOverview:
    'Manual Authority & Age Telemetry: DA (Domain Authority), PA (Page Authority), Spam Score (%), and Domain Age (Years, Months, Days, or N/A / Hidden) are manual third-party and WHOIS reference readings (such as Moz / dapachecker.org / WHOIS checks). They are logged strictly as factual reference telemetry and never act as an automated score or buy/pass verdict.',
  da: 'Domain Authority (0–100) from Moz or compatible third-party checker. Leave blank when unchecked; enter 0 explicitly when a checked lookup returns 0.',
  pa: 'Page Authority (0–100) for the root page from Moz or compatible third-party checker. Leave blank when unchecked; enter 0 explicitly when a checked lookup returns 0.',
  spamScore:
    'Moz Spam Score percentage (0–100%). Leave blank when unchecked; enter 0 explicitly when a checked lookup returns 0%.',
  domainAge:
    'Structured WHOIS/registry domain age mirroring outputs like "1 Years, 2 Months, 6 Days". Fill any subset of Years, Months, and Days directly without decimal conversion, or toggle "N/A / Hidden" when WHOIS age is hidden or unavailable.',
  note: 'Optional context for backlink profile notes, Spam Score triggers, checker source, or original pre-drop registration year.',
} as const;

function parseOptionalBoundedNumber(
  raw: unknown,
  min: number,
  max: number
): number | undefined {
  if (typeof raw !== 'number' || Number.isNaN(raw)) return undefined;
  if (raw < min || raw > max) return undefined;
  return raw;
}

function parseOptionalNonNegativeNumber(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || Number.isNaN(raw) || raw < 0) return undefined;
  return raw;
}

function formatAgeSummaryBadge(
  years: number | undefined,
  months: number | undefined,
  days: number | undefined
): string | null {
  const parts: string[] = [];
  if (years !== undefined) parts.push(`${years}y`);
  if (months !== undefined) parts.push(`${months}m`);
  if (days !== undefined) parts.push(`${days}d`);
  return parts.length > 0 ? parts.join(' ') : null;
}

export function getModule16HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const fields = payload?.fields ?? {};

  const da = parseOptionalBoundedNumber(fields.daScore, 0, 100);
  const pa = parseOptionalBoundedNumber(fields.paScore, 0, 100);
  const spamScore = parseOptionalBoundedNumber(fields.spamScore, 0, 100);
  const ageNa = fields.domainAgeStatus === 'N/A / Hidden';
  const ageYears = parseOptionalNonNegativeNumber(fields.domainAgeYears);
  const ageMonths = parseOptionalNonNegativeNumber(fields.domainAgeMonths);
  const ageDays = parseOptionalNonNegativeNumber(fields.domainAgeDays);
  const ageBadge = ageNa
    ? null
    : formatAgeSummaryBadge(ageYears, ageMonths, ageDays);

  if (
    da === undefined &&
    pa === undefined &&
    spamScore === undefined &&
    !ageNa &&
    !ageBadge
  ) {
    return null;
  }

  return (
    <>
      {da !== undefined && (
        <span className="inline-flex items-center rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs font-medium text-blue-200">
          DA: {da}
        </span>
      )}
      {pa !== undefined && (
        <span className="inline-flex items-center rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs font-medium text-blue-200">
          PA: {pa}
        </span>
      )}
      {spamScore !== undefined && (
        <span className="inline-flex items-center rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs font-medium text-slate-200">
          Spam: {spamScore}%
        </span>
      )}
      {ageNa ? (
        <span className="inline-flex items-center rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
          Age: N/A / Hidden
        </span>
      ) : (
        ageBadge && (
          <span className="inline-flex items-center rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-200">
            Age: {ageBadge}
          </span>
        )
      )}
    </>
  );
}

export const Module16DaPaAge: React.FC<Module16DaPaAgeProps> = ({
  domainName,
  payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const fields = payload?.fields ?? {};
  const daScore = parseOptionalBoundedNumber(fields.daScore, 0, 100);
  const paScore = parseOptionalBoundedNumber(fields.paScore, 0, 100);
  const spamScore = parseOptionalBoundedNumber(fields.spamScore, 0, 100);
  const isAgeNa = fields.domainAgeStatus === 'N/A / Hidden';
  const domainAgeYears = parseOptionalNonNegativeNumber(fields.domainAgeYears);
  const domainAgeMonths = parseOptionalNonNegativeNumber(fields.domainAgeMonths);
  const domainAgeDays = parseOptionalNonNegativeNumber(fields.domainAgeDays);
  const hasAnyAgePart =
    domainAgeYears !== undefined ||
    domainAgeMonths !== undefined ||
    domainAgeDays !== undefined;
  const note = typeof fields.daPaAgeNote === 'string' ? fields.daPaAgeNote : '';

  const updateFields = (patch: Record<string, ModuleFieldValue | undefined>) => {
    if (disabled) return;
    const nextFields: Record<string, ModuleFieldValue> = { ...fields };
    delete nextFields.ageContinuity;
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === '') {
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

  const handleBoundedMetricChange = (
    fieldKey: 'daScore' | 'paScore' | 'spamScore',
    rawVal: string
  ) => {
    if (disabled) return;
    if (rawVal.trim() === '') {
      updateFields({ [fieldKey]: undefined });
      return;
    }
    const parsed = Number.parseInt(rawVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 100) {
      updateFields({ [fieldKey]: parsed });
    }
  };

  const handleAgePartChange = (
    fieldKey: 'domainAgeYears' | 'domainAgeMonths' | 'domainAgeDays',
    rawVal: string
  ) => {
    if (disabled) return;
    if (rawVal.trim() === '') {
      updateFields({
        [fieldKey]: undefined,
        domainAgeStatus: undefined,
      });
      return;
    }
    const parsed = Number.parseInt(rawVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      updateFields({
        [fieldKey]: parsed,
        domainAgeStatus: undefined,
      });
    }
  };

  const handleToggleAgeNa = () => {
    if (disabled) return;
    if (isAgeNa) {
      updateFields({ domainAgeStatus: undefined });
    } else {
      updateFields({
        domainAgeStatus: 'N/A / Hidden',
        domainAgeYears: undefined,
        domainAgeMonths: undefined,
        domainAgeDays: undefined,
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Unified Manual Inspection Row (4 Direct Fields) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Manual Authority, Spam Score &amp; Domain Age Readings
          </span>
          <InfoPopover
            title="DA/PA, Spam Score & Domain Age Telemetry"
            definition={DAPA_AGE_DEFINITIONS.moduleOverview}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-stretch">
          {/* 1. DA (0-100) */}
          <div className="lg:col-span-2 rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 min-w-0">
                <label
                  htmlFor="m16-da"
                  className="text-xs font-semibold text-slate-200 whitespace-nowrap"
                >
                  DA <span className="font-normal text-slate-400">(0–100)</span>
                </label>
                <InfoPopover
                  title="Domain Authority (DA)"
                  definition={DAPA_AGE_DEFINITIONS.da}
                />
              </div>
              <span
                className={`font-mono-tabular text-[10px] whitespace-nowrap ${
                  daScore === undefined
                    ? 'text-slate-500'
                    : daScore === 0
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {daScore === undefined
                  ? 'Unchecked'
                  : daScore === 0
                  ? '0 (Zero)'
                  : 'Checked'}
              </span>
            </div>
            <input
              id="m16-da"
              type="number"
              min={0}
              max={100}
              step={1}
              disabled={disabled}
              value={daScore !== undefined ? String(daScore) : ''}
              onChange={(e) =>
                handleBoundedMetricChange('daScore', e.target.value)
              }
              placeholder="0–100"
              className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
            />
          </div>

          {/* 2. PA (0-100) */}
          <div className="lg:col-span-2 rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 min-w-0">
                <label
                  htmlFor="m16-pa"
                  className="text-xs font-semibold text-slate-200 whitespace-nowrap"
                >
                  PA <span className="font-normal text-slate-400">(0–100)</span>
                </label>
                <InfoPopover
                  title="Page Authority (PA)"
                  definition={DAPA_AGE_DEFINITIONS.pa}
                />
              </div>
              <span
                className={`font-mono-tabular text-[10px] whitespace-nowrap ${
                  paScore === undefined
                    ? 'text-slate-500'
                    : paScore === 0
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {paScore === undefined
                  ? 'Unchecked'
                  : paScore === 0
                  ? '0 (Zero)'
                  : 'Checked'}
              </span>
            </div>
            <input
              id="m16-pa"
              type="number"
              min={0}
              max={100}
              step={1}
              disabled={disabled}
              value={paScore !== undefined ? String(paScore) : ''}
              onChange={(e) =>
                handleBoundedMetricChange('paScore', e.target.value)
              }
              placeholder="0–100"
              className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
            />
          </div>

          {/* 3. Spam Score (%) (0-100) */}
          <div className="lg:col-span-3 rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <label
                  htmlFor="m16-spam-score"
                  className="text-xs font-semibold text-slate-200 whitespace-nowrap"
                >
                  Spam Score (%)
                </label>
                <InfoPopover
                  title="Spam Score (%)"
                  definition={DAPA_AGE_DEFINITIONS.spamScore}
                />
              </div>
              <span
                className={`font-mono-tabular text-[10px] whitespace-nowrap ${
                  spamScore === undefined
                    ? 'text-slate-500'
                    : spamScore === 0
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {spamScore === undefined
                  ? 'Unchecked'
                  : spamScore === 0
                  ? '0% (Zero)'
                  : 'Checked'}
              </span>
            </div>
            <div className="relative">
              <input
                id="m16-spam-score"
                type="number"
                min={0}
                max={100}
                step={1}
                disabled={disabled}
                value={spamScore !== undefined ? String(spamScore) : ''}
                onChange={(e) =>
                  handleBoundedMetricChange('spamScore', e.target.value)
                }
                placeholder="Blank = Unchecked, 0 = Zero"
                className="w-full rounded border border-slate-700 bg-[#111827] pl-2.5 pr-7 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
              />
              <span
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono-tabular text-xs text-slate-500"
                aria-hidden="true"
              >
                %
              </span>
            </div>
          </div>

          {/* 4. Domain Age (Years, Months, Days or N/A) */}
          <div className="sm:col-span-2 lg:col-span-5 rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3 flex flex-col justify-between gap-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-200 whitespace-nowrap">
                  Domain Age
                </span>
                <InfoPopover
                  title="Domain Age (Years, Months, Days)"
                  definition={DAPA_AGE_DEFINITIONS.domainAge}
                  align="right"
                />
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`font-mono-tabular text-[10px] whitespace-nowrap ${
                    isAgeNa
                      ? 'text-amber-300'
                      : !hasAnyAgePart
                      ? 'text-slate-500'
                      : 'text-emerald-300'
                  }`}
                >
                  {isAgeNa
                    ? 'N/A / Hidden'
                    : !hasAnyAgePart
                    ? 'Unchecked'
                    : 'Checked'}
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  aria-pressed={isAgeNa}
                  onClick={handleToggleAgeNa}
                  className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-40 ${
                    isAgeNa
                      ? 'border-blue-500/70 bg-blue-500/15 text-blue-200'
                      : 'border-slate-700 bg-[#111827] text-slate-300 hover:border-slate-500 hover:text-slate-100'
                  }`}
                >
                  N/A / Hidden
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label
                  htmlFor="m16-age-years"
                  className="block text-[10px] font-medium text-slate-400 mb-0.5"
                >
                  Years
                </label>
                <input
                  id="m16-age-years"
                  type="number"
                  min={0}
                  step={1}
                  disabled={disabled || isAgeNa}
                  value={
                    isAgeNa
                      ? ''
                      : domainAgeYears !== undefined
                      ? String(domainAgeYears)
                      : ''
                  }
                  onChange={(e) =>
                    handleAgePartChange('domainAgeYears', e.target.value)
                  }
                  placeholder={isAgeNa ? 'N/A' : '0'}
                  className="w-full rounded border border-slate-700 bg-[#111827] px-2 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label
                  htmlFor="m16-age-months"
                  className="block text-[10px] font-medium text-slate-400 mb-0.5"
                >
                  Months
                </label>
                <input
                  id="m16-age-months"
                  type="number"
                  min={0}
                  step={1}
                  disabled={disabled || isAgeNa}
                  value={
                    isAgeNa
                      ? ''
                      : domainAgeMonths !== undefined
                      ? String(domainAgeMonths)
                      : ''
                  }
                  onChange={(e) =>
                    handleAgePartChange('domainAgeMonths', e.target.value)
                  }
                  placeholder={isAgeNa ? 'N/A' : '0'}
                  className="w-full rounded border border-slate-700 bg-[#111827] px-2 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label
                  htmlFor="m16-age-days"
                  className="block text-[10px] font-medium text-slate-400 mb-0.5"
                >
                  Days
                </label>
                <input
                  id="m16-age-days"
                  type="number"
                  min={0}
                  step={1}
                  disabled={disabled || isAgeNa}
                  value={
                    isAgeNa
                      ? ''
                      : domainAgeDays !== undefined
                      ? String(domainAgeDays)
                      : ''
                  }
                  onChange={(e) =>
                    handleAgePartChange('domainAgeDays', e.target.value)
                  }
                  placeholder={isAgeNa ? 'N/A' : '0'}
                  className="w-full rounded border border-slate-700 bg-[#111827] px-2 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Optional Note */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <label
            htmlFor="m16-note"
            className="text-xs font-semibold text-slate-200"
          >
            Note (Optional)
          </label>
          <InfoPopover
            title="Authority & Age Context Note"
            definition={DAPA_AGE_DEFINITIONS.note}
          />
        </div>
        <input
          id="m16-note"
          type="text"
          disabled={disabled}
          value={note}
          onChange={(e) => updateFields({ daPaAgeNote: e.target.value })}
          placeholder={
            disabled
              ? 'Add or select a domain to record DA/PA, Spam Score, or Age notes...'
              : `e.g., Backlink context, spam flags, or original pre-drop year${
                  domainName ? ` for ${domainName}` : ''
                }...`
          }
          className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
        />
      </div>
    </div>
  );
};
