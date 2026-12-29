"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

const sizeMap = {
  sm: "h-6 w-6 text-xs",
  md: "h-8 w-8 text-sm",
  lg: "h-10 w-10 text-base",
  xl: "h-12 w-12 text-lg",
};

export function Avatar({
  src,
  alt,
  size = "md",
  className,
  ...props
}: AvatarProps) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full border border-input-border bg-bg-input text-secondary-text",
        sizeMap[size],
        className
      )}
      {...props}
    >
      {src ? (
        <img
          src={src}
          alt={alt ?? "User avatar"}
          className={cn("aspect-square h-full w-full rounded-full object-cover", sizeMap[size])}
        />
      ) : (
        <span className="font-medium">{props.children ?? "U"}</span>
      )}
    </div>
  );
}
