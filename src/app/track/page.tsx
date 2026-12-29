"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ArrowRight, Info } from "lucide-react";

export default function TrackingLookupPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const reference = token.trim();
    if (!reference) {
      setError("Please enter your tracking reference.");
      return;
    }
    setLoading(true);
    router.push(`/track/${encodeURIComponent(reference)}`);
  };

  return (
    <CustomerShell>
      <div className="flex flex-col items-center justify-center text-center">
        <Card className="w-full max-w-md shadow-sm border-input-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-foreground text-2xl font-bold">Track Your Order</CardTitle>
            <p className="text-secondary-text text-sm mt-2">
              Enter your tracking reference to check your stitching order progress.
            </p>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-secondary-text flex items-center gap-1">
                  <Search className="h-4 w-4 text-accent-gold" />
                  Tracking Reference
                </label>
                <Input
                  type="text"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder="e.g. IMR-TRK-xxxxxxxx"
                  className="pl-9"
                  disabled={loading}
                />
              </div>
              <Button
                type="submit"
                variant="navy"
                className="w-full h-11"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-button-text" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 2 5.373 2 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Verifying...
                  </>
                ) : (
                  <>
                    View Order <ArrowRight className="h-3 w-3 ml-1" />
                  </>
                )}
              </Button>
            </form>

            {error && (
              <div className="rounded-md border border-danger-10 bg-danger-10 p-3 text-danger-500 text-sm flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="border-t border-input-border pt-4">
              <p className="text-sm text-muted-text">
                Your tracking reference was shared with you via WhatsApp or SMS by Imran Studio.
              </p>
              <p className="text-sm text-muted-text mt-1">
                Not sure where to find it? Contact the studio with your order number and phone number.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </CustomerShell>
  );
}

