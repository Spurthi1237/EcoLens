"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Trees,
  Car,
  IndianRupee,
  CheckCircle2,
  Train,
  Salad,
  Sun,
  Home,
  ArrowRight,
  Zap,
} from "lucide-react";
import { CountUp } from "@/components/CountUp";
import { LeafCelebration } from "@/components/LeafCelebration";
import { useToast } from "@/components/Toast";

interface Scenario {
  id: string;
  name: string;
  description: string;
  effectType: string;
  effectValue: number;
  enabled: boolean;
}

interface SimulationResponse {
  success: boolean;
  baselineYearKg: number;
  scenarioYearKg: number;
  deltaYearKg: number;
  deltaYearTonnes: number;
  monthly: Array<{
    month: string;
    baseline: number;
    scenario: number;
    saving: number;
  }>;
  equivalence: {
    trees: number;
    kmNotDriven: number;
    rupeesSaved: number;
  };
  reductionsBreakdown: {
    transport: number;
    food: number;
    energy: number;
  };
}

export default function DigitalTwinPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [scenarios, setScenarios] = useState<Scenario[]>([
    {
      id: "commute_metro",
      name: "Switch commute to metro",
      description: "Replace daily scooter commute with Namma Metro (transport −70%)",
      effectType: "TRANSPORT_REDUCTION",
      effectValue: 0.7,
      enabled: true,
    },
    {
      id: "veg_days",
      name: "3 veg days / week",
      description: "Replace non-veg meals with plant & paneer thalis 3 days/wk (food −45%)",
      effectType: "FOOD_REDUCTION",
      effectValue: 0.45,
      enabled: true,
    },
    {
      id: "rooftop_solar",
      name: "Install rooftop solar",
      description: "Power base air-conditioning load with 3kW residential solar PV (energy −60%)",
      effectType: "ENERGY_REDUCTION",
      effectValue: 0.6,
      enabled: false,
    },
    {
      id: "wfh_days",
      name: "2 WFH days / week",
      description: "Work remotely Mondays and Fridays to eliminate two round trips (commute −40%)",
      effectType: "COMMUTE_REDUCTION",
      effectValue: 0.4,
      enabled: false,
    },
  ]);

  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [celebrating, setCelebrating] = useState(false);
  const [committed, setCommitted] = useState(false);

  useEffect(() => {
    document.title = "EcoLens — Digital Twin";
  }, []);

  const fetchSimulation = async (enabledIds: string[], commitState = false) => {
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioIds: enabledIds, commit: commitState }),
      });
      if (res.ok) {
        const data = await res.json();
        setSimulation(data);
      }
    } catch (err) {
      console.error("Simulation failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const activeIds = scenarios.filter((s) => s.enabled).map((s) => s.id);
    fetchSimulation(activeIds);
  }, []);

  const toggleScenario = (id: string) => {
    setCommitted(false);
    setScenarios((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s));
      const activeIds = updated.filter((s) => s.enabled).map((s) => s.id);
      fetchSimulation(activeIds);
      return updated;
    });
  };

  const handleCommitPlan = async () => {
    setCelebrating(true);
    setCommitted(true);
    showToast(
      "Intervention Plan Committed",
      "Saved to database and synchronized with your Green Coach.",
      "leaf"
    );

    const activeIds = scenarios.filter((s) => s.enabled).map((s) => s.id);
    await fetchSimulation(activeIds, true);
  };

  const getScenarioIcon = (id: string) => {
    switch (id) {
      case "commute_metro":
        return <Train size={18} strokeWidth={1.5} className="text-[#1E4633]" />;
      case "veg_days":
        return <Salad size={18} strokeWidth={1.5} className="text-[#1E4633]" />;
      case "rooftop_solar":
        return <Sun size={18} strokeWidth={1.5} className="text-[#1E4633]" />;
      case "wfh_days":
        return <Home size={18} strokeWidth={1.5} className="text-[#1E4633]" />;
      default:
        return <Zap size={18} strokeWidth={1.5} className="text-[#1E4633]" />;
    }
  };

  if (loading) {
    return (
      <div className="p-8 md:p-10 max-w-[1360px] mx-auto w-full flex flex-col gap-8 animate-pulse">
        <div className="h-12 w-96 bg-[#E3DDCE] rounded mb-4" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="h-28 bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg" />
          <div className="h-28 bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg" />
          <div className="h-28 bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg" />
          <div className="h-28 bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg" />
        </div>
        <div className="h-[380px] bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg" />
      </div>
    );
  }

  return (
    <div className="p-8 md:p-10 max-w-[1360px] mx-auto w-full flex flex-col gap-10">
      {/* Falling Leaf Celebration (Canvas Effect) */}
      <LeafCelebration
        active={celebrating}
        onComplete={() => {
          setCelebrating(false);
          router.push("/coach?committed=true");
        }}
      />

      {/* Editorial Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#E3DDCE] animate-rise">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="section-label">Digital Twin &bull; 1-Year Scenario Simulation</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1E4633]" />
            <span className="font-mono text-xs text-[#5F6156]">Predictive Modeling Engine</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl text-[#1A1C16] font-medium tracking-tight">
            Test your greener future before you live it.
          </h1>
        </div>

        {/* Rolling Future Delta Ticker */}
        {simulation && (
          <div className="flex flex-col md:items-end">
            <span className="section-label mb-1">Projected Annual Abatement</span>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl md:text-5xl font-semibold text-[#1E4633]">
                {simulation.deltaYearTonnes > 0 ? (
                  <CountUp
                    value={simulation.deltaYearTonnes}
                    decimals={2}
                    prefix="−"
                    suffix=" t"
                  />
                ) : (
                  "0.00 t"
                )}
              </span>
              <span className="font-display text-xl text-[#5F6156] italic">CO₂ / year</span>
            </div>
            <div className="font-mono text-xs text-[#5F6156] mt-1">
              (
              <CountUp
                value={simulation.deltaYearKg}
                decimals={1}
                suffix=" kg CO₂e annual delta"
              />
              )
            </div>
          </div>
        )}
      </section>

      {/* Interactive Scenario Toggle Strip */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="section-label">Select Intervention Levers</span>
          <span className="text-xs font-mono text-[#5F6156]">
            {scenarios.filter((s) => s.enabled).length} of 4 Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {scenarios.map((scenario, idx) => {
            const isEnabled = scenario.enabled;
            return (
              <div
                key={scenario.id}
                id={`scenario-toggle-${scenario.id}`}
                onClick={() => toggleScenario(scenario.id)}
                style={{ animationDelay: `${idx * 60}ms` }}
                className={`p-4 rounded-lg cursor-pointer transition-all flex flex-col justify-between gap-3 border animate-rise ${
                  isEnabled
                    ? "bg-[#FFFDF8] border-[#1E4633] ring-1 ring-[#1E4633]"
                    : "bg-[#FFFDF8]/70 border-[#E3DDCE] hover:border-[#1E4633]/50 opacity-80"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="w-8 h-8 rounded bg-[#F7F4EC] border border-[#E3DDCE] flex items-center justify-center">
                    {getScenarioIcon(scenario.id)}
                  </div>

                  {/* SVG Checkmark Draw Animation */}
                  <div
                    className={`w-5 h-5 rounded flex items-center justify-center transition-colors border ${
                      isEnabled
                        ? "bg-[#1E4633] text-[#FFFDF8] border-[#1E4633]"
                        : "bg-transparent border-[#E3DDCE]"
                    }`}
                  >
                    {isEnabled && (
                      <svg
                        key={`${scenario.id}-checked`}
                        width="12"
                        height="12"
                        viewBox="0 0 12 12"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="svg-check-draw stroke-[#FFFDF8] stroke-[2]"
                      >
                        <path d="M2.5 6.5L4.5 8.5L9.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-[#1A1C16]">
                    {scenario.name}
                  </h4>
                  <p className="text-xs text-[#5F6156] mt-1 line-clamp-2 leading-relaxed">
                    {scenario.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#E3DDCE] flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#5F6156]">Lever Impact</span>
                  <span
                    className={
                      isEnabled ? "text-[#3E7C4F] font-semibold" : "text-[#5F6156]"
                    }
                  >
                    −{(scenario.effectValue * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Visual: 12-Month Projections Chart */}
      <section
        className="journal-card p-6 md:p-8 flex flex-col gap-6 animate-rise"
        style={{ animationDelay: "240ms" }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="section-label">Annual Trajectory</span>
            <h3 className="font-display text-2xl text-[#1A1C16] mt-0.5">
              12-Month Projected Path
            </h3>
            <p className="text-xs text-[#5F6156] mt-1">
              Baseline (current trajectory with seasonal Bengaluru plateau climate load) vs. Simulated Twin intervention path.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-[#C4633C]" />
              <span className="text-[#5F6156]">Baseline ({simulation?.baselineYearKg} kg/yr)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-0.5 bg-[#1E4633]" />
              <span className="text-[#1E4633] font-semibold">Simulated ({simulation?.scenarioYearKg} kg/yr)</span>
            </div>
          </div>
        </div>

        <div className="h-[340px] min-h-[340px] w-full min-w-0 pt-2">
          {simulation && (
            <ResponsiveContainer width="100%" height="100%" minWidth={100} minHeight={300}>
              <LineChart
                data={simulation.monthly}
                margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E3DDCE" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#5F6156", fontSize: 12, fontFamily: "IBM Plex Mono" }}
                  axisLine={{ stroke: "#E3DDCE" }}
                  tickLine={{ stroke: "#E3DDCE" }}
                />
                <YAxis
                  tick={{ fill: "#5F6156", fontSize: 12, fontFamily: "IBM Plex Mono" }}
                  axisLine={{ stroke: "#E3DDCE" }}
                  tickLine={{ stroke: "#E3DDCE" }}
                  label={{
                    value: "kg CO₂e / month",
                    angle: -90,
                    position: "insideLeft",
                    fill: "#5F6156",
                    fontSize: 10,
                    fontFamily: "IBM Plex Mono",
                  }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFDF8",
                    borderColor: "#E3DDCE",
                    borderRadius: "6px",
                    fontFamily: "IBM Plex Mono",
                    fontSize: "12px",
                    color: "#1A1C16",
                  }}
                  formatter={(value: any, name: any) => [
                    `${value} kg`,
                    name === "baseline" ? "Baseline" : "Simulated",
                  ]}
                  labelStyle={{ fontFamily: "Fraunces", fontWeight: 600, color: "#1A1C16" }}
                />
                <Line
                  type="monotone"
                  dataKey="baseline"
                  stroke="#C4633C"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  activeDot={{ r: 5, fill: "#C4633C" }}
                  isAnimationActive={true}
                  animationDuration={700}
                />
                <Line
                  type="monotone"
                  dataKey="scenario"
                  stroke="#1E4633"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#1E4633" }}
                  activeDot={{ r: 6, fill: "#1E4633" }}
                  isAnimationActive={true}
                  animationDuration={700}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Equivalence Strip (CountUp with Subtle Crossfade) */}
      {simulation && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            className="journal-card p-5 flex items-center gap-4 bg-[#FFFDF8] animate-rise"
            style={{ animationDelay: "320ms" }}
          >
            <div className="w-12 h-12 rounded bg-[#F7F4EC] border border-[#E3DDCE] flex items-center justify-center text-[#3E7C4F]">
              <Trees size={22} strokeWidth={1.5} />
            </div>
            <div>
              <span className="section-label">Sequestration Equivalence</span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-2xl font-bold text-[#1A1C16]">
                  <CountUp
                    value={simulation.equivalence.trees}
                    decimals={0}
                    prefix="≈ "
                  />
                </span>
                <span className="text-xs text-[#5F6156]">trees</span>
              </div>
              <p className="text-[11px] font-mono text-[#5F6156] mt-0.5">
                Planted and grown for 1 year (21 kg/tree)
              </p>
            </div>
          </div>

          <div
            className="journal-card p-5 flex items-center gap-4 bg-[#FFFDF8] animate-rise"
            style={{ animationDelay: "400ms" }}
          >
            <div className="w-12 h-12 rounded bg-[#F7F4EC] border border-[#E3DDCE] flex items-center justify-center text-[#1E4633]">
              <Car size={22} strokeWidth={1.5} />
            </div>
            <div>
              <span className="section-label">Displaced Transit</span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-2xl font-bold text-[#1A1C16]">
                  <CountUp
                    value={simulation.equivalence.kmNotDriven}
                    decimals={0}
                    prefix="≈ "
                  />
                </span>
                <span className="text-xs text-[#5F6156]">km</span>
              </div>
              <p className="text-[11px] font-mono text-[#5F6156] mt-0.5">
                Not driven in petrol automobile
              </p>
            </div>
          </div>

          <div
            className="journal-card p-5 flex items-center gap-4 bg-[#FFFDF8] animate-rise"
            style={{ animationDelay: "480ms" }}
          >
            <div className="w-12 h-12 rounded bg-[#F7F4EC] border border-[#E3DDCE] flex items-center justify-center text-[#D9A441]">
              <IndianRupee size={22} strokeWidth={1.5} />
            </div>
            <div>
              <span className="section-label">Economic Dividend</span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-2xl font-bold text-[#1A1C16]">
                  <CountUp
                    value={simulation.equivalence.rupeesSaved}
                    decimals={0}
                    prefix="≈ ₹"
                  />
                </span>
                <span className="text-xs text-[#5F6156]">saved / yr</span>
              </div>
              <p className="text-[11px] font-mono text-[#5F6156] mt-0.5">
                Fuel, BESCOM power tariffs & transit savings
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Action Commitment Strip */}
      <section className="p-6 rounded-lg border border-[#1E4633] bg-[#FFFDF8] flex flex-col md:flex-row items-center justify-between gap-4 animate-rise">
        <div>
          <h4 className="font-display text-lg text-[#1A1C16] font-semibold">
            Ready to operationalize these interventions?
          </h4>
          <p className="text-xs text-[#5F6156] mt-1">
            Commit these scenario targets to pre-configure your Green Coach with this exact reduction schedule.
          </p>
        </div>

        <button
          id="commit-plan-btn"
          type="button"
          onClick={handleCommitPlan}
          disabled={celebrating}
          className="btn-forest px-6 py-3 flex items-center gap-2 text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          {committed ? (
            <>
              <CheckCircle2 size={16} strokeWidth={1.5} className="text-[#3E7C4F]" />
              <span>Committed! Launching Coach...</span>
            </>
          ) : (
            <>
              <span>Commit to this plan</span>
              <ArrowRight size={16} strokeWidth={1.5} />
            </>
          )}
        </button>
      </section>
    </div>
  );
}
