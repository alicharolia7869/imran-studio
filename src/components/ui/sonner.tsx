"use client";

import { toast as sonnerToast } from "sonner";
import { Toaster } from "sonner";

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  return (
    <>
      <Toaster position="bottom-right" richColors className="z-[100]" />
      {children}
    </>
  );
};

export function useToast() {
  return {
    toast: sonnerToast,
  };
}
