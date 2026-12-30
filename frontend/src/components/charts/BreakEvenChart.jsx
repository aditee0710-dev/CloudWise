import React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatINR, formatINRCompact } from "../../services/format";

export function BreakEvenChart({ breakEvenAnalysis, height = 300 }) {
  const series = breakEvenAnalysis?.series || [];
  if (!series.length) return null;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <LineChart data={series} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EAE2D4" vertical={false} />
          <XAxis
            dataKey="label"
            interval={5}
            tick={{ fill: "#4A607A", fontSize: 11 }}
            axisLine={{ stroke: "#DDD3C2" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatINRCompact}
            tick={{ fill: "#4A607A", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={68}
          />
          <Tooltip
            formatter={(val, name) => [formatINR(val), name]}
            labelFormatter={(lbl) => `Cumulative Cost at ${lbl.replace("M", "Month ")}`}
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #EAE2D4",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Line type="monotone" dataKey="onPremise" name="On-Premise (Upfront + Ops)" stroke="#0F2744" strokeWidth={2.6} dot={false} />
          <Line type="monotone" dataKey="iaasOnDemand" name="On-Demand IaaS" stroke="#0D9488" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="iaasReserved" name="Reserved IaaS" stroke="#2A6B8F" strokeWidth={2} strokeDasharray="5 3" dot={false} />
          <Line type="monotone" dataKey="paas" name="PaaS" stroke="#7C3AED" strokeWidth={1.8} strokeDasharray="3 3" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
