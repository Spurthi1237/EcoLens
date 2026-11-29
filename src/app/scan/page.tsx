"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  UploadCloud,
  Camera,
  CheckCircle2,
  Plus,
  ArrowRight,
  ShieldCheck,
  FileImage,
  Utensils,
  Car,
  Zap,
  Trash2,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { useToast } from "@/components/Toast";

interface DetectedItem {
  name: string;
  emission_key: string;
  quantity: number;
  unit: string;
  confidence: number;
  category: string;
  co2Kg: number;
  severity: "leaf" | "amber" | "clay" | "rust";
  reasoning?: string;
  isEstimated?: boolean;
}

interface ScanResponse {
  success: boolean;
  mode: "demo" | "live";
  isDemoMode: boolean;
  detectedItems: DetectedItem[];
  emptyReason?: string;
  fileName: string;
}

export default function ScanPage() {
  const { showToast } = useToast();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResponse | null>(null);
  const [addedItems, setAddedItems] = useState<Record<string, boolean>>({});
  const [isDragOver, setIsDragOver] = useState(false);
  const [aiMode, setAiMode] = useState<"LIVE" | "DEMO">("LIVE");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = "EcoLens — Snap & Scan";
    fetch("/api/ai-status")
      .then((r) => r.json())
      .then((d) => setAiMode(d.mode || (d.live ? "LIVE" : "DEMO")))
      .catch(() => setAiMode("DEMO"));
  }, []);

  // Primary sample photos for demo-readiness & testing
  const samplePhotos = [
    { label: "Meal Plate (Veg Thali)", path: "/samples/meal_plate.jpg", category: "FOOD" },
    { label: "Crisp Chips (Snack Plate)", path: "/samples/chips.jpg", category: "FOOD" },
    { label: "Street (Autos & Commuters)", path: "/samples/street_vehicles.jpg", category: "TRANSPORT" },
    { label: "Waste (Segregated Bins)", path: "/samples/waste_recycling.jpg", category: "WASTE" },
    { label: "Blank Wall (Negative Test)", path: "/samples/blank_wall.jpg", category: "TEST" },
  ];

  // Client-side canvas downscale to max 1024px on long edge, JPEG base64, reject > 8MB
  const handleFileSelect = (file: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Invalid File", "Please upload an image file (JPEG, PNG, WebP).", "rust");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      showToast("File Too Large", "Image exceeds 8MB limit. Please upload a smaller photo.", "rust");
      return;
    }

    setFileName(file.name);
    setScanResult(null);
    setAddedItems({});

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 1024;
        let width = img.width;
        let height = img.height;

        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const downscaledBase64 = canvas.toDataURL("image/jpeg", 0.88);
          setImagePreview(downscaledBase64);
          executeScan(downscaledBase64, file.name);
        } else {
          setImagePreview(dataUrl);
          executeScan(dataUrl, file.name);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const loadSample = async (samplePath: string, label: string) => {
    setFileName(`${label}.jpg`);
    setImagePreview(samplePath);
    setScanResult(null);
    setAddedItems({});
    try {
      const res = await fetch(samplePath);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        executeScan(dataUrl, `${label}.jpg`);
      };
      reader.readAsDataURL(blob);
    } catch {
      executeScan(samplePath, `${label}.jpg`);
    }
  };

  const executeScan = async (base64Data: string, name: string) => {
    setScanning(true);
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64Data, fileName: name }),
      });

      if (res.ok) {
        const data: ScanResponse = await res.json();
        setScanResult(data);
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(
          "Scan Error",
          errData.error || "Vision analysis failed. Please try again.",
          "rust"
        );
      }
    } catch (err) {
      console.error("Scan error:", err);
      showToast("Network Error", "Could not connect to scan pipeline.", "rust");
    } finally {
      setScanning(false);
    }
  };

  const addToFootprint = async (item: DetectedItem, index: number) => {
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "SCAN",
          label: item.name,
          category: item.category,
          quantity: item.quantity,
          unit: item.unit,
          co2Kg: item.co2Kg,
          imagePath: imagePreview,
        }),
      });

      if (res.ok) {
        setAddedItems((prev) => ({ ...prev, [index]: true }));
        showToast(
          "Added to Ledger",
          `${item.name} (${item.co2Kg} kg CO₂e) recorded in field log.`,
          item.severity
        );
      }
    } catch (err) {
      console.error("Failed to add activity", err);
    }
  };

  const getCategoryBadge = (cat: string) => {
    let colorClass = "bg-[#F7F4EC] text-[#5F6156] border-[#E3DDCE]";
    if (cat === "FOOD") colorClass = "bg-[#D9A441]/10 text-[#D9A441] border-[#D9A441]/30";
    if (cat === "TRANSPORT") colorClass = "bg-[#1E4633]/10 text-[#1E4633] border-[#1E4633]/30";
    if (cat === "ENERGY") colorClass = "bg-[#C4633C]/10 text-[#C4633C] border-[#C4633C]/30";
    if (cat === "WASTE") colorClass = "bg-[#8C3A2B]/10 text-[#8C3A2B] border-[#8C3A2B]/30";

    return (
      <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded border ${colorClass}`}>
        {cat}
      </span>
    );
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case "rust":
        return "text-[#8C3A2B] bg-[#8C3A2B]/10 border-[#8C3A2B]/30";
      case "clay":
        return "text-[#C4633C] bg-[#C4633C]/10 border-[#C4633C]/30";
      case "amber":
        return "text-[#D9A441] bg-[#D9A441]/10 border-[#D9A441]/30";
      case "leaf":
      default:
        return "text-[#3E7C4F] bg-[#3E7C4F]/10 border-[#3E7C4F]/30";
    }
  };

  const getFlashClass = (severity: string) => {
    switch (severity) {
      case "rust":
        return "flash-rust";
      case "clay":
        return "flash-clay";
      case "amber":
        return "flash-amber";
      case "leaf":
      default:
        return "flash-leaf";
    }
  };

  return (
    <div className="p-8 md:p-10 max-w-[1280px] mx-auto w-full flex flex-col gap-10">
      {/* Editorial Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E3DDCE] animate-rise">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="section-label">Field Audit &bull; Computer Vision</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1E4633]" />
            <span className="font-mono text-xs text-[#5F6156]">Visual Footprint Classifier</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl text-[#1A1C16] font-medium tracking-tight">
            Snap & Scan
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {aiMode === "LIVE" ? (
            <span className="font-mono text-xs text-[#3E7C4F] bg-[#3E7C4F]/10 border border-[#3E7C4F]/30 px-3 py-1.5 rounded flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-[#3E7C4F] animate-pulse" />
              <span>LIVE AI &bull; Gemini Flash</span>
            </span>
          ) : (
            <span className="font-mono text-xs text-[#D9A441] bg-[#D9A441]/10 border border-[#D9A441]/30 px-3 py-1.5 rounded flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-[#D9A441]" />
              <span>DEMO MODE &bull; Keyless</span>
            </span>
          )}
        </div>
      </section>

      {/* Main Upload & Results Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Dropzone & Image Preview (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Dropzone with line-colored dashed border */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFileSelect(e.dataTransfer.files[0]);
              }
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              isDragOver
                ? "border-[#1E4633] bg-[#FFFDF8]"
                : "border-[#E3DDCE] bg-[#FFFDF8]/70 hover:bg-[#FFFDF8] hover:border-[#1E4633]/60"
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileSelect(e.target.files[0]);
                }
              }}
              accept="image/*"
              className="hidden"
            />

            {imagePreview ? (
              <div className="relative w-full max-h-[280px] flex flex-col items-center">
                <img
                  src={imagePreview}
                  alt="Audit target"
                  className="journal-img max-h-[220px] object-contain shadow-sm"
                />
                <span className="font-mono text-xs text-[#5F6156] mt-2">
                  {fileName} &bull; Click or drop another photograph to re-scan
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2.5 py-4">
                <div className="w-12 h-12 rounded-lg bg-[#F7F4EC] border border-[#E3DDCE] flex items-center justify-center text-[#1E4633]">
                  <Camera size={24} strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className="font-display text-base text-[#1A1C16] font-medium">
                    Drop a photograph to audit
                  </h4>
                  <p className="text-xs text-[#5F6156] mt-1">
                    Drag and drop a meal plate, transit scene, appliance, or packaging waste
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-secondary px-3.5 py-1.5 mt-1 flex items-center gap-1.5 text-xs"
                >
                  <UploadCloud size={13} strokeWidth={1.5} />
                  <span>Choose local file</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick-load Demo Samples */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="section-label mr-2">Try a sample:</span>
            {samplePhotos.map((sample, idx) => (
              <button
                key={sample.label}
                id={`sample-chip-${idx}`}
                type="button"
                onClick={() => loadSample(sample.path, sample.label)}
                className="text-xs font-mono px-3 py-1.5 rounded border border-[#E3DDCE] bg-[#FFFDF8] hover:bg-[#F7F4EC] text-[#1A1C16] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <FileImage size={13} strokeWidth={1.5} className="text-[#5F6156]" />
                <span>{sample.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: "Field Notes" Results (5 cols) with "Field Stamp" Reveal */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="journal-card p-6 flex flex-col gap-5 min-h-[380px]">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3DDCE]">
              <div>
                <span className="section-label">Classification Output</span>
                <h3 className="font-display text-xl text-[#1A1C16] mt-0.5">
                  Field Notes
                </h3>
              </div>
              <span
                className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                  aiMode === "LIVE"
                    ? "text-[#3E7C4F] bg-[#3E7C4F]/10 border-[#3E7C4F]/30"
                    : "text-[#D9A441] bg-[#D9A441]/10 border-[#D9A441]/30"
                }`}
              >
                {aiMode === "LIVE" ? "Live Gemini Vision" : "Demo mode"}
              </span>
            </div>

            {scanning ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 py-12">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1E4633] dot-pulse-1" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1E4633] dot-pulse-2" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1E4633] dot-pulse-3" />
                </div>
                <div className="text-center">
                  <div className="font-display text-base text-[#1A1C16]">
                    Auditing visual footprint...
                  </div>
                  <div className="font-mono text-xs text-[#5F6156] mt-1">
                    Identifying objects & calculating carbon details
                  </div>
                </div>
              </div>
            ) : scanResult && scanResult.detectedItems && scanResult.detectedItems.length > 0 ? (
              <div className="flex flex-col gap-4">
                <p className="text-xs text-[#5F6156]">
                  Extracted {scanResult.detectedItems.length} carbon-emitting component(s) from visual audit:
                </p>

                {/* Stamped List of Detected Items (Phase 2 Signature Moment) */}
                <div className="flex flex-col gap-3">
                  {scanResult.detectedItems.map((item, idx) => {
                    const isAdded = addedItems[idx];
                    const delayMs = idx * 150;
                    const flashClass = getFlashClass(item.severity);

                    return (
                      <div
                        key={idx}
                        style={{
                          animationDelay: `${delayMs}ms`,
                        }}
                        className={`stamp-item ${flashClass} p-3.5 rounded border border-[#E3DDCE] bg-[#F7F4EC] flex flex-col gap-2.5 transition-all relative overflow-hidden`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              {getCategoryBadge(item.category)}
                              <span className="font-mono text-[10px] text-[#5F6156]">
                                {(item.confidence * 100).toFixed(0)}% conf
                              </span>
                              {item.isEstimated && (
                                <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded bg-[#D9A441]/15 text-[#D9A441] border border-[#D9A441]/30">
                                  Estimated
                                </span>
                              )}
                            </div>
                            <h4 className="text-sm font-medium text-[#1A1C16] capitalize">
                              {item.name}
                            </h4>
                            <div className="font-mono text-xs text-[#5F6156] mt-0.5">
                              {item.quantity} {item.unit}
                            </div>
                            {item.reasoning && (
                              <p className="text-[11px] text-[#5F6156] italic mt-1 leading-snug">
                                &ldquo;{item.reasoning}&rdquo;
                              </p>
                            )}
                          </div>

                          {/* CO2 Numerals - Stamps slightly after with emphasis */}
                          <div
                            style={{ animationDelay: `${delayMs + 80}ms` }}
                            className="stamp-badge flex flex-col items-end flex-shrink-0"
                          >
                            <span
                              className={`font-mono text-base font-semibold px-2.5 py-0.5 rounded border ${getSeverityStyle(
                                item.severity
                              )}`}
                            >
                              {item.co2Kg} kg
                            </span>
                            <span className="font-mono text-[10px] text-[#5F6156] mt-0.5">
                              CO₂e
                            </span>
                          </div>
                        </div>

                        {/* Add to footprint button */}
                        <div className="pt-2 border-t border-[#E3DDCE] flex justify-end">
                          {isAdded ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#3E7C4F] font-medium py-1 animate-rise">
                              <CheckCircle2 size={15} strokeWidth={1.5} />
                              <span>Added to Ledger</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addToFootprint(item, idx)}
                              className="btn-forest px-3 py-1.5 text-xs flex items-center gap-1.5"
                            >
                              <Plus size={14} strokeWidth={1.5} />
                              <span>Add to my footprint</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-2 pt-3 border-t border-[#E3DDCE] flex items-center justify-between text-xs">
                  <span className="text-[#5F6156]">Live ledger is synchronized.</span>
                  <Link
                    href="/"
                    className="font-mono text-[#1E4633] hover:underline flex items-center gap-1 font-medium"
                  >
                    <span>View Ledger</span>
                    <ArrowRight size={12} strokeWidth={1.5} />
                  </Link>
                </div>
              </div>
            ) : scanResult && (!scanResult.detectedItems || scanResult.detectedItems.length === 0) ? (
              /* Honest Empty State for blank/unidentifiable images */
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-[#5F6156] gap-3">
                <div className="w-12 h-12 rounded-lg bg-[#F7F4EC] border border-[#E3DDCE] flex items-center justify-center text-[#5F6156]">
                  <AlertCircle size={22} strokeWidth={1.5} />
                </div>
                <div className="max-w-xs">
                  <h4 className="font-display text-base text-[#1A1C16] font-medium">
                    No carbon items detected
                  </h4>
                  <p className="text-xs text-[#5F6156] mt-1.5 leading-relaxed">
                    {scanResult.emptyReason || "No carbon-relevant items detected — try a clearer photo"}
                  </p>
                </div>
              </div>
            ) : (
              /* Initial State */
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-[#5F6156] gap-3">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 48 48"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="stroke-[#5F6156] stroke-[1.5]"
                >
                  <rect x="6" y="10" width="36" height="28" rx="4" strokeLinecap="round" />
                  <circle cx="24" cy="24" r="8" strokeLinecap="round" />
                  <path d="M18 10V6H30V10" strokeLinecap="round" strokeLinejoin="round" />
                  <line x1="34" y1="16" x2="36" y2="16" strokeLinecap="round" />
                </svg>
                <div className="max-w-xs">
                  <h4 className="font-display text-sm text-[#1A1C16] font-medium">
                    Awaiting visual input
                  </h4>
                  <p className="text-xs text-[#5F6156] mt-1 leading-relaxed">
                    Upload a photograph or pick one of the sample plates to extract carbon emissions.
                  </p>
                </div>
                <button
                  id="load-sample-plate-btn"
                  type="button"
                  onClick={() => loadSample("/samples/meal_plate.jpg", "Meal Plate (Veg Thali)")}
                  className="btn-secondary px-3 py-1.5 text-xs font-mono mt-1"
                >
                  Load Sample Plate
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reference Grid: "Know your costs" */}
      <section className="flex flex-col gap-4 pt-4 border-t border-[#E3DDCE]">
        <div>
          <span className="section-label">Field Reference</span>
          <h3 className="font-display text-2xl text-[#1A1C16] mt-0.5">
            Know your costs
          </h3>
          <p className="text-xs text-[#5F6156] mt-1">
            Standard baseline emission intensities across daily urban Indian lifestyle decisions:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              title: "North Indian Veg Thali",
              detail: "Dal, Paneer, Rice, 2 Rotis, Curd",
              co2: "1.80 kg",
              category: "FOOD",
              severity: "amber",
              icon: Utensils,
            },
            {
              title: "Chicken Biryani Portion",
              detail: "400g Basmati & Poultry Cut",
              co2: "2.76 kg",
              category: "FOOD",
              severity: "clay",
              icon: Utensils,
            },
            {
              title: "Namma Metro Commute",
              detail: "18 km Purple/Green line transit",
              co2: "0.81 kg",
              category: "TRANSPORT",
              severity: "leaf",
              icon: Car,
            },
            {
              title: "110cc Petrol Scooter",
              detail: "12 km typical office commute",
              co2: "1.24 kg",
              category: "TRANSPORT",
              severity: "amber",
              icon: Car,
            },
            {
              title: "1.5 Ton Split AC",
              detail: "1 hour inverter cooling (3-star)",
              co2: "0.95 kg",
              category: "ENERGY",
              severity: "leaf",
              icon: Zap,
            },
            {
              title: "LPG Domestic Refill",
              detail: "14.2 kg liquefied petroleum gas",
              co2: "42.0 kg",
              category: "ENERGY",
              severity: "rust",
              icon: Zap,
            },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div
                key={i}
                className="journal-card p-4 flex items-center justify-between bg-[#FFFDF8] hover:border-[#1E4633]/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded bg-[#F7F4EC] border border-[#E3DDCE] flex items-center justify-center text-[#1E4633]">
                    <Icon size={18} strokeWidth={1.5} />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-[#1A1C16]">
                      {card.title}
                    </h5>
                    <p className="text-[11px] font-mono text-[#5F6156]">
                      {card.detail}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${getSeverityStyle(
                      card.severity
                    )}`}
                  >
                    {card.co2}
                  </span>
                  <div className="text-[9px] font-mono text-[#5F6156] mt-0.5">
                    CO₂e
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
