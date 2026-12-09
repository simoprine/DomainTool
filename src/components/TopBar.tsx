import React from 'react';
import { ArrowDownUp } from 'lucide-react';

interface TopBarProps {
  onOpenImportExport: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenImportExport,
  onJumpToSection,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0B0F17]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#workspace-top"
          onClick={(e) => {
            e.preventDefault();
            onJumpToSection('workspace-top');
          }}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
        >
          DomainRadar Telemetry
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Workspace navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
        >
          <button
            type="button"
            onClick={() => onJumpToSection('workspace-top')}
            className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          >
            Workspace
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('modules-grid')}
            className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          >
            Inspection Modules
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenImportExport}
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <ArrowDownUp className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
            <span>JSON Export / Import</span>
          </button>
        </div>
      </div>
    </header>
  );
};
