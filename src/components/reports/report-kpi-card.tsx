"use client";

import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type ReportKpiTone = "navy" | "gold" | "green" | "red" | "blue" | "gray";

const TONE_STYLES: Record<
  ReportKpiTone,
  { icon: string; accent: string; value: string }
> = {
  navy: { icon: "bg-accent-gold/10 text-secondary-text", accent: "bg-accent-gold", value: "text-foreground" },
  gold: { icon: "bg-accent-gold/10 text-accent-gold", accent: "bg-accent-gold", value: "text-accent-gold" },
  green: {
    icon: "bg-success-10 text-success-500",
    accent: "bg-success-100",
    value: "text-success-500",
  },
  red: { icon: "bg-danger-10 text-danger-500", accent: "bg-danger-10", value: "text-danger-500" },
  blue: { icon: "bg-accent-gold/10 text-accent-gold", accent: "bg-accent-gold/100", value: "text-foreground" },
  gray: { icon: "bg-bg-input text-secondary-text", accent: "bg-bg-input", value: "text-foreground" },
};

export interface ReportKpiCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  tone?: ReportKpiTone;
  className?: string;
}

export function ReportKpiCard({
  label,
  value,
  hint,
  icon,
  tone = "navy",
  className,
}: ReportKpiCardProps) {
  const styles = TONE_STYLES[tone];

  return (
    <Card
      className={cn(
        "relative overflow-hidden border-input-border shadow-sm transition-shadow hover:shadow-md",
        className
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", styles.accent)} aria-hidden="true" />
      <CardContent className="p-4 pl-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-text">
              {label}
            </p>
            <p className={cn("mt-1 truncate text-lg font-bold tracking-tight sm:text-xl", styles.value)}>
              {value}
            </p>
            {hint && <p className="mt-1 text-[11px] leading-4 text-muted-text">{hint}</p>}
          </div>
          {icon && (
            <div
              className={cn(
                "hidden h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg sm:flex",
                styles.icon
              )}
            >
              {icon}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}



