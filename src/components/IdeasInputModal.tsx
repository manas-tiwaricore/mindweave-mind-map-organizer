"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Sparkles, Wand2, X } from "lucide-react";
import { BRAINSTORM_PRESETS } from "@/lib/samples";
import type { OrganizeResponse } from "@/lib/types";

interface IdeasInputModalProps {
  isOpen: boolean;
  initialRawText: string;
  initialTopic: string;
  aiConfigured: boolean | null;
  modelName: string;
  onClose: () => void;
  onOrganized: (
    result: OrganizeResponse,
    rawText: string,
    centralTopic: string
  ) => void;
}

const MAX_CHARS = 15000;

export function IdeasInputModal({
  isOpen,
  initialRawText,
  initialTopic,
  aiConfigured,
  modelName,
  onClose,
  onOrganized,
}: IdeasInputModalProps) {
  const [rawText, setRawText] = useState(initialRawText);
  const [centralTopic, setCentralTopic] = useState(initialTopic);
  const [isLoading, setIsLoading] = useState<"gemini" | "local" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRawText(initialRawText);
      setCentralTopic(initialTopic);
      setError(null);
    }
  }, [isOpen, initialRawText, initialTopic]);

  if (!isOpen) return null;

  const trimmedLen = rawText.trim().length;
  const charCount = rawText.length;

  async function submit(mode: "gemini" | "local") {
    if (trimmedLen < 5) {
      setError("Please paste at least a short list of ideas (5+ characters).");
      return;
    }
    if (charCount > MAX_CHARS) {
      setError(`Please keep your brainstorm under ${MAX_CHARS.toLocaleString()} characters.`);
      return;
    }

    setError(null);
    setIsLoading(mode);

    try {
      const endpoint = mode === "local" ? "/api/organize?mode=local" : "/api/organize";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: rawText.trim(),
          centralTopic: centralTopic.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Something went wrong while organizing your ideas.");
        return;
      }

      onOrganized(data as OrganizeResponse, rawText, centralTopic);
      onClose();
    } catch {
      setError("Network error. Please verify the local server is running and try again.");
    } finally {
      setIsLoading(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ideas-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="ideas-modal-title"
                className="text-base font-semibold text-slate-900 leading-tight"
              >
                Organize Brainstorm Ideas
              </h2>
              <p className="text-xs text-slate-500">
                Paste a messy list of thoughts — Google AI Studio groups them into a clean hierarchy.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isLoading !== null}
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* AI status indicator */}
          {aiConfigured === true && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Google AI Studio connected (<span className="font-mono">{modelName}</span>).
              </span>
            </div>
          )}
          {aiConfigured === false && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">GEMINI_API_KEY not configured yet.</p>
                <p className="text-amber-800 mt-0.5">
                  Copy <code className="font-mono bg-amber-100/80 px-1 rounded">.env.example</code> to{" "}
                  <code className="font-mono bg-amber-100/80 px-1 rounded">.env.local</code>, add your Google AI Studio key, and restart the server. You can also try the local non-AI preview below.
                </p>
              </div>
            </div>
          )}

          {/* Presets */}
          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">
              Try a sample brainstorm:
            </p>
            <div className="flex flex-wrap gap-2">
              {BRAINSTORM_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isLoading !== null}
                  onClick={() => {
                    setCentralTopic(preset.centralTopic);
                    setRawText(preset.rawText);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 text-xs font-medium text-slate-700 transition-colors"
                >
                  <span>{preset.title}</span>
                  <span className="text-[10px] text-slate-400">· {preset.category}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Central topic optional override */}
          <div>
            <label
              htmlFor="central-topic-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Central Topic{" "}
              <span className="font-normal text-slate-400">(optional — auto-detected if blank)</span>
            </label>
            <input
              id="central-topic-input"
              type="text"
              value={centralTopic}
              onChange={(e) => setCentralTopic(e.target.value)}
              maxLength={100}
              placeholder="e.g., Sustainable Campus Plan"
              disabled={isLoading !== null}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
            />
          </div>

          {/* Ideas textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="raw-ideas-textarea"
                className="text-xs font-medium text-slate-700"
              >
                Your Brainstorm List
              </label>
              <span
                className={`text-[11px] font-mono ${
                  charCount > MAX_CHARS ? "text-rose-600 font-semibold" : "text-slate-400"
                }`}
              >
                {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
              </span>
            </div>
            <textarea
              id="raw-ideas-textarea"
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                if (error) setError(null);
              }}
              rows={9}
              disabled={isLoading !== null}
              placeholder={
                "Paste bullets, rough notes, numbered lists, or comma-separated ideas...\n\n- research paper intro\n- survey classmates\n- compare renewable costs\n- design poster slides"
              }
              className="w-full p-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={isLoading !== null}
            onClick={() => submit("local")}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 text-xs sm:text-sm font-medium transition-colors"
            title="Group ideas locally by keywords without calling Google AI Studio"
          >
            {isLoading === "local" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" />
            )}
            <span>Local Preview</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isLoading !== null}
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoading !== null}
              onClick={() => submit("gemini")}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 text-sm font-medium shadow-sm transition-colors"
            >
              {isLoading === "gemini" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Organizing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Organize with AI</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
