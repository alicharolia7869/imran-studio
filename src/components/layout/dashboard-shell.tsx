"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { DemoModeBanner } from "@/components/ui/demo-mode-banner";
import { ensureDemoData } from "@/services/demo.service";

export interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Guarantee every module starts from the same installed demo dataset.
    ensureDemoData();
  }, []);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="flex h-screen bg-background">
      <Sidebar
        collapsed={collapsed}
        open={sidebarOpen}
        onClose={closeSidebar}
        onToggleCollapse={() => setCollapsed(!collapsed)}
      />
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <Header
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
          sidebarOpen={sidebarOpen}
        />
        <DemoModeBanner />
        <main className={`flex-1 overflow-y-auto p-4 md:p-6 ${isMobile ? "ml-0" : collapsed ? "ml-16" : "ml-64"}`}>
          {children}
        </main>
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-20 bg-[#171717]/50 backdrop-blur-sm"
            onClick={closeSidebar}
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
}
