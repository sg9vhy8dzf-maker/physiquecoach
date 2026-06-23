import { PageHeading } from "@/components/layout/page-heading";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { scienceSources } from "@/lib/science/sources";

export default function SciencePage() {
  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Science"
        title="Evidence model"
        description="The nutrition engine keeps formulas visible so coaching targets can be checked, explained, and improved."
      />

      <section className="grid gap-4">
        {scienceSources.map((source) => (
          <Card key={source.formulaName}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>{source.formulaName}</CardTitle>
                  <CardDescription>{source.description}</CardDescription>
                </div>
                <Badge variant="info">Source</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="rounded-2xl bg-secondary/70 p-3 font-medium text-secondary-foreground">
                {source.equation}
              </div>
              <p className="text-muted-foreground">{source.notes}</p>
              <a
                href={source.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex font-semibold text-primary underline-offset-4 hover:underline"
              >
                {source.sourceName}
              </a>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
