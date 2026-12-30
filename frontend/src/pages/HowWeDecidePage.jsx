import React from "react";
import { Link } from "react-router-dom";
import { BookOpen, Layers, Globe2, Calculator, ArrowRight, CheckCircle2 } from "lucide-react";
import { useWorkload } from "../hooks/useWorkload";
import { Badge, SectionHeader } from "../components/common/UiPrimitives";

export function HowWeDecidePage() {
  const { config, estimate } = useWorkload();
  const serviceRules = config?.rules?.serviceRules || [
    {
      id: "S1",
      model: "IaaS",
      priority: 1,
      condition: "OS-level control required = Yes",
      explanation:
        "You need full control over the operating system, kernel parameters, custom runtime packages, firewall rules, or legacy VM software.",
    },
    {
      id: "S2",
      model: "SaaS",
      priority: 2,
      condition: "OS-level control = No AND Workload type = Standard Ready-Made Software",
      explanation:
        "Standard business software (CRM, HR, email, LMS, office suite) works best as a managed per-user subscription with zero infrastructure overhead.",
    },
    {
      id: "S3",
      model: "PaaS",
      priority: 3,
      condition: "OS-level control = No AND Workload type = Custom Application",
      explanation:
        "Custom web apps, APIs, portals, and analytics workloads without OS-level dependencies deploy fastest on managed PaaS app instances.",
    },
  ];
  const deploymentRules = config?.rules?.deploymentRules || [
    {
      id: "D1",
      model: "Community",
      priority: 1,
      condition: "Workload shared by similar organizations = Yes",
      explanation:
        "Multiple colleges, startups, or partner institutions share compliance requirements and can split infrastructure costs on a Community Cloud.",
    },
    {
      id: "D2",
      model: "Hybrid",
      priority: 2,
      condition: "Data must stay on campus = Yes AND Public-facing workload = Yes",
      explanation:
        "Sensitive records remain secured on local campus servers while internet-facing user portals and burst traffic scale out to Public Cloud.",
    },
    {
      id: "D3",
      model: "Private",
      priority: 3,
      condition: "Data must stay on campus = Yes AND Public-facing workload = No",
      explanation:
        "Strictly internal, sensitive campus workloads demand isolated Private Cloud infrastructure with physical data residency.",
    },
    {
      id: "D4",
      model: "Public",
      priority: 4,
      condition: "Data on campus = No AND Shared by similar orgs = No",
      explanation:
        "Standard internet-facing startup workloads gain the lowest upfront cost, rapid scaling, and global reach on a multi-tenant Public Cloud.",
    },
  ];

  const activeRules = estimate?.recommendations?.triggeredRules || [];
  const assumptions = config?.billingAssumptions || [];

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Full Transparency"
        title="How We Decide"
        description="Every recommendation in CloudWise is produced by deterministic, priority-ordered rules — never black-box AI guesses or hidden heuristics."
        actions={
          <Link to="/recommendation" className="cw-btn-primary">
            View Active Match <ArrowRight className="w-4 h-4" />
          </Link>
        }
      />

      {/* Service Model Rules */}
      <div className="cw-card overflow-hidden">
        <div className="px-6 py-4 border-b border-ivory-200 flex items-center gap-2.5 bg-navy-900 text-ivory-50">
          <Layers className="w-5 h-5 text-tealaccent-400" />
          <div>
            <h2 className="text-base font-bold">Service Model Rules (Evaluated Top-to-Bottom)</h2>
            <p className="text-xs text-navy-200">First matching priority wins: IaaS, SaaS, or PaaS.</p>
          </div>
        </div>
        <div className="divide-y divide-ivory-200">
          {serviceRules.map((rule) => {
            const matched = activeRules.includes(rule.id);
            return (
              <div
                key={rule.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center gap-4 ${
                  matched ? "bg-tealaccent-50/60" : "bg-white"
                }`}
              >
                <div className="flex items-center gap-2.5 sm:w-40 shrink-0">
                  <Badge variant={matched ? "teal" : "softNavy"}>Rule {rule.id}</Badge>
                  <span className="text-base font-extrabold text-navy-900">{rule.model}</span>
                </div>
                <div className="flex-1 space-y-1">
                  <p className="font-mono text-xs font-semibold text-navy-900">
                    IF {rule.condition}
                  </p>
                  <p className="text-xs text-navy-700/85 leading-relaxed">{rule.explanation}</p>
                </div>
                {matched && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-tealaccent-700 shrink-0">
                    <CheckCircle2 className="w-4 h-4" /> Active Match
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Deployment Model Rules */}
      <div className="cw-card overflow-hidden">
        <div className="px-6 py-4 border-b border-ivory-200 flex items-center gap-2.5 bg-tealaccent-700 text-white">
          <Globe2 className="w-5 h-5" />
          <div>
            <h2 className="text-base font-bold">
              Deployment Model Rules (Evaluated Top-to-Bottom)
            </h2>
            <p className="text-xs text-tealaccent-100">
              First matching priority wins: Community, Hybrid, Private, or Public.
            </p>
          </div>
        </div>
        <div className="divide-y divide-ivory-200">
          {deploymentRules.map((rule) => {
            const matched = activeRules.includes(rule.id);
            return (
              <div
                key={rule.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center gap-4 ${
                  matched ? "bg-tealaccent-50/60" : "bg-white"
                }`}
              >
                <div className="flex items-center gap-2.5 sm:w-44 shrink-0">
                  <Badge variant={matched ? "teal" : "softNavy"}>Rule {rule.id}</Badge>
                  <span className="text-base font-extrabold text-navy-900">{rule.model}</span>
                </div>
                <div className="flex-1 space-y-1">
                  <p className="font-mono text-xs font-semibold text-navy-900">
                    IF {rule.condition}
                  </p>
                  <p className="text-xs text-navy-700/85 leading-relaxed">{rule.explanation}</p>
                </div>
                {matched && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-tealaccent-700 shrink-0">
                    <CheckCircle2 className="w-4 h-4" /> Active Match
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Formulas Reference */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="cw-card p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-tealaccent-600" />
            <h2 className="text-base font-bold text-navy-900">Mandatory Formulas</h2>
          </div>
          <div className="space-y-2.5 text-xs font-mono text-navy-900">
            {[
              ["Required Instances", "max(1, ceil(RPS / (instanceCapacity × 0.70)))"],
              ["IaaS On-Demand", "sum(hourlyInstances × hourlyRate) × 30"],
              ["Reserved IaaS", "peakInstances × (hourlyRate × 0.60) × 720"],
              ["PaaS", "sum(hourlyInstances × ₹6) × 30"],
              ["SaaS", "users × ₹150"],
              ["On-Premise", "servers × ((₹2,40,000 / 36) + ₹3,000)"],
              ["Storage / Egress", "(storageGB × ₹2) + (dataOutGB × ₹5)"],
            ].map(([label, formula]) => (
              <div
                key={label}
                className="rounded-xl bg-ivory-100 border border-ivory-300 px-3.5 py-2.5"
              >
                <span className="block font-sans text-[11px] font-bold text-navy-700">
                  {label}
                </span>
                <span className="text-navy-900">{formula}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="cw-card p-6 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-tealaccent-600" />
            <h2 className="text-base font-bold text-navy-900">ABES Rate Card & Assumptions</h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {[
              ["Target Utilisation", "70%"],
              ["Min Instances", "1 / hour"],
              ["Scale-Up Delay", "1 hour"],
              ["Billing Month", "30d = 720 hrs"],
              ["Small / Med / Large VM", "₹4 / ₹8 / ₹16 / hr"],
              ["PaaS App Instance", "₹6 / hr (150 rps)"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-ivory-50 border border-ivory-300 p-2.5">
                <span className="block text-[10px] uppercase font-bold text-navy-700/70">{k}</span>
                <span className="font-bold text-navy-900">{v}</span>
              </div>
            ))}
          </div>
          <ul className="space-y-1.5 text-xs text-navy-700/85 list-disc pl-5 pt-2">
            {assumptions.map((a, i) => (
              <li key={i} className="leading-relaxed">
                {a}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
