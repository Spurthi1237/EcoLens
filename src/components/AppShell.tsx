"use client";

import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { ToastProvider, useToast } from "./Toast";
import { CommandPalette } from "./CommandPalette";

function ShellContent({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { showToast } = useToast();

  const handleResetDemo = async () => {
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (res.ok) {
        showToast("Demo Data Reset", "Restored 30-day activities to default baseline.", "leaf");
        window.location.reload();
      }
    } catch (e) {
      console.error(e);
      showToast("Reset Error", "Failed to reset demo data.", "rust");
    }
  };

  return (
    <>
      <Sidebar onOpenPalette={() => setPaletteOpen(true)} />
      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onResetDemo={handleResetDemo}
      />
      <main className="ml-[72px] flex-1 min-h-screen flex flex-col overflow-x-hidden">
        {children}
      </main>
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ShellContent>{children}</ShellContent>
    </ToastProvider>
  );
}
