import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  SlidersHorizontal,
  Compass,
  BarChart3,
  Activity,
  BookmarkCheck,
  GitCompareArrows,
  BookOpen,
  Cloud,
  X,
  Home,
} from "lucide-react";
import { useWorkload } from "../../hooks/useWorkload";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/", label: "Home", icon: Home, end: true },
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/configure", label: "Workload Setup", icon: SlidersHorizontal },
    ],
  },
  {
    label: "Analysis",
    items: [
      { to: "/recommendation", label: "Recommendation", icon: Compass },
      { to: "/costs", label: "Cost Comparison", icon: BarChart3 },
      { to: "/simulator", label: "Elasticity Lab", icon: Activity },
    ],
  },
  {
    label: "Workspace",
    items: [
      { to: "/scenarios", label: "Saved Scenarios", icon: BookmarkCheck },
      { to: "/compare", label: "Compare Saved", icon: GitCompareArrows },
      { to: "/how-we-decide", label: "How We Decide", icon: BookOpen },
    ],
  },
];

export function Sidebar({ open, onClose }) {
  const { health } = useWorkload();
  const dbOnline = Boolean(health?.database?.connected);
  const apiOnline = health?.status === "ok";

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[236px] shrink-0 bg-navy-900 text-ivory-100 flex flex-col border-r border-navy-800 transition-transform duration-200 ease-out ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-navy-800/80 shrink-0">
          <NavLink to="/" onClick={onClose} className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-tealaccent-600/20 border border-tealaccent-400/30 flex items-center justify-center text-tealaccent-400 group-hover:bg-tealaccent-600/30 transition">
              <Cloud className="w-4.5 h-4.5" strokeWidth={2.2} />
            </div>
            <div className="leading-tight">
              <span className="block text-[15px] font-extrabold tracking-tight text-white">
                CloudWise
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-navy-200/75">
                ABES Cost Advisor
              </span>
            </div>
          </NavLink>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-navy-200 hover:bg-navy-800 hover:text-white transition"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-navy-200/55">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition ${
                        isActive
                          ? "bg-tealaccent-600 text-white shadow-sm"
                          : "text-navy-100/80 hover:bg-navy-800/80 hover:text-white"
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span className="truncate">{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Compact Status Footer */}
        <div className="p-3.5 border-t border-navy-800/80 bg-navy-950/40 shrink-0">
          <div className="rounded-xl bg-navy-800/50 border border-navy-700/60 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-navy-200/80">API Engine</span>
              <span className="flex items-center gap-1.5 font-semibold">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    apiOnline ? "bg-tealaccent-400" : "bg-red-400"
                  }`}
                />
                <span className={apiOnline ? "text-tealaccent-300" : "text-red-300"}>
                  {apiOnline ? "Online" : "Offline"}
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-navy-200/80">MongoDB Atlas</span>
              <span className="flex items-center gap-1.5 font-semibold">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    dbOnline ? "bg-tealaccent-400" : "bg-amber-400"
                  }`}
                />
                <span className={dbOnline ? "text-tealaccent-300" : "text-amber-300"}>
                  {dbOnline ? "Connected" : "Unlinked"}
                </span>
              </span>
            </div>
            <div className="pt-1.5 border-t border-navy-700/50 text-[10px] text-navy-200/65 leading-snug">
              <p className="font-semibold text-navy-100/90">Aditi Tiwari</p>
              <p>Roll: 2500320100075 • 25VA302</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
