"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav
      className={cn("flex items-center gap-1 text-xs text-secondary-text", className)}
      aria-label="Breadcrumb"
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <div key={item.label} className="flex items-center gap-1">
            {!isLast && item.href ? (
              <a href={item.href} className="text-accent-gold hover:text-accent-gold-hover transition-colors">
                {item.label}
              </a>
            ) : (
              <span className={isLast ? "text-accent-gold font-medium" : "text-secondary-text"}>
                {item.label}
              </span>
            )}
            {!isLast && <ChevronRight className="h-3 w-3 text-muted-text" />}
          </div>
        );
      })}
    </nav>
  );
}
