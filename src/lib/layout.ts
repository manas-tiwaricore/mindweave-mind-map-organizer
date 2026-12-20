import { LayoutMode, MindNode } from "./types";
import { countDescendants } from "./tree-utils";

export interface PositionedNode {
  node: MindNode;
  x: number; // Left edge in world coords
  y: number; // Vertical center in world coords
  width: number;
  height: number;
  depth: number;
  side: "center" | "left" | "right";
  branchIndex: number; // -1 for root
  hiddenCount: number; // Descendants hidden when collapsed
}

export interface PositionedEdge {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  side: "left" | "right";
  branchIndex: number;
  depth: number;
}

export interface MapLayout {
  nodes: PositionedNode[];
  edges: PositionedEdge[];
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
  };
}

const HORIZONTAL_GAP = 68;
const ROOT_HORIZONTAL_GAP = 86;
const VERTICAL_GAP = 16;
const BRANCH_GROUP_GAP = 28;

function estimateNodeSize(label: string, depth: number): { width: number; height: number } {
  const len = label.length;
  if (depth === 0) {
    const width = Math.min(280, Math.max(176, len * 8.6 + 52));
    const lines = Math.max(1, Math.ceil((len * 8.6) / (width - 44)));
    return { width: Math.round(width), height: Math.max(58, lines * 22 + 30) };
  }
  if (depth === 1) {
    const width = Math.min(248, Math.max(146, len * 7.8 + 44));
    const lines = Math.max(1, Math.ceil((len * 7.8) / (width - 40)));
    return { width: Math.round(width), height: Math.max(46, lines * 20 + 22) };
  }
  const width = Math.min(232, Math.max(128, len * 7.1 + 38));
  const lines = Math.max(1, Math.ceil((len * 7.1) / (width - 34)));
  return { width: Math.round(width), height: Math.max(38, lines * 18 + 18) };
}

function measureSubtreeHeight(node: MindNode, depth: number): number {
  const selfSize = estimateNodeSize(node.label, depth);
  if (node.collapsed || node.children.length === 0) {
    return selfSize.height;
  }
  let total = 0;
  node.children.forEach((child, idx) => {
    total += measureSubtreeHeight(child, depth + 1);
    if (idx < node.children.length - 1) {
      total += depth === 0 ? BRANCH_GROUP_GAP : VERTICAL_GAP;
    }
  });
  return Math.max(selfSize.height, total);
}

export function computeMindMapLayout(root: MindNode, mode: LayoutMode): MapLayout {
  const nodes: PositionedNode[] = [];
  const edges: PositionedEdge[] = [];

  const rootSize = estimateNodeSize(root.label, 0);
  const rootPositioned: PositionedNode = {
    node: root,
    x: -rootSize.width / 2,
    y: 0,
    width: rootSize.width,
    height: rootSize.height,
    depth: 0,
    side: "center",
    branchIndex: -1,
    hiddenCount: root.collapsed ? countDescendants(root) : 0,
  };
  nodes.push(rootPositioned);

  function layoutSubtree(
    node: MindNode,
    parentAnchorX: number,
    parentY: number,
    centerY: number,
    depth: number,
    side: "left" | "right",
    branchIndex: number
  ) {
    const size = estimateNodeSize(node.label, depth);
    const gap = depth === 1 ? ROOT_HORIZONTAL_GAP : HORIZONTAL_GAP;
    const x = side === "right" ? parentAnchorX + gap : parentAnchorX - gap - size.width;

    const positioned: PositionedNode = {
      node,
      x,
      y: centerY,
      width: size.width,
      height: size.height,
      depth,
      side,
      branchIndex,
      hiddenCount: node.collapsed ? countDescendants(node) : 0,
    };
    nodes.push(positioned);

    const edgeToX = side === "right" ? x : x + size.width;
    edges.push({
      id: `${node.id}-edge`,
      fromX: parentAnchorX,
      fromY: parentY,
      toX: edgeToX,
      toY: centerY,
      side,
      branchIndex,
      depth,
    });

    if (node.collapsed || node.children.length === 0) return;

    const childHeights = node.children.map((child) => measureSubtreeHeight(child, depth + 1));
    const totalHeight =
      childHeights.reduce((sum, h) => sum + h, 0) +
      Math.max(0, node.children.length - 1) * VERTICAL_GAP;

    let cursorY = centerY - totalHeight / 2;
    const nextAnchorX = side === "right" ? x + size.width : x;

    node.children.forEach((child, idx) => {
      const h = childHeights[idx];
      const childCenterY = cursorY + h / 2;
      layoutSubtree(child, nextAnchorX, centerY, childCenterY, depth + 1, side, branchIndex);
      cursorY += h + VERTICAL_GAP;
    });
  }

  if (!root.collapsed && root.children.length > 0) {
    const indexedBranches = root.children.map((child, branchIndex) => ({
      child,
      branchIndex,
      height: measureSubtreeHeight(child, 1),
    }));

    const rightBranches: typeof indexedBranches = [];
    const leftBranches: typeof indexedBranches = [];

    if (mode === "right") {
      rightBranches.push(...indexedBranches);
    } else {
      // Greedy height balance so left & right feel symmetrical
      let rightWeight = 0;
      let leftWeight = 0;
      for (const item of indexedBranches) {
        if (rightBranches.length === 0 || rightWeight <= leftWeight) {
          rightBranches.push(item);
          rightWeight += item.height + BRANCH_GROUP_GAP;
        } else {
          leftBranches.push(item);
          leftWeight += item.height + BRANCH_GROUP_GAP;
        }
      }
    }

    const layoutSide = (items: typeof indexedBranches, side: "left" | "right") => {
      if (items.length === 0) return;
      const totalHeight =
        items.reduce((sum, item) => sum + item.height, 0) +
        Math.max(0, items.length - 1) * BRANCH_GROUP_GAP;
      let cursorY = -totalHeight / 2;
      const anchorX = side === "right" ? rootSize.width / 2 : -rootSize.width / 2;

      items.forEach((item) => {
        const centerY = cursorY + item.height / 2;
        layoutSubtree(item.child, anchorX, 0, centerY, 1, side, item.branchIndex);
        cursorY += item.height + BRANCH_GROUP_GAP;
      });
    };

    layoutSide(rightBranches, "right");
    layoutSide(leftBranches, "left");
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    maxX = Math.max(maxX, n.x + n.width);
    minY = Math.min(minY, n.y - n.height / 2);
    maxY = Math.max(maxY, n.y + n.height / 2);
  }

  const padding = 80;
  return {
    nodes,
    edges,
    bounds: {
      minX: minX - padding,
      maxX: maxX + padding,
      minY: minY - padding,
      maxY: maxY + padding,
      width: maxX - minX + padding * 2,
      height: maxY - minY + padding * 2,
    },
  };
}
