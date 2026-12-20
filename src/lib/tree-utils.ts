import { MindNode, RawMindNode } from "./types";

let idCounter = 0;

export function createNodeId(prefix = "node"): string {
  idCounter += 1;
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${idCounter}-${rand}`;
}

export function normalizeRawTree(
  raw: RawMindNode,
  depth = 0,
  maxDepth = 5
): MindNode {
  const safeLabel = raw.label.replace(/\s+/g, " ").trim().slice(0, 140) || "Untitled";
  const children =
    depth >= maxDepth
      ? []
      : (raw.children ?? [])
          .filter((child) => child && typeof child.label === "string" && child.label.trim().length > 0)
          .map((child) => normalizeRawTree(child, depth + 1, maxDepth));

  return {
    id: createNodeId(depth === 0 ? "root" : `d${depth}`),
    label: safeLabel,
    collapsed: false,
    children,
  };
}

export function countDescendants(node: MindNode): number {
  let count = 0;
  for (const child of node.children) {
    count += 1 + countDescendants(child);
  }
  return count;
}

export function countTotalNodes(node: MindNode): number {
  return 1 + countDescendants(node);
}

export function getMaxDepth(node: MindNode, depth = 0): number {
  if (node.children.length === 0) return depth;
  let max = depth;
  for (const child of node.children) {
    const childMax = getMaxDepth(child, depth + 1);
    if (childMax > max) max = childMax;
  }
  return max;
}

export function findNodeById(root: MindNode, id: string): MindNode | null {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findNodeById(child, id);
    if (found) return found;
  }
  return null;
}

export function findParentId(root: MindNode, targetId: string): string | null {
  for (const child of root.children) {
    if (child.id === targetId) return root.id;
    const found = findParentId(child, targetId);
    if (found) return found;
  }
  return null;
}

export function findAncestorIds(root: MindNode, targetId: string): string[] {
  const path: string[] = [];
  function walk(node: MindNode): boolean {
    if (node.id === targetId) return true;
    for (const child of node.children) {
      if (walk(child)) {
        path.push(node.id);
        return true;
      }
    }
    return false;
  }
  walk(root);
  return path;
}

export function renameNode(root: MindNode, targetId: string, newLabel: string): MindNode {
  const cleaned = newLabel.replace(/\s+/g, " ").trim().slice(0, 140);
  if (!cleaned) return root;

  if (root.id === targetId) {
    return { ...root, label: cleaned };
  }

  let changed = false;
  const nextChildren = root.children.map((child) => {
    const updated = renameNode(child, targetId, cleaned);
    if (updated !== child) changed = true;
    return updated;
  });

  return changed ? { ...root, children: nextChildren } : root;
}

export function toggleNodeCollapsed(root: MindNode, targetId: string): MindNode {
  if (root.id === targetId) {
    if (root.children.length === 0) return root;
    return { ...root, collapsed: !root.collapsed };
  }

  let changed = false;
  const nextChildren = root.children.map((child) => {
    const updated = toggleNodeCollapsed(child, targetId);
    if (updated !== child) changed = true;
    return updated;
  });

  return changed ? { ...root, children: nextChildren } : root;
}

export function setAllCollapsed(
  root: MindNode,
  collapsed: boolean,
  depth = 0,
  minDepth = 1
): MindNode {
  const nextChildren = root.children.map((child) =>
    setAllCollapsed(child, collapsed, depth + 1, minDepth)
  );
  const shouldCollapse = depth >= minDepth && nextChildren.length > 0 ? collapsed : false;

  return {
    ...root,
    collapsed: shouldCollapse,
    children: nextChildren,
  };
}

export function expandAncestorsOf(root: MindNode, targetId: string): MindNode {
  const ancestors = new Set(findAncestorIds(root, targetId));
  if (ancestors.size === 0) return root;

  function walk(node: MindNode): MindNode {
    const nextChildren = node.children.map(walk);
    if (ancestors.has(node.id) && node.collapsed) {
      return { ...node, collapsed: false, children: nextChildren };
    }
    return { ...node, children: nextChildren };
  }

  return walk(root);
}

export function addChildNode(
  root: MindNode,
  parentId: string,
  label = "New idea"
): { tree: MindNode; newNodeId: string } {
  const newNodeId = createNodeId("new");

  function walk(node: MindNode): MindNode {
    if (node.id === parentId) {
      return {
        ...node,
        collapsed: false,
        children: [
          ...node.children,
          { id: newNodeId, label, collapsed: false, children: [] },
        ],
      };
    }
    let changed = false;
    const nextChildren = node.children.map((child) => {
      const updated = walk(child);
      if (updated !== child) changed = true;
      return updated;
    });
    return changed ? { ...node, children: nextChildren } : node;
  }

  return { tree: walk(root), newNodeId };
}

export function deleteNode(root: MindNode, targetId: string): MindNode {
  if (root.id === targetId) return root; // Never delete root

  const filtered = root.children.filter((child) => child.id !== targetId);
  if (filtered.length !== root.children.length) {
    return { ...root, children: filtered };
  }

  let changed = false;
  const nextChildren = root.children.map((child) => {
    const updated = deleteNode(child, targetId);
    if (updated !== child) changed = true;
    return updated;
  });

  return changed ? { ...root, children: nextChildren } : root;
}

export function nodeMatchesQuery(node: MindNode, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (node.label.toLowerCase().includes(q)) return true;
  return node.children.some((child) => nodeMatchesQuery(child, q));
}

export function buildBranchColorIndexMap(root: MindNode): Map<string, number> {
  const map = new Map<string, number>();
  map.set(root.id, -1);

  root.children.forEach((branch, index) => {
    function assign(node: MindNode) {
      map.set(node.id, index);
      for (const child of node.children) assign(child);
    }
    assign(branch);
  });

  return map;
}
