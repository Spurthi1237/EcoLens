"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type ToastSeverity = "leaf" | "amber" | "clay" | "rust";

interface Toast {
  id: string;
  title: string;
  message?: string;
  severity?: ToastSeverity;
}

interface ToastContextType {
  showToast: (title: string, message?: string, severity?: ToastSeverity) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (title: string, message?: string, severity: ToastSeverity = "leaf") => {
      const id = Math.random().toString(36).substring(2, 9);
      const newToast: Toast = { id, title, message, severity };

      setToasts((prev) => [...prev, newToast]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    },
    []
  );

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const getSeverityBorderColor = (sev: ToastSeverity) => {
    switch (sev) {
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

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Toast Container bottom-right */}
      <div className="fixed bottom-6 right-6 z-[130] flex flex-col gap-2.5 max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            style={{
              borderLeftColor: getSeverityBorderColor(toast.severity || "leaf"),
              borderLeftWidth: "4px",
            }}
            className="pointer-events-auto bg-[#FFFDF8] border border-[#E3DDCE] rounded-lg p-3.5 shadow-md flex items-start justify-between gap-3 toast-slide-in"
          >
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-[#1A1C16]">
                {toast.title}
              </span>
              {toast.message && (
                <span className="text-[11px] font-mono text-[#5F6156] mt-0.5">
                  {toast.message}
                </span>
              )}
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              className="text-[#5F6156] hover:text-[#1A1C16] p-0.5 rounded cursor-pointer"
            >
              <X size={13} strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
