"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import { ReportChartPoint } from "@/lib/types/domain";
import { formatDateLabel } from "@/lib/utils";

export function WeightCalorieChart({ data }: { data: ReportChartPoint[] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDateLabel}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12 }}
          />
          <YAxis yAxisId="left" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
          <YAxis
            yAxisId="right"
            orientation="right"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12 }}
          />
          <Tooltip labelFormatter={formatDateLabel} />
          <Legend />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="body_weight_kg"
            name="Weight (kg)"
            stroke="hsl(var(--chart-2))"
            strokeWidth={3}
            dot={false}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="calories"
            name="Calories"
            stroke="hsl(var(--chart-1))"
            strokeWidth={3}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
