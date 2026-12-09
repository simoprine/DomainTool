import React from 'react';
import { ModulePayload } from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module13SpamhausDblProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const SPAMHAUS_DBL_OPTIONS = [
  'Clean',
  'Not Clean / Listed',
  'Listed Previously - Delisted',
] as const;

export type SpamhausDblOption = (typeof SPAMHAUS_DBL_OPTIONS)[number];

const SPAMHAUS_DBL_RULE_DEFINITION =
  'Manual Spamhaus DBL Telemetry: Checks whether the domain appears on the Spamhaus Domain Block List (DBL) for active email or security blocklist reputation. Strictly descriptive security telemetry—never an automated score or buy/pass verdict.';

const SPAMHAUS_DBL_DEFINITIONS: Record<SpamhausDblOption, string> = {
  Clean:
    'Manual Spamhaus DBL lookup returned no active listing across spam, threat, or abused-domain zones.',
  'Not Clean / Listed':
    'Domain is actively listed on Spamhaus DBL (across spam/abuse, critical threat, or abused-legit/policy zones).',
  'Listed Previously - Delisted':
    'Domain has no active DBL listing today, but historical records or delisting telemetry indicate a prior DBL listing that was later removed.',
};

const LEGACY_DBL_STATUS_MAP: Record<string, SpamhausDblOption> = {
  'Clean / Not Listed': 'Clean',
  'Listed — Spam / Abuse': 'Not Clean / Listed',
  'Listed — Critical Threat': 'Not Clean / Listed',
  'Listed — Abused Legit / Policy': 'Not Clean / Listed',
  'Previously Listed — Delisted': 'Listed Previously - Delisted',
};

function resolveDblStatus(
  payload?: ModulePayload
): SpamhausDblOption | undefined {
  const raw = payload?.fields?.spamhausDblStatus;
  if (typeof raw !== 'string') return undefined;
  if ((SPAMHAUS_DBL_OPTIONS as readonly string[]).includes(raw)) {
    return raw as SpamhausDblOption;
  }
  return LEGACY_DBL_STATUS_MAP[raw];
}

export function getModule13HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const status = resolveDblStatus(payload);

  if (!status) return null;

  return (
    <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 text-xs font-medium text-blue-200">
      <span>DBL: {status}</span>
      <InfoPopover
        title={`Spamhaus DBL: ${status}`}
        definition={SPAMHAUS_DBL_DEFINITIONS[status]}
        align="right"
      />
    </span>
  );
}

export const Module13SpamhausDbl: React.FC<Module13SpamhausDblProps> = ({
  domainName,
  payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const fields = payload?.fields ?? {};
  const dblStatus = resolveDblStatus(payload);
  const delistingCodeNote =
    typeof fields.delistingCodeNote === 'string'
      ? fields.delistingCodeNote
      : '';

  const updateFields = (patch: Record<string, string | undefined>) => {
    if (disabled) return;
    const nextFields = { ...fields };
    for (const [k, v] of Object.entries(patch)) {
      if (
        v === undefined ||
        v === '' ||
        (k === 'spamhausDblStatus' && v === 'Unchecked')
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
      {/* Section 1: Manual Spamhaus DBL Status Selector */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Manual Spamhaus DBL Status
            </span>
            <InfoPopover
              title="Spamhaus DBL Reputation Check"
              definition={SPAMHAUS_DBL_RULE_DEFINITION}
            />
          </div>

          {dblStatus && !disabled && (
            <button
              type="button"
              onClick={() => updateFields({ spamhausDblStatus: undefined })}
              className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
            >
              Clear selection
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {SPAMHAUS_DBL_OPTIONS.map((option) => {
            const isSelected = dblStatus === option;
            return (
              <div
                key={option}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-pressed={isSelected}
                aria-disabled={disabled}
                onClick={() => {
                  if (!disabled) {
                    updateFields({
                      spamhausDblStatus: isSelected ? undefined : option,
                    });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!disabled) {
                      updateFields({
                        spamhausDblStatus: isSelected ? undefined : option,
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
                  definition={SPAMHAUS_DBL_DEFINITIONS[option]}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Optional Delisting / Code Note */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <label
            htmlFor="m13-delisting-note"
            className="text-xs font-semibold text-slate-200"
          >
            Delisting / Code Note (Optional)
          </label>
          <InfoPopover
            title="Delisting & DBL Return Code Note"
            definition="Record specific Spamhaus DBL return codes (e.g., 127.0.1.2, 127.0.1.4, 127.0.1.102), listing dates/context, or delisting request status."
          />
        </div>
        <input
          id="m13-delisting-note"
          type="text"
          disabled={disabled}
          value={delistingCodeNote}
          onChange={(e) => updateFields({ delistingCodeNote: e.target.value })}
          placeholder={
            disabled
              ? 'Add or select a domain to record Spamhaus DBL notes...'
              : `e.g., Return code 127.0.1.2, listing context, or delisted date${
                  domainName ? ` for ${domainName}` : ''
                }...`
          }
          className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
        />
      </div>
    </div>
  );
};
