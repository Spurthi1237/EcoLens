import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const scenarios = await prisma.scenario.findMany();
    return NextResponse.json({ scenarios });
  } catch (error) {
    console.error("Error fetching scenarios:", error);
    return NextResponse.json({ error: "Failed to fetch scenarios" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { scenarioIds = [], commit = false } = body;

    // Fetch past 30 days activities to calculate realistic baseline
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activities = await prisma.activity.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
      },
    });

    const categoryMonthly = {
      TRANSPORT: 0,
      FOOD: 0,
      ENERGY: 0,
      WASTE: 0,
    };

    activities.forEach((act) => {
      const cat = act.category.toUpperCase() as keyof typeof categoryMonthly;
      if (categoryMonthly[cat] !== undefined) {
        categoryMonthly[cat] += act.co2Kg;
      }
    });

    const monthlyBaseline =
      categoryMonthly.TRANSPORT +
      categoryMonthly.FOOD +
      categoryMonthly.ENERGY +
      categoryMonthly.WASTE;

    // Annualize baseline
    const baselineYearKg = Number((monthlyBaseline * 12).toFixed(1));

    // Calculate reduction coefficients
    let transportReductionFactor = 0;
    let foodReductionFactor = 0;
    let energyReductionFactor = 0;

    // Check enabled scenarios
    const isCommuteMetro = scenarioIds.includes("commute_metro");
    const isVegDays = scenarioIds.includes("veg_days");
    const isRooftopSolar = scenarioIds.includes("rooftop_solar");
    const isWfhDays = scenarioIds.includes("wfh_days");

    if (isCommuteMetro && isWfhDays) {
      // Combined transport reduction
      transportReductionFactor = 1 - (1 - 0.7) * (1 - 0.4); // 82%
    } else if (isCommuteMetro) {
      transportReductionFactor = 0.70;
    } else if (isWfhDays) {
      transportReductionFactor = 0.40;
    }

    if (isVegDays) {
      foodReductionFactor = 0.45;
    }

    if (isRooftopSolar) {
      energyReductionFactor = 0.60;
    }

    // Monthly reductions
    const transportSavingMonthly = categoryMonthly.TRANSPORT * transportReductionFactor;
    const foodSavingMonthly = categoryMonthly.FOOD * foodReductionFactor;
    const energySavingMonthly = categoryMonthly.ENERGY * energyReductionFactor;

    const totalSavingMonthly =
      transportSavingMonthly + foodSavingMonthly + energySavingMonthly;

    const scenarioMonthly = monthlyBaseline - totalSavingMonthly;
    const scenarioYearKg = Number((scenarioMonthly * 12).toFixed(1));
    const deltaYearKg = Number((baselineYearKg - scenarioYearKg).toFixed(1));
    const deltaYearTonnes = Number((deltaYearKg / 1000).toFixed(2));

    // 12-month projections (accounting for seasonal Indian temperature variation)
    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];

    // Seasonal multipliers: Summer peaks (May-Jul) with AC, Winter dips (Dec-Jan)
    const seasonalMultipliers = [
      0.90, 0.88, 0.95, 1.15, 1.30, 1.35, 1.25, 1.10, 1.05, 0.95, 0.88, 0.85,
    ];

    const monthly = monthNames.map((month, idx) => {
      const mult = seasonalMultipliers[idx];
      const baseM = Number((monthlyBaseline * mult).toFixed(1));
      const scenM = Number((scenarioMonthly * mult).toFixed(1));
      return {
        month,
        baseline: baseM,
        scenario: scenM,
        saving: Number((baseM - scenM).toFixed(1)),
      };
    });

    // Equivalence calculations
    // 1 tree absorbs ~21 kg CO2/year
    const treesEquivalent = Math.round(deltaYearKg / 21);
    // 1 km petrol car emissions = ~0.171 kg CO2
    const kmNotDriven = Math.round(deltaYearKg / 0.171);
    // Monetary savings:
    // Electricity saved: kWh = energySavingYear / 0.71 kg/kWh * Rs 8/kWh
    // Fuel saved: Rs ~100/liter (~10 km/liter)
    const kwhSavedYear = (energySavingMonthly * 12) / 0.71;
    const rupeesElectricitySaved = kwhSavedYear * 8.0;
    const kmSavedYear = (transportSavingMonthly * 12) / 0.103; // scooter km
    const rupeesFuelSaved = (kmSavedYear / 38) * 96; // 38 kmpl, Rs 96/L petrol
    const totalRupeesSaved = Math.round(rupeesElectricitySaved + rupeesFuelSaved + (foodSavingMonthly * 12 * 45));

    // If commit is requested, update scenario records in Prisma
    if (commit) {
      await prisma.scenario.updateMany({
        data: { enabled: false },
      });
      if (scenarioIds.length > 0) {
        await prisma.scenario.updateMany({
          where: { id: { in: scenarioIds } },
          data: { enabled: true },
        });
      }
    }

    return NextResponse.json({
      success: true,
      baselineYearKg,
      scenarioYearKg,
      deltaYearKg,
      deltaYearTonnes,
      monthly,
      equivalence: {
        trees: treesEquivalent,
        kmNotDriven,
        rupeesSaved: totalRupeesSaved,
      },
      reductionsBreakdown: {
        transport: Number((transportSavingMonthly * 12).toFixed(1)),
        food: Number((foodSavingMonthly * 12).toFixed(1)),
        energy: Number((energySavingMonthly * 12).toFixed(1)),
      },
    });
  } catch (error) {
    console.error("Simulation error:", error);
    return NextResponse.json({ error: "Failed to run simulation" }, { status: 500 });
  }
}
