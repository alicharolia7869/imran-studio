"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Users, Ruler, ShoppingBag, Clock, Truck, CreditCard, BarChart, LayoutDashboard, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { demoService } from "@/services/demo.service";
import { formatDate } from "@/lib/utils";

interface FlowStep {
  step: number;
  title: string;
  description: string;
  icon: React.ElementType;
  href: string;
  badge?: string;
}

const FLOW_STEPS: FlowStep[] = [
  {
    step: 1,
    title: "Welcome to Imran Studio",
    description: "Introduction to the tailoring management system",
    icon: LayoutDashboard,
    href: "/dashboard",
    badge: "Start here",
  },
  {
    step: 2,
    title: "Dashboard Overview",
    description: "Business metrics, smart alerts, and recent activity",
    icon: LayoutDashboard,
    href: "/dashboard",
  },
  {
    step: 3,
    title: "Register a Customer",
    description: "Add a new customer with contact details",
    icon: Users,
    href: "/customers",
  },
  {
    step: 4,
    title: "Add Measurements",
    description: "Record body measurements for a customer",
    icon: Ruler,
    href: "/measurements",
  },
  {
    step: 5,
    title: "Create a Stitching Order",
    description: "Create an order with garment type, amount, and delivery date",
    icon: ShoppingBag,
    href: "/orders",
  },
  {
    step: 6,
    title: "Track Stitching Progress",
    description: "Monitor order status through production stages",
    icon: Clock,
    href: "/tracking",
  },
  {
    step: 7,
    title: "Schedule Delivery",
    description: "Schedule and confirm garment delivery",
    icon: Truck,
    href: "/deliveries",
  },
  {
    step: 8,
    title: "Record Payments",
    description: "Record customer payments and track outstanding balances",
    icon: CreditCard,
    href: "/payments",
  },
  {
    step: 9,
    title: "Review Business Reports",
    description: "View analytics, revenue, and performance charts",
    icon: BarChart,
    href: "/reports",
  },
];

export default function WelcomePage() {
  const [demoStatus, setDemoStatus] = useState<{
    isDemo: boolean;
    generatedAt: string | null;
    counts: { customers: number; measurements: number; orders: number; payments: number; deliveries: number; notifications: number };
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    demoService
      .getStatus()
      .then((status) => {
        setDemoStatus(status);
        setLoading(false);
      })
      .catch(() => {
        setDemoStatus(null);
        setLoading(false);
      });
  }, []);

  const resetDemo = async () => {
    const status = await demoService.resetDemoData();
    setDemoStatus(status);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Demo Mode Banner */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <Card className="border-accent-gold/30 bg-accent-gold/10 shadow-sm mb-0 rounded-none">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="flex items-center gap-1 p-1.5 rounded-lg bg-accent-gold/10">
              <Database className="h-4 w-4 text-accent-gold" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-foreground leading-none">
                  Demo Mode Active
                </CardTitle>
                <span className="text-xs font-medium bg-bg-input text-secondary-text px-2 py-0.5 rounded-full">
                  Fictional Data
                </span>
              </div>
              <CardDescription className="text-xs text-muted-text mt-0.5">
                All data is fictional sample data for client demonstration. Use Reset Demo Data to restore the original dataset.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={resetDemo}
              className="text-xs h-7 px-2 text-secondary-text hover:bg-accent-gold/10"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-1">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Reset
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <span>Reset Demo Data</span>
                </span>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-gold text-button-text text-xs font-medium mb-4">
            <span className="h-2 w-2 rounded-full bg-accent-gold animate-pulse" /> Demo Environment
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-2 tracking-tight">Welcome to Imran Studio</h1>
          <p className="text-lg text-secondary-text max-w-2xl mx-auto">
            Premium custom tailoring management system â€” designed to simplify your tailoring business operations.
          </p>
        </div>

        {/* Demo Status Cards */}
        {!loading && demoStatus && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
            {[
              { label: "Customers", value: demoStatus.counts.customers, icon: Users, color: "text-secondary-text" },
              { label: "Measurements", value: demoStatus.counts.measurements, icon: Ruler, color: "text-accent-gold" },
              { label: "Orders", value: demoStatus.counts.orders, icon: ShoppingBag, color: "text-secondary-text" },
              { label: "Payments", value: demoStatus.counts.payments, icon: CreditCard, color: "text-success-500" },
              { label: "Deliveries", value: demoStatus.counts.deliveries, icon: Truck, color: "text-warning-700" },
              { label: "Notifications", value: demoStatus.counts.notifications, icon: BarChart, color: "text-purple-600" },
            ].map((item) => (
              <Card key={item.label} className="border-input-border shadow-sm p-5">
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 rounded-lg bg-accent-gold/10 text-secondary-text">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-medium text-muted-text">{item.label}</span>
                </div>
                <div className="text-2xl font-bold text-foreground">{item.value}</div>
              </Card>
            ))}
          </div>
        )}

        {/* Presentation Flow */}
        <Card className="border-input-border shadow-sm overflow-hidden">
          <CardHeader className="bg-accent-gold/5 pb-6">
            <CardTitle className="text-2xl font-bold text-foreground">
              Client Presentation Flow
            </CardTitle>
            <CardDescription className="text-secondary-text mt-1">
              Follow this sequence to demonstrate Imran Studio&apos;s capabilities to Imran
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-input-border">
              {FLOW_STEPS.map((step) => (
                <div key={step.step} className="group flex items-center gap-4 px-6 py-5 hover:bg-bg-input transition-colors">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-accent-gold text-button-text flex items-center justify-center font-bold text-lg shadow-lg shadow-accent-gold/20">
                    {step.step}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-foreground group-hover:text-accent-gold transition-colors">
                        {step.title}
                      </h3>
                      {step.badge && (
                        <span className="text-[10px] font-medium bg-accent-gold/10 text-accent-gold px-1.5 py-0.5 rounded-full">
                          {step.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-text mt-0.5">{step.description}</p>
                  </div>
                  <Link
                    href={step.href}
                     className="flex-shrink-0 p-2 rounded-lg bg-bg-card border border-input-border text-secondary-text hover:bg-accent-gold/10 hover:text-accent-gold hover:border-accent-gold/30 transition-all"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Access */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-input-border shadow-sm">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-lg bg-bg-input flex items-center justify-center mx-auto mb-4 text-secondary-text">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">Customer Management</h3>
              <p className="text-sm text-muted-text mb-4">Register and manage customers</p>
              <Link href="/customers" className="inline-flex items-center gap-1 text-sm font-medium text-secondary-text hover:text-foreground">
                View Customers <ArrowRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>
          <Card className="border-input-border shadow-sm">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-lg bg-accent-gold/10 flex items-center justify-center mx-auto mb-4 text-accent-gold">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">Order Management</h3>
              <p className="text-sm text-muted-text mb-4">Create and track stitching orders</p>
              <Link href="/orders" className="inline-flex items-center gap-1 text-sm font-medium text-secondary-text hover:text-foreground">
                View Orders <ArrowRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>
          <Card className="border-input-border shadow-sm">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-lg bg-success-10 flex items-center justify-center mx-auto mb-4 text-success-500">
                <BarChart className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">Reports &amp; Analytics</h3>
              <p className="text-sm text-muted-text mb-4">Review business performance</p>
              <Link href="/reports" className="inline-flex items-center gap-1 text-sm font-medium text-secondary-text hover:text-foreground">
                View Reports <ArrowRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Demo Info */}
        {!loading && demoStatus && (
          <div className="mt-10 p-6 rounded-xl border border-input-border bg-bg-input">
            <h3 className="font-semibold text-foreground mb-2">About This Demo</h3>
            <p className="text-sm text-muted-text mb-3">
              All data in this demonstration is fictional. The dataset includes 20 customers, 30 orders with various
              statuses (draft, confirmed, in progress, ready, delivered, cancelled), linked measurements, advance/partial/final payments,
              and delivery records with upcoming and overdue items.
            </p>
            <div className="flex items-center gap-2 text-xs text-muted-text">
              <Database className="h-3 w-3" />
              <span>Dataset version: 1</span>
              <span className="mx-1">â€¢</span>
              {demoStatus.generatedAt ? (
                <span>Generated: {formatDate(demoStatus.generatedAt)}</span>
              ) : (
                <span>Generated: â€”</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}



