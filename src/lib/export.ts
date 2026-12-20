import { ExportFormat, MindNode } from "./types";

export interface ExportOptions {
  respectCollapsed: boolean;
}

function getVisibleChildren(node: MindNode, options: ExportOptions): MindNode[] {
  if (options.respectCollapsed && node.collapsed) return [];
  return node.children;
}

export function formatAsTree(root: MindNode, options: ExportOptions): string {
  const lines: string[] = [root.label];

  function walk(node: MindNode, prefix: string) {
    const children = getVisibleChildren(node, options);
    children.forEach((child, idx) => {
      const isLast = idx === children.length - 1;
      const connector = isLast ? "└── " : "├── ";
      const collapsedHint =
        options.respectCollapsed && child.collapsed && child.children.length > 0
          ? ` (+${child.children.length} collapsed)`
          : "";
      lines.push(`${prefix}${connector}${child.label}${collapsedHint}`);
      const nextPrefix = prefix + (isLast ? "    " : "│   ");
      walk(child, nextPrefix);
    });
  }

  walk(root, "");
  return lines.join("\n");
}

export function formatAsMarkdown(root: MindNode, options: ExportOptions): string {
  const lines: string[] = [`# ${root.label}`, ""];

  function walk(node: MindNode, depth: number) {
    const children = getVisibleChildren(node, options);
    for (const child of children) {
      if (depth === 1) {
        lines.push(`## ${child.label}`);
        walk(child, depth + 1);
        lines.push("");
      } else {
        const indent = "  ".repeat(Math.max(0, depth - 2));
        const collapsedHint =
          options.respectCollapsed && child.collapsed && child.children.length > 0
            ? ` *(+${child.children.length} hidden)*`
            : "";
        lines.push(`${indent}- ${child.label}${collapsedHint}`);
        walk(child, depth + 1);
      }
    }
  }

  walk(root, 1);
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function formatAsOutline(root: MindNode, options: ExportOptions): string {
  const lines: string[] = [];

  function walk(node: MindNode, depth: number) {
    const indent = "  ".repeat(depth);
    const collapsedHint =
      options.respectCollapsed && node.collapsed && node.children.length > 0
        ? ` [collapsed]`
        : "";
    lines.push(`${indent}${node.label}${collapsedHint}`);
    for (const child of getVisibleChildren(node, options)) {
      walk(child, depth + 1);
    }
  }

  walk(root, 0);
  return lines.join("\n");
}

function stripInternalIds(
  node: MindNode,
  options: ExportOptions
): { label: string; children?: Array<{ label: string; children?: unknown[] }> } {
  const children = getVisibleChildren(node, options);
  if (children.length === 0) return { label: node.label };
  return {
    label: node.label,
    children: children.map((child) => stripInternalIds(child, options)),
  };
}

export function formatAsJson(root: MindNode, options: ExportOptions): string {
  return JSON.stringify(stripInternalIds(root, options), null, 2);
}

export function exportMindMap(
  root: MindNode,
  format: ExportFormat,
  options: ExportOptions
): string {
  switch (format) {
    case "tree":
      return formatAsTree(root, options);
    case "markdown":
      return formatAsMarkdown(root, options);
    case "outline":
      return formatAsOutline(root, options);
    case "json":
      return formatAsJson(root, options);
  }
}

export function getExportFileMeta(
  rootLabel: string,
  format: ExportFormat
): { filename: string; mimeType: string } {
  const slug =
    rootLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "mind-map";

  switch (format) {
    case "tree":
      return { filename: `${slug}-tree.txt`, mimeType: "text/plain;charset=utf-8" };
    case "markdown":
      return { filename: `${slug}.md`, mimeType: "text/markdown;charset=utf-8" };
    case "outline":
      return { filename: `${slug}-outline.txt`, mimeType: "text/plain;charset=utf-8" };
    case "json":
      return { filename: `${slug}.json`, mimeType: "application/json;charset=utf-8" };
  }
}
