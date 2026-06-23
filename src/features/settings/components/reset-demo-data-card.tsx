"use client";

import { RotateCcw } from "lucide-react";

import { useToast } from "@/components/layout/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { isSupabaseEnabled } from "@/lib/env";

export function ResetDemoDataCard() {
  const { resetDemoData } = useDemoData();
  const { toast } = useToast();

  if (isSupabaseEnabled) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reset demo data</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Clear locally persisted demo data and return to the original mock dataset.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            resetDemoData();
            toast({
              title: "Demo data reset",
              description: "Mock data restored. Reloading the app now.",
              variant: "info"
            });
            window.location.reload();
          }}
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset Demo Data
        </Button>
      </CardContent>
    </Card>
  );
}
