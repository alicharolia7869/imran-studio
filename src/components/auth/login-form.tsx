"use client";

/**
 * Imran Studio - Login form component.
 *
 * Calls /api/auth/login, stores the session in an HttpOnly cookie (handled by
 * the API), and mirrors the user profile in the client auth store. On success
 * redirects to /dashboard.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/sonner";
import { validateLoginForm } from "@/lib/auth/rbac";
import type { AuthUser } from "@/types/auth";

interface LoginFormProps {
  onSuccess?: (user: AuthUser) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const { login, isLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const errors = validateLoginForm(email, password);
    if (errors.email || errors.password) {
      setFieldErrors(errors);
      return;
    }

    try {
      const user = await login(email, password);
      toast.success("Welcome back", {
        description: `Signed in as ${user.fullName}`,
      });
      onSuccess?.(user);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Login failed. Try again.";
      setSubmitError(message);
      toast.error("Login failed", { description: message });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {submitError && (
        <div className="flex items-center gap-2 rounded-md bg-danger-10 border border-danger-10 px-4 py-3 text-sm text-danger-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-accent-gold">
          Email address
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="pl-10"
            disabled={isLoading}
          />
        </div>
        {fieldErrors.email && (
          <p className="text-xs text-danger-500">{fieldErrors.email}</p>
        )}
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium text-accent-gold">
            Password
          </label>
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="text-xs text-secondary-text hover:text-foreground transition-colors"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
          <Input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
            className="pl-10"
            disabled={isLoading}
          />
        </div>
        {fieldErrors.password && (
          <p className="text-xs text-danger-500">{fieldErrors.password}</p>
        )}
      </div>
      <Button
        type="submit"
        variant="gold"
        className="w-full"
        disabled={isLoading}
      >
        {isLoading ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}


