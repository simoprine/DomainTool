import React from 'react';
import { CheckCircle2, CircleDashed, MinusCircle } from 'lucide-react';
import { ApplicabilityState, ModuleTruthState } from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface ModuleCardProps {
  moduleNumber: number;
  title: string;
  category?: string;
  definition?: string;
  applicabilityState: ApplicabilityState;
  isPopulated: boolean;
  updatedAt?: string;
  disabled?: boolean;
  headerBadges?: React.ReactNode;
  onToggleApplicability: (nextState: ApplicabilityState) => void;
  children: React.ReactNode;
}

function formatShortTimestamp(iso?: string): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export const ModuleCard: React.FC<ModuleCardProps> = ({
  moduleNumber,
  title,
  category,
  definition,
  applicabilityState,
  isPopulated,
  updatedAt,
  disabled = false,
  headerBadges,
  onToggleApplicability,
  children,
}) => {
  const formattedNum = String(moduleNumber).padStart(2, '0');
  const shortDate = formatShortTimestamp(updatedAt);
  const isModuleDisabled = applicabilityState === 'N/A · Skipped';

  const truthState: ModuleTruthState = isModuleDisabled
    ? 'N/A · Skipped'
    : isPopulated
    ? 'Active & Populated'
    : 'Active & Unchecked';

  const handleToggleActiveDisable = () => {
    if (disabled) return;
    onToggleApplicability(isModuleDisabled ? 'Active' : 'N/A · Skipped');
  };

  const activeDisableToggle = (
    <button
      type="button"
      role="switch"
      aria-checked={!isModuleDisabled}
      aria-label={`Toggle Module ${formattedNum}: ${title} between Active and Disabled`}
      disabled={disabled}
      onClick={handleToggleActiveDisable}
      className="inline-flex items-center rounded border border-slate-700/80 bg-[#0B0F17] p-0.5 text-xs transition-colors hover:border-slate-600 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
    >
      <span
        className={`rounded-sm px-2 py-0.5 transition-colors ${
          !isModuleDisabled
            ? 'bg-emerald-500/15 text-emerald-300 font-medium'
            : 'text-slate-400'
        }`}
      >
        Active
      </span>
      <span className="px-0.5 text-slate-600" aria-hidden="true">
        /
      </span>
      <span
        className={`rounded-sm px-2 py-0.5 transition-colors ${
          isModuleDisabled
            ? 'bg-slate-800 text-slate-200 font-medium'
            : 'text-slate-400'
        }`}
      >
        {isModuleDisabled ? 'Disabled' : 'Disable'}
      </span>
    </button>
  );

  if (truthState === 'N/A · Skipped') {
    return (
      <section
        aria-label={`Module ${formattedNum}: ${title} (Disabled)`}
        className="rounded-lg border border-slate-800/80 bg-[#0E131D] px-4 py-3 transition-colors"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-mono-tabular text-xs font-medium text-slate-500">
              {formattedNum}
            </span>
            <h3 className="text-sm font-medium text-slate-400 truncate">
              {title}
            </h3>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
              <MinusCircle className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Disabled</span>
            </span>
          </div>

          <div className="flex items-center shrink-0">
            {activeDisableToggle}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={`Module ${formattedNum}: ${title}`}
      className="rounded-lg border border-slate-800 bg-[#111827] transition-colors"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 border-b border-slate-800/80">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-mono-tabular text-xs font-semibold text-blue-400">
              {formattedNum}
            </span>
            <h3 className="text-sm font-semibold text-slate-100 leading-snug">
              {title}
            </h3>
            {definition && <InfoPopover title={title} definition={definition} />}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
            {category && <span>{category}</span>}
            {category && (
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
            )}
            {truthState === 'Active & Populated' ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Active &amp; Populated</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-400">
                <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Active &amp; Unchecked</span>
              </span>
            )}
            {shortDate && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-tabular text-slate-500">
                  Updated {shortDate}
                </span>
              </>
            )}
          </div>
          {headerBadges && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {headerBadges}
            </div>
          )}
        </div>

        <div className="flex items-center shrink-0">
          {activeDisableToggle}
        </div>
      </div>

      <div className="p-4">{children}</div>
    </section>
  );
};
