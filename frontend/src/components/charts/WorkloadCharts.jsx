import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatINR, formatINRCompact, hourLabel } from "../../services/format";

export function TrafficPreviewChart({ traffic = [], height = 210 }) {
  const data = traffic.map((rps, hour) => ({ hour, label: hourLabel(hour), rps }));
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EAE2D4" vertical={false} />
          <XAxis
            dataKey="label"
            interval={2}
            tick={{ fill: "#4A607A", fontSize: 11 }}
            axisLine={{ stroke: "#DDD3C2" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#4A607A", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip
            formatter={(val) => [`${val} req/s`, "Traffic"]}
            contentStyle={{ borderRadius: "12px", border: "1px solid #EAE2D4", fontSize: "12px" }}
          />
          <Area
            type="monotone"
            dataKey="rps"
            stroke="#0D9488"
            fill="rgba(13,148,136,0.18)"
            strokeWidth={2.4}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MixedPlanSweepChart({ curve = [], height = 240 }) {
  if (!curve.length) return null;
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={curve} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EAE2D4" vertical={false} />
          <XAxis
            dataKey="reservedInstances"
            tickFormatter={(v) => `${v} Res`}
            tick={{ fill: "#4A607A", fontSize: 11 }}
            axisLine={{ stroke: "#DDD3C2" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatINRCompact}
            tick={{ fill: "#4A607A", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={58}
          />
          <Tooltip
            formatter={(val, name) => [formatINR(val), name]}
            labelFormatter={(v) => `${v} Reserved Base Instance(s)`}
            contentStyle={{ borderRadius: "12px", border: "1px solid #EAE2D4", fontSize: "12px" }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }} />
          <Bar dataKey="reservedCost" name="Reserved Base" stackId="m" fill="#0F2744" maxBarSize={42} />
          <Bar dataKey="onDemandTopUpCost" name="On-Demand Peak Top-Up" stackId="m" fill="#0D9488" radius={[6, 6, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
