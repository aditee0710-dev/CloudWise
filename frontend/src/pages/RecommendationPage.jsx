import React from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  XCircle,
  BookOpen,
  ArrowRight,
  Layers,
  Globe2,
  Info,
} from "lucide-react";
import { useWorkload } from "../hooks/useWorkload";
import { Badge, LoadingSpinner, SectionHeader } from "../components/common/UiPrimitives";
import { formatINR } from "../services/format";

export function RecommendationPage() {
  const { estimate, loading } = useWorkload();

  if (!estimate && loading) return <LoadingSpinner />;
  if (!estimate) return null;

  const { recommendations, costBreakdown, input } = estimate;
  const { serviceModel, deploymentModel, decisionInputs } = recommendations;
  const cheapest = costBreakdown.options.find((o) => o.isCheapest);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Step 2 • Architecture Advisor"
        title="Cloud Recommendation"
        description={`Transparent deterministic recommendation for ${input.appName} based on control requirements, workload type, data residency, and sharing needs.`}
        actions={
          <>
            <Link to="/how-we-decide" className="cw-btn-outline">
              <BookOpen className="w-4 h-4" />
              How We Decide
            </Link>
            <Link to="/costs" className="cw-btn-primary">
              Compare Costs
              <ArrowRight className="w-4 h-4" />
            </Link>
          </>
        }
      />

      {/* Cost vs Fit Note */}
      <div className="cw-card p-4 bg-tealaccent-50/70 border-tealaccent-200 flex items-start gap-3">
        <Info className="w-5 h-5 text-tealaccent-700 shrink-0 mt-0.5" />
        <div className="text-sm text-navy-900 leading-relaxed">
          <strong>Architecture vs Pure Price:</strong> Our engine recommends{" "}
          <span className="font-bold text-tealaccent-800">{serviceModel.recommended}</span> on{" "}
          <span className="font-bold text-tealaccent-800">{deploymentModel.recommended} Cloud</span>{" "}
          for best technical & compliance fit. On pure monthly price, the cheapest option is{" "}
          <strong>{cheapest?.name}</strong> at{" "}
          <strong>{formatINR(cheapest?.totalCost)}/month</strong>.
        </div>
      </div>

      {/* Two Hero Recommendation Cards */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Service Model */}
        <div className="cw-card p-6 space-y-5 flex flex-col">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-ivory-200">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-navy-900 text-tealaccent-400 flex items-center justify-center shrink-0">
                <Layers className="w-5.5 h-5.5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-tealaccent-700">
                  Recommended Service Model
                </p>
                <h2 className="text-2xl font-extrabold text-navy-900">
                  {serviceModel.recommended}
                </h2>
              </div>
            </div>
            <Badge variant="softNavy">Rule {serviceModel.ruleId}</Badge>
          </div>

          <div className="rounded-xl bg-ivory-100 border border-ivory-300 px-3.5 py-2.5 text-xs font-mono text-navy-800">
            Matched condition: <strong>{serviceModel.ruleCondition}</strong>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-700/75 mb-2.5">
              Why {serviceModel.recommended} was selected
            </h3>
            <ul className="space-y-2.5">
              {serviceModel.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-navy-800">
                  <CheckCircle2 className="w-4.5 h-4.5 text-tealaccent-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-ivory-200 mt-auto">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-700/75 mb-2.5">
              Why other service models were not selected
            </h3>
            <div className="space-y-2.5">
              {serviceModel.alternativesNotSelected.map((alt) => (
                <div
                  key={alt.model}
                  className="rounded-xl border border-ivory-300 bg-ivory-50/70 p-3 flex items-start gap-2.5"
                >
                  <XCircle className="w-4 h-4 text-navy-600/60 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <span className="font-bold text-navy-900">{alt.model}: </span>
                    <span className="text-navy-700/85">{alt.whyNotSelected}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Deployment Model */}
        <div className="cw-card p-6 space-y-5 flex flex-col">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-ivory-200">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-tealaccent-600 text-white flex items-center justify-center shrink-0">
                <Globe2 className="w-5.5 h-5.5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-tealaccent-700">
                  Recommended Deployment Model
                </p>
                <h2 className="text-2xl font-extrabold text-navy-900">
                  {deploymentModel.recommended} Cloud
                </h2>
              </div>
            </div>
            <Badge variant="softTeal">Rule {deploymentModel.ruleId}</Badge>
          </div>

          <div className="rounded-xl bg-ivory-100 border border-ivory-300 px-3.5 py-2.5 text-xs font-mono text-navy-800">
            Matched condition: <strong>{deploymentModel.ruleCondition}</strong>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-700/75 mb-2.5">
              Why {deploymentModel.recommended} Cloud was selected
            </h3>
            <ul className="space-y-2.5">
              {deploymentModel.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-navy-800">
                  <CheckCircle2 className="w-4.5 h-4.5 text-tealaccent-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-ivory-200 mt-auto">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-700/75 mb-2.5">
              Why other deployment models were not selected
            </h3>
            <div className="space-y-2.5">
              {deploymentModel.alternativesNotSelected.map((alt) => (
                <div
                  key={alt.model}
                  className="rounded-xl border border-ivory-300 bg-ivory-50/70 p-3 flex items-start gap-2.5"
                >
                  <XCircle className="w-4 h-4 text-navy-600/60 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <span className="font-bold text-navy-900">{alt.model} Cloud: </span>
                    <span className="text-navy-700/85">{alt.whyNotSelected}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Input Snapshot Used */}
      <div className="cw-card p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-navy-700/75 mb-3">
          Exact Inputs Evaluated by the Rule Engine
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {[
            ["Workload Type", decisionInputs.workloadType],
            ["OS Control", decisionInputs.osControlRequired ? "Yes" : "No"],
            ["Data On Campus", decisionInputs.dataOnCampus ? "Yes" : "No"],
            ["Public-Facing", decisionInputs.isPublicFacing ? "Yes" : "No"],
            ["Shared by Peer Orgs", decisionInputs.sharedBySimilarOrgs ? "Yes" : "No"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-ivory-100 border border-ivory-300 px-3 py-2.5">
              <span className="block text-navy-700/70">{k}</span>
              <span className="font-bold text-navy-900 mt-0.5 block">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
