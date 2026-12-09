import React, { useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ModuleFieldValue,
  ModulePayload,
  WaybackObservationEntry,
} from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module12WaybackArchiveProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const SNAPSHOT_PRESENCE_OPTIONS = [
  'Active Snapshots',
  'Broken Snapshots',
  'No Snapshots',
] as const;

export type SnapshotPresenceOption =
  (typeof SNAPSHOT_PRESENCE_OPTIONS)[number];

const WAYBACK_RULE_DEFINITION =
  'Manual Wayback Machine Telemetry: Records whether historical captures exist and function (Active Snapshots, Broken Snapshots, or No Snapshots) alongside paired historical capture spans and factual archive observations—never a score or automated buy/pass verdict.';

const SNAPSHOT_PRESENCE_DEFINITIONS: Record<SnapshotPresenceOption, string> = {
  'Active Snapshots':
    'Wayback Machine contains accessible, working historical snapshots that load and display archived pages.',
  'Broken Snapshots':
    'Captures appear in the Wayback calendar, but snapshots fail to load, return broken/blank pages, or error out.',
  'No Snapshots':
    'Wayback Machine returned zero archived snapshots or no recorded capture history for this domain.',
};

const DEFAULT_PRIMARY_PAIR_ID = 'wb_primary';

function generateEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `wb_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `wb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function createDefaultPair(
  id = DEFAULT_PRIMARY_PAIR_ID
): WaybackObservationEntry {
  return {
    id,
    historicalSpan: '',
    observationNote: '',
  };
}

function isPairPristine(entry: WaybackObservationEntry): boolean {
  return (
    entry.historicalSpan.trim() === '' && entry.observationNote.trim() === ''
  );
}

function resolveSnapshotPresence(
  payload?: ModulePayload
): SnapshotPresenceOption | undefined {
  const raw = payload?.fields?.snapshotPresenceStatus;
  if (
    typeof raw === 'string' &&
    (SNAPSHOT_PRESENCE_OPTIONS as readonly string[]).includes(raw)
  ) {
    return raw as SnapshotPresenceOption;
  }
  return undefined;
}

function parseWaybackPairs(
  fields: Record<string, ModuleFieldValue>
): WaybackObservationEntry[] {
  const rawPairs: unknown = fields.waybackObservations;
  if (Array.isArray(rawPairs)) {
    const parsed = rawPairs
      .filter(
        (item): item is Record<string, unknown> =>
          typeof item === 'object' && item !== null && !Array.isArray(item)
      )
      .map((item, idx) => ({
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `wb_${idx}`,
        historicalSpan:
          typeof item.historicalSpan === 'string' ? item.historicalSpan : '',
        observationNote:
          typeof item.observationNote === 'string' ? item.observationNote : '',
      }));
    if (parsed.length > 0) return parsed;
  }

  // Backward compatibility with pre-pair Module 12 payloads
  const legacyNote =
    typeof fields.archiveObservationNote === 'string'
      ? fields.archiveObservationNote
      : '';
  const legacySpansRaw = Array.isArray(fields.historicalSpans)
    ? fields.historicalSpans.filter((v): v is string => typeof v === 'string')
    : typeof fields.historicalSpan === 'string' && fields.historicalSpan.trim()
    ? [fields.historicalSpan]
    : [];

  if (legacySpansRaw.length > 0 || legacyNote.trim()) {
    const count = Math.max(1, legacySpansRaw.length);
    return Array.from({ length: count }, (_, idx) => ({
      id: idx === 0 ? DEFAULT_PRIMARY_PAIR_ID : `wb_legacy_${idx}`,
      historicalSpan: legacySpansRaw[idx] ?? '',
      observationNote: idx === 0 ? legacyNote : '',
    }));
  }

  return [];
}

export function getModule12HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const fields = payload?.fields ?? {};
  const status = resolveSnapshotPresence(payload);
  const pairs = parseWaybackPairs(fields);
  const nonEmptySpans = pairs
    .map((p) => p.historicalSpan.trim())
    .filter(Boolean);

  const showSpans = status === 'Active Snapshots' && nonEmptySpans.length > 0;

  if (!status && !showSpans) return null;

  return (
    <>
      {status && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 text-xs font-medium text-blue-200">
          <span>{status}</span>
          <InfoPopover
            title={`Snapshot Presence: ${status}`}
            definition={SNAPSHOT_PRESENCE_DEFINITIONS[status]}
            align="right"
          />
        </span>
      )}
      {showSpans && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 font-mono-tabular text-xs text-slate-300">
          <span>{nonEmptySpans.join(', ')}</span>
        </span>
      )}
    </>
  );
}

export const Module12WaybackArchive: React.FC<Module12WaybackArchiveProps> = ({
  domainName,
  payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const fields = payload?.fields ?? {};
  const snapshotStatus = resolveSnapshotPresence(payload);
  const storedPairs = useMemo(() => parseWaybackPairs(fields), [fields]);
  const displayedPairs: WaybackObservationEntry[] =
    storedPairs.length > 0 ? storedPairs : [createDefaultPair()];

  const updateFields = (
    patch: Record<string, ModuleFieldValue | undefined>
  ) => {
    if (disabled) return;
    const nextFields: Record<string, ModuleFieldValue> = { ...fields };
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

  const persistPairs = (nextPairs: WaybackObservationEntry[]) => {
    if (
      nextPairs.length === 0 ||
      (nextPairs.length === 1 && isPairPristine(nextPairs[0]))
    ) {
      updateFields({
        waybackObservations: undefined,
        historicalSpans: undefined,
        historicalSpan: undefined,
        archiveObservationNote: undefined,
      });
      return;
    }

    updateFields({
      waybackObservations: nextPairs,
      historicalSpans: undefined,
      historicalSpan: undefined,
      archiveObservationNote: undefined,
    });
  };

  const handleUpdatePair = (
    pairId: string,
    patch: Partial<WaybackObservationEntry>
  ) => {
    const base =
      storedPairs.length > 0 ? storedPairs : [createDefaultPair(pairId)];
    const next = base.map((item) =>
      item.id === pairId ? { ...item, ...patch } : item
    );
    persistPairs(next);
  };

  const handleAddPair = () => {
    if (disabled) return;
    const base = storedPairs.length > 0 ? storedPairs : [createDefaultPair()];
    persistPairs([...base, createDefaultPair(generateEntryId())]);
  };

  const handleRemovePair = (pairId: string) => {
    if (disabled) return;
    const remaining = storedPairs.filter((item) => item.id !== pairId);
    persistPairs(remaining);
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Direct Snapshot Presence Selector */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Snapshot Presence Status
            </span>
            <InfoPopover
              title="Wayback Machine Snapshot Presence"
              definition={WAYBACK_RULE_DEFINITION}
            />
          </div>

          {snapshotStatus && !disabled && (
            <button
              type="button"
              onClick={() => updateFields({ snapshotPresenceStatus: undefined })}
              className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
            >
              Clear selection
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {SNAPSHOT_PRESENCE_OPTIONS.map((option) => {
            const isSelected = snapshotStatus === option;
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
                      snapshotPresenceStatus: isSelected ? undefined : option,
                    });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!disabled) {
                      updateFields({
                        snapshotPresenceStatus: isSelected ? undefined : option,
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
                  definition={SNAPSHOT_PRESENCE_DEFINITIONS[option]}
                />
              </div>
            );
          })}
        </div>
      </div>

      {snapshotStatus === 'Active Snapshots' && (
        <>
          <div className="h-px bg-slate-800/80" />

          {/* Section 2: Synchronized Paired Blocks (Historical Span + Archive Observation Note) */}
          <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Historical Spans &amp; Archive Observations
            </span>
            <InfoPopover
              title="Paired Capture Periods & Observations"
              definition="Record each observed Wayback Machine capture span paired with its corresponding snapshot observation note. Click + Add to append additional paired blocks for distinct historical periods."
            />
            {storedPairs.length > 1 && (
              <span className="font-mono-tabular text-[11px] text-slate-400">
                · {storedPairs.length} periods
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={handleAddPair}
            className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-200 hover:bg-blue-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>

        <div className="space-y-3">
          {displayedPairs.map((pair, idx) => {
            const isSingle = displayedPairs.length === 1;
            const canClearOrRemove = !isSingle || !isPairPristine(pair);

            return (
              <div
                key={pair.id}
                className="rounded-md border border-slate-800 bg-[#0B0F17]/80 p-3 space-y-2.5"
              >
                {(displayedPairs.length > 1 || canClearOrRemove) && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                      Period #{String(idx + 1).padStart(2, '0')}
                    </span>

                    {canClearOrRemove && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleRemovePair(pair.id)}
                        aria-label={
                          isSingle
                            ? 'Clear historical period entry'
                            : `Remove historical period ${idx + 1}`
                        }
                        className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#111827] px-2 py-0.5 text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>{isSingle ? 'Clear' : 'Remove'}</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                  {/* Historical Span */}
                  <div className="md:col-span-4">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <label
                        htmlFor={`m12-span-${pair.id}`}
                        className="text-[11px] font-medium text-slate-400"
                      >
                        Historical Span (Optional)
                      </label>
                      <InfoPopover
                        title="Historical Span"
                        definition="Observed Wayback Machine year range or capture period for this observation (e.g., 2008 – 2014 or 2019 – 2024)."
                      />
                    </div>
                    <input
                      id={`m12-span-${pair.id}`}
                      type="text"
                      disabled={disabled}
                      value={pair.historicalSpan}
                      onChange={(e) =>
                        handleUpdatePair(pair.id, {
                          historicalSpan: e.target.value,
                        })
                      }
                      placeholder="e.g., 2008 – 2024"
                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                    />
                  </div>

                  {/* Archive Observation Note */}
                  <div className="md:col-span-8">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <label
                        htmlFor={`m12-note-${pair.id}`}
                        className="text-[11px] font-medium text-slate-400"
                      >
                        Archive Observation Note (Optional)
                      </label>
                      <InfoPopover
                        title="Archive Observation Note"
                        definition="Record factual snapshot observations for this span, such as prior site topics/entities, redirect targets, parking history, or spam/PBN notes."
                        align="right"
                      />
                    </div>
                    <textarea
                      id={`m12-note-${pair.id}`}
                      rows={2}
                      disabled={disabled}
                      value={pair.observationNote}
                      onChange={(e) =>
                        handleUpdatePair(pair.id, {
                          observationNote: e.target.value,
                        })
                      }
                      placeholder={
                        disabled
                          ? 'Add or select a domain to record Wayback Machine observations...'
                          : `Snapshot observations, prior entity/niche, or redirect notes${
                              domainName ? ` for ${domainName}` : ''
                            }...`
                      }
                      className="w-full rounded border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none resize-y disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
        </>
      )}
    </div>
  );
};
