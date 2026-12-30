import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useWorkload } from "../../hooks/useWorkload";
import { ErrorBanner } from "../common/UiPrimitives";

export function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { error } = useWorkload();

  return (
    <div className="min-h-screen flex bg-ivory-100 text-navy-900">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-fade-in">
          {error && (
            <div className="mb-5">
              <ErrorBanner title="API Request Issue" message={error} variant="warning" />
            </div>
          )}
          {children}
        </main>
        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-ivory-300/70 text-[11px] text-navy-700/65 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            CloudWise – Fictional ABES Cloud Rate Card (INR). Zero paid APIs or external cloud pricing.
          </span>
          <span>
            Built by <strong className="text-navy-900">Aditi Tiwari</strong> (2500320100075) • Problem 2 • 25VA302
          </span>
        </footer>
      </div>
    </div>
  );
}
