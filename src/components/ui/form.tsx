"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/utils";

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-secondary-text", className)}
    {...props}
  />
));

export interface FormFieldProps {
  name: string;
  children: React.ReactNode;
  label?: string;
  required?: boolean;
  error?: string;
}

export const FormField = ({
  name,
  children,
  label,
  required,
  error,
}: FormFieldProps) => {
  return (
    <div className="space-y-2">
      {label && (
        <Label htmlFor={name} className="flex items-center gap-1">
          {label}{required && <span className="text-danger-500">*</span>}
        </Label>
      )}
      <div id={name}>{children}</div>
      {error && <p className="text-sm text-danger-500">{error}</p>}
    </div>
  );
};

export { Label };
