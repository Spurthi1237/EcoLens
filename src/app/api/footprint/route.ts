import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const range = request.nextUrl.searchParams.get("range") || "30d";

    const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const activities = await prisma.activity.findMany({
      where: {
        createdAt: {
          gte: startDate,
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const totalCo2 = activities.reduce((sum, act) => sum + act.co2Kg, 0);

    // Indian Urban Monthly Benchmark
    const indianUrbanBenchmark = 160.0;
    const deltaPercent = Number(
      (((totalCo2 - indianUrbanBenchmark) / indianUrbanBenchmark) * 100).toFixed(1)
    );

    // Category Breakdown
    const categoryTotals: Record<string, { total: number; count: number }> = {
      TRANSPORT: { total: 0, count: 0 },
      FOOD: { total: 0, count: 0 },
      ENERGY: { total: 0, count: 0 },
      WASTE: { total: 0, count: 0 },
    };

    activities.forEach((act) => {
      const cat = act.category.toUpperCase();
      if (!categoryTotals[cat]) {
        categoryTotals[cat] = { total: 0, count: 0 };
      }
      categoryTotals[cat].total += act.co2Kg;
      categoryTotals[cat].count += 1;
    });

    const categories = Object.entries(categoryTotals).map(([name, data]) => {
      const percentage = totalCo2 > 0 ? (data.total / totalCo2) * 100 : 0;
      let severity = "leaf";
      if (percentage > 40) severity = "rust";
      else if (percentage > 25) severity = "clay";
      else if (percentage > 10) severity = "amber";

      return {
        name,
        totalCo2: Number(data.total.toFixed(1)),
        percentage: Number(percentage.toFixed(1)),
        count: data.count,
        severity,
      };
    });

    // 30-Day Daily and Cumulative Trend
    const dailyMap: Record<string, number> = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      dailyMap[key] = 0;
    }

    activities.forEach((act) => {
      const key = new Date(act.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      if (dailyMap[key] !== undefined) {
        dailyMap[key] += act.co2Kg;
      }
    });

    let runningCumulative = 0;
    const dailyTrend = Object.entries(dailyMap).map(([date, dailyCo2]) => {
      runningCumulative += dailyCo2;
      return {
        date,
        daily: Number(dailyCo2.toFixed(1)),
        cumulative: Number(runningCumulative.toFixed(1)),
      };
    });

    // Top 5 Emitters
    const topEmitters = [...activities]
      .sort((a, b) => b.co2Kg - a.co2Kg)
      .slice(0, 5)
      .map((item) => ({
        id: item.id,
        label: item.label,
        category: item.category,
        co2Kg: Number(item.co2Kg.toFixed(1)),
        unit: item.unit,
        quantity: item.quantity,
        date: new Date(item.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        }),
      }));

    // Recent Scans
    const recentScans = activities
      .filter((a) => a.source === "SCAN")
      .slice(-4)
      .reverse()
      .map((item) => ({
        id: item.id,
        label: item.label,
        category: item.category,
        co2Kg: Number(item.co2Kg.toFixed(1)),
        imagePath: item.imagePath || "/sample-scans/thali.jpg",
        date: new Date(item.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        }),
      }));

    return NextResponse.json({
      range,
      days,
      totalCo2: Number(totalCo2.toFixed(1)),
      indianUrbanBenchmark,
      deltaPercent,
      categories,
      dailyTrend,
      topEmitters,
      recentScans,
      aqi: {
        value: 82,
        status: "Moderate",
        city: "Bengaluru",
        dominantPollutant: "PM10 / PM2.5",
        severity: "amber",
      },
    });
  } catch (error) {
    console.error("Error in /api/footprint:", error);
    return NextResponse.json(
      { error: "Failed to fetch footprint data" },
      { status: 500 }
    );
  }
}
