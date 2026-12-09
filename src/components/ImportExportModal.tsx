import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileJson,
  Upload,
  X,
} from 'lucide-react';
import { DomainRecord, TldDirectoryEntry } from '../types/telemetry';
import {
  ImportMergeMode,
  ImportValidationResult,
  buildExportBundle,
  validateAndParseImportJson,
} from '../utils/storage';

interface ImportExportModalProps {
  isOpen: boolean;
  domains: DomainRecord[];
  tldDirectory: TldDirectoryEntry[];
  onClose: () => void;
  onExecuteImport: (
    incoming: DomainRecord[],
    incomingTlds: TldDirectoryEntry[],
    mode: ImportMergeMode
  ) => {
    addedCount: number;
    mergedCount: number;
    skippedCount: number;
    addedTlds: number;
  };
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  isOpen,
  domains,
  tldDirectory,
  onClose,
  onExecuteImport,
}) => {
  const [rawJsonInput, setRawJsonInput] = useState('');
  const [mergeMode, setMergeMode] = useState<ImportMergeMode>('add-new-only');
  const [copiedExport, setCopiedExport] = useState(false);
  const [importResultBanner, setImportResultBanner] = useState<string | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const validation: ImportValidationResult | null = useMemo(() => {
    if (!rawJsonInput.trim()) return null;
    return validateAndParseImportJson(rawJsonInput);
  }, [rawJsonInput]);

  const conflictStats = useMemo(() => {
    if (!validation || !validation.valid) {
      return { newCount: 0, existingMatchCount: 0 };
    }
    let existingMatchCount = 0;
    let newCount = 0;
    for (const inc of validation.records) {
      const exists = domains.some(
        (ex) =>
          ex.id === inc.id ||
          ex.domainName.toLowerCase() === inc.domainName.toLowerCase()
      );
      if (exists) existingMatchCount += 1;
      else newCount += 1;
    }
    return { newCount, existingMatchCount };
  }, [validation, domains]);

  if (!isOpen) return null;

  const handleDownloadExport = () => {
    const bundle = buildExportBundle(domains, tldDirectory);
    const jsonString = JSON.stringify(bundle, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `domainradar-telemetry-${dateStamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleCopyExport = async () => {
    const bundle = buildExportBundle(domains, tldDirectory);
    const jsonString = JSON.stringify(bundle, null, 2);
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopiedExport(true);
      window.setTimeout(() => setCopiedExport(false), 1800);
    } catch {
      setCopiedExport(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportResultBanner(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawJsonInput(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyImport = () => {
    if (!validation || !validation.valid) return;
    const summary = onExecuteImport(
      validation.records,
      validation.tldDirectory,
      mergeMode
    );
    setImportResultBanner(
      `Import complete: ${summary.addedCount} domain${summary.addedCount === 1 ? '' : 's'} added, ${summary.mergedCount} merged non-destructively, ${summary.skippedCount} preserved unchanged${
        summary.addedTlds > 0 ? `, ${summary.addedTlds} new TLD entries added` : ''
      }.`
    );
    setRawJsonInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-export-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-slate-700 bg-[#111827] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <FileJson className="h-4 w-4 text-blue-400" aria-hidden="true" />
            <h2
              id="import-export-title"
              className="text-sm font-semibold text-slate-100"
            >
              Safe JSON Export &amp; Import
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[78vh] overflow-y-auto p-5 space-y-6">
          {/* Export Section */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-200">
                  Export Workspace Bundle
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Downloads a versioned JSON snapshot of{' '}
                  <span className="font-mono-tabular text-slate-200">
                    {domains.length}
                  </span>{' '}
                  domain record{domains.length === 1 ? '' : 's'} and{' '}
                  <span className="font-mono-tabular text-slate-200">
                    {tldDirectory.length}
                  </span>{' '}
                  TLD directory entries.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyExport}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  {copiedExport ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Copied JSON</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy JSON</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadExport}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>
          </section>

          <div className="h-px bg-slate-800" />

          {/* Import Section */}
          <section className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-200">
                  Import &amp; Non-Destructive Merge
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Schema-validated import never wipes or overwrites existing
                  populated domain data.
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Select .json File</span>
                </button>
              </div>
            </div>

            {importResultBanner && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300"
              >
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{importResultBanner}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="import-json-textarea"
                className="block text-[11px] font-medium text-slate-400 mb-1.5"
              >
                Or paste exported JSON bundle below
              </label>
              <textarea
                id="import-json-textarea"
                rows={6}
                value={rawJsonInput}
                onChange={(e) => {
                  setRawJsonInput(e.target.value);
                  setImportResultBanner(null);
                }}
                placeholder='{"schema": "domainradar.telemetry.bundle", "version": 1, "records": [...]}'
                className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 font-mono-tabular text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {validation && !validation.valid && (
              <div
                role="alert"
                className="rounded-md border border-rose-500/40 bg-rose-500/10 p-3 space-y-1"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Schema Validation Failed</span>
                </div>
                <ul className="list-disc pl-5 text-xs text-rose-200/90 space-y-0.5">
                  {validation.errors.slice(0, 5).map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {validation && validation.valid && (
              <div className="rounded-md border border-slate-700 bg-[#0D131E] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span className="font-semibold text-emerald-400">
                    Valid Schema
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-tabular text-slate-200">
                    {validation.records.length} domain
                    {validation.records.length === 1 ? '' : 's'}
                  </span>
                  {validation.tldDirectory.length > 0 && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-tabular text-slate-200">
                        {validation.tldDirectory.length} TLD entries
                      </span>
                    </>
                  )}
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-tabular text-blue-300">
                    {conflictStats.newCount} new
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-tabular text-amber-300">
                    {conflictStats.existingMatchCount} matching existing
                  </span>
                </div>

                <div className="space-y-2">
                  <span className="block text-[11px] font-medium text-slate-400">
                    Non-Destructive Conflict Handling
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMergeMode('add-new-only')}
                      className={`rounded-md border p-2.5 text-left transition-colors ${
                        mergeMode === 'add-new-only'
                          ? 'border-blue-500/70 bg-blue-500/10 text-slate-100'
                          : 'border-slate-800 bg-[#0B0F17] text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold">
                        Add New Domains Only
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Skips matching domains so local records stay 100%
                        untouched.
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMergeMode('merge-non-destructive')}
                      className={`rounded-md border p-2.5 text-left transition-colors ${
                        mergeMode === 'merge-non-destructive'
                          ? 'border-blue-500/70 bg-blue-500/10 text-slate-100'
                          : 'border-slate-800 bg-[#0B0F17] text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold">
                        Merge Empty Modules Only
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Adds new domains and fills only unchecked modules on
                        matches.
                      </div>
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleApplyImport}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Run Safe Import</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
