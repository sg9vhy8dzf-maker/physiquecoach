"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";

import { useToast } from "@/components/layout/toast-provider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseEnabled } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";

type AuthMode = "sign-in" | "sign-up";

export function SignInForm() {
  const { toast } = useToast();

  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isSupabaseEnabled) {
      const demoMessage = "Supabase env vars are not configured. The app is currently running in demo mode.";
      setMessage(demoMessage);
      toast({ title: "Demo mode", description: demoMessage, variant: "info" });
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    setPending(true);
    setMessage(null);
    setErrorMessage(null);

    const supabase = createSupabaseBrowserClient();

    if (mode === "sign-in") {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      setPending(false);

      if (error) {
        setErrorMessage(error.message);
        toast({ title: "Sign in failed", description: error.message, variant: "error" });
        return;
      }

      toast({ title: "Signed in", description: "You are signed in.", variant: "success" });
      window.location.href = "/dashboard";
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: email.split("@")[0]
        }
      }
    });

    setPending(false);

    if (error) {
      setErrorMessage(error.message);
      toast({ title: "Account creation failed", description: error.message, variant: "error" });
      return;
    }

    if (data.session) {
      toast({ title: "Account created", description: "You are signed in.", variant: "success" });
      window.location.href = "/dashboard";
      return;
    }

    const successMessage = "Account created. Now sign in with the same email and password.";
    setMode("sign-in");
    setMessage(successMessage);
    toast({ title: "Account created", description: successMessage, variant: "success" });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === "sign-in" ? "Sign in" : "Create account"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <FormField id="sign-in-email" label="Email" error={errorMessage ?? undefined}>
            <Input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </FormField>

          <FormField id="sign-in-password" label="Password">
            <Input
              type="password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </FormField>

          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                Loading...
              </>
            ) : mode === "sign-in" ? (
              "Sign in"
            ) : (
              "Create account"
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            className="w-full"
            onClick={() => {
              setErrorMessage(null);
              setMessage(null);
              setMode(mode === "sign-in" ? "sign-up" : "sign-in");
            }}
          >
            {mode === "sign-in" ? "Create a new account" : "Already have an account? Sign in"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
