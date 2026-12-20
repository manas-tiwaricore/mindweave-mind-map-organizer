"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  GitFork,
  Maximize2,
  Minus,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { computeMindMapLayout, type PositionedNode } from "@/lib/layout";
import { getBranchTheme, ROOT_THEME } from "@/lib/palette";
import type { LayoutMode, MindNode } from "@/lib/types";

interface MindMapCanvasProps {
  tree: MindNode;
  layoutMode: LayoutMode;
  selectedNodeId: string | null;
  editingNodeId: string | null;
  fitSignal: number;
  focusNodeSignal: { id: string; nonce: number } | null;
  onChangeLayoutMode: (mode: LayoutMode) => void;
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

const MIN_SCALE = 0.28;
const MAX_SCALE = 2.1;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function buildEdgePath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): string {
  const dx = Math.abs(toX - fromX);
  const cpOffset = Math.max(28, dx * 0.52);
  const dir = toX >= fromX ? 1 : -1;
  return `M ${fromX} ${fromY} C ${fromX + cpOffset * dir} ${fromY}, ${
    toX - cpOffset * dir
  } ${toY}, ${toX} ${toY}`;
}

interface NodeCardProps {
  item: PositionedNode;
  isSelected: boolean;
  isEditing: boolean;
  onSelect: () => void;
  onStartEdit: () => void;
  onCommitEdit: (label: string) => void;
  onCancelEdit: () => void;
  onToggleCollapse: () => void;
  onAddChild: () => void;
  onDelete: () => void;
}

function NodeCard({
  item,
  isSelected,
  isEditing,
  onSelect,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
  onToggleCollapse,
  onAddChild,
  onDelete,
}: NodeCardProps) {
  const { node, x, y, width, height, depth, side, branchIndex, hiddenCount } = item;
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(node.label);

  const isRoot = depth === 0;
  const hasChildren = node.children.length > 0;
  const theme = isRoot ? ROOT_THEME : getBranchTheme(branchIndex);

  useEffect(() => {
    if (isEditing) {
      setDraft(node.label);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [isEditing, node.label]);

  const cardStyle: React.CSSProperties = {
    position: "absolute",
    left: x,
    top: y - height / 2,
    width,
    minHeight: height,
    borderColor: isSelected ? theme.accent : isRoot ? theme.accent : theme.border,
    boxShadow: isSelected
      ? `0 0 0 3px ${theme.ring}, 0 10px 25px -5px rgba(15, 23, 42, 0.14)`
      : isRoot
      ? "0 12px 28px -8px rgba(15, 23, 42, 0.35)"
      : "0 2px 10px -2px rgba(15, 23, 42, 0.08)",
  };

  // Collapse pill positioning on the outer edge of the node
  const toggleSideStyle: React.CSSProperties =
    side === "left"
      ? { left: -12, top: "50%", transform: "translateY(-50%)" }
      : { right: -12, top: "50%", transform: "translateY(-50%)" };

  return (
    <div
      data-mind-node="true"
      style={cardStyle}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onStartEdit();
      }}
      className={`group rounded-xl border transition-[box-shadow,border-color] duration-150 flex items-center cursor-pointer select-none ${
        isRoot
          ? "bg-slate-900 text-white px-4 py-2.5 justify-center text-center"
          : depth === 1
          ? "bg-white text-slate-900 px-3.5 py-2"
          : "bg-white/95 text-slate-800 px-3 py-1.5"
      }`}
    >
      {/* Accent bar for depth 1 branches */}
      {depth === 1 && (
        <span
          aria-hidden="true"
          style={{ backgroundColor: theme.accent }}
          className={`absolute top-2 bottom-2 w-1 rounded-full ${
            side === "left" ? "right-0 rounded-r-none" : "left-0 rounded-l-none"
          }`}
        />
      )}

      {/* Dot indicator for deeper nodes */}
      {depth >= 2 && (
        <span
          aria-hidden="true"
          style={{ backgroundColor: theme.accent }}
          className="w-2 h-2 rounded-full shrink-0 mr-2"
        />
      )}

      {/* Label or Inline editor */}
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={draft}
          maxLength={140}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => onCommitEdit(draft)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              onCommitEdit(draft);
            } else if (e.key === "Escape") {
              onCancelEdit();
            }
          }}
          className={`w-full rounded-md px-1.5 py-0.5 text-sm font-medium focus:outline-none focus:ring-2 ${
            isRoot
              ? "bg-slate-800 text-white border border-slate-500 focus:ring-indigo-400 text-center"
              : "bg-indigo-50/70 text-slate-900 border border-indigo-400 focus:ring-indigo-500/30"
          }`}
        />
      ) : (
        <span
          className={`leading-snug break-words w-full ${
            isRoot
              ? "text-[15px] font-semibold tracking-tight"
              : depth === 1
              ? "text-[13.5px] font-semibold text-slate-900"
              : "text-[12.5px] font-medium text-slate-700"
          }`}
        >
          {node.label}
        </span>
      )}

      {/* Hover action toolbar floating above the card */}
      {!isEditing && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute -top-8 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center gap-0.5 px-1 py-0.5 rounded-lg bg-slate-900 text-white shadow-lg z-20"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddChild();
            }}
            className="w-6 h-6 rounded hover:bg-slate-700 flex items-center justify-center transition-colors"
            title="Add child node"
            aria-label={`Add child to ${node.label}`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onStartEdit();
            }}
            className="w-6 h-6 rounded hover:bg-slate-700 flex items-center justify-center transition-colors"
            title="Rename node (double-click)"
            aria-label={`Rename ${node.label}`}
          >
            <Pencil className="w-3 h-3" />
          </button>
          {!isRoot && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="w-6 h-6 rounded hover:bg-rose-600 flex items-center justify-center transition-colors"
              title="Delete node"
              aria-label={`Delete ${node.label}`}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Collapse / Expand toggle badge */}
      {hasChildren && !isRoot && (
        <button
          type="button"
          data-mind-node="true"
          style={{
            ...toggleSideStyle,
            backgroundColor: node.collapsed ? theme.accent : "#ffffff",
            borderColor: theme.accent,
            color: node.collapsed ? "#ffffff" : theme.accent,
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCollapse();
          }}
          className="absolute z-10 min-w-[22px] h-[22px] px-1 rounded-full border-2 flex items-center justify-center text-[10px] font-bold shadow-sm hover:scale-110 transition-transform"
          title={node.collapsed ? `Expand (${hiddenCount} hidden)` : "Collapse branch"}
          aria-label={node.collapsed ? `Expand ${node.label}` : `Collapse ${node.label}`}
        >
          {node.collapsed ? (
            hiddenCount
          ) : side === "left" ? (
            <ChevronRight className="w-3 h-3 stroke-[2.5]" />
          ) : (
            <ChevronLeft className="w-3 h-3 stroke-[2.5]" />
          )}
        </button>
      )}
    </div>
  );
}

export function MindMapCanvas({
  tree,
  layoutMode,
  selectedNodeId,
  editingNodeId,
  fitSignal,
  focusNodeSignal,
  onChangeLayoutMode,
  onSelectNode,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
  onToggleCollapse,
  onAddChild,
  onDeleteNode,
  onExpandAll,
  onCollapseBranches,
}: MindMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const panState = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const layout = useMemo(
    () => computeMindMapLayout(tree, layoutMode),
    [tree, layoutMode]
  );

  const fitToView = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const { bounds } = layout;
    const scaleX = rect.width / bounds.width;
    const scaleY = rect.height / bounds.height;
    const nextScale = clamp(Math.min(scaleX, scaleY, 1.05), MIN_SCALE, MAX_SCALE);

    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;

    setViewport({
      scale: nextScale,
      x: rect.width / 2 - centerX * nextScale,
      y: rect.height / 2 - centerY * nextScale,
    });
  }, [layout]);

  // Fit on initial mount, when layout mode switches, or when a new map loads
  useEffect(() => {
    const raf = requestAnimationFrame(fitToView);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitSignal, layoutMode]);

  // Re-center gracefully when user clicks a node from the tree view
  useEffect(() => {
    if (!focusNodeSignal) return;
    const el = containerRef.current;
    if (!el) return;
    const target = layout.nodes.find((n) => n.node.id === focusNodeSignal.id);
    if (!target) return;

    const rect = el.getBoundingClientRect();
    const nodeCenterX = target.x + target.width / 2;
    const nodeCenterY = target.y;

    setViewport((prev) => ({
      ...prev,
      x: rect.width / 2 - nodeCenterX * prev.scale,
      y: rect.height / 2 - nodeCenterY * prev.scale,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusNodeSignal?.nonce]);

  function zoomBy(factor: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pivotX = rect.width / 2;
    const pivotY = rect.height / 2;

    setViewport((prev) => {
      const nextScale = clamp(prev.scale * factor, MIN_SCALE, MAX_SCALE);
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        x: pivotX - (pivotX - prev.x) * ratio,
        y: pivotY - (pivotY - prev.y) * ratio,
      };
    });
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Gentle zoom on scroll wheel / trackpad pinch
    const delta = -e.deltaY;
    const zoomFactor = Math.exp(delta * (e.ctrlKey ? 0.008 : 0.0018));

    setViewport((prev) => {
      const nextScale = clamp(prev.scale * zoomFactor, MIN_SCALE, MAX_SCALE);
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        x: mouseX - (mouseX - prev.x) * ratio,
        y: mouseY - (mouseY - prev.y) * ratio,
      };
    });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-mind-node='true']") || target.closest("[data-toolbar='true']")) {
      return;
    }
    setIsPanning(true);
    panState.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: viewport.x,
      originY: viewport.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!panState.current) return;
    const dx = e.clientX - panState.current.startX;
    const dy = e.clientY - panState.current.startY;
    setViewport((prev) => ({
      ...prev,
      x: panState.current!.originX + dx,
      y: panState.current!.originY + dy,
    }));
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!panState.current) return;
    panState.current = null;
    setIsPanning(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative w-full h-full overflow-hidden dot-grid-canvas touch-none ${
        isPanning ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      {/* Transformed World Layer */}
      <div
        style={{
          transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.scale})`,
          transformOrigin: "0 0",
        }}
        className="absolute top-0 left-0 will-change-transform"
      >
        {/* SVG Connectors */}
        <svg
          width="1"
          height="1"
          style={{ overflow: "visible", position: "absolute", left: 0, top: 0 }}
          className="pointer-events-none"
        >
          {layout.edges.map((edge) => {
            const theme = getBranchTheme(edge.branchIndex);
            const path = buildEdgePath(edge.fromX, edge.fromY, edge.toX, edge.toY);
            const strokeWidth = edge.depth === 1 ? 2.6 : 1.8;
            return (
              <path
                key={edge.id}
                d={path}
                fill="none"
                stroke={theme.accent}
                strokeWidth={strokeWidth}
                strokeOpacity={edge.depth === 1 ? 0.85 : 0.6}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Interactive Node Cards */}
        {layout.nodes.map((item) => (
          <NodeCard
            key={item.node.id}
            item={item}
            isSelected={selectedNodeId === item.node.id}
            isEditing={editingNodeId === item.node.id}
            onSelect={() => onSelectNode(item.node.id)}
            onStartEdit={() => onStartEdit(item.node.id)}
            onCommitEdit={(label) => onCommitEdit(item.node.id, label)}
            onCancelEdit={onCancelEdit}
            onToggleCollapse={() => onToggleCollapse(item.node.id)}
            onAddChild={() => onAddChild(item.node.id)}
            onDelete={() => onDeleteNode(item.node.id)}
          />
        ))}
      </div>

      {/* Top-right Layout & Collapse Controls */}
      <div
        data-toolbar="true"
        className="absolute top-3 right-3 z-20 flex items-center gap-1.5 rounded-xl bg-white/95 backdrop-blur border border-slate-200 shadow-sm p-1"
      >
        <button
          type="button"
          onClick={() =>
            onChangeLayoutMode(layoutMode === "balanced" ? "right" : "balanced")
          }
          className="h-7 px-2.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 transition-colors"
          title="Switch between balanced radial and right-expanding tree layout"
        >
          <GitFork className="w-3.5 h-3.5 text-indigo-600" />
          <span className="hidden sm:inline">
            {layoutMode === "balanced" ? "Balanced" : "Horizontal"}
          </span>
        </button>

        <span className="w-px h-4 bg-slate-200" />

        <button
          type="button"
          onClick={onExpandAll}
          className="h-7 w-7 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition-colors"
          title="Expand all branches"
          aria-label="Expand all branches"
        >
          <ChevronsUpDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onCollapseBranches}
          className="h-7 w-7 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition-colors"
          title="Collapse sub-branches"
          aria-label="Collapse sub-branches"
        >
          <ChevronsDownUp className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom-right Zoom Controls */}
      <div
        data-toolbar="true"
        className="absolute bottom-3 right-3 z-20 flex items-center gap-0.5 rounded-xl bg-white/95 backdrop-blur border border-slate-200 shadow-sm p-1"
      >
        <button
          type="button"
          onClick={() => zoomBy(0.84)}
          className="h-7 w-7 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition-colors"
          title="Zoom out"
          aria-label="Zoom out"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToView}
          className="h-7 px-2 rounded-lg text-[11px] font-mono font-medium text-slate-600 hover:bg-slate-100 min-w-[46px] transition-colors"
          title="Reset zoom and fit to view"
        >
          {Math.round(viewport.scale * 100)}%
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1.19)}
          className="h-7 w-7 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition-colors"
          title="Zoom in"
          aria-label="Zoom in"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-slate-200 mx-0.5" />
        <button
          type="button"
          onClick={fitToView}
          className="h-7 px-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1 transition-colors"
          title="Fit mind map to viewport"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Fit</span>
        </button>
      </div>

      {/* Subtle Bottom-left hint */}
      <div
        data-toolbar="true"
        className="hidden sm:flex absolute bottom-3 left-3 z-20 items-center gap-2 rounded-lg bg-white/85 backdrop-blur border border-slate-200/80 px-2.5 py-1.5 text-[11px] text-slate-500 shadow-sm pointer-events-none"
      >
        <span>Drag canvas to pan</span>
        <span className="text-slate-300">·</span>
        <span>Scroll to zoom</span>
        <span className="text-slate-300">·</span>
        <span>Double-click node to rename</span>
      </div>
    </div>
  );
}
