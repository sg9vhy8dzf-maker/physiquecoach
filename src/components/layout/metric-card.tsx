import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatNumber } from "@/lib/utils";

export function MetricCard({
  label,
  value,
  helper,
  trend
}: {
  label: string;
  value: string | number;
  helper: string;
  trend?: "up" | "down" | "flat";
}) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between pb-2">
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
        {trend === "up" ? (
          <ArrowUpRight className="h-4 w-4 text-success" />
        ) : trend === "down" ? (
          <ArrowDownRight className="h-4 w-4 text-danger" />
        ) : trend === "flat" ? (
          <Minus className="h-4 w-4 text-muted-foreground" />
        ) : null}
      </CardHeader>
      <CardContent>
        <div className={cn("text-2xl font-semibold", typeof value === "number" && "tabular-nums")}>
          {typeof value === "number" ? formatNumber(value, value % 1 === 0 ? 0 : 1) : value}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{helper}</p>
      </CardContent>
    </Card>
  );
}
