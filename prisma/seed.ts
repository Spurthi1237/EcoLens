import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Clearing existing records...");
  await prisma.activity.deleteMany({});
  await prisma.emissionFactor.deleteMany({});
  await prisma.scenario.deleteMany({});
  await prisma.message.deleteMany({});

  console.log("Seeding emission factors...");
  const factors = [
    // FOOD
    { key: "beef", name: "Beef", category: "FOOD", co2PerUnit: 27.0, unit: "kg", icon: "Drumstick" },
    { key: "mutton", name: "Mutton / Lamb", category: "FOOD", co2PerUnit: 24.0, unit: "kg", icon: "Drumstick" },
    { key: "chicken", name: "Chicken Biryani / Curry", category: "FOOD", co2PerUnit: 6.9, unit: "kg", icon: "Utensils" },
    { key: "fish", name: "Fresh Inland Fish", category: "FOOD", co2PerUnit: 5.1, unit: "kg", icon: "Fish" },
    { key: "paneer", name: "Paneer / Cottage Cheese", category: "FOOD", co2PerUnit: 2.5, unit: "kg", icon: "Utensils" },
    { key: "milk", name: "Cow Milk", category: "FOOD", co2PerUnit: 1.4, unit: "L", icon: "Milk" },
    { key: "curd", name: "Dahi / Curd", category: "FOOD", co2PerUnit: 1.6, unit: "kg", icon: "Bowl" },
    { key: "rice", name: "Steamed Basmati Rice", category: "FOOD", co2PerUnit: 1.3, unit: "kg", icon: "Bowl" },
    { key: "roti", name: "Wheat Roti / Chapati", category: "FOOD", co2PerUnit: 0.25, unit: "piece", icon: "Disc" },
    { key: "dal", name: "Yellow Dal Tadka", category: "FOOD", co2PerUnit: 0.9, unit: "kg", icon: "Soup" },
    { key: "egg", name: "Farm Egg", category: "FOOD", co2PerUnit: 0.45, unit: "piece", icon: "Egg" },
    { key: "veg_thali", name: "North Indian Veg Thali", category: "FOOD", co2PerUnit: 1.8, unit: "meal", icon: "Utensils" },
    { key: "chips", name: "Crisp Potato Chips & Savory Snacks", category: "FOOD", co2PerUnit: 2.2, unit: "kg", icon: "Utensils" },
    { key: "samosa", name: "Fried Potato Samosa", category: "FOOD", co2PerUnit: 0.35, unit: "piece", icon: "Triangle" },
    { key: "chai", name: "Masala Milk Chai", category: "FOOD", co2PerUnit: 0.12, unit: "cup", icon: "Coffee" },
    { key: "coffee", name: "Filter Coffee", category: "FOOD", co2PerUnit: 0.28, unit: "cup", icon: "Coffee" },
    { key: "apples", name: "Fresh Apples / Fruits", category: "FOOD", co2PerUnit: 0.4, unit: "kg", icon: "Apple" },

    // TRANSPORT
    { key: "scooter_petrol", name: "110cc Petrol Scooter", category: "TRANSPORT", co2PerUnit: 0.103, unit: "km", icon: "Bike" },
    { key: "auto_rickshaw", name: "CNG Auto Rickshaw", category: "TRANSPORT", co2PerUnit: 0.110, unit: "km", icon: "Car" },
    { key: "delhi_metro", name: "Delhi Metro (Yellow/Blue line)", category: "TRANSPORT", co2PerUnit: 0.045, unit: "km", icon: "Train" },
    { key: "city_bus", name: "DTC Low Floor City Bus", category: "TRANSPORT", co2PerUnit: 0.048, unit: "km", icon: "Bus" },
    { key: "petrol_car", name: "Hatchback Petrol Car", category: "TRANSPORT", co2PerUnit: 0.171, unit: "km", icon: "Car" },
    { key: "diesel_suv", name: "Diesel Cab / SUV", category: "TRANSPORT", co2PerUnit: 0.220, unit: "km", icon: "Car" },
    { key: "ev_car", name: "Electric Hatchback (Grid)", category: "TRANSPORT", co2PerUnit: 0.050, unit: "km", icon: "Zap" },
    { key: "ev_scooter", name: "Electric Scooter (Ather/Ola)", category: "TRANSPORT", co2PerUnit: 0.022, unit: "km", icon: "Zap" },
    { key: "domestic_flight", name: "Domestic Flight (Economy)", category: "TRANSPORT", co2PerUnit: 0.255, unit: "km", icon: "Plane" },
    { key: "cycling", name: "Bicycle Ride", category: "TRANSPORT", co2PerUnit: 0.0, unit: "km", icon: "Bike" },

    // ENERGY
    { key: "grid_electricity", name: "BSES / Northern Grid Electricity", category: "ENERGY", co2PerUnit: 0.710, unit: "kWh", icon: "Zap" },
    { key: "lpg_cylinder", name: "LPG Domestic Refill (14.2kg)", category: "ENERGY", co2PerUnit: 42.0, unit: "cylinder", icon: "Flame" },
    { key: "piped_cng", name: "Domestic PNG (Piped Gas)", category: "ENERGY", co2PerUnit: 2.2, unit: "m³", icon: "Flame" },
    { key: "ac_1_5_ton", name: "1.5T Inverter AC (1 hour)", category: "ENERGY", co2PerUnit: 0.95, unit: "hour", icon: "Wind" },
    { key: "geyser_water", name: "Electric Water Geyser (25L)", category: "ENERGY", co2PerUnit: 1.42, unit: "use", icon: "Droplets" },
    { key: "diesel_genset", name: "Society Diesel Generator Backup", category: "ENERGY", co2PerUnit: 1.25, unit: "kWh", icon: "Server" },

    // WASTE
    { key: "plastic_waste", name: "Single-use & Packaging Plastics", category: "WASTE", co2PerUnit: 3.2, unit: "kg", icon: "Trash" },
    { key: "food_waste", name: "Kitchen Wet & Organic Waste", category: "WASTE", co2PerUnit: 2.5, unit: "kg", icon: "Trash2" },
    { key: "paper_waste", name: "E-Commerce Cardboard & Paper", category: "WASTE", co2PerUnit: 0.9, unit: "kg", icon: "Box" },
    { key: "electronic_ewaste", name: "Discarded Chargers & Electronics", category: "WASTE", co2PerUnit: 18.0, unit: "kg", icon: "Cpu" },
  ];

  for (const factor of factors) {
    await prisma.emissionFactor.create({ data: factor });
  }

  console.log("Seeding scenarios...");
  const scenarios = [
    {
      id: "commute_metro",
      name: "Switch commute to metro",
      description: "Take the Delhi Metro instead of personal petrol scooter for daily 12 km office commutes.",
      effectType: "TRANSPORT_REDUCTION",
      effectValue: 0.70,
      enabled: false,
    },
    {
      id: "veg_days",
      name: "3 veg days / week",
      description: "Replace non-veg dinners with nutrient-rich dal, paneer, and seasonal subzis three days a week.",
      effectType: "FOOD_REDUCTION",
      effectValue: 0.45,
      enabled: false,
    },
    {
      id: "rooftop_solar",
      name: "Install rooftop solar",
      description: "Offset heavy home air-conditioning and daytime consumption with a 3kW residential solar system.",
      effectType: "ENERGY_REDUCTION",
      effectValue: 0.60,
      enabled: false,
    },
    {
      id: "wfh_days",
      name: "2 WFH days / week",
      description: "Eliminate two round-trip office commutes every week by working remotely on Mondays & Fridays.",
      effectType: "COMMUTE_REDUCTION",
      effectValue: 0.40,
      enabled: false,
    },
  ];

  for (const scenario of scenarios) {
    await prisma.scenario.create({ data: scenario });
  }

  console.log("Seeding 30-day activities...");
  const now = new Date();
  const activitiesData: Array<{
    source: string;
    label: string;
    category: string;
    quantity: number;
    unit: string;
    co2Kg: number;
    imagePath?: string;
    daysAgo: number;
  }> = [
    // Week 4 (25-30 days ago)
    { daysAgo: 29, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 28, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 27, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 26, source: "SCAN", label: "Chicken Biryani Lunch", category: "FOOD", quantity: 0.4, unit: "kg", co2Kg: 2.76, imagePath: "/sample-scans/biryani.jpg" },
    { daysAgo: 25, source: "MANUAL", label: "Weekend Grocery Run (Auto)", category: "TRANSPORT", quantity: 8, unit: "km", co2Kg: 0.88 },
    { daysAgo: 24, source: "MANUAL", label: "LPG Cylinder Refill (14.2kg)", category: "ENERGY", quantity: 1, unit: "cylinder", co2Kg: 42.0 },
    { daysAgo: 23, source: "MANUAL", label: "E-Commerce Delivery Packaging", category: "WASTE", quantity: 2, unit: "kg", co2Kg: 6.4 },

    // Week 3 (18-24 days ago)
    { daysAgo: 22, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 21, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 20, source: "MANUAL", label: "Metro Ride (Yellow Line)", category: "TRANSPORT", quantity: 22, unit: "km", co2Kg: 0.99 },
    { daysAgo: 19, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 18, source: "SCAN", label: "North Indian Veg Thali", category: "FOOD", quantity: 1, unit: "meal", co2Kg: 1.8, imagePath: "/sample-scans/thali.jpg" },
    { daysAgo: 17, source: "MANUAL", label: "Weekend Drive to CyberHub", category: "TRANSPORT", quantity: 34, unit: "km", co2Kg: 5.81 },
    { daysAgo: 16, source: "MANUAL", label: "Kitchen Wet Waste (Weekly)", category: "WASTE", quantity: 3.5, unit: "kg", co2Kg: 8.75 },

    // Week 2 (10-17 days ago)
    { daysAgo: 15, source: "MANUAL", label: "BSES Monthly Electricity Bill", category: "ENERGY", quantity: 240, unit: "kWh", co2Kg: 170.4 },
    { daysAgo: 14, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 13, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 12, source: "SCAN", label: "Paneer Tikka Dinner", category: "FOOD", quantity: 0.35, unit: "kg", co2Kg: 0.88, imagePath: "/sample-scans/paneer.jpg" },
    { daysAgo: 11, source: "MANUAL", label: "Afternoon AC Cooling (6 hrs)", category: "ENERGY", quantity: 6, unit: "hour", co2Kg: 5.7 },
    { daysAgo: 10, source: "MANUAL", label: "Weekly Veg Sabzi Mandi (Auto)", category: "TRANSPORT", quantity: 6, unit: "km", co2Kg: 0.66 },

    // Week 1 (1-9 days ago)
    { daysAgo: 8, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 7, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 6, source: "MANUAL", label: "Metro Ride to Connaught Place", category: "TRANSPORT", quantity: 26, unit: "km", co2Kg: 1.17 },
    { daysAgo: 5, source: "SCAN", label: "Filter Coffee & Samosa", category: "FOOD", quantity: 2, unit: "item", co2Kg: 0.98, imagePath: "/sample-scans/coffee_snack.jpg" },
    { daysAgo: 4, source: "MANUAL", label: "Society DG Backup Run", category: "ENERGY", quantity: 8, unit: "kWh", co2Kg: 10.0 },
    { daysAgo: 3, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 2, source: "MANUAL", label: "Single-Use Plastic Waste", category: "WASTE", quantity: 1.2, unit: "kg", co2Kg: 3.84 },
    { daysAgo: 1, source: "MANUAL", label: "Office Commute (Scooter)", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
    { daysAgo: 0, source: "MANUAL", label: "Daily Scooter Ride", category: "TRANSPORT", quantity: 12, unit: "km", co2Kg: 1.24 },
  ];

  for (const act of activitiesData) {
    const createdAt = new Date(now.getTime() - act.daysAgo * 24 * 60 * 60 * 1000);
    await prisma.activity.create({
      data: {
        source: act.source,
        label: act.label,
        category: act.category,
        quantity: act.quantity,
        unit: act.unit,
        co2Kg: parseFloat(act.co2Kg.toFixed(2)),
        imagePath: act.imagePath,
        createdAt,
      },
    });
  }

  console.log("Seeding starter coach conversation...");
  await prisma.message.create({
    data: {
      role: "assistant",
      content:
        "Welcome to EcoLens! I am your Green Intelligence Coach. Looking at your ledger from the past 30 days, your emissions total ~280 kg CO₂e — primarily driven by home electricity (BSES monthly bill) and daily scooter commutes across Delhi NCR. Which area would you like to optimize first: your daily transit, electricity efficiency, or weekly meals?",
    },
  });

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
