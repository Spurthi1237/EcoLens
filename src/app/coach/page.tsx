"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Send,
  Bot,
  User,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/components/Toast";

interface Message {
  id?: string;
  role: "user" | "assistant";
  content: string;
}

interface FootprintContext {
  totalCo2: number;
  categories: Record<string, number>;
  top3: Array<{
    label: string;
    category: string;
    co2Kg: number;
    unit: string;
    quantity: number;
  }>;
  committedScenarios: string[];
}

function CoachContent() {
  const searchParams = useSearchParams();
  const committedFromTwin = searchParams.get("committed") === "true";
  const { showToast } = useToast();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [typingContent, setTypingContent] = useState<string | null>(null);
  const [footprint, setFootprint] = useState<FootprintContext | null>(null);
  const [isLive, setIsLive] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    document.title = "EcoLens — Green Coach";

    // Check AI status
    fetch("/api/ai-status")
      .then((r) => r.json())
      .then((data) => {
        setIsLive(Boolean(data.live));
      })
      .catch(() => setIsLive(false));

    async function loadInitial() {
      try {
        const res = await fetch("/api/coach");
        if (res.ok) {
          const data = await res.json();
          if (data.messages && data.messages.length > 0) {
            setMessages(data.messages);
          } else {
            setMessages([
              {
                role: "assistant",
                content:
                  "Welcome to EcoLens! I am your Green Intelligence Coach. Looking at your ledger from the past 30 days, your emissions total ~280 kg CO₂e — primarily driven by home electricity (BESCOM monthly bill) and daily scooter commutes across Bengaluru (ORR & Silk Board corridor). Which area would you like to optimize first: your daily transit, electricity efficiency, or weekly meals?",
              },
            ]);
          }
          if (data.footprintContext) {
            setFootprint(data.footprintContext);
          }
        }
      } catch (err) {
        console.error("Failed to load initial coach state", err);
      }
    }
    loadInitial();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, typingContent, loading]);

  // Phase 3: Typing effect (20ms/char) with blinking ink caret
  const streamTyping = (fullText: string) => {
    let currentIdx = 0;
    setTypingContent("");

    const interval = setInterval(() => {
      currentIdx += 1;
      if (currentIdx >= fullText.length) {
        setTypingContent(null);
        setMessages((prev) => [...prev, { role: "assistant", content: fullText }]);
        clearInterval(interval);
      } else {
        setTypingContent(fullText.slice(0, currentIdx));
      }
    }, 20);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || loading || typingContent !== null) return;

    const userMessage: Message = { role: "user", content: text };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      if (res.ok) {
        const data = await res.json();
        setLoading(false);
        if (data.mode === "live") {
          setIsLive(true);
        }
        streamTyping(data.content);
      } else {
        setLoading(false);
        const errData = await res.json().catch(() => ({}));
        const errMsg = errData.error || `Coach request failed with HTTP ${res.status}`;
        showToast("AI Coach Error", errMsg, "rust");
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `⚠️ **AI Service Error (${res.status})**\n\n${errMsg}`,
          },
        ]);
      }
    } catch (err: any) {
      console.error("Failed to send message", err);
      setLoading(false);
      const errMsg = err?.message || "Failed to reach EcoLens coach API";
      showToast("Connection Error", errMsg, "rust");
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `⚠️ **Connection Error**\n\n${errMsg}`,
        },
      ]);
    }
  };

  const quickPrompts = [
    "How can I cut my scooter commute emissions?",
    "Suggest a low-carbon Indian meal plan for this week",
    "How do I optimize my BESCOM power bill and AC draw?",
    "Give me a complete whole-lifestyle reduction roadmap",
  ];

  return (
    <div className="p-8 md:p-10 max-w-[1360px] mx-auto w-full flex flex-col gap-8 h-[calc(100vh-10px)]">
      {/* Editorial Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E3DDCE] flex-shrink-0 animate-rise">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="section-label">Green Intelligence &bull; AI Advisory</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1E4633]" />
            <span className="font-mono text-xs text-[#5F6156]">Live Field Agent</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl text-[#1A1C16] font-medium tracking-tight">
            Green Coach
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {committedFromTwin && (
            <span className="font-mono text-xs text-[#1E4633] bg-[#3E7C4F]/10 border border-[#3E7C4F]/30 px-3 py-1 rounded flex items-center gap-1.5 font-medium animate-rise">
              <CheckCircle2 size={14} strokeWidth={1.5} className="text-[#3E7C4F]" />
              <span>Digital Twin Plan Active</span>
            </span>
          )}
          {isLive ? (
            <span className="font-mono text-xs text-[#1E4633] bg-[#3E7C4F]/15 border border-[#3E7C4F]/40 px-3 py-1 rounded flex items-center gap-1.5 font-medium animate-rise">
              <Sparkles size={14} strokeWidth={1.5} className="text-[#3E7C4F]" />
              <span>LIVE AI &bull; Gemini Flash</span>
            </span>
          ) : (
            <span className="font-mono text-xs text-[#8C3A2B] bg-[#D9A441]/15 border border-[#D9A441]/40 px-3 py-1 rounded flex items-center gap-1.5 font-medium">
              <ShieldCheck size={14} strokeWidth={1.5} className="text-[#D9A441]" />
              <span>DEMO MODE (No API Key)</span>
            </span>
          )}
        </div>
      </section>

      {/* Split View: Chat Thread (Left 8 cols) + What Coach Sees (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0">
        {/* Left Column: Chat Thread Container (8 cols) */}
        <div className="lg:col-span-8 flex flex-col journal-card overflow-hidden bg-[#FFFDF8] border border-[#E3DDCE] animate-rise">
          {/* Scrollable Messages Container */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";

              return (
                <div
                  key={idx}
                  className={`flex items-start gap-3 max-w-[85%] animate-rise ${
                    isUser ? "ml-auto flex-row-reverse" : "mr-auto"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded flex items-center justify-center flex-shrink-0 border ${
                      isUser
                        ? "bg-[#1E4633] text-[#FFFDF8] border-[#1E4633]"
                        : "bg-[#F7F4EC] text-[#1E4633] border-[#E3DDCE]"
                    }`}
                  >
                    {isUser ? <User size={16} strokeWidth={1.5} /> : <Bot size={16} strokeWidth={1.5} />}
                  </div>

                  <div
                    className={`p-4 rounded-lg text-sm leading-relaxed whitespace-pre-line border ${
                      isUser
                        ? "bg-[#FFFDF8] border-[#1E4633] text-[#1A1C16]"
                        : "bg-[#F7F4EC] border-[#E3DDCE] text-[#1A1C16]"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}

            {/* Live Typing Effect Stream with Blinking Ink Caret */}
            {typingContent !== null && (
              <div className="flex items-start gap-3 max-w-[85%] mr-auto animate-rise">
                <div className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0 bg-[#F7F4EC] text-[#1E4633] border border-[#E3DDCE]">
                  <Bot size={16} strokeWidth={1.5} />
                </div>
                <div className="p-4 rounded-lg text-sm leading-relaxed whitespace-pre-line bg-[#F7F4EC] border border-[#E3DDCE] text-[#1A1C16]">
                  {typingContent}
                  <span className="ink-caret" />
                </div>
              </div>
            )}

            {/* Subtle "Thinking" State: 3 forest green pulsing dots before reply */}
            {loading && typingContent === null && (
              <div className="flex items-start gap-3 max-w-[85%] mr-auto animate-rise">
                <div className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0 bg-[#F7F4EC] text-[#1E4633] border border-[#E3DDCE]">
                  <Bot size={16} strokeWidth={1.5} />
                </div>
                <div className="p-3.5 rounded-lg bg-[#F7F4EC] border border-[#E3DDCE] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#1E4633] dot-pulse-1" />
                  <span className="w-2 h-2 rounded-full bg-[#1E4633] dot-pulse-2" />
                  <span className="w-2 h-2 rounded-full bg-[#1E4633] dot-pulse-3" />
                  <span className="font-mono text-xs text-[#5F6156] ml-2">
                    Cross-referencing 30-day ledger...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Strip */}
          <div className="px-5 py-2.5 bg-[#F7F4EC] border-t border-[#E3DDCE] flex items-center gap-2 overflow-x-auto">
            <span className="section-label whitespace-nowrap">Ask coach:</span>
            {quickPrompts.map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                disabled={loading || typingContent !== null}
                className="text-xs font-mono px-2.5 py-1 rounded bg-[#FFFDF8] border border-[#E3DDCE] hover:border-[#1E4633] text-[#1A1C16] whitespace-nowrap transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Input Bar */}
          <div className="p-4 bg-[#FFFDF8] border-t border-[#E3DDCE] flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSendMessage();
              }}
              placeholder="Ask for customized reduction advice, meal substitutions, or solar payback..."
              disabled={loading || typingContent !== null}
              className="flex-1 bg-[#F7F4EC] border border-[#E3DDCE] rounded-lg px-4 py-2.5 text-sm text-[#1A1C16] placeholder:text-[#5F6156]/70 focus:outline-none focus:border-[#1E4633] transition-colors font-sans"
            />
            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={!input.trim() || loading || typingContent !== null}
              className="btn-forest px-4 py-2.5 flex items-center gap-2 text-sm disabled:opacity-50"
            >
              <span>Send</span>
              <Send size={15} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Right Column: "What the coach sees" Live Footprint Inspector (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-5 overflow-y-auto pr-1">
          <div className="journal-card p-5 flex flex-col gap-4 bg-[#FFFDF8] animate-rise" style={{ animationDelay: "120ms" }}>
            <div className="pb-3 border-b border-[#E3DDCE]">
              <span className="section-label">Telemetry Ingestion</span>
              <h3 className="font-display text-lg text-[#1A1C16] mt-0.5">
                What the coach sees
              </h3>
              <p className="text-xs text-[#5F6156] mt-1">
                Real-time parameters injected into every prompt:
              </p>
            </div>

            {footprint && (
              <div className="flex flex-col gap-4">
                {/* 30-Day Total Badge */}
                <div className="p-3.5 rounded bg-[#F7F4EC] border border-[#E3DDCE] flex items-center justify-between">
                  <span className="text-xs font-medium text-[#1A1C16]">
                    30-Day Ledger Total
                  </span>
                  <span className="font-mono text-base font-bold text-[#1E4633]">
                    {footprint.totalCo2} kg CO₂e
                  </span>
                </div>

                {/* Top 3 Emitters */}
                <div>
                  <span className="section-label mb-2 block">
                    Top 3 Emission Sources
                  </span>
                  <div className="flex flex-col gap-2">
                    {footprint.top3.map((emitter, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded border border-[#E3DDCE] bg-[#FFFDF8] flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-[#5F6156]">
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-medium text-[#1A1C16] line-clamp-1">
                            {emitter.label}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#8C3A2B]">
                          {emitter.co2Kg} kg
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Committed Interventions */}
                <div>
                  <span className="section-label mb-2 block">
                    Active Twin Commitments
                  </span>
                  {footprint.committedScenarios.length > 0 ? (
                    <div className="flex flex-col gap-1.5">
                      {footprint.committedScenarios.map((sc, i) => (
                        <div
                          key={i}
                          className="text-xs font-mono px-2.5 py-1.5 rounded bg-[#3E7C4F]/10 border border-[#3E7C4F]/30 text-[#1E4633] flex items-center gap-1.5"
                        >
                          <CheckCircle2 size={13} strokeWidth={1.5} className="text-[#3E7C4F]" />
                          <span>{sc}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-[#5F6156] italic p-2 border border-dashed border-[#E3DDCE] rounded text-center">
                      No Digital Twin scenarios committed yet.
                    </div>
                  )}
                </div>

                {/* Data Protocol Info */}
                <div className="pt-3 border-t border-[#E3DDCE] text-[11px] font-mono text-[#5F6156] flex items-center justify-between">
                  <span>Emission Factors: IPCC Tier 2 / CEA</span>
                  <span className="text-[#3E7C4F] font-medium">&bull; Live Sync</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CoachPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 max-w-[1360px] mx-auto w-full animate-pulse">
          <div className="h-8 w-48 bg-[#E3DDCE] rounded mb-8"></div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 h-[600px] bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg"></div>
            <div className="lg:col-span-4 h-[400px] bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg"></div>
          </div>
        </div>
      }
    >
      <CoachContent />
    </Suspense>
  );
}
