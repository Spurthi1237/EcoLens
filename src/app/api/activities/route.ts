import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const activities = await prisma.activity.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json(activities);
  } catch (error) {
    console.error("Error fetching activities:", error);
    return NextResponse.json({ error: "Failed to fetch activities" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { label, category, quantity, unit, co2Kg, source = "SCAN", imagePath } = body;

    if (!label || !category || quantity === undefined || !unit || co2Kg === undefined) {
      return NextResponse.json(
        { error: "Missing required activity fields" },
        { status: 400 }
      );
    }

    const activity = await prisma.activity.create({
      data: {
        source,
        label,
        category: category.toUpperCase(),
        quantity: Number(quantity),
        unit,
        co2Kg: Number(Number(co2Kg).toFixed(2)),
        imagePath: imagePath || null,
      },
    });

    return NextResponse.json(activity, { status: 201 });
  } catch (error) {
    console.error("Error creating activity:", error);
    return NextResponse.json({ error: "Failed to create activity" }, { status: 500 });
  }
}
