"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-accent-gold text-button-text hover:bg-accent-gold-hover",
        secondary: "border-transparent bg-bg-input text-foreground hover:bg-bg-secondary",
        destructive: "border-danger-10 bg-danger-10 text-danger-500",
        outline: "border-input-border text-foreground",
        gold: "border-accent-gold/30 bg-accent-gold/10 text-accent-gold",
        green: "border-success-10 bg-success-10 text-success-500",
        red: "border-danger-10 bg-danger-10 text-danger-500",
        amber: "border-warning-100 bg-warning-50 text-warning-700",
        blue: "border-accent-gold/30 bg-accent-gold/10 text-accent-gold",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "gold" | "green" | "red" | "amber" | "blue";
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(({ className, variant, ...props }, ref) => (
  <span ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />
));
Badge.displayName = "Badge";

export { Badge, badgeVariants };

