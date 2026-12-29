"use client";

import { Database, AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { demoService } from "@/services/demo.service";
import { formatDate } from "@/lib/utils";
import { useEffect, useState } from "react";

export interface DemoModeBannerProps {
  className?: string;
}

export function DemoModeBanner({ className }: DemoModeBannerProps) {
  const [demoStatus, setDemoStatus] = useState<{
    isDemo: boolean;
    generatedAt: string | null;
    counts: { customers: number; measurements: number; orders: number; payments: number; deliveries: number; notifications: number };
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    demoService
      .getStatus()
      .then((status) => {
        setDemoStatus(status);
        setLoading(false);
      })
      .catch(() => {
        setDemoStatus(null);
        setLoading(false);
      });
  }, []);

  if (loading || !demoStatus) {
    return null;
  }

  return (
    <div className={cn("fixed top-0 left-0 right-0 z-50", className)}>
      <Card className="border-accent-gold/30 bg-accent-gold/10 shadow-sm mb-0 rounded-none">
        <CardContent className="p-3 flex items-center gap-3">
          <div className="flex items-center gap-1 p-1.5 rounded-lg bg-accent-gold/10">
            <Database className="h-4 w-4 text-accent-gold" />
            <AlertTriangle className="h-4 w-4 text-warning-700" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-foreground leading-none">
                Demo Mode Active
              </CardTitle>
              <span className="text-xs font-medium bg-bg-input text-secondary-text px-2 py-0.5 rounded-full">
                Fictional Data
              </span>
            </div>
            <CardDescription className="text-xs text-secondary-text mt-0.5">
              All customers, orders, payments and deliveries are sample records for client demonstration.
              Changes are temporary â€” use Reset Demo Data to restore the original dataset.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => demoService.resetDemoData().then((s) => setDemoStatus(s))}
              className="text-xs h-7 px-2 text-secondary-text hover:bg-accent-gold/10"
              disabled={loading}
            >
              <RefreshCw className={loading ? "h-3 w-3 animate-spin" : "h-3 w-3"} />
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


