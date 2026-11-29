"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Camera,
  SlidersHorizontal,
  MessageSquare,
  Search,
  ArrowRight,
  RotateCcw,
  Sparkles,
} from "lucide-react";

interface PaletteItem {
  id: string;
  title: string;
  category: "Navigation" | "Action";
  shortcut?: string;
  icon: any;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen?: boolean;
  onClose?: () => void;
  onResetDemo?: () => void;
}

export function CommandPalette({
  isOpen: controlledIsOpen,
  onClose,
  onResetDemo,
}: CommandPaletteProps) {
  const router = useRouter();
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const closePalette = () => {
    setInternalIsOpen(false);
    onClose?.();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isOpen) {
          closePalette();
        } else {
          setInternalIsOpen(true);
        }
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        closePalette();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const items: PaletteItem[] = [
    {
      id: "nav-ledger",
      title: "Your Ledger — Live 30-Day Dashboard",
      category: "Navigation",
      shortcut: "G L",
      icon: BookOpen,
      action: () => {
        router.push("/");
        closePalette();
      },
    },
    {
      id: "nav-scan",
      title: "Snap & Scan — Computer Vision Auditor",
      category: "Navigation",
      shortcut: "G S",
      icon: Camera,
      action: () => {
        router.push("/scan");
        closePalette();
      },
    },
    {
      id: "nav-twin",
      title: "Digital Twin — 1-Year Scenario Modeler",
      category: "Navigation",
      shortcut: "G T",
      icon: SlidersHorizontal,
      action: () => {
        router.push("/twin");
        closePalette();
      },
    },
    {
      id: "nav-coach",
      title: "Green Coach — GenAI Climate Advisor",
      category: "Navigation",
      shortcut: "G C",
      icon: MessageSquare,
      action: () => {
        router.push("/coach");
        closePalette();
      },
    },
    {
      id: "act-scan-thali",
      title: "Action: Start a scan (meal / commute / waste)",
      category: "Action",
      shortcut: "Enter",
      icon: Camera,
      action: () => {
        router.push("/scan");
        closePalette();
      },
    },
    {
      id: "act-twin-levers",
      title: "Action: Open Digital Twin (simulate interventions)",
      category: "Action",
      shortcut: "Enter",
      icon: SlidersHorizontal,
      action: () => {
        router.push("/twin");
        closePalette();
      },
    },
    {
      id: "act-reset-demo",
      title: "Action: Reset demo data to 30-day baseline",
      category: "Action",
      shortcut: "R",
      icon: RotateCcw,
      action: () => {
        closePalette();
        onResetDemo?.();
      },
    },
  ];

  const filtered = items.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase())
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (filtered.length || 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % (filtered.length || 1));
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#1A1C16]/30 backdrop-blur-[2px] flex items-start justify-center pt-24 px-4"
      onClick={closePalette}
    >
      <div
        className="w-full max-w-xl bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg floating-shadow overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fraunces Modal Title Header */}
        <div className="px-4 py-2.5 bg-[#F7F4EC] border-b border-[#E3DDCE] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-semibold text-[#1A1C16]">
              Field Index
            </span>
            <span className="w-1 h-1 rounded-full bg-[#1E4633]" />
            <span className="font-mono text-[10px] text-[#5F6156]">
              Search routes & actions
            </span>
          </div>
          <span className="font-mono text-[10px] text-[#5F6156] bg-[#FFFDF8] border border-[#E3DDCE] px-1.5 py-0.5 rounded">
            ESC to close
          </span>
        </div>

        {/* Search Input Bar */}
        <div className="p-4 border-b border-[#E3DDCE] flex items-center gap-3 bg-[#FFFDF8]">
          <Search size={18} strokeWidth={1.5} className="text-[#5F6156]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a page name or action..."
            className="flex-1 bg-transparent text-sm font-sans text-[#1A1C16] placeholder:text-[#5F6156]/70 focus:outline-none"
          />
        </div>

        {/* Results List */}
        <div className="max-h-[340px] overflow-y-auto p-2 flex flex-col gap-1">
          {filtered.length > 0 ? (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  onClick={() => item.action()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-3 rounded-md flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[#F7F4EC] text-[#1E4633] border border-[#E3DDCE]"
                      : "text-[#1A1C16] hover:bg-[#F7F4EC]/60 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-7 h-7 rounded flex items-center justify-center border ${
                        isSelected
                          ? "bg-[#1E4633] text-[#FFFDF8] border-[#1E4633]"
                          : "bg-[#F7F4EC] text-[#5F6156] border-[#E3DDCE]"
                      }`}
                    >
                      <Icon size={14} strokeWidth={1.5} />
                    </div>
                    <span className="text-xs font-medium">{item.title}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="section-label text-[9px]">{item.category}</span>
                    {item.shortcut && (
                      <span className="font-mono text-[10px] text-[#5F6156] bg-[#FFFDF8] border border-[#E3DDCE] px-1.5 py-0.5 rounded">
                        {item.shortcut}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            /* Line-art Empty State */
            <div className="p-8 text-center flex flex-col items-center gap-2.5">
              <svg
                width="36"
                height="36"
                viewBox="0 0 36 36"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="stroke-[#5F6156] stroke-[1.5]"
              >
                <circle cx="16" cy="16" r="10" strokeLinecap="round" />
                <path d="M24 24L31 31" strokeLinecap="round" />
                <path d="M12 16H20" strokeLinecap="round" strokeDasharray="2 2" />
              </svg>
              <h5 className="font-display text-sm text-[#1A1C16]">
                No matching field records found
              </h5>
              <p className="text-[11px] font-mono text-[#5F6156]">
                No entries match "{query}".
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="btn-secondary px-3 py-1 text-xs font-mono mt-1"
              >
                Clear filter
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#F7F4EC] border-t border-[#E3DDCE] flex items-center justify-between text-[11px] font-mono text-[#5F6156]">
          <span>Navigate with ↑ ↓ and Enter</span>
          <span>Field Journal Index &bull; EcoLens</span>
        </div>
      </div>
    </div>
  );
}
