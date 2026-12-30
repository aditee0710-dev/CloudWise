import React from "react";

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = "navy",
  badge,
  className = "",
}) {
  const accentMap = {
    navy: "bg-navy-50 text-navy-900 border-navy-100",
    teal: "bg-tealaccent-50 text-tealaccent-700 border-tealaccent-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
    slate: "bg-ivory-200 text-navy-700 border-ivory-300",
  };

  return (
    <div className={`cw-card-hover p-5 flex flex-col justify-between gap-3 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-navy-700/70">
          {label}
        </span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${accentMap[accent] || accentMap.navy}`}>
            <Icon className="w-4.5 h-4.5" strokeWidth={2} />
          </div>
        )}
      </div>
      <div>
        <div className="flex items-baseline gap-2 flex-wrap">
          <p className="text-2xl font-extrabold tracking-tight text-navy-900 tabular-nums">
            {value}
          </p>
          {badge && (
            <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-tealaccent-50 text-tealaccent-700 border border-tealaccent-200">
              {badge}
            </span>
          )}
        </div>
        {subtext && <p className="text-xs text-navy-700/75 mt-1 leading-relaxed">{subtext}</p>}
      </div>
    </div>
  );
}
