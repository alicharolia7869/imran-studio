"use client";

/**
 * Imran Studio - Login page (/login).
 *
 * Client component so the auth store + router can be used. Protected by
 * middleware: a valid session redirects to /dashboard; an invalid/absent
 * session is allowed here.
 */

import Link from "next/link";
import { Mail, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 sm:px-6 lg:px-8 py-24">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-gold text-button-text text-xs font-medium mb-4">
            <ShieldCheck className="h-3 w-3" /> Secure Access
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2 tracking-tight">Welcome back</h1>
          <p className="text-sm text-secondary-text">
            Sign in to your Imran Studio tailoring management account.
          </p>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-foreground">Sign in</CardTitle>
            <CardDescription className="text-secondary-text">
              Enter your email and password to access your dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
          <CardFooter className="bg-bg-card border-t-0">
            <p className="text-xs text-muted-text text-center">
              Default admin account pre-configured. Contact your administrator for credentials.
            </p>
          </CardFooter>
        </Card>

        <div className="mt-6 text-center">
          <p className="text-sm text-muted-text">
            New to Imran Studio?{" "}
            <Link
              href="/"
              className="font-medium text-secondary-text hover:text-foreground underline-offset-4"
            >
              Return to welcome page
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

