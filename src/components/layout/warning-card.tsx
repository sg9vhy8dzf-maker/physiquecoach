import { AlertTriangle, Info, Siren } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { CoachingInsight } from "@/lib/types/domain";
import { cn } from "@/lib/utils";

const severityStyles = {
  info: "border-chart-3/20 bg-chart-3/10",
  warning: "border-warning/30 bg-warning/10",
  danger: "border-danger/30 bg-danger/10"
} as const;

const severityIcons = {
  info: Info,
  warning: AlertTriangle,
  danger: Siren
} as const;

export function WarningCard({ insight }: { insight: CoachingInsight }) {
  const Icon = severityIcons[insight.severity];

  return (
    <Card className={cn("border", severityStyles[insight.severity])}>
      <CardContent className="flex gap-3 pt-5">
        <div className="rounded-2xl bg-white/80 p-2">
          <Icon className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold">{insight.message}</p>
          <p className="text-sm text-muted-foreground">{insight.recommendation}</p>
        </div>
      </CardContent>
    </Card>
  );
}
