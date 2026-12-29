"use client";

import Link from "next/link";

export interface CustomerShellProps {
  children: React.ReactNode;
}

export function CustomerShell({ children }: CustomerShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-input-border bg-bg-sidebar">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link
              href="/track"
              className="flex items-center gap-2"
              aria-label="Imran Studio - Order Tracking"
            >
              <div className="w-9 h-9 rounded-lg bg-accent-gold flex items-center justify-center shadow-sm shadow-accent-gold/20">
                <span className="text-button-text text-xs font-bold tracking-tighter">IS</span>
              </div>
              <span className="font-bold text-foreground text-lg tracking-tight">
                Imran Studio
              </span>
            </Link>
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-secondary-text">
              <Link
                href="/track"
                className="text-foreground hover:text-accent-gold transition-colors"
              >
                Track Your Order
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="border-t border-input-border bg-bg-footer mt-auto">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-xs text-secondary-text">
            {`© ${new Date().getFullYear()} Imran Studio — Premium Custom Tailoring.`}{" "}
            <span className="block md:inline">Secure customer order tracking portal.</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
