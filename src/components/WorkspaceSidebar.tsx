import React, { useMemo, useState } from 'react';
import { Globe, Plus, Search, Trash2, X } from 'lucide-react';
import { DomainRecord } from '../types/telemetry';
import {
  computeFactualCounts,
  isValidDomainName,
  normalizeDomainInput,
} from '../utils/storage';

interface WorkspaceSidebarProps {
  domains: DomainRecord[];
  activeDomainId: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectDomain: (id: string) => void;
  onAddDomain: (domainName: string) => void;
  onDeleteDomain: (id: string) => void;
}

export const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  domains,
  activeDomainId,
  searchQuery,
  onSearchChange,
  onSelectDomain,
  onAddDomain,
  onDeleteDomain,
}) => {
  const [newDomainInput, setNewDomainInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredDomains = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return domains;
    return domains.filter((d) => d.domainName.toLowerCase().includes(q));
  }, [domains, searchQuery]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeDomainInput(newDomainInput);
    if (!normalized) {
      setInputError('Enter a domain name such as example.com.');
      return;
    }
    if (!isValidDomainName(normalized)) {
      setInputError('Enter a valid domain format (e.g., acmecloud.com).');
      return;
    }
    const duplicate = domains.some(
      (d) => d.domainName.toLowerCase() === normalized
    );
    if (duplicate) {
      setInputError(`${normalized} is already in your workspace.`);
      return;
    }
    setInputError(null);
    onAddDomain(normalized);
    setNewDomainInput('');
  };

  return (
    <aside
      aria-label="Domain records"
      className="w-full lg:w-[310px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#0E131D]"
    >
      <div className="p-4 space-y-4">
        {/* Add Domain Form */}
        <div>
          <label
            htmlFor="add-domain-input"
            className="block text-xs font-semibold text-slate-200 mb-2"
          >
            Add Domain
          </label>
          <form onSubmit={handleAddSubmit} className="flex items-center gap-2">
            <input
              id="add-domain-input"
              type="text"
              value={newDomainInput}
              onChange={(e) => {
                setNewDomainInput(e.target.value);
                if (inputError) setInputError(null);
              }}
              placeholder="e.g. gridpulse.com"
              className="flex-1 min-w-0 rounded-md border border-slate-700 bg-[#0B0F17] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>
          {inputError && (
            <p role="alert" className="mt-1.5 text-[11px] text-rose-400">
              {inputError}
            </p>
          )}
        </div>

        <div className="h-px bg-slate-800/80" />

        {/* Search Domains */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Filter domains by name"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search domains..."
            className="w-full rounded-md border border-slate-800 bg-[#0B0F17] pl-8 pr-7 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="h-px bg-slate-800/80" />

        {/* Domain Selector List */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-300">
              Domain Records
            </span>
            <span className="font-mono-tabular text-[11px] text-slate-500">
              {filteredDomains.length} shown
            </span>
          </div>

          {domains.length === 0 ? (
            <div className="rounded-md border border-dashed border-slate-800 bg-[#0B0F17]/60 p-4 text-center">
              <Globe
                className="mx-auto h-5 w-5 text-slate-600 mb-2"
                aria-hidden="true"
              />
              <p className="text-xs font-medium text-slate-300 mb-1">
                No domains captured yet
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Add your first domain above. New records initialize with all
                core inspection modules Active &amp; Unchecked.
              </p>
            </div>
          ) : filteredDomains.length === 0 ? (
            <div className="rounded-md border border-slate-800 bg-[#0B0F17]/60 p-3.5 text-center">
              <p className="text-xs text-slate-400">
                No domains match the current search.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                }}
                className="mt-2 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Reset search
              </button>
            </div>
          ) : (
            <ul className="space-y-1 max-h-[420px] lg:max-h-[calc(100vh-360px)] overflow-y-auto pr-0.5">
              {filteredDomains.map((domain) => {
                const isSelected = domain.id === activeDomainId;
                const counts = computeFactualCounts(domain);
                const isConfirming = confirmDeleteId === domain.id;

                return (
                  <li
                    key={domain.id}
                    className={`rounded-md border transition-colors ${
                      isSelected
                        ? 'border-blue-500/60 bg-blue-500/10'
                        : 'border-slate-800/80 bg-[#0B0F17]/70 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 p-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectDomain(domain.id)}
                        className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-xs font-semibold truncate ${
                              isSelected ? 'text-white' : 'text-slate-200'
                            }`}
                          >
                            {domain.domainName}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
                          <span className="font-mono-tabular text-slate-400">
                            {counts.populated} pop / {counts.activeTotal} act
                          </span>
                        </div>
                      </button>

                      {!isConfirming ? (
                        <button
                          type="button"
                          aria-label={`Remove ${domain.domainName}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(domain.id);
                          }}
                          className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                          title="Delete domain record"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteDomain(domain.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-rose-500"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(null);
                            }}
                            className="rounded px-1.5 py-0.5 text-[11px] text-slate-400 hover:text-slate-200"
                          >
                            Keep
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
};
