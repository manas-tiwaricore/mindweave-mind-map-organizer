"use client";

import {
  Download,
  GitBranch,
  Redo2,
  Sparkles,
  Undo2,
  PanelLeft,
} from "lucide-react";
import type { OrganizerSource } from "@/lib/types";

interface HeaderProps {
  source: OrganizerSource;
  modelName: string;
  aiConfigured: boolean | null;
  canUndo: boolean;
  canRedo: boolean;
  showTreePanel: boolean;
  onToggleTreePanel: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenInput: () => void;
  onOpenExport: () => void;
}

export function Header({
  source,
  modelName,
  aiConfigured,
  canUndo,
  canRedo,
  showTreePanel,
  onToggleTreePanel,
  onUndo,
  onRedo,
  onOpenInput,
  onOpenExport,
}: HeaderProps) {
  const sourceBadge =
    source === "gemini"
      ? {
          label: `AI · ${modelName}`,
          className: "bg-indigo-50 text-indigo-700 border-indigo-200",
        }
      : source === "local-fallback"
      ? {
          label: "Local Preview",
          className: "bg-amber-50 text-amber-800 border-amber-200",
        }
      : {
          label: "Sample Map",
          className: "bg-slate-100 text-slate-600 border-slate-200",
        };

  return (
    <header className="h-14 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur px-3 sm:px-5 flex items-center justify-between gap-2 z-30">
      {/* Brand */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shadow-sm shrink-0">
          <GitBranch className="w-4 h-4" />
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-slate-900 tracking-tight text-sm sm:text-base truncate">
            MindWeave
          </span>
          <span
            className={`hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${sourceBadge.className}`}
            title={
              aiConfigured === false
                ? "Add GEMINI_API_KEY in .env.local to enable Google AI Studio"
                : undefined
            }
          >
            {sourceBadge.label}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleTreePanel}
          className={`hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors ${
            showTreePanel
              ? "bg-slate-100 text-slate-900 border-slate-300"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
          title="Toggle indented tree panel"
        >
          <PanelLeft className="w-3.5 h-3.5" />
          <span>Tree View</span>
        </button>

        <div className="hidden sm:flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
            title="Undo (Ctrl/Cmd+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
            title="Redo (Ctrl/Cmd+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 text-xs sm:text-sm font-medium transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>

        <button
          type="button"
          onClick={onOpenInput}
          className="inline-flex items-center gap-1.5 h-8 px-3 sm:px-3.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800 text-xs sm:text-sm font-medium shadow-sm transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Organize Ideas</span>
        </button>
      </div>
    </header>
  );
}
