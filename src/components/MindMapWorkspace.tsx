"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ListTree, Network } from "lucide-react";
import { Header } from "./Header";
import { TreePanel } from "./TreePanel";
import { MindMapCanvas } from "./MindMapCanvas";
import { IdeasInputModal } from "./IdeasInputModal";
import { ExportModal } from "./ExportModal";
import { BRAINSTORM_PRESETS, INITIAL_DEMO_TREE } from "@/lib/samples";
import {
  addChildNode,
  deleteNode,
  expandAncestorsOf,
  renameNode,
  setAllCollapsed,
  toggleNodeCollapsed,
} from "@/lib/tree-utils";
import type {
  ApiStatusResponse,
  LayoutMode,
  MindNode,
  OrganizeResponse,
  OrganizerSource,
} from "@/lib/types";

const STORAGE_KEY = "mindweave_workspace_v1";
const MAX_HISTORY = 40;

interface StoredWorkspace {
  tree: MindNode;
  rawText: string;
  centralTopic: string;
  summary: string;
  source: OrganizerSource;
  layoutMode: LayoutMode;
}

export function MindMapWorkspace() {
  const [tree, setTree] = useState<MindNode>(INITIAL_DEMO_TREE);
  const [history, setHistory] = useState<MindNode[]>([]);
  const [future, setFuture] = useState<MindNode[]>([]);

  const [rawText, setRawText] = useState(BRAINSTORM_PRESETS[0].rawText);
  const [centralTopic, setCentralTopic] = useState(BRAINSTORM_PRESETS[0].centralTopic);
  const [summary, setSummary] = useState(
    "Explore this sample mind map, or paste your own brainstorm to organize it with Google AI Studio."
  );
  const [source, setSource] = useState<OrganizerSource>("sample");

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [modelName, setModelName] = useState("gemini-3.5-flash-lite");

  const [layoutMode, setLayoutMode] = useState<LayoutMode>("balanced");
  const [showTreePanel, setShowTreePanel] = useState(true);
  const [mobileTab, setMobileTab] = useState<"map" | "tree">("map");

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    INITIAL_DEMO_TREE.id
  );
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [fitSignal, setFitSignal] = useState(0);
  const [focusNodeSignal, setFocusNodeSignal] = useState<{
    id: string;
    nonce: number;
  } | null>(null);

  const [inputOpen, setInputOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // Load saved workspace from localStorage after mount (prevents hydration mismatch)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StoredWorkspace>;
        if (parsed.tree && typeof parsed.tree.id === "string" && Array.isArray(parsed.tree.children)) {
          setTree(parsed.tree);
          setSelectedNodeId(parsed.tree.id);
          if (typeof parsed.rawText === "string") setRawText(parsed.rawText);
          if (typeof parsed.centralTopic === "string") setCentralTopic(parsed.centralTopic);
          if (typeof parsed.summary === "string") setSummary(parsed.summary);
          if (parsed.source) setSource(parsed.source);
          if (parsed.layoutMode === "balanced" || parsed.layoutMode === "right") {
            setLayoutMode(parsed.layoutMode);
          }
          setFitSignal((n) => n + 1);
        }
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist workspace safely
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: StoredWorkspace = {
        tree,
        rawText,
        centralTopic,
        summary,
        source,
        layoutMode,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage quota exceeded or unavailable
    }
  }, [hydrated, tree, rawText, centralTopic, summary, source, layoutMode]);

  // Query server for whether GEMINI_API_KEY is configured (boolean only, never leaks secret)
  useEffect(() => {
    fetch("/api/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ApiStatusResponse | null) => {
        if (data) {
          setAiConfigured(Boolean(data.aiConfigured));
          if (data.model) setModelName(data.model);
        }
      })
      .catch(() => {
        setAiConfigured(false);
      });
  }, []);

  const commitTreeMutation = useCallback(
    (updater: (current: MindNode) => MindNode) => {
      setTree((current) => {
        const next = updater(current);
        if (next === current) return current;
        setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), current]);
        setFuture([]);
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setFuture((f) => [tree, ...f.slice(0, MAX_HISTORY - 1)]);
      setTree(previous);
      setEditingNodeId(null);
      return prev.slice(0, -1);
    });
  }, [tree]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const [next, ...rest] = prev;
      setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), tree]);
      setTree(next);
      setEditingNodeId(null);
      return rest;
    });
  }, [tree]);

  // Global keyboard shortcuts (Undo/Redo & F2 rename)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (isInputFocused || inputOpen || exportOpen) return;

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        mod &&
        ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y")
      ) {
        e.preventDefault();
        handleRedo();
      } else if (e.key === "F2" && selectedNodeId) {
        e.preventDefault();
        setEditingNodeId(selectedNodeId);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo, selectedNodeId, inputOpen, exportOpen]);

  const handleOrganized = useCallback(
    (result: OrganizeResponse, nextRawText: string, nextTopic: string) => {
      setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), tree]);
      setFuture([]);
      setTree(result.tree);
      setRawText(nextRawText);
      setCentralTopic(nextTopic);
      setSummary(result.summary);
      setSource(result.source);
      if (result.model) setModelName(result.model);
      setSelectedNodeId(result.tree.id);
      setEditingNodeId(null);
      setFitSignal((n) => n + 1);
      showToast(
        result.source === "gemini"
          ? "Mind map organized with Google AI Studio!"
          : "Local preview generated (non-AI)."
      );
    },
    [tree, showToast]
  );

  const handleSelectFromTree = useCallback((id: string) => {
    setSelectedNodeId(id);
    setTree((current) => expandAncestorsOf(current, id));
    setFocusNodeSignal({ id, nonce: Date.now() });
  }, []);

  const handleSelectFromCanvas = useCallback((id: string) => {
    setSelectedNodeId(id);
  }, []);

  const handleCommitEdit = useCallback(
    (id: string, newLabel: string) => {
      setEditingNodeId(null);
      const cleaned = newLabel.trim();
      if (!cleaned) return;
      commitTreeMutation((current) => renameNode(current, id, cleaned));
    },
    [commitTreeMutation]
  );

  const handleToggleCollapse = useCallback(
    (id: string) => {
      commitTreeMutation((current) => toggleNodeCollapsed(current, id));
    },
    [commitTreeMutation]
  );

  const handleExpandAll = useCallback(() => {
    commitTreeMutation((current) => setAllCollapsed(current, false, 0, 0));
    setFitSignal((n) => n + 1);
  }, [commitTreeMutation]);

  const handleCollapseBranches = useCallback(() => {
    commitTreeMutation((current) => setAllCollapsed(current, true, 0, 1));
    setFitSignal((n) => n + 1);
  }, [commitTreeMutation]);

  const handleAddChild = useCallback(
    (parentId: string) => {
      let createdId = "";
      commitTreeMutation((current) => {
        const res = addChildNode(current, parentId, "New idea");
        createdId = res.newNodeId;
        return res.tree;
      });
      if (createdId) {
        setSelectedNodeId(createdId);
        setEditingNodeId(createdId);
      }
    },
    [commitTreeMutation]
  );

  const handleDeleteNode = useCallback(
    (id: string) => {
      if (id === tree.id) return;
      commitTreeMutation((current) => deleteNode(current, id));
      if (selectedNodeId === id) setSelectedNodeId(tree.id);
      if (editingNodeId === id) setEditingNodeId(null);
      showToast("Node deleted (Ctrl/Cmd+Z to undo)");
    },
    [commitTreeMutation, tree.id, selectedNodeId, editingNodeId, showToast]
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50">
      <Header
        source={source}
        modelName={modelName}
        aiConfigured={aiConfigured}
        canUndo={history.length > 0}
        canRedo={future.length > 0}
        showTreePanel={showTreePanel}
        onToggleTreePanel={() => setShowTreePanel((v) => !v)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenInput={() => setInputOpen(true)}
        onOpenExport={() => setExportOpen(true)}
      />

      {/* Mobile View Switcher */}
      <div className="lg:hidden shrink-0 border-b border-slate-200 bg-white px-3 py-1.5 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setMobileTab("map")}
          className={`flex-1 h-8 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            mobileTab === "map"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          Mind Map
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("tree")}
          className={`flex-1 h-8 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            mobileTab === "tree"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <ListTree className="w-3.5 h-3.5" />
          Indented Tree
        </button>
      </div>

      {/* Subtle summary bar */}
      {summary && (
        <div className="shrink-0 px-3 sm:px-5 py-1.5 border-b border-slate-200/80 bg-white/80 flex items-center justify-between gap-3 text-[11px] sm:text-xs text-slate-600">
          <p className="truncate">{summary}</p>
          <button
            type="button"
            onClick={() => setInputOpen(true)}
            className="text-indigo-600 hover:text-indigo-800 font-medium shrink-0 hover:underline"
          >
            Edit raw ideas
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <main className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Side-by-side Indented Tree View (Desktop toggleable, Mobile tabbed) */}
        <div
          className={`${
            mobileTab === "tree" ? "block w-full" : "hidden"
          } ${
            showTreePanel ? "lg:block lg:w-[330px] xl:w-[360px]" : "lg:hidden"
          } h-full shrink-0`}
        >
          <TreePanel
            tree={tree}
            selectedNodeId={selectedNodeId}
            editingNodeId={editingNodeId}
            onSelectNode={handleSelectFromTree}
            onStartEdit={setEditingNodeId}
            onCommitEdit={handleCommitEdit}
            onCancelEdit={() => setEditingNodeId(null)}
            onToggleCollapse={handleToggleCollapse}
            onAddChild={handleAddChild}
            onDeleteNode={handleDeleteNode}
            onExpandAll={handleExpandAll}
            onCollapseBranches={handleCollapseBranches}
          />
        </div>

        {/* Interactive Mind Map Canvas */}
        <div
          className={`${
            mobileTab === "map" ? "block" : "hidden"
          } lg:block flex-1 min-w-0 h-full`}
        >
          <MindMapCanvas
            tree={tree}
            layoutMode={layoutMode}
            selectedNodeId={selectedNodeId}
            editingNodeId={editingNodeId}
            fitSignal={fitSignal}
            focusNodeSignal={focusNodeSignal}
            onChangeLayoutMode={setLayoutMode}
            onSelectNode={handleSelectFromCanvas}
            onStartEdit={setEditingNodeId}
            onCommitEdit={handleCommitEdit}
            onCancelEdit={() => setEditingNodeId(null)}
            onToggleCollapse={handleToggleCollapse}
            onAddChild={handleAddChild}
            onDeleteNode={handleDeleteNode}
            onExpandAll={handleExpandAll}
            onCollapseBranches={handleCollapseBranches}
          />
        </div>

        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-medium shadow-lg pointer-events-none"
          >
            {toast}
          </div>
        )}
      </main>

      <IdeasInputModal
        isOpen={inputOpen}
        initialRawText={rawText}
        initialTopic={centralTopic}
        aiConfigured={aiConfigured}
        modelName={modelName}
        onClose={() => setInputOpen(false)}
        onOrganized={handleOrganized}
      />

      <ExportModal
        isOpen={exportOpen}
        tree={tree}
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
}
