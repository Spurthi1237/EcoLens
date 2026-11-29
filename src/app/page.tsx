"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Car,
  Utensils,
  Zap,
  Trash2,
  ArrowUpRight,
  Wind,
  Compass,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { CountUp } from "@/components/CountUp";

interface CategoryData {
  name: string;
  totalCo2: number;
  percentage: number;
  count: number;
  severity: "leaf" | "amber" | "clay" | "rust";
}

interface TopEmitter {
  id: string;
  label: string;
  category: string;
  co2Kg: number;
  unit: string;
  quantity: number;
  date: string;
}

interface RecentScan {
  id: string;
  label: string;
  category: string;
  co2Kg: number;
  imagePath: string;
  date: string;
}

interface FootprintData {
  range: string;
  days: number;
  totalCo2: number;
  indianUrbanBenchmark: number;
  deltaPercent: number;
  categories: CategoryData[];
  dailyTrend: Array<{ date: string; daily: number; cumulative: number }>;
  topEmitters: TopEmitter[];
  recentScans: RecentScan[];
  aqi: {
    value: number;
    status: string;
    city: string;
    dominantPollutant: string;
    severity: string;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<FootprintData | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartView, setChartView] = useState<"cumulative" | "daily">("cumulative");
  const [storyIndex, setStoryIndex] = useState(0);

  useEffect(() => {
    document.title = "EcoLens — Your Ledger";
    async function loadData() {
      try {
        const res = await fetch("/api/footprint?range=30d");
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error("Failed to load footprint data", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Storytelling rotation under monthly total (every 4s)
  useEffect(() => {
    if (!data) return;
    const timer = setInterval(() => {
      setStoryIndex((prev) => (prev + 1) % 4);
    }, 4000);
    return () => clearInterval(timer);
  }, [data]);

  const getStorySentence = () => {
    if (!data) return "";
    const total = data.totalCo2;
    const stories = [
      `≈ ${Math.round(total / 8.5)} petrol scooter fuel refills across Bengaluru`,
      `≈ ${Math.round(total / 0.045).toLocaleString()} km of clean Namma Metro transit`,
      `≈ ${Math.round((total / 155) * 100)}% of an urban Bengaluru resident's monthly baseline`,
      `≈ ${Math.round((total / 21) * 12)} tree-months of sequestration required`,
    ];
    return stories[storyIndex];
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toUpperCase()) {
      case "TRANSPORT":
        return <Car size={18} strokeWidth={1.5} className="text-[#1A1C16]" />;
      case "FOOD":
        return <Utensils size={18} strokeWidth={1.5} className="text-[#1A1C16]" />;
      case "ENERGY":
        return <Zap size={18} strokeWidth={1.5} className="text-[#1A1C16]" />;
      case "WASTE":
        return <Trash2 size={18} strokeWidth={1.5} className="text-[#1A1C16]" />;
      default:
        return <Compass size={18} strokeWidth={1.5} className="text-[#1A1C16]" />;
    }
  };

  const getSeverityBarColor = (severity: string) => {
    switch (severity) {
      case "rust":
        return "#8C3A2B";
      case "clay":
        return "#C4633C";
      case "amber":
        return "#D9A441";
      case "leaf":
      default:
        return "#3E7C4F";
    }
  };

  // Field Journal skeleton loader (no generic spinners)
  if (loading) {
    return (
      <div className="p-8 md:p-10 max-w-[1360px] mx-auto w-full flex flex-col gap-10 animate-pulse">
        <div className="flex flex-col md:flex-row justify-between pb-6 border-b border-[#E3DDCE] gap-4">
          <div className="space-y-3">
            <div className="h-3 w-40 bg-[#E3DDCE] rounded" />
            <div className="h-10 w-64 bg-[#E3DDCE] rounded" />
          </div>
          <div className="space-y-2">
            <div className="h-12 w-48 bg-[#E3DDCE] rounded" />
            <div className="h-3 w-36 bg-[#E3DDCE] rounded" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-[340px] bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg p-6 space-y-4">
              <div className="h-4 w-32 bg-[#E3DDCE] rounded" />
              <div className="h-56 bg-[#F7F4EC] rounded" />
            </div>
            <div className="h-52 bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg p-6 space-y-4">
              <div className="h-4 w-40 bg-[#E3DDCE] rounded" />
              <div className="space-y-3">
                <div className="h-3 bg-[#F7F4EC] rounded" />
                <div className="h-3 bg-[#F7F4EC] rounded" />
                <div className="h-3 bg-[#F7F4EC] rounded" />
              </div>
            </div>
          </div>
          <div className="space-y-6">
            <div className="h-40 bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg" />
            <div className="h-72 bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-16 max-w-md mx-auto text-center flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded bg-[#F7F4EC] border border-[#E3DDCE] flex items-center justify-center text-[#5F6156]">
          <Compass size={24} strokeWidth={1.5} />
        </div>
        <h3 className="font-display text-xl text-[#1A1C16]">Ledger record unavailable</h3>
        <p className="text-xs text-[#5F6156]">Could not load active 30-day activities from SQLite database.</p>
        <button
          onClick={() => window.location.reload()}
          className="btn-secondary px-4 py-2 text-xs mt-2"
        >
          Refresh Field Ledger
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 md:p-10 max-w-[1360px] mx-auto w-full flex flex-col gap-10">
      {/* Top Editorial Header & Hero Ledger */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#E3DDCE] animate-rise">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="section-label">Field Ledger &bull; Past 30 Days</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1E4633]" />
            <span className="font-mono text-xs text-[#5F6156]">Bengaluru Urban Metro Area</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl text-[#1A1C16] font-medium tracking-tight">
            This month
          </h1>
        </div>

        {/* Big Numerals Readout with CountUp & Rotating Storytelling Line */}
        <div className="flex flex-col md:items-end">
          <div className="flex items-baseline gap-2">
            <span className="text-5xl md:text-6xl font-semibold tracking-tight text-[#1A1C16]">
              <CountUp value={data.totalCo2} decimals={1} />
            </span>
            <span className="font-display text-xl text-[#5F6156] italic">kg CO₂e</span>
          </div>

          <div className="flex items-center gap-2 mt-2">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium border ${
                data.deltaPercent > 0
                  ? "bg-[#C4633C]/10 text-[#C4633C] border-[#C4633C]/30"
                  : "bg-[#3E7C4F]/10 text-[#3E7C4F] border-[#3E7C4F]/30"
              }`}
            >
              {data.deltaPercent > 0 ? `+${data.deltaPercent}%` : `${data.deltaPercent}%`}
            </span>
            <span className="text-xs text-[#5F6156]">
              vs. urban Indian baseline ({data.indianUrbanBenchmark} kg/mo)
            </span>
          </div>

          {/* Phase 2 Storytelling Line */}
          <div className="mt-2.5 font-mono text-xs text-[#5F6156] h-5 overflow-hidden">
            <span key={storyIndex} className="animate-rise inline-block">
              {getStorySentence()}
            </span>
          </div>
        </div>
      </section>

      {/* Main Grid: Asymmetric 2/3 and 1/3 layout with staggered entrance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2/3: Cumulative/Daily Trend & Category Bars */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          {/* Trend Chart Card */}
          <div
            className="journal-card p-6 flex flex-col gap-4 animate-rise"
            style={{ animationDelay: "80ms" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="section-label">Trajectory</span>
                <h3 className="font-display text-xl text-[#1A1C16] mt-0.5">
                  Cumulative Emission Curve
                </h3>
              </div>
              <div className="flex items-center gap-1 border border-[#E3DDCE] rounded p-0.5 bg-[#F7F4EC]">
                <button
                  type="button"
                  onClick={() => setChartView("cumulative")}
                  className={`px-3 py-1 text-xs font-mono rounded transition-colors cursor-pointer ${
                    chartView === "cumulative"
                      ? "bg-[#1E4633] text-[#FFFDF8]"
                      : "text-[#5F6156] hover:text-[#1A1C16]"
                  }`}
                >
                  Cumulative
                </button>
                <button
                  type="button"
                  onClick={() => setChartView("daily")}
                  className={`px-3 py-1 text-xs font-mono rounded transition-colors cursor-pointer ${
                    chartView === "daily"
                      ? "bg-[#1E4633] text-[#FFFDF8]"
                      : "text-[#5F6156] hover:text-[#1A1C16]"
                  }`}
                >
                  Daily
                </button>
              </div>
            </div>

            <div className="h-[280px] min-h-[280px] w-full min-w-0 pt-2">
              <ResponsiveContainer width="100%" height="100%" minWidth={100} minHeight={260}>
                <AreaChart
                  data={data.dailyTrend}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3DDCE" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "#5F6156", fontSize: 11, fontFamily: "IBM Plex Mono" }}
                    axisLine={{ stroke: "#E3DDCE" }}
                    tickLine={{ stroke: "#E3DDCE" }}
                    interval={4}
                  />
                  <YAxis
                    tick={{ fill: "#5F6156", fontSize: 11, fontFamily: "IBM Plex Mono" }}
                    axisLine={{ stroke: "#E3DDCE" }}
                    tickLine={{ stroke: "#E3DDCE" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFDF8",
                      borderColor: "#E3DDCE",
                      borderRadius: "6px",
                      boxShadow: "0 4px 12px rgba(26,28,22,0.08)",
                      fontFamily: "IBM Plex Mono",
                      fontSize: "12px",
                      color: "#1A1C16",
                    }}
                    formatter={(value: any) => [
                      `${value} kg CO₂e`,
                      chartView === "cumulative" ? "Cumulative" : "Daily",
                    ]}
                    labelStyle={{ fontFamily: "Fraunces", fontWeight: 600, color: "#1A1C16" }}
                  />
                  <Area
                    type="monotone"
                    dataKey={chartView === "cumulative" ? "cumulative" : "daily"}
                    stroke="#1E4633"
                    strokeWidth={2}
                    fillOpacity={0.15}
                    fill="#1E4633"
                    isAnimationActive={true}
                    animationDuration={900}
                    animationEasing="ease-out"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Breakdown: Where it comes from */}
          <div
            className="journal-card p-6 flex flex-col gap-5 animate-rise"
            style={{ animationDelay: "160ms" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="section-label">Source Distribution</span>
                <h3 className="font-display text-xl text-[#1A1C16] mt-0.5">
                  Where it comes from
                </h3>
              </div>
              <span className="font-mono text-xs text-[#5F6156]">
                4 Tracked Sectors
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {data.categories.map((cat, idx) => (
                <div
                  key={cat.name}
                  className="flex flex-col gap-1.5 animate-rise"
                  style={{ animationDelay: `${200 + idx * 80}ms` }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded flex items-center justify-center bg-[#F7F4EC] border border-[#E3DDCE]">
                        {getCategoryIcon(cat.name)}
                      </div>
                      <span className="font-medium text-[#1A1C16] capitalize">
                        {cat.name.toLowerCase()}
                      </span>
                      <span className="text-[#5F6156] font-mono">
                        ({cat.count} logs)
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[#5F6156]">
                        {cat.percentage}%
                      </span>
                      <span className="w-20 text-right">
                        <CountUp
                          value={cat.totalCo2}
                          decimals={1}
                          suffix=" kg"
                          className="font-medium text-[#1A1C16]"
                        />
                      </span>
                    </div>
                  </div>

                  {/* Severity colored bar with smooth mount transition */}
                  <div className="w-full h-2 rounded bg-[#F7F4EC] border border-[#E3DDCE] overflow-hidden">
                    <div
                      className="h-full rounded-sm transition-all duration-700 ease-out animate-bar-grow"
                      style={{
                        width: `${cat.percentage}%`,
                        backgroundColor: getSeverityBarColor(cat.severity),
                        animationDelay: `${240 + idx * 80}ms`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1/3: Top Emitters, Air Quality Card, Recent Scans */}
        <div className="flex flex-col gap-6">
          {/* Air Quality Card */}
          <div
            className="journal-card p-5 flex flex-col gap-3 animate-rise"
            style={{ animationDelay: "120ms" }}
          >
            <div className="flex items-center justify-between">
              <span className="section-label">Ambient Conditions</span>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#C4633C]" />
                <span className="text-xs font-mono text-[#C4633C] font-medium">
                  {data.aqi.status}
                </span>
              </div>
            </div>

            <div className="flex items-baseline justify-between mt-1">
              <div>
                <span className="text-3xl font-bold text-[#1A1C16]">
                  <CountUp value={data.aqi.value} decimals={0} />
                </span>
                <span className="text-xs font-mono text-[#5F6156] ml-1">AQI</span>
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-[#1A1C16] flex items-center gap-1 justify-end">
                  <Wind size={14} strokeWidth={1.5} className="text-[#5F6156]" />
                  <span>{data.aqi.city}</span>
                </div>
                <div className="text-[11px] font-mono text-[#5F6156]">
                  Dominant: {data.aqi.dominantPollutant}
                </div>
              </div>
            </div>

            <p className="text-xs text-[#5F6156] leading-relaxed pt-2 border-t border-[#E3DDCE]">
              Peak traffic congestion on the Silk Board and Outer Ring Road corridors elevates local micro-particulate exposure. Switching commute trips to Namma Metro directly suppresses ambient PM2.5.
            </p>
          </div>

          {/* Top 5 Emitters */}
          <div
            className="journal-card p-5 flex flex-col gap-4 animate-rise"
            style={{ animationDelay: "200ms" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="section-label">Impact Ranking</span>
                <h4 className="font-display text-base text-[#1A1C16] mt-0.5">
                  Top Emitters
                </h4>
              </div>
              <span className="text-xs font-mono text-[#5F6156]">Top 5</span>
            </div>

            <div className="flex flex-col divide-y divide-[#E3DDCE]">
              {data.topEmitters.map((emitter, idx) => (
                <div
                  key={emitter.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between animate-rise"
                  style={{ animationDelay: `${240 + idx * 80}ms` }}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-[#5F6156] w-4">
                      {idx + 1}.
                    </span>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-[#1A1C16] line-clamp-1">
                        {emitter.label}
                      </span>
                      <span className="text-[10px] font-mono text-[#5F6156]">
                        {emitter.quantity} {emitter.unit} &bull; {emitter.date}
                      </span>
                    </div>
                  </div>

                  <span className="font-mono text-xs font-semibold text-[#1A1C16]">
                    {emitter.co2Kg} kg
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Scans Mini-List */}
          <div
            className="journal-card p-5 flex flex-col gap-4 animate-rise"
            style={{ animationDelay: "280ms" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="section-label">Computer Vision</span>
                <h4 className="font-display text-base text-[#1A1C16] mt-0.5">
                  Recent Scans
                </h4>
              </div>
              <Link
                href="/scan"
                className="text-xs font-mono text-[#1E4633] hover:underline flex items-center gap-1 font-medium"
              >
                <span>New</span>
                <ArrowUpRight size={12} strokeWidth={1.5} />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {data.recentScans.map((scan, idx) => (
                <div
                  key={scan.id}
                  className="group relative border border-[#E3DDCE] rounded p-2 bg-[#F7F4EC] hover:bg-[#FFFDF8] transition-colors animate-rise"
                  style={{ animationDelay: `${320 + idx * 80}ms` }}
                >
                  <div className="w-full h-20 rounded bg-[#E3DDCE] overflow-hidden mb-2 relative">
                    <img
                      src={scan.imagePath}
                      alt={scan.label}
                      className="journal-img w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-1 right-1 bg-[#1E4633]/90 text-[#FFFDF8] text-[9px] font-mono px-1 py-0.5 rounded">
                      CV
                    </div>
                  </div>
                  <div className="text-xs font-medium text-[#1A1C16] line-clamp-1">
                    {scan.label}
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-mono text-[10px] text-[#5F6156]">
                      {scan.date}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#1E4633]">
                      {scan.co2Kg} kg
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
