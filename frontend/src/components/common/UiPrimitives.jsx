import React from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";

export function Badge({ children, variant = "navy", className = "" }) {
  const styles = {
    navy: "bg-navy-900 text-ivory-50",
    softNavy: "bg-navy-50 text-navy-800 border border-navy-100",
    teal: "bg-tealaccent-600 text-white",
    softTeal: "bg-tealaccent-50 text-tealaccent-800 border border-tealaccent-200",
    amber: "bg-amber-50 text-amber-800 border border-amber-200",
    red: "bg-red-50 text-red-700 border border-red-200",
    ivory: "bg-ivory-200 text-navy-800 border border-ivory-300",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${styles[variant] || styles.softNavy} ${className}`}
    >
      {children}
    </span>
  );
}

export function LoadingSpinner({ label = "Calculating ABES Cloud estimate..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3 text-navy-700">
      <div className="w-9 h-9 rounded-full border-3 border-ivory-300 border-t-tealaccent-600 animate-spin" style={{ borderWidth: "3px" }} />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Info, title, description, action }) {
  return (
    <div className="cw-card p-10 flex flex-col items-center justify-center text-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-ivory-200 border border-ivory-300 flex items-center justify-center text-navy-700">
        <Icon className="w-6 h-6" />
      </div>
      <div className="max-w-md">
        <h3 className="text-base font-bold text-navy-900">{title}</h3>
        <p className="text-sm text-navy-700/75 mt-1">{description}</p>
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ title = "Notice", message, variant = "error", action }) {
  const map = {
    error: {
      cls: "bg-red-50 border-red-200 text-red-900",
      Icon: XCircle,
      iconCls: "text-red-600",
    },
    warning: {
      cls: "bg-amber-50 border-amber-200 text-amber-900",
      Icon: AlertTriangle,
      iconCls: "text-amber-600",
    },
    info: {
      cls: "bg-tealaccent-50 border-tealaccent-200 text-tealaccent-900",
      Icon: Info,
      iconCls: "text-tealaccent-700",
    },
    success: {
      cls: "bg-emerald-50 border-emerald-200 text-emerald-900",
      Icon: CheckCircle2,
      iconCls: "text-emerald-600",
    },
  };
  const cfg = map[variant] || map.error;
  const Icon = cfg.Icon;
  return (
    <div className={`rounded-2xl border p-4 flex items-start gap-3 ${cfg.cls}`}>
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconCls}`} />
      <div className="flex-1 text-sm leading-relaxed">
        {title && <p className="font-bold mb-0.5">{title}</p>}
        <p className="opacity-90">{message}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function SectionHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-tealaccent-700 mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-navy-900 leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-navy-700/80 mt-1 max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
