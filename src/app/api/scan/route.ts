import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { GoogleGenerativeAI } from "@google/generative-ai";

const VISION_MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-3.8-flash", "gemini-2.0-flash"];

export async function POST(request: Request) {
  try {
    let imageBase64 = "";
    let mimeType = "image/jpeg";
    let fileName = "upload.jpg";

    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("image") as File;
      if (!file) {
        return NextResponse.json({ error: "No image provided" }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      imageBase64 = buffer.toString("base64");
      mimeType = file.type || "image/jpeg";
      fileName = file.name || "upload.jpg";
    } else {
      const json = await request.json();
      if (!json.image) {
        return NextResponse.json({ error: "No image provided in JSON" }, { status: 400 });
      }
      const match = json.image.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        imageBase64 = match[2];
      } else if (typeof json.image === "string" && (json.image.startsWith("/") || json.image.startsWith("samples"))) {
        try {
          const fs = await import("fs");
          const path = await import("path");
          const cleanPath = json.image.startsWith("/") ? json.image.slice(1) : json.image;
          const fullPath = path.join(process.cwd(), "public", cleanPath);
          if (fs.existsSync(fullPath)) {
            const buf = fs.readFileSync(fullPath);
            imageBase64 = buf.toString("base64");
            mimeType = cleanPath.endsWith(".png") ? "image/png" : "image/jpeg";
          } else {
            imageBase64 = json.image;
          }
        } catch {
          imageBase64 = json.image;
        }
      } else {
        imageBase64 = json.image;
      }
      fileName = json.fileName || "captured.jpg";
    }

    const apiKey = (process.env.GEMINI_API_KEY || request.headers.get("x-gemini-api-key") || "").trim();

    // Fetch all known emission factors from SQLite for fuzzy matching
    let emissionFactors = await prisma.emissionFactor.findMany();
    const factorMap = new Map(emissionFactors.map((f) => [f.key, f]));

    // ==========================================
    // LIVE AI MODE (When GEMINI_API_KEY is present)
    // ==========================================
    if (apiKey) {
      console.log(`[API /scan] Running LIVE AI Vision on ${fileName}`);
      const genAI = new GoogleGenerativeAI(apiKey);

      const strictPrompt = `You are a carbon footprint analyzer. Identify all carbon-relevant items in this image (food items, vehicles, waste, appliances, energy sources). For each item estimate a realistic quantity with unit. Respond with ONLY valid JSON, no markdown fences, in this exact schema:
{"items":[{"name":"...","emission_key":"best_guess_snake_case","quantity":<number>,"unit":"kg|km|kWh|piece|liter","category":"FOOD|TRANSPORT|ENERGY|WASTE","confidence":0.0-1.0,"reasoning":"one short sentence","co2KgOverride":<optional_number>}]}
If the image contains no identifiable carbon-relevant items, return {"items":[]} and nothing else.`;

      let textResponse = "";
      let lastError: any = null;

      // Try preferred models with backoff retry on 429/503
      for (const modelName of VISION_MODELS) {
        let attempts = 0;
        while (attempts < 2) {
          try {
            attempts++;
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent([
              strictPrompt,
              {
                inlineData: {
                  data: imageBase64,
                  mimeType,
                },
              },
            ]);
            textResponse = result.response.text();
            console.log(`[API /scan] Successfully called ${modelName}`);
            break;
          } catch (err: any) {
            lastError = err;
            console.warn(`[API /scan] Model ${modelName} attempt ${attempts} failed: ${err.message}`);
            if (err.message && (err.message.includes("429") || err.message.includes("503") || err.message.includes("high demand"))) {
              if (attempts < 2) {
                console.log("[API /scan] Backing off 2s before retry...");
                await new Promise((res) => setTimeout(res, 2000));
              }
            } else if (err.message && (err.message.includes("404") || err.message.includes("not found") || err.message.includes("no longer available"))) {
              break; // try next candidate model
            } else {
              break;
            }
          }
        }
        if (textResponse) break;
      }

      if (!textResponse) {
        console.error("[API /scan] Vision API call failed:", lastError);
        return NextResponse.json(
          { 
            error: lastError?.message || "Gemini vision API call failed. Check your API key and quota." 
          }, 
          { status: 502 }
        );
      }

      // JSON Parsing with 1x Retry Robustness
      let parsed: { items?: any[] } | null = null;
      try {
        const cleaned = textResponse.replace(/```json/gi, "").replace(/```/g, "").trim();
        parsed = JSON.parse(cleaned);
      } catch (parseErr) {
        console.warn("[API /scan] First JSON parse failed, retrying with appended instruction...", parseErr);
        // Retry ONCE with appended instruction
        try {
          const retryModel = genAI.getGenerativeModel({ model: "gemini-3.5-flash" });
          const retryResult = await retryModel.generateContent([
            `${strictPrompt}\n\nIMPORTANT: Return ONLY raw valid JSON matching the schema. No explanations, no markdown fences.`,
            {
              inlineData: {
                data: imageBase64,
                mimeType,
              },
            },
          ]);
          const retryClean = retryResult.response.text().replace(/```json/gi, "").replace(/```/g, "").trim();
          parsed = JSON.parse(retryClean);
        } catch (retryErr) {
          console.error("[API /scan] JSON parse retry failed. Raw response:", textResponse);
          return NextResponse.json(
            { error: "Model returned invalid JSON format", rawResponse: textResponse },
            { status: 502 }
          );
        }
      }

      const rawItems = Array.isArray(parsed?.items) ? parsed!.items : [];

      // Honest empty state: never fabricate results!
      if (rawItems.length === 0) {
        return NextResponse.json({
          success: true,
          mode: "live",
          isDemoMode: false,
          detectedItems: [],
          emptyReason: "No carbon-relevant items detected — try a clearer photo",
          fileName,
        });
      }

      // Match each detected item to EmissionFactor table (fuzzy match)
      const detectedItems = rawItems.map((item: any) => {
        const rawName = String(item.name || "").toLowerCase().trim();
        const rawKey = String(item.emission_key || "").toLowerCase().trim();
        const rawCategory = String(item.category || "FOOD").toUpperCase();
        const quantity = typeof item.quantity === "number" && item.quantity > 0 ? item.quantity : 1;

        // Fuzzy matching against factorMap
        let matchedFactor = factorMap.get(rawKey);

        if (!matchedFactor) {
          for (const [key, factor] of factorMap.entries()) {
            const factorName = factor.name.toLowerCase();
            if (rawKey.includes(key) || key.includes(rawKey) || rawName.includes(factorName) || factorName.includes(rawName)) {
              matchedFactor = factor;
              break;
            }
          }
        }

        // Substring / keyword heuristics if still unmatched
        if (!matchedFactor) {
          if (rawName.includes("chicken") || rawName.includes("poultry") || rawName.includes("biryani")) {
            matchedFactor = factorMap.get("chicken");
          } else if (rawName.includes("scooter") || rawName.includes("bike") || rawName.includes("two wheeler")) {
            matchedFactor = factorMap.get("scooter_petrol");
          } else if (rawName.includes("car") || rawName.includes("taxi") || rawName.includes("cab")) {
            matchedFactor = factorMap.get("petrol_car");
          } else if (rawName.includes("metro") || rawName.includes("train")) {
            matchedFactor = factorMap.get("delhi_metro");
          } else if (rawName.includes("thali") || rawName.includes("meal") || rawName.includes("rice")) {
            matchedFactor = factorMap.get("veg_thali");
          } else if (rawName.includes("plastic") || rawName.includes("packaging") || rawName.includes("wrapper")) {
            matchedFactor = factorMap.get("plastic_waste");
          } else if (rawName.includes("box") || rawName.includes("cardboard") || rawName.includes("carton")) {
            matchedFactor = factorMap.get("paper_waste");
          } else if (rawName.includes("coffee") || rawName.includes("tea") || rawName.includes("chai")) {
            matchedFactor = factorMap.get("coffee");
          } else if (rawName.includes("ac") || rawName.includes("cooler") || rawName.includes("air condition")) {
            matchedFactor = factorMap.get("ac_1_5_ton");
          }
        }

        let co2Kg: number;
        let unit: string;
        let isEstimated = false;

        if (matchedFactor) {
          co2Kg = Number((quantity * matchedFactor.co2PerUnit).toFixed(2));
          unit = matchedFactor.unit;
        } else {
          // Model's override or domain fallback
          isEstimated = true;
          if (typeof item.co2KgOverride === "number" && item.co2KgOverride > 0) {
            co2Kg = Number(item.co2KgOverride.toFixed(2));
          } else {
            const fallbackIntensity = rawCategory === "TRANSPORT" ? 0.12 : rawCategory === "ENERGY" ? 0.71 : rawCategory === "WASTE" ? 2.5 : 2.0;
            co2Kg = Number((quantity * fallbackIntensity).toFixed(2));
          }
          unit = item.unit || "unit";
        }

        let severity = "leaf";
        if (co2Kg > 10) severity = "rust";
        else if (co2Kg > 3) severity = "clay";
        else if (co2Kg > 1) severity = "amber";

        return {
          name: item.name || "Identified Item",
          emission_key: matchedFactor ? matchedFactor.key : rawKey || "custom_estimate",
          quantity,
          unit,
          confidence: typeof item.confidence === "number" ? Math.min(1, Math.max(0, item.confidence)) : 0.92,
          category: matchedFactor ? matchedFactor.category : rawCategory,
          co2Kg,
          severity,
          reasoning: item.reasoning || "Detected visual footprint component",
          isEstimated,
        };
      });

      return NextResponse.json({
        success: true,
        mode: "live",
        isDemoMode: false,
        detectedItems,
        fileName,
      });
    }

    // ==========================================
    // DEMO / KEYLESS MODE (Only when NO key exists)
    // ==========================================
    console.log("[API /scan] Running in DEMO mode (no API key configured)");

    const lowerName = (fileName || "").toLowerCase();
    let profileItems: any[] = [];

    if (
      lowerName.includes("chip") ||
      lowerName.includes("crisp") ||
      lowerName.includes("wafer") ||
      lowerName.includes("snack")
    ) {
      profileItems = [
        { key: "chips", name: "Crisp Spiced Potato Chips & Wafers", qty: 0.12, conf: 0.96, reason: "Fried potato snack with seasoning" },
        { key: "plastic_waste", name: "Snack Packaging & Foil Liner", qty: 0.02, conf: 0.88, reason: "Single-use metallised plastic pouch" },
      ];
    } else if (
      lowerName.includes("biryani") ||
      lowerName.includes("biriyani") ||
      lowerName.includes("chicken")
    ) {
      profileItems = [
        { key: "chicken", name: "Chicken Biryani Clay Pot & Raita", qty: 0.45, conf: 0.95, reason: "Portion of cooked basmati rice and poultry cut" },
        { key: "food_waste", name: "Plate Leftovers & Bone Waste", qty: 0.1, conf: 0.86, reason: "Inedible poultry bones and plate discards" },
      ];
    } else if (
      lowerName.includes("thali") ||
      lowerName.includes("meal") ||
      lowerName.includes("veg")
    ) {
      profileItems = [
        { key: "veg_thali", name: "South Indian Veg Meals / Thali", qty: 1, conf: 0.96, reason: "Cooked rice, sambar, kootu, and curd serving" },
        { key: "curd", name: "Fresh Dahi Katori", qty: 0.15, conf: 0.88, reason: "Small dairy curd cup" },
      ];
    } else if (
      lowerName.includes("street") ||
      lowerName.includes("traffic") ||
      lowerName.includes("scooter") ||
      lowerName.includes("vehicle")
    ) {
      profileItems = [
        { key: "scooter_petrol", name: "110cc Scooter Ride across Bengaluru ORR", qty: 12, conf: 0.95, reason: "Commute in urban traffic along Outer Ring Road" },
      ];
    } else if (
      lowerName.includes("waste") ||
      lowerName.includes("bin") ||
      lowerName.includes("plastic") ||
      lowerName.includes("box")
    ) {
      profileItems = [
        { key: "plastic_waste", name: "E-Commerce Delivery Polybag & Bubble Wrap", qty: 0.35, conf: 0.92, reason: "Secondary parcel cushioning and outer bag" },
        { key: "paper_waste", name: "Corrugated Cardboard Box", qty: 0.6, conf: 0.89, reason: "Rigid corrugated cardboard shipping box" },
      ];
    } else {
      // Default sample meal plate
      profileItems = [
        { key: "veg_thali", name: "North Indian Veg Thali", qty: 1, conf: 0.92, reason: "Balanced plant-forward meal with dal and roti" },
      ];
    }

    const detectedItems = profileItems.map((p) => {
      const factor = factorMap.get(p.key) || {
        co2PerUnit: 2.0,
        unit: "unit",
        category: "FOOD",
      };
      const co2Kg = Number((p.qty * factor.co2PerUnit).toFixed(2));
      let severity = "leaf";
      if (co2Kg > 10) severity = "rust";
      else if (co2Kg > 3) severity = "clay";
      else if (co2Kg > 1) severity = "amber";

      return {
        name: p.name,
        emission_key: p.key,
        quantity: p.qty,
        unit: factor.unit,
        confidence: p.conf,
        category: factor.category,
        co2Kg,
        severity,
        reasoning: p.reason,
        isEstimated: false,
      };
    });

    return NextResponse.json({
      success: true,
      mode: "demo",
      isDemoMode: true,
      detectedItems,
      fileName,
    });
  } catch (error: any) {
    console.error("[API /scan] Unhandled error:", error);
    return NextResponse.json({ error: error?.message || "Failed to process visual scan" }, { status: 500 });
  }
}
