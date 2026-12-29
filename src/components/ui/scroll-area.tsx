"use client";

import * as React from "react";
import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area";
import { cn } from "@/lib/utils";

const ScrollArea = ScrollAreaPrimitive.Root;

const ScrollAreaScrollbar = ScrollAreaPrimitive.Scrollbar;

const ScrollAreaThumb = ScrollAreaPrimitive.Thumb;

export interface ScrollAreaProps
  extends React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root> {}

const ScrollAreaComponent = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.Root>,
  ScrollAreaProps
>(({ className, children, ...props }, ref) => (
  <ScrollAreaPrimitive.Root
    ref={ref}
    className={cn("relative", className)}
    {...props}
  >
    <ScrollAreaPrimitive.Viewport className="rounded-lg">
      {children}
    </ScrollAreaPrimitive.Viewport>
    <ScrollAreaScrollbar>
      <ScrollAreaThumb className="rounded-full bg-secondary-text hover:bg-accent-gold" />
    </ScrollAreaScrollbar>
  </ScrollAreaPrimitive.Root>
));
ScrollAreaComponent.displayName = ScrollAreaPrimitive.Root.displayName;

export { ScrollAreaComponent as ScrollArea };
