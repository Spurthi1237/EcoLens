"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  BookOpen, 
  Camera, 
  SlidersHorizontal, 
  MessageSquare, 
  Leaf,
  RotateCcw,
  Search,
  Check,
  X
} from "lucide-react";
import { useToast } from "./Toast";

export function Sidebar({ onOpenPalette }: { onOpenPalette?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    fetch("/api/ai-status")
      .then((r) => r.json())
      .then((data) => {
        setIsLive(Boolean(data.live));
      })
      .catch(() => setIsLive(false));
  }, []);

  const navItems = [
    { href: "/", label: "Ledger", icon: BookOpen },
    { href: "/scan", label: "Scan", icon: Camera },
    { href: "/twin", label: "Twin", icon: SlidersHorizontal },
    { href: "/coach", label: "Coach", icon: MessageSquare },
  ];

  const handleResetData = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (res.ok) {
        showToast("Demo Data Reset", "Restored 30-day activities & scenarios to default baseline.", "leaf");
        setShowResetConfirm(false);
        router.refresh();
        window.location.reload();
      } else {
        showToast("Reset Failed", "Could not reseed database.", "clay");
      }
    } catch (e) {
      console.error(e);
      showToast("Reset Error", "Failed to connect to reset endpoint.", "rust");
    } finally {
      setResetting(false);
    }
  };

  return (
    <aside 
      className="fixed top-0 left-0 h-screen w-[72px] z-50 flex flex-col items-center justify-between py-5 border-r border-[#163627] select-none"
      style={{ backgroundColor: "#1E4633" }}
    >
      {/* Top Wordmark & Brand Glyph */}
      <div className="flex flex-col items-center gap-1.5">
        <Link 
          href="/" 
          className="flex flex-col items-center group cursor-pointer"
          title="EcoLens — Field Journal"
        >
          <div className="w-10 h-10 rounded-lg flex items-center justify-center border border-[#3E7C4F]/50 bg-[#163627] text-[#F7F4EC] group-hover:border-[#F7F4EC]/70 group-hover:bg-[#1E4633] transition-all">
            <Leaf size={20} strokeWidth={1.5} className="text-[#3E7C4F] group-hover:text-[#F7F4EC] transition-colors" />
          </div>
          <span 
            className="font-display text-[12px] font-semibold text-[#F7F4EC] tracking-wider mt-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            EcoLens
          </span>
        </Link>
      </div>

      {/* Navigation Icons */}
      <nav className="flex flex-col items-center gap-3 w-full px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              className={`relative w-12 h-12 flex flex-col items-center justify-center rounded-lg transition-all group cursor-pointer ${
                isActive
                  ? "bg-[#163627] text-[#F7F4EC]"
                  : "text-[#F7F4EC]/70 hover:bg-[#163627]/70 hover:text-[#F7F4EC]"
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#3E7C4F] rounded-r" />
              )}
              <Icon
                size={20}
                strokeWidth={1.5}
                className={isActive ? "text-[#F7F4EC]" : "text-[#F7F4EC]/75 group-hover:text-[#F7F4EC] transition-colors"}
              />
              <span className={`text-[9px] uppercase tracking-wider font-mono mt-0.5 font-medium leading-none ${isActive ? "text-[#F7F4EC]" : "text-[#F7F4EC]/60 group-hover:text-[#F7F4EC]"}`}>
                {item.label}
              </span>
            </Link>
          );
        })}

        {/* Command Palette Trigger */}
        <button
          id="open-command-palette-btn"
          type="button"
          onClick={onOpenPalette}
          title="Open Field Index (⌘K)"
          className="w-12 h-10 flex flex-col items-center justify-center rounded-lg text-[#F7F4EC]/60 hover:bg-[#163627] hover:text-[#F7F4EC] transition-all cursor-pointer mt-2"
        >
          <Search size={16} strokeWidth={1.5} />
          <span className="font-mono text-[8px] tracking-wider uppercase mt-0.5">⌘K</span>
        </button>
      </nav>

      {/* Bottom Status & Reset Demo Data */}
      <div className="relative flex flex-col items-center gap-2">
        <button
          id="reset-demo-btn"
          type="button"
          onClick={() => setShowResetConfirm((v) => !v)}
          className="w-8 h-8 rounded flex items-center justify-center text-[#F7F4EC]/60 hover:text-[#F7F4EC] hover:bg-[#163627] transition-all cursor-pointer"
          title="Reset Demo Data"
        >
          <RotateCcw size={16} strokeWidth={1.5} />
        </button>

        <div
          title={isLive ? "AI: LIVE mode (Gemini Flash active)" : "AI: DEMO mode (No API key)"}
          className={`px-1.5 py-0.5 rounded text-[8px] font-mono uppercase tracking-wider font-semibold border flex items-center gap-1 ${
            isLive
              ? "bg-[#3E7C4F]/30 text-[#A3E635] border-[#3E7C4F]"
              : "bg-[#D9A441]/20 text-[#D9A441] border-[#D9A441]/40"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-[#A3E635] animate-pulse" : "bg-[#D9A441]"}`} />
          <span>{isLive ? "LIVE" : "DEMO"}</span>
        </div>

        {/* Inline Reset Confirmation Dialog (NOT window.confirm) */}
        {showResetConfirm && (
          <div className="absolute bottom-2 left-16 z-50 w-64 p-3.5 bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg floating-shadow text-left">
            <span className="section-label text-[10px] text-[#C4633C]">Confirm Re-seed</span>
            <p className="text-xs text-[#1A1C16] font-medium mt-1 leading-snug">
              Reset demo ledger back to the 30-day baseline?
            </p>
            <p className="text-[11px] font-mono text-[#5F6156] mt-0.5">
              Restores original 29 activities and interventions.
            </p>
            <div className="flex items-center gap-2 mt-3 pt-2 border-t border-[#E3DDCE]">
              <button
                id="confirm-reset-btn"
                type="button"
                onClick={handleResetData}
                disabled={resetting}
                className="btn-forest px-2.5 py-1 text-xs flex items-center gap-1 font-mono text-[11px]"
              >
                <Check size={12} strokeWidth={2} />
                <span>{resetting ? "Resetting..." : "Reset"}</span>
              </button>
              <button
                id="cancel-reset-btn"
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="btn-secondary px-2.5 py-1 text-xs flex items-center gap-1 font-mono text-[11px]"
              >
                <X size={12} strokeWidth={2} />
                <span>Cancel</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
