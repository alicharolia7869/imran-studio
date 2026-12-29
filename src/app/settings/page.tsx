"use client";

import * as React from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Bell, Truck, CreditCard, ShoppingBag, AlertCircle, CheckCircle2, Clock, Database, RefreshCw, Palette } from "lucide-react";
import { notificationService } from "@/services/notification.service";
import { demoService, type DemoStatus } from "@/services/demo.service";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";

const BUSINESS_PROFILE_KEY = "imran-studio-business-profile";

interface BusinessProfile {
  studioName: string;
  phone: string;
  email: string;
  address: string;
}

const DEFAULT_PROFILE: BusinessProfile = {
  studioName: "Imran Studio",
  phone: "+91 98200 11000",
  email: "info@imranstudio.example.com",
  address: "12 Tailor Street, Mumbai, India",
};

interface Preferences {
  deliveryReminders: boolean;
  overdueDeliveryAlerts: boolean;
  paymentNotifications: boolean;
  orderStatusNotifications: boolean;
}

export default function SettingsPage() {
  const [preferences, setPreferences] = useState<Preferences>({
    deliveryReminders: true,
    overdueDeliveryAlerts: true,
    paymentNotifications: true,
    orderStatusNotifications: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState<BusinessProfile>(DEFAULT_PROFILE);

  const [demoStatus, setDemoStatus] = useState<DemoStatus | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetDoneOpen, setResetDoneOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [clearNotificationsOpen, setClearNotificationsOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      const prefs = await notificationService.getPreferences();
      setPreferences(prefs);

      try {
        const storedProfile = window.localStorage.getItem(BUSINESS_PROFILE_KEY);
        if (storedProfile) {
          setProfile({ ...DEFAULT_PROFILE, ...JSON.parse(storedProfile) });
        }
      } catch {
        // Keep defaults when stored profile is unreadable.
      }

      const status = await demoService.getStatus();
      setDemoStatus(status);
      setLoading(false);
    };
    load();
  }, []);

  const refreshDemoStatus = async () => {
    setDemoStatus(await demoService.getStatus());
  };

  const handlePreferenceChange = async (key: keyof Preferences, value: boolean) => {
    setPreferences((prev) => ({ ...prev, [key]: value }));
    try {
      setSaving(true);
      await notificationService.updatePreferences({ [key]: value });
      toast.success("Preference updated");
    } catch {
      toast.error("Failed to update preference");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      await notificationService.updatePreferences(preferences);
      toast.success("All preferences saved");
    } catch {
      toast.error("Failed to save preferences");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = () => {
    if (!profile.studioName.trim()) {
      toast.error("Studio name is required");
      return;
    }
    window.localStorage.setItem(BUSINESS_PROFILE_KEY, JSON.stringify(profile));
    toast.success("Business profile saved on this device");
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const status = await demoService.resetDemoData();
      setDemoStatus(status);
      setResetOpen(false);
      setResetDoneOpen(true);
      toast.success("Demo data restored to its original state");
      window.setTimeout(() => window.location.reload(), 900);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reset demo data");
    } finally {
      setResetting(false);
    }
  };

  const handleClearNotifications = async () => {
    await notificationService.clearAll();
    setClearNotificationsOpen(false);
    toast.success("All notifications cleared");
  };

  const notificationOptions: Array<{
    key: keyof Preferences;
    label: string;
    description: string;
    icon: React.ReactNode;
    category: string;
  }> = [
    {
      key: "deliveryReminders",
      label: "Delivery Reminders",
      description: "Get notified about deliveries due today and tomorrow",
      icon: <Truck className="h-5 w-5" />,
      category: "Delivery",
    },
    {
      key: "overdueDeliveryAlerts",
      label: "Overdue Delivery Alerts",
      description: "Receive urgent alerts when deliveries are past due",
      icon: <AlertCircle className="h-5 w-5 text-danger-500" />,
      category: "Delivery",
    },
    {
      key: "paymentNotifications",
      label: "Payment Notifications",
      description: "Get notified when payments are received or pending",
      icon: <CreditCard className="h-5 w-5 text-success-500" />,
      category: "Payments",
    },
    {
      key: "orderStatusNotifications",
      label: "Order Status Notifications",
      description: "Receive updates when orders are ready, new orders created, or new customers added",
      icon: <ShoppingBag className="h-5 w-5 text-accent-gold" />,
      category: "Orders",
    },
  ];

  return (
    <DashboardShell>
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <span className="text-xs font-semibold bg-warning-10 text-warning-700 px-2 py-0.5 rounded-full border border-warning-10">
            Demo Mode
          </span>
        </div>
        <p className="text-secondary-text text-sm">Configure your studio preferences and demo data</p>
      </div>

      <Tabs defaultValue="demo">
        <TabsList className="mb-6 flex-wrap h-auto">
          <TabsTrigger value="demo">Demo Data</TabsTrigger>
          <TabsTrigger value="business">Business Profile</TabsTrigger>
          <TabsTrigger value="garments">Garment Types</TabsTrigger>
          <TabsTrigger value="measurements">Measurement Fields</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="demo" className="space-y-6">
          <Card className="border-accent-gold/30 bg-accent-gold/10/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-accent-gold" />
                Demo Environment
              </CardTitle>
              <div className="text-sm text-secondary-text">
                This application is running on a fictional demo dataset. All customers, orders and payments are
                sample records created for presentation purposes and are not real customer data.
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {demoStatus && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: "Customers", value: demoStatus.counts.customers },
                    { label: "Measurements", value: demoStatus.counts.measurements },
                    { label: "Orders", value: demoStatus.counts.orders },
                    { label: "Payments", value: demoStatus.counts.payments },
                    { label: "Deliveries", value: demoStatus.counts.deliveries },
                    { label: "Notifications", value: demoStatus.counts.notifications },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg border border-accent-gold/30 bg-bg-card p-3 text-center">
                      <div className="text-xl font-bold text-foreground">{item.value}</div>
                      <div className="text-xs font-medium uppercase tracking-wider text-muted-text">{item.label}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-lg border border-input-border bg-bg-card p-4 text-sm text-muted-text">
                Resetting restores the original demo dataset: 20 customers, 30 orders with linked measurements,
                advance/partial/final payments and delivery records. Changes you made during the demo are discarded.
                {demoStatus?.generatedAt && (
                    <div className="mt-2 text-xs text-muted-text">
                    Dataset generated {formatDate(demoStatus.generatedAt)}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <Button variant="destructive" onClick={() => setResetOpen(true)} disabled={resetting}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reset Demo Data
                </Button>
                <Button variant="outline" onClick={refreshDemoStatus} disabled={resetting}>
                  Refresh Counts
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="business" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Business Profile</CardTitle>
              <div className="text-sm text-muted-text">
                Stored locally for this demo device. Used on printed receipts.
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-secondary-text mb-1">Studio Name</label>
                  <Input
                    value={profile.studioName}
                    onChange={(event) => setProfile({ ...profile, studioName: event.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-text mb-1">Contact Phone</label>
                  <Input
                    value={profile.phone}
                    onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-text mb-1">Email Address</label>
                  <Input
                    value={profile.email}
                    onChange={(event) => setProfile({ ...profile, email: event.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-text mb-1">Address</label>
                  <Input
                    value={profile.address}
                    onChange={(event) => setProfile({ ...profile, address: event.target.value })}
                  />
                </div>
              </div>
              <Button className="bg-accent-gold hover:bg-accent-gold-hover w-fit" onClick={handleSaveProfile}>
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="garments" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Garment Types</CardTitle>
              <div className="text-sm text-muted-text">
                Garment types are recorded on each measurement and order, so they stay consistent across modules.
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-3">
                {["Men's Suit", "Women's Dress", "Shirt", "Trousers", "Kurta", "Blazer", "Skirt", "Coat"].map((garment) => (
                  <div key={garment} className="flex items-center justify-between p-3 border border-input-border rounded-lg bg-bg-card">
                    <span className="text-secondary-text">{garment}</span>
                    <span className="text-xs text-muted-text">Managed through measurements &amp; orders</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="measurements" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Measurement Fields</CardTitle>
              <div className="text-sm text-muted-text">
                These fields are collected by the measurement form and stored with every measurement record.
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  "Chest",
                  "Waist",
                  "Hips",
                  "Shoulder",
                  "Sleeve Length",
                  "Inseam",
                  "Neck",
                  "Armhole",
                  "Jacket Length",
                  "Cuff",
                ].map((field) => (
                  <div key={field} className="flex items-center justify-between p-3 border border-input-border rounded-lg bg-bg-card">
                    <span className="text-secondary-text">{field}</span>
                    <CheckCircle2 className="h-4 w-4 text-success-500" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-secondary-text" />
                Appearance
              </CardTitle>
              <div className="text-sm text-muted-text">
                The approved navy, white and gold design system is fixed for this release.
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent-gold border border-input-border" />
                <div>
                  <div className="text-sm font-medium text-secondary-text">Primary Color</div>
                  <div className="text-xs text-muted-text">Premium Navy Blue Â· fixed</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent-gold border border-gold-300" />
                <div>
                  <div className="text-sm font-medium text-secondary-text">Accent Color</div>
                  <div className="text-xs text-muted-text">Elegant Gold Â· fixed</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-bg-card border border-input-border" />
                <div>
                  <div className="text-sm font-medium text-secondary-text">Surface</div>
                  <div className="text-xs text-muted-text">Clean White Â· fixed</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          {loading ? (
            <Card>
              <CardContent className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-accent-gold border-t-transparent mx-auto mb-2" />
                <p className="text-sm text-muted-text">Loading preferences...</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5 text-secondary-text" />
                    Notification Preferences
                  </CardTitle>
                  <div className="text-sm text-muted-text">
                    Choose which notifications you want to receive. Changes are saved automatically.
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-4">
                    {notificationOptions.map((option) => (
                      <div
                        key={option.key}
                        className="flex items-center justify-between p-4 border border-input-border rounded-lg bg-bg-card hover:bg-bg-input transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-lg bg-bg-input text-secondary-text">{option.icon}</div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground">{option.label}</span>
                              <span className="text-xs px-2 py-0.5 rounded-full bg-bg-input text-secondary-text">
                                {option.category}
                              </span>
                            </div>
                            <div className="text-sm text-muted-text mt-0.5">{option.description}</div>
                          </div>
                        </div>
                        <Switch
                          checked={preferences[option.key]}
                          onCheckedChange={(checked) => handlePreferenceChange(option.key, checked)}
                          disabled={saving}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-input-border flex items-center justify-end gap-3">
                    <Button variant="outline" onClick={handleSaveAll} disabled={saving}>
                      Save All Preferences
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-secondary-text" />
                    Notification Center
                  </CardTitle>
                  <div className="text-sm text-muted-text">
                    Smart alerts are generated from live order, payment and delivery records.
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-4 border border-input-border rounded-lg">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-lg bg-accent-gold/10 text-accent-gold">
                          <CheckCircle2 className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-medium text-foreground">Auto-mark as Read</h4>
                          <p className="text-sm text-muted-text">Mark notifications as read when you click them</p>
                        </div>
                      </div>
                      <p className="text-sm text-muted-text">Enabled by default</p>
                    </div>
                    <div className="p-4 border border-input-border rounded-lg">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-lg bg-warning-10 text-warning-700">
                          <Clock className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-medium text-foreground">Smart Alert Refresh</h4>
                          <p className="text-sm text-muted-text">Alerts refresh hourly to avoid duplicates</p>
                        </div>
                      </div>
                      <p className="text-sm text-muted-text">Enabled</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-input-border">
                    <Button
                      variant="outline"
                      className="text-danger-500 hover:bg-danger-10 border-danger-10"
                      onClick={() => setClearNotificationsOpen(true)}
                    >
                      Clear All Notifications
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>

      <ConfirmationDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset Demo Data"
        description="This removes every change made during the demo and restores the original dataset (20 customers, 30 orders, measurements, payments and deliveries). This cannot be undone."
        confirmLabel={resetting ? "Resetting..." : "Reset Demo Data"}
        variant="destructive"
        icon={<AlertCircle className="h-5 w-5 text-danger-500" />}
        onConfirm={handleResetDemo}
      />

      <ConfirmationDialog
        open={resetDoneOpen}
        onOpenChange={setResetDoneOpen}
        title="Demo Data Restored"
        description="The original demo dataset is back. The page will refresh so every module reloads the restored records."
        confirmLabel="OK"
        icon={<CheckCircle2 className="h-5 w-5 text-success-500" />}
        onConfirm={() => setResetDoneOpen(false)}
      />

      <ConfirmationDialog
        open={clearNotificationsOpen}
        onOpenChange={setClearNotificationsOpen}
        title="Clear All Notifications"
        description="Remove every notification from the notification center? New alerts will appear again as orders and payments change."
        confirmLabel="Clear Notifications"
        variant="destructive"
        icon={<AlertCircle className="h-5 w-5 text-danger-500" />}
        onConfirm={handleClearNotifications}
      />
    </DashboardShell>
  );
}



