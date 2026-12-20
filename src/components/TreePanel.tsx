"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { getBranchTheme, ROOT_THEME } from "@/lib/palette";
import {
  buildBranchColorIndexMap,
  countDescendants,
  countTotalNodes,
  nodeMatchesQuery,
} from "@/lib/tree-utils";
import type { MindNode } from "@/lib/types";

interface TreePanelProps {
  tree: MindNode;
  selectedNodeId: string | null;
  editingNodeId: string | null;
  onSelectNode: (id: string) => void;
  onStartEdit: (id: string) => void;
  onCommitEdit: (id: string, newLabel: string) => void;
  onCancelEdit: () => void;
  onToggleCollapse: (id: string) => void;
  onAddChild: (parentId: string) => void;
  onDeleteNode: (id: string) => void;
  onExpandAll: () => void;
  onCollapseBranches: () => void;
}

interface TreeRowProps {
  node: MindNode;
  depth: number;
  branchIndex: number;
  query: string;
  selectedNodeId: string | null;
  editingNodeId: string | null;
  colorMap: Map<string, number>;
  onSelectNode: (id: string) => void;
  onStartEdit: (id: string) => void;
  onCommitEdit: (id: string, newLabel: string) => void;
  onCancelEdit: () => void;
  onToggleCollapse: (id: string) => void;
  onAddChild: (parentId: string) => void;
  onDeleteNode: (id: string) => void;
}

function TreeRow({
  node,
  depth,
  branchIndex,
  query,
  selectedNodeId,
  editingNodeId,
  colorMap,
  onSelectNode,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
  onToggleCollapse,
  onAddChild,
  onDeleteNode,
}: TreeRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(node.label);

  const isEditing = editingNodeId === node.id;
  const isSelected = selectedNodeId === node.id;
  const isRoot = depth === 0;
  const hasChildren = node.children.length > 0;
  const theme = isRoot ? ROOT_THEME : getBranchTheme(branchIndex);
  const trimmedQuery = query.trim().toLowerCase();
  const isDirectMatch =
    trimmedQuery.length > 0 && node.label.toLowerCase().includes(trimmedQuery);

  useEffect(() => {
    if (isEditing) {
      setDraft(node.label);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [isEditing, node.label]);

  const visibleChildren = useMemo(() => {
    if (node.collapsed && trimmedQuery.length === 0) return [];
    if (!trimmedQuery) return node.children;
    return node.children.filter((child) => nodeMatchesQuery(child, trimmedQuery));
  }, [node.children, node.collapsed, trimmedQuery]);

  const hiddenCount = node.collapsed ? countDescendants(node) : 0;

  return (
    <div className="select-none">
      <div
        role="treeitem"
        aria-expanded={hasChildren ? !node.collapsed : undefined}
        aria-selected={isSelected}
        onClick={() => onSelectNode(node.id)}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onStartEdit(node.id);
        }}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        className={`group relative flex items-center gap-1.5 pr-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
          isSelected
            ? "bg-indigo-50/90 text-slate-900"
            : isDirectMatch
            ? "bg-amber-50 text-slate-900"
            : "text-slate-700 hover:bg-slate-100/80"
        }`}
      >
        {/* Subtle vertical guide lines */}
        {depth > 0 &&
          Array.from({ length: depth }).map((_, i) => (
            <span
              key={i}
              aria-hidden="true"
              style={{ left: `${i * 16 + 15}px` }}
              className="absolute top-0 bottom-0 w-px bg-slate-200/80 pointer-events-none"
            />
          ))}

        {/* Expand/Collapse chevron */}
        <button
          type="button"
          disabled={!hasChildren}
          onClick={(e) => {
            e.stopPropagation();
            if (hasChildren) onToggleCollapse(node.id);
          }}
          className={`w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors ${
            hasChildren
              ? "text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
              : "opacity-0 pointer-events-none"
          }`}
          aria-label={node.collapsed ? `Expand ${node.label}` : `Collapse ${node.label}`}
        >
          {node.collapsed ? (
            <ChevronRight className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Color dot */}
        <span
          aria-hidden="true"
          style={{ backgroundColor: theme.accent }}
          className={`shrink-0 rounded-full ${
            isRoot ? "w-2.5 h-2.5" : depth === 1 ? "w-2 h-2" : "w-1.5 h-1.5"
          }`}
        />

        {/* Label or inline input */}
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={draft}
            maxLength={140}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              onCommitEdit(node.id, draft);
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                onCommitEdit(node.id, draft);
              } else if (e.key === "Escape") {
                onCancelEdit();
              }
            }}
            className="flex-1 min-w-0 h-6 px-1.5 rounded border border-indigo-400 bg-white text-xs sm:text-[13px] font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
          />
        ) : (
          <span
            className={`flex-1 min-w-0 truncate text-xs sm:text-[13px] ${
              isRoot
                ? "font-semibold text-slate-900"
                : depth === 1
                ? "font-medium text-slate-800"
                : "text-slate-700"
            }`}
            title={`${node.label} (double-click to rename)`}
          >
            {node.label}
          </span>
        )}

        {/* Hidden descendant pill */}
        {!isEditing && hiddenCount > 0 && trimmedQuery.length === 0 && (
          <span
            style={{
              backgroundColor: theme.bgSoft,
              color: theme.text,
              borderColor: theme.border,
            }}
            className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 leading-none"
          >
            +{hiddenCount}
          </span>
        )}

        {/* Quick hover actions */}
        {!isEditing && (
          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddChild(node.id);
              }}
              className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-white transition-colors"
              title="Add child node"
              aria-label={`Add child to ${node.label}`}
            >
              <Plus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStartEdit(node.id);
              }}
              className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-white transition-colors"
              title="Rename node"
              aria-label={`Rename ${node.label}`}
            >
              <Pencil className="w-3 h-3" />
            </button>
            {!isRoot && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteNode(node.id);
                }}
                className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-white transition-colors"
                title="Delete node"
                aria-label={`Delete ${node.label}`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {visibleChildren.length > 0 && (
        <div role="group">
          {visibleChildren.map((child) => (
            <TreeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              branchIndex={colorMap.get(child.id) ?? 0}
              query={query}
              selectedNodeId={selectedNodeId}
              editingNodeId={editingNodeId}
              colorMap={colorMap}
              onSelectNode={onSelectNode}
              onStartEdit={onStartEdit}
              onCommitEdit={onCommitEdit}
              onCancelEdit={onCancelEdit}
              onToggleCollapse={onToggleCollapse}
              onAddChild={onAddChild}
              onDeleteNode={onDeleteNode}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function TreePanel({
  tree,
  selectedNodeId,
  editingNodeId,
  onSelectNode,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
  onToggleCollapse,
  onAddChild,
  onDeleteNode,
  onExpandAll,
  onCollapseBranches,
}: TreePanelProps) {
  const [query, setQuery] = useState("");
  const colorMap = useMemo(() => buildBranchColorIndexMap(tree), [tree]);
  const totalNodes = useMemo(() => countTotalNodes(tree), [tree]);

  const hasMatches = useMemo(
    () => nodeMatchesQuery(tree, query),
    [tree, query]
  );

  return (
    <aside className="h-full flex flex-col bg-white border-r border-slate-200">
      {/* Panel Header */}
      <div className="px-3.5 pt-3.5 pb-2.5 border-b border-slate-100 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Indented Tree
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {tree.children.length} branches · {totalNodes} nodes
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onExpandAll}
              className="h-7 px-2 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-1 text-[11px] font-medium transition-colors"
              title="Expand all branches"
            >
              <ChevronsUpDown className="w-3.5 h-3.5" />
              <span>Expand</span>
            </button>
            <button
              type="button"
              onClick={onCollapseBranches}
              className="h-7 px-2 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-1 text-[11px] font-medium transition-colors"
              title="Collapse sub-branches"
            >
              <ChevronsDownUp className="w-3.5 h-3.5" />
              <span>Collapse</span>
            </button>
          </div>
        </div>

        {/* Search box */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter nodes..."
            className="w-full h-8 pl-8 pr-7 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition-all"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Clear filter"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tree Content */}
      <div className="flex-1 overflow-y-auto px-2 py-2.5" role="tree">
        {hasMatches ? (
          <TreeRow
            node={tree}
            depth={0}
            branchIndex={-1}
            query={query}
            selectedNodeId={selectedNodeId}
            editingNodeId={editingNodeId}
            colorMap={colorMap}
            onSelectNode={onSelectNode}
            onStartEdit={onStartEdit}
            onCommitEdit={onCommitEdit}
            onCancelEdit={onCancelEdit}
            onToggleCollapse={onToggleCollapse}
            onAddChild={onAddChild}
            onDeleteNode={onDeleteNode}
          />
        ) : (
          <div className="px-3 py-8 text-center">
            <p className="text-xs font-medium text-slate-500">
              No nodes match &ldquo;{query}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-2 text-xs text-indigo-600 hover:underline font-medium"
            >
              Clear filter
            </button>
          </div>
        )}
      </div>

      {/* Footer tip */}
      <div className="px-3.5 py-2 border-t border-slate-100 bg-slate-50/70 text-[11px] text-slate-500 shrink-0">
        Tip: Double-click any node to rename, or hover to add/remove.
      </div>
    </aside>
  );
}
