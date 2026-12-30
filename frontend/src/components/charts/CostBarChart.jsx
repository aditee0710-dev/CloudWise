import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";
import { formatINR, formatINRCompact } from "../../services/format";

function StackedTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-ivory-300 bg-white p-3 shadow-lg text-xs min-w-[190px]">
      <p className="font-bold text-navy-900 mb-1.5 flex items-center justify-between gap-2">
        <span>{row.name}</span>
        {row.isCheapest && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-tealaccent-50 text-tealaccent-700 border border-tealaccent-200">
            Best
          </span>
        )}
      </p>
      <div className="space-y-1">
        <div className="flex justify-between gap-4">
          <span className="text-navy-700/75">Compute:</span>
          <span className="font-semibold tabular-nums">{formatINR(row.computeCost)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-navy-700/75">Storage:</span>
          <span className="font-semibold tabular-nums">
            {row.addonsIncludedInBase ? "Included" : formatINR(row.storageCost)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-navy-700/75">Data Transfer:</span>
          <span className="font-semibold tabular-nums">
            {row.addonsIncludedInBase ? "Included" : formatINR(row.dataTransferCost)}
          </span>
        </div>
        <div className="border-t border-ivory-300 pt-1 mt-1 flex justify-between gap-4 font-bold text-navy-900">
          <span>Total / mo:</span>
          <span className="tabular-nums">{formatINR(row.totalCost)}</span>
        </div>
      </div>
    </div>
  );
}

export function CostBreakdownChart({ options = [], height = 310, stacked = true }) {
  if (!options.length) return null;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={options} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EAE2D4" vertical={false} />
          <XAxis
            dataKey="shortName"
            tick={{ fill: "#193759", fontSize: 12, fontWeight: 600 }}
            axisLine={{ stroke: "#DDD3C2" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatINRCompact}
            tick={{ fill: "#4A607A", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={62}
          />
          <Tooltip content={<StackedTooltip />} cursor={{ fill: "rgba(13,148,136,0.06)" }} />
          {stacked ? (
            <>
              <Legend
                iconType="circle"
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              />
              <Bar dataKey="computeCost" name="Compute" stackId="a" fill="#0F2744" radius={[0, 0, 0, 0]} maxBarSize={56} />
              <Bar dataKey="storageCost" name="Storage" stackId="a" fill="#0D9488" maxBarSize={56} />
              <Bar dataKey="dataTransferCost" name="Data Transfer" stackId="a" fill="#64A3B8" radius={[8, 8, 0, 0]} maxBarSize={56} />
            </>
          ) : (
            <Bar dataKey="totalCost" name="Total / mo" radius={[8, 8, 0, 0]} maxBarSize={56}>
              {options.map((entry) => (
                <Cell
                  key={entry.id}
                  fill={entry.isCheapest ? "#0D9488" : "#0F2744"}
                />
              ))}
            </Bar>
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
