import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CircleDashed,
  Layers,
  MinusCircle,
  Plus,
} from 'lucide-react';
import { InfoPopover } from './components/InfoPopover';
import { ImportExportModal } from './components/ImportExportModal';
import {
  Module1TldTelemetry,
  getModule1HeaderBadges,
} from './components/Module1TldTelemetry';
import {
  Module2StructureProfile,
  getModule2HeaderBadges,
} from './components/Module2StructureProfile';
import {
  Module4CommercialCompound,
  getModule4HeaderBadges,
} from './components/Module4CommercialCompound';
import {
  Module5CrossTldLead,
  getModule5HeaderBadges,
} from './components/Module5CrossTldLead';
import {
  Module6HyphenatedTwins,
  getModule6HeaderBadges,
} from './components/Module6HyphenatedTwins';
import {
  Module7VariantTwins,
  getModule7HeaderBadges,
} from './components/Module7VariantTwins';
import {
  Module8ReversedTwins,
  getModule8HeaderBadges,
} from './components/Module8ReversedTwins';
import {
  Module9SvCpc,
  getModule9HeaderBadges,
} from './components/Module9SvCpc';
import {
  Module10TrendDirection,
  getModule10HeaderBadges,
} from './components/Module10TrendDirection';
import {
  Module11ExternalAppraisals,
  getModule11HeaderBadges,
} from './components/Module11ExternalAppraisals';
import {
  Module12WaybackArchive,
  getModule12HeaderBadges,
} from './components/Module12WaybackArchive';
import {
  Module13SpamhausDbl,
  getModule13HeaderBadges,
} from './components/Module13SpamhausDbl';
import {
  Module14DnsHistory,
  getModule14HeaderBadges,
} from './components/Module14DnsHistory';
import {
  Module15SerpPaidAds,
  getModule15HeaderBadges,
} from './components/Module15SerpPaidAds';
import {
  Module16DaPaAge,
  getModule16HeaderBadges,
} from './components/Module16DaPaAge';
import {
  Module17TrademarkTelemetry,
  getModule17HeaderBadges,
} from './components/Module17TrademarkTelemetry';
import {
  Module18HistoricalSales,
  getModule18HeaderBadges,
} from './components/Module18HistoricalSales';
import { ModuleCard } from './components/ModuleCard';
import { TopBar } from './components/TopBar';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { MODULES_REGISTRY } from './data/modulesRegistry';
import {
  ApplicabilityState,
  DomainRecord,
  ModulePayload,
  ModuleTruthState,
  TldDirectoryEntry,
} from './types/telemetry';
import {
  ImportMergeMode,
  computeFactualCounts,
  createDomainRecord,
  deleteDomainRecordFromStorage,
  deriveModuleTruthState,
  isModulePopulated,
  isValidDomainName,
  loadActiveDomainId,
  loadAllDomainsFromStorage,
  loadTldDirectory,
  mergeImportedDomains,
  mergeTldDirectories,
  normalizeDomainInput,
  saveActiveDomainId,
  saveDomainRecordToStorage,
  saveTldDirectory,
  setModuleApplicability,
  upsertTldDirectoryEntry,
} from './utils/storage';

type ModuleFilterState = 'All' | ModuleTruthState;

function formatFullTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [domains, setDomains] = useState<DomainRecord[]>(() =>
    loadAllDomainsFromStorage()
  );
  const [activeDomainId, setActiveDomainId] = useState<string | null>(() => {
    const storedActive = loadActiveDomainId();
    const initialList = loadAllDomainsFromStorage();
    if (storedActive && initialList.some((d) => d.id === storedActive)) {
      return storedActive;
    }
    return initialList[0]?.id ?? null;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<ModuleFilterState>('All');
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);

  const [tldDirectory, setTldDirectory] = useState<TldDirectoryEntry[]>(() =>
    loadTldDirectory()
  );

  // Quick inline domain capture when workspace has no active domain
  const [quickDomainInput, setQuickDomainInput] = useState('');
  const [quickDomainError, setQuickDomainError] = useState<string | null>(null);

  useEffect(() => {
    saveActiveDomainId(activeDomainId);
  }, [activeDomainId]);

  const activeDomain = useMemo(
    () => domains.find((d) => d.id === activeDomainId) ?? null,
    [domains, activeDomainId]
  );

  const counts = useMemo(
    () => computeFactualCounts(activeDomain),
    [activeDomain]
  );

  const persistUpdatedDomain = (updated: DomainRecord) => {
    saveDomainRecordToStorage(updated);
    setDomains((prev) =>
      prev.map((d) => (d.id === updated.id ? updated : d))
    );
  };

  const handleAddDomain = (domainName: string) => {
    const newRecord = createDomainRecord(domainName);
    saveDomainRecordToStorage(newRecord);
    setDomains((prev) => [newRecord, ...prev]);
    setActiveDomainId(newRecord.id);
    setModuleFilter('All');
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeDomainInput(quickDomainInput);
    if (!normalized) {
      setQuickDomainError('Enter a domain name such as example.com.');
      return;
    }
    if (!isValidDomainName(normalized)) {
      setQuickDomainError('Enter a valid domain format (e.g., acmecloud.com).');
      return;
    }
    if (domains.some((d) => d.domainName.toLowerCase() === normalized)) {
      setQuickDomainError(`${normalized} is already in your workspace.`);
      return;
    }
    setQuickDomainError(null);
    handleAddDomain(normalized);
    setQuickDomainInput('');
  };

  const handleDeleteDomain = (id: string) => {
    deleteDomainRecordFromStorage(id);
    setDomains((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      if (activeDomainId === id) {
        setActiveDomainId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
  };

  const handleToggleModuleApplicability = (
    moduleId: string,
    nextState: ApplicabilityState
  ) => {
    if (!activeDomain) return;
    const updated = setModuleApplicability(
      activeDomain,
      moduleId,
      nextState
    );
    persistUpdatedDomain(updated);
  };

  const handleUpdateModulePayload = (
    moduleId: string,
    nextPayload: ModulePayload
  ) => {
    if (!activeDomain) return;
    const now = new Date().toISOString();
    const updated: DomainRecord = {
      ...activeDomain,
      updatedAt: now,
      modulesData: {
        ...activeDomain.modulesData,
        [moduleId]: nextPayload,
      },
    };
    persistUpdatedDomain(updated);
  };

  const handleUpsertTldEntry = (
    entry: Omit<TldDirectoryEntry, 'updatedAt'>
  ) => {
    setTldDirectory((prev) => upsertTldDirectoryEntry(prev, entry));
  };

  const handleExecuteImport = (
    incoming: DomainRecord[],
    incomingTlds: TldDirectoryEntry[],
    mode: ImportMergeMode
  ) => {
    const summary = mergeImportedDomains(domains, incoming, mode);
    for (const rec of summary.mergedDomains) {
      saveDomainRecordToStorage(rec);
    }
    setDomains(summary.mergedDomains);
    if (!activeDomainId && summary.mergedDomains.length > 0) {
      setActiveDomainId(summary.mergedDomains[0].id);
    }

    const tldSummary = mergeTldDirectories(tldDirectory, incomingTlds, mode);
    saveTldDirectory(tldSummary.mergedDirectory);
    setTldDirectory(tldSummary.mergedDirectory);

    return {
      addedCount: summary.addedCount,
      mergedCount: summary.mergedCount,
      skippedCount: summary.skippedCount,
      addedTlds: tldSummary.addedTlds,
    };
  };

  const handleJumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const visibleModules = useMemo(() => {
    if (moduleFilter === 'All') return MODULES_REGISTRY;
    return MODULES_REGISTRY.filter(
      (mod) => deriveModuleTruthState(activeDomain, mod.id) === moduleFilter
    );
  }, [activeDomain, moduleFilter]);

  return (
    <div id="workspace-top" className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      <TopBar
        onOpenImportExport={() => setIsImportExportOpen(true)}
        onJumpToSection={handleJumpToSection}
      />

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
        <WorkspaceSidebar
          domains={domains}
          activeDomainId={activeDomainId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectDomain={setActiveDomainId}
          onAddDomain={handleAddDomain}
          onDeleteDomain={handleDeleteDomain}
        />

        <main className="min-w-0 flex-1 p-4 sm:p-6 space-y-6">
          {/* Active Domain Context & Factual Counters */}
          {activeDomain ? (
            <section
              aria-label="Selected domain overview"
              className="rounded-lg border border-slate-800 bg-[#111827] p-4 sm:p-5 space-y-5"
            >
              <div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white break-all">
                      {activeDomain.domainName}
                    </h1>
                    <InfoPopover
                      title="Zero-Score Telemetry Record"
                      definition="DomainRadar stores factual inspection inputs without synthetic domain scores, percentage completion bars, or automated buy/pass verdicts."
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                    <span>
                      Created{' '}
                      <span className="font-mono-tabular text-slate-300">
                        {formatFullTimestamp(activeDomain.createdAt)}
                      </span>
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      Last updated{' '}
                      <span className="font-mono-tabular text-slate-300">
                        {formatFullTimestamp(activeDomain.updatedAt)}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Factual Module Counters (Zero Scores, Zero Percentages) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800/80">
                <div className="rounded-md border border-slate-800 bg-[#0B0F17]/80 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Active &amp; Populated</span>
                  </div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-emerald-400">
                    {counts.populated}
                  </div>
                </div>

                <div className="rounded-md border border-slate-800 bg-[#0B0F17]/80 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                    <CircleDashed
                      className="h-3.5 w-3.5 text-amber-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Active &amp; Unchecked</span>
                  </div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-amber-400">
                    {counts.unchecked}
                  </div>
                </div>

                <div className="rounded-md border border-slate-800 bg-[#0B0F17]/80 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                    <MinusCircle
                      className="h-3.5 w-3.5 text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Disabled</span>
                  </div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-slate-300">
                    {counts.skipped}
                  </div>
                </div>

                <div className="rounded-md border border-slate-800 bg-[#0B0F17]/80 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                    <Layers
                      className="h-3.5 w-3.5 text-blue-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Active / Total Modules</span>
                  </div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-slate-100">
                    {counts.activeTotal} / {counts.total}
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section
              aria-label="Initialize workspace domain"
              className="rounded-lg border border-slate-800 bg-[#111827] p-5 space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <h1 className="text-lg sm:text-xl font-bold text-white">
                    Zero-Score Domain Telemetry Workspace
                  </h1>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Add a domain to create an isolated local record with all{' '}
                    {MODULES_REGISTRY.length} inspection modules initialized as
                    Active &amp; Unchecked.
                  </p>
                </div>

                <form
                  onSubmit={handleQuickAddSubmit}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    aria-label="Quick add domain"
                    value={quickDomainInput}
                    onChange={(e) => {
                      setQuickDomainInput(e.target.value);
                      if (quickDomainError) setQuickDomainError(null);
                    }}
                    placeholder="Enter domain (e.g. cloudledger.com)"
                    className="w-full sm:w-64 rounded-md border border-slate-700 bg-[#0B0F17] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Domain</span>
                  </button>
                </form>
              </div>
              {quickDomainError && (
                <p role="alert" className="text-xs text-rose-400">
                  {quickDomainError}
                </p>
              )}
            </section>
          )}

          {/* Three-State Filter Toolbar */}
          <section
            id="three-state-filter"
            aria-label="Module three-state filter"
            className="rounded-lg border border-slate-800 bg-[#111827] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Three-State Filter
              </span>
              <InfoPopover
                title="Three-State Truth Model"
                definition="Distinguishes Active & Populated (contains saved telemetry), Active & Unchecked (awaiting manual entry), and Disabled (excluded non-destructively with data preserved)."
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-800 bg-[#0B0F17] p-1">
              {(
                [
                  { key: 'All', label: `All (${counts.total})` },
                  {
                    key: 'Active & Populated',
                    label: `Populated (${counts.populated})`,
                  },
                  {
                    key: 'Active & Unchecked',
                    label: `Unchecked (${counts.unchecked})`,
                  },
                  {
                    key: 'N/A · Skipped',
                    label: `Disabled (${counts.skipped})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setModuleFilter(tab.key)}
                  className={`rounded px-2.5 py-1 text-xs font-medium font-mono-tabular transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    moduleFilter === tab.key
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </section>

          {/* Modular Scaffolding for Inspection Modules */}
          <section
            id="modules-grid"
            aria-label="Domain inspection modules"
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-200">
                Inspection Modules
              </h2>
              <span className="font-mono-tabular text-xs text-slate-400">
                Showing {visibleModules.length} of {MODULES_REGISTRY.length}
              </span>
            </div>

            {visibleModules.length === 0 ? (
              <div className="rounded-lg border border-slate-800 bg-[#111827] p-8 text-center">
                <p className="text-sm font-medium text-slate-300">
                  No modules match the &ldquo;{moduleFilter}&rdquo; state.
                </p>
                <button
                  type="button"
                  onClick={() => setModuleFilter('All')}
                  className="mt-2.5 rounded-md border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors"
                >
                  Show All {MODULES_REGISTRY.length} Modules
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleModules.map((mod) => {
                  const metaState = activeDomain?.moduleStates[mod.id];
                  const applicabilityState: ApplicabilityState =
                    metaState?.applicabilityState ?? 'Active';
                  const payload = activeDomain?.modulesData[mod.id];
                  const legacyModule3Payload =
                    activeDomain?.modulesData['keyword-morphology'];
                  const populated = isModulePopulated(payload);

                  const isModule1 = mod.number === 1;
                  const isModule2 = mod.number === 2;
                  const isModule4 = mod.number === 4;
                  const isModule5 = mod.number === 5;
                  const isModule6 = mod.number === 6;
                  const isModule7 = mod.number === 7;
                  const isModule8 = mod.number === 8;
                  const isModule9 = mod.number === 9;
                  const isModule10 = mod.number === 10;
                  const isModule11 = mod.number === 11;
                  const isModule12 = mod.number === 12;
                  const isModule13 = mod.number === 13;
                  const isModule14 = mod.number === 14;
                  const isModule15 = mod.number === 15;
                  const isModule16 = mod.number === 16;
                  const isModule17 = mod.number === 17;
                  const isModule18 = mod.number === 18;
                  const moduleHeaderBadges =
                    isModule1 && activeDomain
                      ? getModule1HeaderBadges({
                          domainName: activeDomain.domainName,
                          payload,
                          tldDirectory,
                        })
                      : isModule2 && activeDomain
                      ? getModule2HeaderBadges({
                          domainName: activeDomain.domainName,
                          payload,
                          legacyModule3Payload,
                        })
                      : isModule4 && activeDomain
                      ? getModule4HeaderBadges({
                          domainName: activeDomain.domainName,
                          payload,
                        })
                      : isModule5 && activeDomain
                      ? getModule5HeaderBadges({
                          payload,
                        })
                      : isModule6 && activeDomain
                      ? getModule6HeaderBadges({
                          payload,
                        })
                      : isModule7 && activeDomain
                      ? getModule7HeaderBadges({
                          payload,
                        })
                      : isModule8 && activeDomain
                      ? getModule8HeaderBadges({
                          payload,
                        })
                      : isModule9 && activeDomain
                      ? getModule9HeaderBadges({
                          payload,
                        })
                      : isModule10 && activeDomain
                      ? getModule10HeaderBadges({
                          payload,
                        })
                      : isModule11 && activeDomain
                      ? getModule11HeaderBadges({
                          payload,
                        })
                      : isModule12 && activeDomain
                      ? getModule12HeaderBadges({
                          payload,
                        })
                      : isModule13 && activeDomain
                      ? getModule13HeaderBadges({
                          payload,
                        })
                      : isModule14 && activeDomain
                      ? getModule14HeaderBadges({
                          payload,
                        })
                      : isModule15 && activeDomain
                      ? getModule15HeaderBadges({
                          payload,
                        })
                      : isModule16 && activeDomain
                      ? getModule16HeaderBadges({
                          payload,
                        })
                      : isModule17 && activeDomain
                      ? getModule17HeaderBadges({
                          payload,
                        })
                      : isModule18 && activeDomain
                      ? getModule18HeaderBadges({
                          payload,
                        })
                      : undefined;

                  return (
                    <ModuleCard
                      key={mod.id}
                      moduleNumber={mod.number}
                      title={mod.title}
                      category={mod.category}
                      definition={mod.definition}
                      applicabilityState={applicabilityState}
                      isPopulated={populated}
                      updatedAt={payload?.updatedAt ?? metaState?.updatedAt}
                      disabled={!activeDomain}
                      headerBadges={moduleHeaderBadges}
                      onToggleApplicability={(nextState) =>
                        handleToggleModuleApplicability(mod.id, nextState)
                      }
                    >
                      {isModule1 ? (
                        <Module1TldTelemetry
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          tldDirectory={tldDirectory}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                          onUpsertTldEntry={handleUpsertTldEntry}
                        />
                      ) : isModule2 ? (
                        <Module2StructureProfile
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          legacyModule3Payload={legacyModule3Payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule4 ? (
                        <Module4CommercialCompound
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule5 ? (
                        <Module5CrossTldLead
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule6 ? (
                        <Module6HyphenatedTwins
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule7 ? (
                        <Module7VariantTwins
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule8 ? (
                        <Module8ReversedTwins
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule9 ? (
                        <Module9SvCpc
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule10 ? (
                        <Module10TrendDirection
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule11 ? (
                        <Module11ExternalAppraisals
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule12 ? (
                        <Module12WaybackArchive
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule13 ? (
                        <Module13SpamhausDbl
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule14 ? (
                        <Module14DnsHistory
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule15 ? (
                        <Module15SerpPaidAds
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule16 ? (
                        <Module16DaPaAge
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule17 ? (
                        <Module17TrademarkTelemetry
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : isModule18 ? (
                        <Module18HistoricalSales
                          domainName={activeDomain?.domainName ?? ''}
                          payload={payload}
                          disabled={!activeDomain}
                          onUpdatePayload={(nextPayload) =>
                            handleUpdateModulePayload(mod.id, nextPayload)
                          }
                        />
                      ) : null}
                    </ModuleCard>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      <ImportExportModal
        isOpen={isImportExportOpen}
        domains={domains}
        tldDirectory={tldDirectory}
        onClose={() => setIsImportExportOpen(false)}
        onExecuteImport={handleExecuteImport}
      />
    </div>
  );
}
