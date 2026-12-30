import React from "react";
import { Link } from "react-router-dom";
import {
  Cloud,
  ArrowRight,
  Compass,
  BarChart3,
  Activity,
  ShieldCheck,
  FileDown,
  GitCompareArrows,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

const FEATURES = [
  {
    icon: Compass,
    title: "Service & Deployment Advisor",
    desc: "Deterministic, viva-ready rules recommending IaaS, PaaS, or SaaS plus Public, Private, Hybrid, or Community cloud.",
  },
  {
    icon: BarChart3,
    title: "5-Way Cost Comparison",
    desc: "Compare On-Demand IaaS, Reserved IaaS (40% off), PaaS, SaaS, and On-Premise with compute, storage, and transfer separated.",
  },
  {
    icon: Activity,
    title: "24-Hour Elasticity Lab",
    desc: "Simulate real 1-hour scale-up delays, detect SLA breach hours, and measure over-provisioning waste vs fixed peak sizing.",
  },
  {
    icon: GitCompareArrows,
    title: "Mixed Plan & Break-Even",
    desc: "Bonus analyzers pinpoint optimal reserved + on-demand splits and the exact month on-premise breaks even with cloud.",
  },
  {
    icon: ShieldCheck,
    title: "MongoDB Persistence",
    desc: "Save scenarios to MongoDB Atlas M0, share via /scenario/:id links, and compare any two workloads side by side.",
  },
  {
    icon: FileDown,
    title: "Branded PDF Reports",
    desc: "Generate downloadable stakeholder PDF reports with charts, cost tables, and recommendations right in your browser.",
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-ivory-100 text-navy-900">
      {/* Top Navbar */}
      <header className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-navy-900 text-tealaccent-400 flex items-center justify-center shadow-sm">
            <Cloud className="w-5 h-5" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-navy-900">
              CloudWise
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-tealaccent-700">
              ABES Cost Advisor
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-navy-700">
          <Link to="/how-we-decide" className="hover:text-navy-900 transition">
            How We Decide
          </Link>
          <Link to="/simulator" className="hover:text-navy-900 transition">
            Elasticity Lab
          </Link>
          <Link to="/scenarios" className="hover:text-navy-900 transition">
            Saved Scenarios
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link to="/configure" className="cw-btn-outline !py-2 !px-3.5 text-xs sm:text-sm">
            Configure
          </Link>
          <Link to="/dashboard" className="cw-btn-primary !py-2 !px-4 text-xs sm:text-sm">
            Open Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-tealaccent-50 border border-tealaccent-200 px-3.5 py-1.5 text-xs font-semibold text-tealaccent-800">
              <Sparkles className="w-3.5 h-3.5" />
              25VA302 Hackathon • Problem 2 • ABES Rate Card (INR)
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-navy-900 leading-[1.08]">
              Choose the right cloud model{" "}
              <span className="text-tealaccent-600">before you spend a rupee.</span>
            </h1>

            <p className="text-base sm:text-lg text-navy-700/85 max-w-2xl leading-relaxed">
              CloudWise helps startups model 24-hour traffic curves, compare IaaS, PaaS,
              SaaS, and On-Premise side by side, simulate 1-hour auto-scaling delays, and
              quantify real elasticity savings using transparent ABES Cloud pricing.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/configure" className="cw-btn-accent !px-6 !py-3 text-sm sm:text-base">
                Start Estimating
                <ArrowRight className="w-4.5 h-4.5" />
              </Link>
              <Link to="/dashboard" className="cw-btn-outline !px-6 !py-3 text-sm sm:text-base">
                Explore Live Dashboard
              </Link>
              <Link to="/how-we-decide" className="cw-btn-ghost text-sm">
                View Decision Rules
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-navy-700/80">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-tealaccent-600" />
                70% Target Utilisation
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-tealaccent-600" />
                1-Hour Scale-Up Delay
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-tealaccent-600" />
                720 Hours Billing Month
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-tealaccent-600" />
                100% Zero-Cost Free Stack
              </span>
            </div>
          </div>

          {/* Right Preview Card */}
          <div className="lg:col-span-5">
            <div className="cw-card p-6 bg-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-tealaccent-100/50 blur-3xl pointer-events-none" />
              <div className="relative space-y-5">
                <div className="flex items-center justify-between border-b border-ivory-200 pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-tealaccent-700">
                      ABES Cloud Rate Card
                    </p>
                    <h3 className="text-base font-bold text-navy-900">Transparent INR Pricing</h3>
                  </div>
                  <span className="text-[11px] font-mono font-semibold bg-navy-900 text-ivory-50 px-2.5 py-1 rounded-lg">
                    720 hr/mo
                  </span>
                </div>

                <div className="space-y-2.5 text-sm">
                  {[
                    ["IaaS Small / Med / Large", "₹4 / ₹8 / ₹16 per hr"],
                    ["Reserved IaaS Discount", "40% off (720 hrs)"],
                    ["PaaS App Instance (150 rps)", "₹6 per hour"],
                    ["SaaS Seat (Unlimited)", "₹150 / user / mo"],
                    ["On-Premise Server (400 rps)", "₹2.4L / 36m + ₹3k/m"],
                    ["Storage / Data Transfer Out", "₹2/GB-mo • ₹5/GB"],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between py-1.5 px-3 rounded-xl bg-ivory-100/90 border border-ivory-200"
                    >
                      <span className="text-navy-700 font-medium">{k}</span>
                      <span className="font-mono text-xs font-semibold text-navy-900">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-navy-900 text-ivory-50 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-tealaccent-400 font-bold">
                      Project Identity
                    </p>
                    <p className="text-sm font-bold mt-0.5">Aditi Tiwari</p>
                    <p className="text-xs text-navy-200">Roll: 2500320100075 • B.Tech CSE</p>
                  </div>
                  <Link
                    to="/dashboard"
                    className="w-10 h-10 rounded-xl bg-tealaccent-600 hover:bg-tealaccent-500 flex items-center justify-center transition"
                    aria-label="Open dashboard"
                  >
                    <ArrowRight className="w-5 h-5 text-white" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-tealaccent-700">
              Platform Capabilities
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 mt-1">
              Everything needed for cloud cost decisions
            </h2>
          </div>
          <Link to="/configure" className="text-sm font-semibold text-tealaccent-700 hover:text-tealaccent-800 inline-flex items-center gap-1">
            Try a sample workload
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="cw-card-hover p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-tealaccent-50 border border-tealaccent-200 text-tealaccent-700 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-navy-900">{title}</h3>
              <p className="text-sm text-navy-700/80 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-ivory-300 bg-ivory-50/70">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-navy-700/75">
          <span>CloudWise – ABES Cloud Cost Advisor • Fundamental Cloud Computing (25VA302)</span>
          <span>Aditi Tiwari (2500320100075) • ABES Engineering College</span>
        </div>
      </footer>
    </div>
  );
}
