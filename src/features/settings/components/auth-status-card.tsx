import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isSupabaseEnabled } from "@/lib/env";

export function AuthStatusCard() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Auth status</CardTitle>
        <Badge variant={isSupabaseEnabled ? "success" : "warning"}>
          {isSupabaseEnabled ? "Supabase live" : "Demo mode"}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-muted-foreground">
        <p>
          When Supabase credentials are configured, the sign-in flow uses email OTP and the middleware refreshes sessions for App Router requests.
        </p>
        <Button asChild variant="secondary">
          <Link href="/sign-in">Open sign-in</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
