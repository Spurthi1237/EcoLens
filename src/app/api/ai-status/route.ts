import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY;
  const isLive = Boolean(apiKey && apiKey.trim().length > 10);

  if (isLive) {
    console.log("AI: LIVE mode (Gemini Flash active)");
  } else {
    console.log("AI: DEMO mode (no key)");
  }

  return NextResponse.json({
    live: isLive,
    mode: isLive ? "LIVE" : "DEMO",
    model: isLive ? "gemini-3.5-flash" : "deterministic-engine",
  });
}
