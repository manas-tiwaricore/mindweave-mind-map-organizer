import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  geminiResponseSchema,
  organizeRequestSchema,
  type OrganizeResponse,
} from "@/lib/types";
import { normalizeRawTree } from "@/lib/tree-utils";
import { organizeLocally } from "@/lib/local-organizer";

export const runtime = "nodejs";

const SYSTEM_INSTRUCTION = `You are an expert study coach and information architect who turns messy student brainstorms into clear, scannable mind maps.

Rules:
1. Analyze the pasted list of raw ideas and infer the single best Central Topic (unless one is explicitly provided).
2. Group related ideas into 3 to 6 concise, distinct main branches.
3. Organize deeper thoughts into sub-branches (depth 2–3, never deeper than 4 levels).
4. Keep every node label crisp, meaningful, and readable (typically 2–8 words). Preserve every substantive idea from the input without inventing irrelevant fluff.
5. Never duplicate the same idea across multiple branches.
6. Return ONLY valid JSON matching the requested schema.`;

const MIND_MAP_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: ["summary", "root"],
  properties: {
    summary: {
      type: Type.STRING,
      description: "One short sentence explaining how the brainstorm was organized.",
    },
    root: {
      type: Type.OBJECT,
      required: ["label", "children"],
      properties: {
        label: { type: Type.STRING, description: "Central topic of the mind map" },
        children: {
          type: Type.ARRAY,
          description: "Main branches (3 to 6 ideal)",
          items: {
            type: Type.OBJECT,
            required: ["label", "children"],
            properties: {
              label: { type: Type.STRING },
              children: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["label", "children"],
                  properties: {
                    label: { type: Type.STRING },
                    children: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        required: ["label"],
                        properties: {
                          label: { type: Type.STRING },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

function isUsableApiKey(rawKey: string | undefined): rawKey is string {
  if (!rawKey) return false;
  const trimmed = rawKey.trim();
  if (!trimmed) return false;
  if (trimmed === "your_google_ai_studio_api_key_here") return false;
  if (trimmed.toLowerCase().includes("your_api_key")) return false;
  return true;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = organizeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid input.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { rawText, centralTopic } = parsed.data;
  const modeParam = request.nextUrl.searchParams.get("mode");
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  // Explicit local preview mode (only when user requests non-AI fallback preview)
  if (modeParam === "local") {
    const tree = organizeLocally(rawText, centralTopic);
    const response: OrganizeResponse = {
      tree,
      summary:
        "Grouped locally by keyword similarity (non-AI preview). Configure GEMINI_API_KEY in .env.local for Google AI Studio organization.",
      source: "local-fallback",
      warning: "Preview generated without Google AI Studio.",
    };
    return NextResponse.json(response);
  }

  if (!isUsableApiKey(apiKey)) {
    return NextResponse.json(
      {
        error:
          "Google AI Studio API key is not configured. Add GEMINI_API_KEY to .env.local and restart the server, or use the local preview option.",
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

    const userPrompt = centralTopic
      ? `Central Topic (use this exact topic or refine lightly): ${centralTopic}\n\nMessy brainstorm list to organize:\n"""\n${rawText}\n"""`
      : `Infer the best Central Topic from these notes.\n\nMessy brainstorm list to organize:\n"""\n${rawText}\n"""`;

    const aiResult = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: MIND_MAP_RESPONSE_SCHEMA,
        temperature: 0.3,
      },
    });

    const responseText = aiResult.text;
    if (!responseText || responseText.trim().length === 0) {
      return NextResponse.json(
        { error: "Google AI Studio returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    let decodedJson: unknown;
    try {
      decodedJson = JSON.parse(extractJsonText(responseText));
    } catch {
      return NextResponse.json(
        { error: "Could not parse the AI response as JSON. Please try again." },
        { status: 502 }
      );
    }

    const validated = geminiResponseSchema.safeParse(decodedJson);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            "Google AI Studio returned an unexpected hierarchy format. Please try again.",
        },
        { status: 502 }
      );
    }

    const tree = normalizeRawTree(validated.data.root);
    const response: OrganizeResponse = {
      tree,
      summary:
        validated.data.summary ||
        `Organized into ${tree.children.length} main branches with Google AI Studio.`,
      source: "gemini",
      model,
    };

    return NextResponse.json(response);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const lower = message.toLowerCase();

    if (lower.includes("429") || lower.includes("quota") || lower.includes("rate limit")) {
      return NextResponse.json(
        {
          error:
            "Google AI Studio rate limit or quota exceeded. Wait a moment and try again.",
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    if (
      lower.includes("api key") ||
      lower.includes("api_key_invalid") ||
      lower.includes("401") ||
      lower.includes("403")
    ) {
      return NextResponse.json(
        {
          error:
            "Google AI Studio rejected the configured API key. Double-check GEMINI_API_KEY in .env.local.",
          code: "INVALID_API_KEY",
        },
        { status: 401 }
      );
    }

    console.error("[/api/organize] Gemini request failed:", message);
    return NextResponse.json(
      {
        error: "Failed to organize ideas with Google AI Studio. Please try again.",
      },
      { status: 502 }
    );
  }
}
