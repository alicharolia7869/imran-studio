"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
  width?: "sm" | "md" | "lg" | "full";
}

const widthMap = {
  sm: "w-48",
  md: "w-64",
  lg: "w-96",
  full: "w-full",
};

export function SearchBar({
  placeholder = "Search...",
  value,
  onChange,
  className,
  width = "md",
}: SearchBarProps) {
  return (
    <div
      className={cn("relative", className)}
    >
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-text" />
      <input
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className={cn(
          "h-9 pl-9 pr-4 rounded-full border border-input-border bg-bg-input text-sm placeholder:text-secondary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:border-accent-gold disabled:cursor-not-allowed disabled:opacity-50",
          widthMap[width],
          className
        )}
      />
    </div>
  );
}
