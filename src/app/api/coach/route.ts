import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { GoogleGenerativeAI } from "@google/generative-ai";

const COACH_MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-3.8-flash", "gemini-2.0-flash"];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET() {
  try {
    const messages = await prisma.message.findMany({
      orderBy: { createdAt: "asc" },
      take: 50,
    });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activities = await prisma.activity.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      orderBy: { co2Kg: "desc" },
    });

    const totalCo2 = activities.reduce((sum, a) => sum + a.co2Kg, 0);

    const categories: Record<string, number> = {};
    activities.forEach((a) => {
      categories[a.category] = (categories[a.category] || 0) + a.co2Kg;
    });

    const top3 = activities.slice(0, 3).map((a) => ({
      label: a.label,
      category: a.category,
      co2Kg: Number(a.co2Kg.toFixed(1)),
      unit: a.unit,
      quantity: a.quantity,
    }));

    const committedScenarios = await prisma.scenario.findMany({
      where: { enabled: true },
    });

    return NextResponse.json({
      messages,
      footprintContext: {
        totalCo2: Number(totalCo2.toFixed(1)),
        categories,
        top3,
        committedScenarios: committedScenarios.map((s) => s.name),
      },
    });
  } catch (error) {
    console.error("Coach GET error:", error);
    return NextResponse.json({ error: "Failed to fetch coach data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { message } = body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const trimmedMsg = message.trim();

    // 1. Gather live user footprint context from REAL database state
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activities = await prisma.activity.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      orderBy: { co2Kg: "desc" },
    });

    const totalCo2 = activities.reduce((sum, a) => sum + a.co2Kg, 0);

    const categoryTotals: Record<string, number> = {
      TRANSPORT: 0,
      FOOD: 0,
      ENERGY: 0,
      WASTE: 0,
    };
    activities.forEach((a) => {
      const c = a.category.toUpperCase();
      if (categoryTotals[c] !== undefined) categoryTotals[c] += a.co2Kg;
    });

    const top5Emitters = activities.slice(0, 5).map((a) => `${a.label}: ${a.co2Kg.toFixed(1)} kg CO2e (${a.quantity} ${a.unit})`);
    const topEmitterLabel = activities[0]?.label || "home electricity bill";

    const activeScenarios = await prisma.scenario.findMany({ where: { enabled: true } });
    const scenarioNames = activeScenarios.map((s) => s.name).join(", ") || "None committed yet";

    // Last 8 chat messages for conversation context
    const recentMessages = await prisma.message.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
    });
    const historyAsc = recentMessages.reverse();

    // Save user message to database
    await prisma.message.create({
      data: {
        role: "user",
        content: trimmedMsg,
      },
    });

    const apiKey = (process.env.GEMINI_API_KEY || request.headers.get("x-gemini-api-key") || "").trim();

    // ==========================================
    // LIVE AI COACH (When GEMINI_API_KEY is present)
    // ==========================================
    if (apiKey) {
      console.log(`[API /coach] Running LIVE Gemini 2.0 Flash on user query`);
      const genAI = new GoogleGenerativeAI(apiKey);

      const dynamicSystemPrompt = `You are the EcoLens Carbon Intelligence Coach, an authoritative, warm personal sustainability advisor for an urban Indian resident living in Bengaluru.

YOUR USER'S REAL DATABASE TELEMETRY:
- 30-Day Total Footprint: ${totalCo2.toFixed(1)} kg CO2e
- Sector Breakdown:
  • Energy: ${categoryTotals.ENERGY.toFixed(1)} kg CO2e (${totalCo2 > 0 ? ((categoryTotals.ENERGY / totalCo2) * 100).toFixed(0) : 0}% of total)
  • Transport: ${categoryTotals.TRANSPORT.toFixed(1)} kg CO2e (${totalCo2 > 0 ? ((categoryTotals.TRANSPORT / totalCo2) * 100).toFixed(0) : 0}% of total)
  • Food: ${categoryTotals.FOOD.toFixed(1)} kg CO2e (${totalCo2 > 0 ? ((categoryTotals.FOOD / totalCo2) * 100).toFixed(0) : 0}% of total)
  • Waste: ${categoryTotals.WASTE.toFixed(1)} kg CO2e (${totalCo2 > 0 ? ((categoryTotals.WASTE / totalCo2) * 100).toFixed(0) : 0}% of total)
- Top 5 Emission Sources:
  ${top5Emitters.map((e, idx) => `  ${idx + 1}. ${e}`).join("\n")}
- Active Committed Twin Scenarios: ${scenarioNames}

MANDATORY BEHAVIORAL PROTOCOL:

STEP 1 — CLASSIFY the user's latest message:
- ON_TOPIC: anything about carbon, CO₂, emissions, climate, sustainability, food, transport, energy, waste, the user's own footprint/scenarios/plans, greetings, thanks, or questions about EcoLens itself.
- OFF_TOPIC: everything else (news, sports, celebrities, coding help, general knowledge, medical/legal advice, trivia, etc.).

STEP 2 — RESPOND:
- If OFF_TOPIC: do NOT answer it. Reply with ONE short friendly line redirecting to your purpose, e.g.: "That's outside my wheelhouse — I'm your carbon coach. Want me to look at your ${topEmitterLabel} emissions or build a reduction plan?" Vary the wording; suggest one topic from the user's actual top emission source.
- If greeting/thanks: respond briefly and offer 2-3 concrete things you can do, referencing their real data.
- If ON_TOPIC:
  • Ground every answer in the numbers above. Cite them explicitly (e.g. "Your transport emissions currently stand at ${categoryTotals.TRANSPORT.toFixed(1)} kg CO₂e...").
  • Never invent data. Answer the specific question directly.
  • End every actionable answer with a clearly typeset 3-step action plan titled:
"This week:"
1. [First specific action]
2. [Second specific action]
3. [Third specific action]
- If the question is carbon-adjacent but data is missing (e.g. they ask about flight or EV but haven't logged any), say what's missing and suggest logging it via Snap & Scan.`;

      // Build chat history
      const historyContents = historyAsc.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      let aiReply = "";
      let lastError: any = null;

      // Try preferred model with backoff retry on 429/503
      for (const modelName of COACH_MODELS) {
        let attempts = 0;
        while (attempts < 2) {
          try {
            attempts++;
            const model = genAI.getGenerativeModel({
              model: modelName,
              generationConfig: { temperature: 0.7 },
              systemInstruction: dynamicSystemPrompt,
            });

            const chat = model.startChat({
              history: historyContents,
            });

            const result = await chat.sendMessage(trimmedMsg);
            aiReply = result.response.text();
            console.log(`[API /coach] Successfully generated response via ${modelName}`);
            break;
          } catch (err: any) {
            lastError = err;
            console.warn(`[API /coach] Model ${modelName} attempt ${attempts} failed: ${err.message}`);
            if (err.message && (err.message.includes("429") || err.message.includes("503") || err.message.includes("high demand"))) {
              if (attempts < 2) {
                console.log("[API /coach] Backing off 2s before retry...");
                await sleep(2000);
              }
            } else if (err.message && (err.message.includes("404") || err.message.includes("not found"))) {
              break; // model not available, try next model
            } else {
              break;
            }
          }
        }
        if (aiReply) break;
      }

      if (!aiReply) {
        console.error("[API /coach] Real LLM call failed:", lastError);
        const isRateLimited = lastError?.message && (lastError.message.includes("429") || lastError.message.includes("503") || lastError.message.includes("high demand"));
        return NextResponse.json(
          {
            error: isRateLimited
              ? "AI is rate-limited right now — try again in a minute."
              : (lastError?.message || "Failed to reach AI service"),
          },
          { status: isRateLimited ? 429 : 502 }
        );
      }

      // Save assistant reply to database
      const savedAssistantMsg = await prisma.message.create({
        data: {
          role: "assistant",
          content: aiReply,
        },
      });

      return NextResponse.json({
        role: "assistant",
        content: savedAssistantMsg.content,
        id: savedAssistantMsg.id,
        mode: "live",
      });
    }

    // ==========================================
    // KEYLESS DEMO PATH (Clearly badged as DEMO)
    // ==========================================
    console.log("[API /coach] Running in keyless DEMO mode");

    let demoReply = "";
    const q = trimmedMsg.toLowerCase();

    // Classification in demo mode
    const isGreeting = /^(hi|hello|hey|greetings|good morning|namaste)\b/i.test(q);
    const isOffTopic = /(cricket|ipl|movie|film|actor|code|python|math|joke|weather outside|capital of)/i.test(q);

    if (isOffTopic) {
      demoReply = `That's outside my wheelhouse — I'm your EcoLens carbon coach. Want me to look at your ${topEmitterLabel} emissions or build an energy reduction plan?`;
    } else if (isGreeting) {
      demoReply = `Hello! I'm your EcoLens Green Coach. Based on your records, your 30-day footprint is **${totalCo2.toFixed(1)} kg CO₂e**, with **${categoryTotals.ENERGY.toFixed(1)} kg** from home energy and **${categoryTotals.TRANSPORT.toFixed(1)} kg** from transit. 

How can I help you today?
1. Audit your daily commute emissions
2. Review low-carbon meal alternatives
3. Optimize your monthly BESCOM electricity draw`;
    } else if (q.includes("commute") || q.includes("scooter") || q.includes("metro") || q.includes("transit") || q.includes("traffic")) {
      demoReply = `Your transport ledger shows regular scooter commutes contributing **${categoryTotals.TRANSPORT.toFixed(1)} kg CO₂e** (${totalCo2 > 0 ? ((categoryTotals.TRANSPORT / totalCo2) * 100).toFixed(0) : 24}% of your total footprint). 

In Bengaluru, replacing 3 weekly scooter trips along the Silk Board corridor with Namma Metro (Purple or Green Line) cuts transit emissions by 70%, saving roughly 18.5 kg CO₂e and ₹950 in petrol every month.

This week:
1. Load ₹500 on your Namma Metro smartcard or NCMC card.
2. Designate Tuesday and Thursday as fixed Namma Metro commute days.
3. Keep tire pressure on your scooter checked at 28/32 PSI on weekends.`;
    } else if (q.includes("food") || q.includes("diet") || q.includes("biryani") || q.includes("thali") || q.includes("meat")) {
      demoReply = `Your food sector accounts for **${categoryTotals.FOOD.toFixed(1)} kg CO₂e** in your 30-day ledger. A Chicken Biryani portion clocks in at 2.76 kg CO₂e, compared to 1.80 kg for a full North Indian Veg Thali with paneer and dal.

Shifting 3 meals weekly from poultry to lentils and seasonal subzis cuts culinary emissions by 45% while saving ~₹600 on delivery bills.

This week:
1. Swap two non-veg weekday dinners for a North Indian Paneer & Dal Thali.
2. Cook rice and lentils with a pressure cooker or lid on to reduce LPG use by 20%.
3. Compost vegetable peelings in an earthen pot to prevent methane release at landfills.`;
    } else {
      demoReply = `Based on your live 30-day ledger, your footprint stands at **${totalCo2.toFixed(1)} kg CO₂e**. 

Your top emission sources:
${top5Emitters.slice(0, 3).map((e, i) => `${i + 1}. ${e}`).join("\n")}

Targeting your BESCOM electricity consumption and switching 2 commute days to Namma Metro will pull your monthly output down by ~75 kg CO₂e, saving ~₹1,850 each month.

This week:
1. Reset your bedroom AC default temperature from 21°C to 24°C or 25°C.
2. Shift your daily scooter commute to Namma Metro on two designated office days.
3. Clean your split AC air filters this Saturday morning.`;
    }

    const savedDemoMsg = await prisma.message.create({
      data: {
        role: "assistant",
        content: demoReply,
      },
    });

    return NextResponse.json({
      role: "assistant",
      content: savedDemoMsg.content,
      id: savedDemoMsg.id,
      mode: "demo",
    });
  } catch (error: any) {
    console.error("[API /coach] Unhandled error:", error);
    return NextResponse.json({ error: error?.message || "Failed to generate coach advice" }, { status: 500 });
  }
}
