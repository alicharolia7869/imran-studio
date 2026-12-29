"use client";

import { useState, useRef, useEffect } from "react";
import { Bell, Sun, Moon, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlobalSearch } from "@/components/search/global-search";
import { NotificationCenter } from "@/components/notifications/notification-center";

export interface HeaderProps {
  onMenuToggle: () => void;
  sidebarOpen: boolean;
}

export function Header({ onMenuToggle, sidebarOpen }: HeaderProps) {
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const notificationTriggerRef = useRef<HTMLButtonElement>(null);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node) &&
        searchTriggerRef.current &&
        !searchTriggerRef.current.contains(event.target as Node)
      ) {
        setShowSearch(false);
      }
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node) &&
        notificationTriggerRef.current &&
        !notificationTriggerRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        setShowSearch(true);
        setShowNotifications(false);
      }
      if (event.key === "Escape") {
        setShowSearch(false);
        setShowNotifications(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const closeAll = () => {
    setShowSearch(false);
    setShowNotifications(false);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between px-4 border-b border-input-border bg-bg-sidebar/90 backdrop-blur-md shadow-sm">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="p-2 rounded-md text-secondary-text hover:bg-bg-input hover:text-foreground transition-colors"
          aria-label={sidebarOpen ? "Close menu" : "Open menu"}
        >
          {sidebarOpen ? (
            <div className="h-5 w-5 relative">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-[2px] bg-secondary-text rotate-45" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-[2px] bg-secondary-text -rotate-45" />
            </div>
          ) : (
            <div className="h-[2px] w-5 bg-secondary-text relative">
              <div className="absolute -top-2 left-0 right-0 h-[2px] bg-secondary-text" />
              <div className="absolute -bottom-2 left-0 right-0 h-[2px] bg-secondary-text" />
            </div>
          )}
        </button>
      </div>

      <div className="flex items-center gap-1 flex-1 md:justify-center">
        <div className="relative">
          <button
            ref={searchTriggerRef}
            onClick={() => {
              setShowSearch(!showSearch);
              setShowNotifications(false);
            }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full border border-input-border bg-bg-input text-sm text-secondary-text hover:bg-bg-input hover:border-accent-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold",
              isMobile ? "w-full md:auto max-w-xs" : ""
            )}
            aria-label="Global search"
            aria-expanded={showSearch}
            aria-haspopup="dialog"
          >
            <Search className="h-4 w-4 text-secondary-text" />
            <span className={cn("hidden sm:inline", isMobile ? "hidden" : "")}>Search...</span>
            <kbd className="hidden xs:inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono text-secondary-text bg-bg-input rounded">
              <span className="mac:hidden">Ctrl</span>
              <span className="mac:inline-block windows:hidden">⌘</span>
              <span>K</span>
            </kbd>
          </button>
          {showSearch && (
            <div ref={searchRef} className={cn("fixed inset-0 z-50 flex flex-col", isMobile ? "" : "hidden")}>
              <GlobalSearch onClose={closeAll} />
            </div>
          )}
          {!isMobile && showSearch && (
            <GlobalSearch onClose={closeAll} />
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            ref={notificationTriggerRef}
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowSearch(false);
            }}
            className="relative p-2 rounded-md text-secondary-text hover:bg-bg-input hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
            aria-label="Notifications"
            aria-expanded={showNotifications}
            aria-haspopup="dialog"
          >
            <Bell className="h-5 w-5" />
          </button>
          {showNotifications && (
            <div ref={notificationsRef} className={cn("fixed inset-0 z-50 flex flex-col", isMobile ? "" : "hidden")}>
              <NotificationCenter onClose={closeAll} />
            </div>
          )}
          {!isMobile && showNotifications && (
            <NotificationCenter onClose={closeAll} />
          )}
        </div>

        <button className="p-2 rounded-md text-secondary-text hover:bg-bg-input hover:text-foreground transition-colors" aria-label="Theme">
          <Sun className="h-5 w-5" />
        </button>
          <div className="flex items-center gap-2 pl-4 border-l border-input-border">
          <div className={cn("hidden md:flex flex-col items-end", isMobile ? "hidden" : "")}>
            <p className="text-sm font-medium text-foreground">Demo User</p>
            <p className="text-xs text-secondary-text">imranstudio@example.com</p>
          </div>
          <div className="w-8 h-8 rounded-full bg-accent-gold flex items-center justify-center text-button-text text-xs font-medium shadow-md shadow-accent-gold/20">
            IU
          </div>
        </div>
      </div>
    </header>
  );
}
