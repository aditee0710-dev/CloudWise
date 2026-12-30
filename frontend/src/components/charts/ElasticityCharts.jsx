import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";
import { formatINR, formatINRCompact } from "../../services/format";

function TrafficTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-ivory-300 bg-white p-3 shadow-lg text-xs space-y-1">
      <p className="font-bold text-navy-900">{row.label} — {row.status}</p>
      <p className="text-navy-700">Traffic: <strong>{row.trafficRps} req/s</strong></p>
      <p className="text-navy-700">Effective Cap: <strong>{row.effectiveCapacityRps} req/s</strong></p>
      <p className="text-navy-700">Utilisation: <strong>{row.utilizationPct}%</strong></p>
      {row.isSlaBreach && (
        <p className="text-red-600 font-semibold">Unserved: {row.unservedRps} req/s (SLA breach)</p>
      )}
    </div>
  );
}

export function HourlyTrafficChart({ hourly = [], height = 270 }) {
  if (!hourly.length) return null;
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <ComposedChart data={hourly} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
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
            width={44}
          />
          <Tooltip content={<TrafficTooltip />} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar dataKey="trafficRps" name="Traffic (req/s)" radius={[4, 4, 0, 0]} maxBarSize={22}>
            {hourly.map((entry) => (
              <Cell
                key={entry.hour}
                fill={entry.isSlaBreach ? "#DC2626" : "#0D9488"}
              />
            ))}
          </Bar>
          <Line
            type="stepAfter"
            dataKey="effectiveCapacityRps"
            name="Available Cap @ 70% (req/s)"
            stroke="#0F2744"
            strokeWidth={2.2}
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function InstanceTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-ivory-300 bg-white p-3 shadow-lg text-xs space-y-1">
      <p className="font-bold text-navy-900">{row.label}</p>
      <p className="text-navy-700">Required: <strong>{row.requiredInstances} inst</strong></p>
      <p className="text-tealaccent-700">Available (w/ 1h delay): <strong>{row.availableInstances} inst</strong></p>
      <p className="text-navy-700/75">Fixed Peak: <strong>{row.fixedPeakInstances} inst</strong></p>
      {row.requestedForNextHour > 0 && (
        <p className="text-amber-700 font-semibold">
          +{row.requestedForNextHour} requested (live next hr)
        </p>
      )}
    </div>
  );
}

export function InstancesComparisonChart({ hourly = [], height = 270 }) {
  if (!hourly.length) return null;
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <ComposedChart data={hourly} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EAE2D4" vertical={false} />
          <XAxis
            dataKey="label"
            interval={2}
            tick={{ fill: "#4A607A", fontSize: 11 }}
            axisLine={{ stroke: "#DDD3C2" }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#4A607A", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={36}
          />
          <Tooltip content={<InstanceTooltip />} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Line
            type="stepAfter"
            dataKey="fixedPeakInstances"
            name="Fixed Peak Instances"
            stroke="#94A3B8"
            strokeDasharray="5 4"
            strokeWidth={2}
            dot={false}
          />
          <Area
            type="stepAfter"
            dataKey="availableInstances"
            name="Available Instances (1h delay)"
            stroke="#0D9488"
            fill="rgba(13, 148, 136, 0.16)"
            strokeWidth={2.3}
          />
          <Line
            type="stepAfter"
            dataKey="requiredInstances"
            name="Required Instances"
            stroke="#0F2744"
            strokeWidth={2.2}
            dot={(props) => {
              const { cx, cy, payload } = props;
              if (!payload?.isSlaBreach) return null;
              return (
                <circle
                  key={`dot-${payload.hour}`}
                  cx={cx}
                  cy={cy}
                  r={4.5}
                  fill="#DC2626"
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
              );
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CostScalingCompareChart({ hourly = [], height = 270 }) {
  if (!hourly.length) return null;
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <AreaChart data={hourly} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EAE2D4" vertical={false} />
          <XAxis
            dataKey="label"
            interval={2}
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
            formatter={(val, name) => [formatINR(val, true), name]}
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #EAE2D4",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Area
            type="stepAfter"
            dataKey="fixedPeakMonthlyAtHour"
            name="Fixed Peak Run-Rate (₹/mo equiv.)"
            stroke="#64748B"
            fill="rgba(100,116,139,0.12)"
            strokeWidth={2}
            strokeDasharray="4 4"
          />
          <Area
            type="stepAfter"
            dataKey="autoScaleMonthlyAtHour"
            name="Auto-Scaling Run-Rate (₹/mo equiv.)"
            stroke="#0D9488"
            fill="rgba(13,148,136,0.2)"
            strokeWidth={2.3}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
