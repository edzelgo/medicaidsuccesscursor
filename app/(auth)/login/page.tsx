"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/shared/form-message";
import { login, sendMagicLink, type ActionState } from "../actions";

const initialState: ActionState = {};

export default function LoginPage() {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [passwordState, passwordAction, passwordPending] = useActionState(login, initialState);
  const [magicState, magicAction, magicPending] = useActionState(sendMagicLink, initialState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to your Medicaid Success account.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {mode === "password" ? (
          <form action={passwordAction} className="space-y-4">
            <FormMessage error={passwordState.error} />
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link href="/forgot-password" className="text-xs text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={passwordPending}>
              {passwordPending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        ) : (
          <form action={magicAction} className="space-y-4">
            <FormMessage error={magicState.error} success={magicState.success} />
            <div className="space-y-2">
              <Label htmlFor="magic-email">Email</Label>
              <Input id="magic-email" name="email" type="email" autoComplete="email" required />
            </div>
            <Button type="submit" className="w-full" disabled={magicPending}>
              {magicPending ? "Sending…" : "Email me a sign-in link"}
            </Button>
          </form>
        )}

        <button
          type="button"
          onClick={() => setMode(mode === "password" ? "magic" : "password")}
          className="w-full text-center text-sm text-primary hover:underline"
        >
          {mode === "password" ? "Use a magic link instead" : "Use a password instead"}
        </button>

        <p className="text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link href="/signup" className="text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
