import React from 'react';
import { ModulePayload } from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module17TrademarkTelemetryProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const TRADEMARK_STATUS_OPTIONS = [
  'Unchecked',
  'Clear / No Exact Match',
  'Active / Pending Match (Same or Similar Class)',
  'Active / Pending Match (Unrelated Class)',
  'Dead / Abandoned / Expired',
  'Generic / Multi-Holder Term',
] as const;

export type TrademarkStatusOption = (typeof TRADEMARK_STATUS_OPTIONS)[number];

const TRADEMARK_DEFINITIONS = {
  moduleOverview:
    'Manual Trademark Telemetry: Records factual observations from external trademark registries or lookup tools (such as USPTO, EUIPO, UKIPO, WIPO, or Trademarkia). These manual entries are strictly factual reference notes and are never legal advice, a numeric score, or an automated buy/pass verdict.',
  jurisdictionClass:
    'Optional registry/jurisdiction and Nice classification code(s) inspected (e.g., USPTO Class 9 & 42, EUIPO Class 35, WIPO Class 36).',
  trademarkNote:
    'Optional short notes for observed mark names, application/registration numbers, pending filing status, goods/services scope, or similar/partial phonetic matches.',
} as const;

const TRADEMARK_STATUS_DEFINITIONS: Record<TrademarkStatusOption, string> = {
  Unchecked:
    'Trademark registries and lookup tools have not yet been manually inspected for this domain.',
  'Clear / No Exact Match':
    'Manual lookup in inspected trademark registries returned no exact live or pending mark matching the domain term.',
  'Active / Pending Match (Same or Similar Class)':
    'Manual lookup found an active registered or pending trademark match within the same or an overlapping commercial class.',
  'Active / Pending Match (Unrelated Class)':
    'Manual lookup found an active registered or pending trademark match, limited to unrelated goods/services classes.',
  'Dead / Abandoned / Expired':
    'Manual lookup found only dead, abandoned, cancelled, or expired trademark filings with no live active match.',
  'Generic / Multi-Holder Term':
    'The term is generic, descriptive, or widely shared across numerous unrelated trademark holders across multiple classes.',
};

function resolveTrademarkStatus(payload?: ModulePayload): TrademarkStatusOption {
  const raw = payload?.fields?.trademarkStatus;
  if (
    typeof raw === 'string' &&
    (TRADEMARK_STATUS_OPTIONS as readonly string[]).includes(raw)
  ) {
    return raw as TrademarkStatusOption;
  }
  return 'Unchecked';
}

export function getModule17HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const fields = payload?.fields ?? {};
  const status = resolveTrademarkStatus(payload);
  const jurisdictionClass =
    typeof fields.trademarkJurisdictionClass === 'string'
      ? fields.trademarkJurisdictionClass.trim()
      : '';

  if (status === 'Unchecked' && !jurisdictionClass) return null;

  return (
    <>
      {status !== 'Unchecked' && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 text-xs font-medium text-blue-200">
          <span>TM: {status}</span>
          <InfoPopover
            title={`Trademark Status: ${status}`}
            definition={TRADEMARK_STATUS_DEFINITIONS[status]}
            align="right"
          />
        </span>
      )}
      {jurisdictionClass && (
        <span className="inline-flex items-center rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
          {jurisdictionClass}
        </span>
      )}
    </>
  );
}

export const Module17TrademarkTelemetry: React.FC<
  Module17TrademarkTelemetryProps
> = ({ domainName, payload, disabled = false, onUpdatePayload }) => {
  const fields = payload?.fields ?? {};
  const trademarkStatus = resolveTrademarkStatus(payload);
  const jurisdictionClass =
    typeof fields.trademarkJurisdictionClass === 'string'
      ? fields.trademarkJurisdictionClass
      : '';
  const trademarkNote =
    typeof fields.trademarkNote === 'string' ? fields.trademarkNote : '';

  const updateFields = (patch: Record<string, string | undefined>) => {
    if (disabled) return;
    const nextFields = { ...fields };
    for (const [k, v] of Object.entries(patch)) {
      if (
        v === undefined ||
        v === '' ||
        (k === 'trademarkStatus' && v === 'Unchecked')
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

  return (
    <div className="space-y-5">
      {/* Section 1: Manual Trademark Status Selector */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Manual Trademark Status
          </span>
          <InfoPopover
            title="Manual Trademark Telemetry"
            definition={TRADEMARK_DEFINITIONS.moduleOverview}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {TRADEMARK_STATUS_OPTIONS.map((option) => {
            const isSelected = trademarkStatus === option;
            return (
              <div
                key={option}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-pressed={isSelected}
                aria-disabled={disabled}
                onClick={() => {
                  if (!disabled) updateFields({ trademarkStatus: option });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!disabled) updateFields({ trademarkStatus: option });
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
                  definition={TRADEMARK_STATUS_DEFINITIONS[option]}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Optional Jurisdiction & Class + Trademark Note */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <label
              htmlFor="m17-jurisdiction-class"
              className="text-xs font-semibold text-slate-200"
            >
              Jurisdiction &amp; Class (Optional)
            </label>
            <InfoPopover
              title="Jurisdiction & Class"
              definition={TRADEMARK_DEFINITIONS.jurisdictionClass}
            />
          </div>
          <input
            id="m17-jurisdiction-class"
            type="text"
            disabled={disabled}
            value={jurisdictionClass}
            onChange={(e) =>
              updateFields({ trademarkJurisdictionClass: e.target.value })
            }
            placeholder={
              disabled
                ? 'Add or select a domain to log jurisdiction & class...'
                : 'e.g., USPTO Class 9 & 42 · EUIPO Class 35'
            }
            className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
          />
        </div>

        <div className="md:col-span-7">
          <div className="flex items-center gap-1.5 mb-1.5">
            <label
              htmlFor="m17-trademark-note"
              className="text-xs font-semibold text-slate-200"
            >
              Trademark Note (Optional)
            </label>
            <InfoPopover
              title="Trademark Reference Note"
              definition={TRADEMARK_DEFINITIONS.trademarkNote}
              align="right"
            />
          </div>
          <input
            id="m17-trademark-note"
            type="text"
            disabled={disabled}
            value={trademarkNote}
            onChange={(e) => updateFields({ trademarkNote: e.target.value })}
            placeholder={
              disabled
                ? 'Add or select a domain to record trademark observations...'
                : `e.g., Mark names, filing/pending serials, or partial matches${
                    domainName ? ` for ${domainName}` : ''
                  }...`
            }
            className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
          />
        </div>
      </div>
    </div>
  );
};
