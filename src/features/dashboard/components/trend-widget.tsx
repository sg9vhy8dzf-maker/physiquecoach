import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendPoint } from "@/lib/types/domain";
import { formatDateLabel, formatNumber } from "@/lib/utils";

export function TrendWidget({
  title,
  subtitle,
  points,
  unit
}: {
  title: string;
  subtitle: string;
  points: TrendPoint[];
  unit: string;
}) {
  if (!points.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Not enough data yet.</p>
        </CardContent>
      </Card>
    );
  }

  const maxValue = Math.max(...points.map((point) => Math.abs(point.value)), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex h-24 items-end gap-2">
          {points.map((point) => (
            <div key={point.date} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-16 items-end">
                <div
                  className="w-full min-w-6 rounded-t-xl bg-gradient-to-t from-primary via-warning to-accent"
                  style={{ height: `${Math.max(12, (Math.abs(point.value) / maxValue) * 100)}%` }}
                  title={`${formatDateLabel(point.date)} ${formatNumber(point.value, 1)} ${unit}`}
                />
              </div>
              <p className="text-[10px] text-muted-foreground">{formatDateLabel(point.date)}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl bg-white/70 p-3">
            <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">Latest</p>
            <p className="mt-1 font-semibold">
              {formatNumber(points.at(-1)?.value ?? 0, 1)} {unit}
            </p>
          </div>
          <div className="rounded-xl bg-white/70 p-3">
            <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">Average</p>
            <p className="mt-1 font-semibold">
              {formatNumber(points.reduce((sum, point) => sum + point.value, 0) / Math.max(points.length, 1), 1)} {unit}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
