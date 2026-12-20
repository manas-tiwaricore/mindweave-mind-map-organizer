import { NextResponse } from "next/server";
import type { ApiStatusResponse } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const isPlaceholder =
    apiKey.length === 0 ||
    apiKey === "your_google_ai_studio_api_key_here" ||
    apiKey.toLowerCase().includes("your_api_key");

  const payload: ApiStatusResponse = {
    aiConfigured: !isPlaceholder,
    model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
  };

  return NextResponse.json(payload);
}
