"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, FileText, X } from "lucide-react";
import { exportMindMap, getExportFileMeta } from "@/lib/export";
import type { ExportFormat, MindNode } from "@/lib/types";

interface ExportModalProps {
  isOpen: boolean;
  tree: MindNode;
  onClose: () => void;
}

const FORMAT_TABS: Array<{ id: ExportFormat; label: string; desc: string }> = [
  { id: "tree", label: "Indented Tree", desc: "ASCII branch connectors" },
  { id: "markdown", label: "Markdown", desc: "Headings & nested lists" },
  { id: "outline", label: "Plain Outline", desc: "Clean 2-space indentation" },
  { id: "json", label: "JSON", desc: "Structured hierarchy data" },
];

export function ExportModal({ isOpen, tree, onClose }: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>("tree");
  const [respectCollapsed, setRespectCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);

  const output = useMemo(
    () => exportMindMap(tree, format, { respectCollapsed }),
    [tree, format, respectCollapsed]
  );

  const lineCount = useMemo(() => output.split("\n").length, [output]);

  if (!isOpen) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = output;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  function handleDownload() {
    const { filename, mimeType } = getExportFileMeta(tree.label, format);
    const blob = new Blob([output], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="export-modal-title"
                className="text-base font-semibold text-slate-900 leading-tight"
              >
                Export Mind Map as Text
              </h2>
              <p className="text-xs text-slate-500">
                Copy directly to your notes or download as a file.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close export modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Format tabs */}
        <div className="px-5 pt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100">
            {FORMAT_TABS.map((tab) => {
              const active = tab.id === format;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFormat(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    active
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                  title={tab.desc}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={respectCollapsed}
              onChange={(e) => setRespectCollapsed(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Respect collapsed branches
          </label>
        </div>

        {/* Preview */}
        <div className="px-5 py-4 flex-1 min-h-0 flex flex-col">
          <div className="relative flex-1 min-h-[220px] rounded-xl border border-slate-200 bg-slate-950 overflow-hidden flex flex-col">
            <div className="px-3.5 py-2 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-mono">
                {getExportFileMeta(tree.label, format).filename}
              </span>
              <span>
                {lineCount} {lineCount === 1 ? "line" : "lines"} · {output.length} chars
              </span>
            </div>
            <pre className="p-4 text-xs leading-relaxed font-mono text-slate-100 overflow-auto flex-1 whitespace-pre">
              {output}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 text-sm font-medium transition-colors"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-sm font-medium shadow-sm transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Text
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
