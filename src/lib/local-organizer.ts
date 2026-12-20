import { MindNode, RawMindNode } from "./types";
import { normalizeRawTree } from "./tree-utils";

const TOPIC_BUCKETS: Array<{ title: string; keywords: string[] }> = [
  {
    title: "Goals & Outcomes",
    keywords: ["goal", "objective", "impact", "outcome", "success", "metric", "kpi", "result", "vision", "purpose"],
  },
  {
    title: "Research & Analysis",
    keywords: ["research", "study", "data", "survey", "interview", "source", "evidence", "analysis", "compare", "literature", "history", "cause"],
  },
  {
    title: "Features & Ideas",
    keywords: ["feature", "idea", "tool", "app", "ui", "ux", "design", "prototype", "quiz", "map", "note", "dashboard", "solar", "garden", "bike", "recycle"],
  },
  {
    title: "People & Outreach",
    keywords: ["student", "team", "user", "community", "workshop", "event", "club", "partner", "volunteer", "stakeholder", "marketing", "campaign"],
  },
  {
    title: "Implementation & Plan",
    keywords: ["plan", "timeline", "step", "phase", "build", "launch", "schedule", "milestone", "budget", "cost", "fund", "resource", "policy", "test"],
  },
  {
    title: "Challenges & Risks",
    keywords: ["risk", "challenge", "problem", "issue", "barrier", "constraint", "limit", "concern", "tradeoff", "debt", "pollution", "waste"],
  },
];

function cleanLine(line: string): string {
  return line
    .replace(/^[\s•*\-–—]+/, "")
    .replace(/^\d+[.)]\s*/, "")
    .replace(/^\[[ xX]\]\s*/, "")
    .trim();
}

export function organizeLocally(rawText: string, centralTopic?: string): MindNode {
  const rawLines = rawText
    .split(/\r?\n/)
    .flatMap((line) => (line.includes(";") ? line.split(";") : [line]))
    .map(cleanLine)
    .filter((line) => line.length >= 2);

  // If user pasted a single comma-separated line, split on commas
  const items =
    rawLines.length === 1 && rawLines[0].includes(",")
      ? rawLines[0]
          .split(",")
          .map(cleanLine)
          .filter((item) => item.length >= 2)
      : rawLines;

  const uniqueItems = Array.from(new Set(items));
  const rootLabel = centralTopic?.trim() || "Brainstorm Map";
  const remaining = uniqueItems;

  const grouped = new Map<string, string[]>();
  const ungrouped: string[] = [];

  for (const item of remaining) {
    const lower = item.toLowerCase();
    let matched: string | null = null;
    for (const bucket of TOPIC_BUCKETS) {
      if (bucket.keywords.some((kw) => lower.includes(kw))) {
        matched = bucket.title;
        break;
      }
    }
    if (matched) {
      const arr = grouped.get(matched) ?? [];
      arr.push(item);
      grouped.set(matched, arr);
    } else {
      ungrouped.push(item);
    }
  }

  // Distribute ungrouped items neatly so the preview map stays readable
  if (ungrouped.length > 0) {
    if (ungrouped.length <= 4 && grouped.size >= 2) {
      grouped.set("Additional Notes", ungrouped);
    } else {
      const chunkSize = Math.max(2, Math.ceil(ungrouped.length / 3));
      for (let i = 0; i < ungrouped.length; i += chunkSize) {
        const groupNum = Math.floor(i / chunkSize) + 1;
        grouped.set(`Theme ${groupNum}`, ungrouped.slice(i, i + chunkSize));
      }
    }
  }

  const children: RawMindNode[] = Array.from(grouped.entries()).map(([title, entries]) => ({
    label: title,
    children: entries.map((label) => ({ label, children: [] })),
  }));

  if (children.length === 0) {
    children.push({ label: "Core Ideas", children: [{ label: rootLabel, children: [] }] });
  }

  return normalizeRawTree({
    label: rootLabel,
    children,
  });
}
