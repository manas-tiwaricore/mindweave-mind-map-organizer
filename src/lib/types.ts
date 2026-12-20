import { z } from "zod";

export interface MindNode {
  id: string;
  label: string;
  collapsed?: boolean;
  children: MindNode[];
}

export type LayoutMode = "balanced" | "right";
export type ExportFormat = "tree" | "markdown" | "outline" | "json";
export type OrganizerSource = "gemini" | "local-fallback" | "sample";

export interface OrganizeRequest {
  rawText: string;
  centralTopic?: string;
}

export interface OrganizeResponse {
  tree: MindNode;
  summary: string;
  source: Exclude<OrganizerSource, "sample">;
  model?: string;
  warning?: string;
}

export interface RawMindNode {
  label: string;
  children?: RawMindNode[];
}

export const rawMindNodeSchema: z.ZodType<RawMindNode> = z.lazy(() =>
  z.object({
    label: z.string().trim().min(1).max(160),
    children: z.array(rawMindNodeSchema).optional().default([]),
  })
);

export const geminiResponseSchema = z.object({
  summary: z.string().trim().max(300).optional().default(""),
  root: rawMindNodeSchema,
});

export const organizeRequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(5, "Please paste at least a short list of ideas (5+ characters).")
    .max(15000, "Please keep your brainstorm under 15,000 characters."),
  centralTopic: z
    .string()
    .trim()
    .max(100, "Central topic must be under 100 characters.")
    .optional(),
});

export interface ApiStatusResponse {
  aiConfigured: boolean;
  model: string;
}
