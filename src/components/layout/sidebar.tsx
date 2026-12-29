"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_ITEMS } from "@/constants";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Ruler,
  ShoppingBag,
  Ship,
  Truck,
  CreditCard,
  BarChart,
  Settings,
  X,
} from "lucide-react";

const ICON_MAP: Record<string, React.ElementType> = {
  dashboard: LayoutDashboard,
  customers: Users,
  measurements: Ruler,
  orders: ShoppingBag,
  tracking: Ship,
  deliveries: Truck,
  payments: CreditCard,
  reports: BarChart,
  settings: Settings,
};

export interface SidebarProps {
  collapsed?: boolean;
  open?: boolean;
  onClose?: () => void;
  onToggleCollapse?: () => void;
}

export function Sidebar({ collapsed = false, open = false, onClose, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const handleNavClick = (href: string) => {
    router.push(href);
    if (isMobile) {
      onClose?.();
    }
  };

  const isDesktop = !isMobile;
  const sidebarWidth = (collapsed && isDesktop) ? "w-16" : "w-64";
  const sidebarTransform = (isDesktop || open) ? "translateX(0)" : "translateX(-100%)";

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 bottom-0 z-40 flex flex-col border-r border-input-border bg-bg-sidebar shadow-sm transition-all duration-300",
        sidebarWidth,
      )}
      style={{ transform: sidebarTransform }}
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-input-border bg-bg-sidebar">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-accent-gold flex items-center justify-center shadow-md shadow-accent-gold/20">
            <span className="text-button-text font-bold text-xs tracking-tighter">IS</span>
          </div>
          {!collapsed && (
            <span className="font-bold text-foreground text-lg tracking-tight">
              Imran Studio
            </span>
          )}
        </div>
        {isMobile ? (
          <button
            onClick={onClose}
            className="p-2 rounded-md text-secondary-text hover:bg-bg-input hover:text-foreground transition-colors"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={onToggleCollapse}
            className="p-2 rounded-md text-secondary-text hover:bg-bg-input hover:text-foreground transition-colors"
            aria-label="Toggle sidebar"
          >
            <MenuIcon className={cn(collapsed ? "" : "hidden", "h-4 w-4")} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.key];
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => handleNavClick(item.href)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-accent-gold text-button-text shadow-sm shadow-accent-gold/30"
                  : collapsed
                    ? "text-secondary-text hover:text-foreground"
                    : "text-secondary-text hover:text-foreground hover:bg-bg-input"
              )}
            >
              <Icon className={cn("h-5 w-5 flex-shrink-0", collapsed && "mx-auto")} />
              {!collapsed && <span>{item.label}</span>}
              {isActive && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-accent-gold" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto p-4 border-t border-input-border bg-bg-sidebar/80">
        <div className="flex items-center gap-3 px-2">
          <div className="w-2 h-2 rounded-full bg-accent-gold animate-pulse" />
          <span className={cn(collapsed ? "hidden" : "text-xs font-semibold text-accent-gold tracking-tighter uppercase")}>
            Demo Mode
          </span>
        </div>
      </div>
    </aside>
  );
}

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}
