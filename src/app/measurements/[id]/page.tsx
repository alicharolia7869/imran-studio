"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { measurementService } from "@/services/measurement.service";
import { customerService } from "@/services/customer.service";
import { useEffect, useState } from "react";
import {
  User,
  Phone,
  Ruler,
  Clock,
  Printer as Print,
  ArrowLeft,
  Mail,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";
import type { Measurement } from "@/types/measurement";

interface MeasurementDetailPageProps {
  params: { id: string };
}

export default function MeasurementDetailPage({ params }: MeasurementDetailPageProps) {
  const router = useRouter();
  const measurementId = params.id;

  const [measurement, setMeasurement] = useState<Measurement | null>(null);
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    const load = async () => {
      const [m, c] = await Promise.all([
        measurementService.get(measurementId),
        customerService.list(),
      ]);
      setMeasurement(m ?? null);
      setCustomer(c.find((cust) => cust.id === m?.customerId));
      setLoading(false);
    };
    load();
  }, [measurementId]);

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2"></div>
          <p className="text-sm text-muted-text">Loading measurement details...</p>
        </div>
      </DashboardShell>
    );
  }

  if (!measurement) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center text-center py-12">
          <div className="w-16 h-16 rounded-full bg-danger-10 flex items-center justify-center mb-4 text-danger-500">
            <Ruler className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Measurement Not Found</h3>
          <p className="text-muted-text mb-6">The measurement record doesn't exist.</p>
          <Button variant="outline" onClick={() => router.push("/measurements")}>
            Back to Measurements
          </Button>
        </div>
      </DashboardShell>
    );
  }

  const handlePrint = () => {
    setPrinting(true);
    window.print();
    setPrinting(false);
  };

  // Get measurement values organized by category
  const upperBodyValues: Array<{ label: string; value: number | undefined; key: string }> = [
    { label: "Chest", value: measurement.chest, key: "chest" },
    { label: "Shoulder", value: measurement.shoulder, key: "shoulder" },
    { label: "Sleeve Length", value: measurement.sleeveLength, key: "sleeveLength" },
    { label: "Shirt Length", value: measurement.shirtLength, key: "shirtLength" },
    { label: "Neck", value: measurement.neck, key: "neck" },
    { label: "Waist", value: measurement.waist, key: "waist" },
    { label: "Cuff", value: measurement.cuff, key: "cuff" },
    { label: "Armhole", value: measurement.armhole, key: "armhole" },
  ].filter((v) => v.value !== undefined);

  const lowerBodyValues: Array<{ label: string; value: number | undefined; key: string }> = [
    { label: "Waist", value: measurement.waist, key: "waist" },
    { label: "Hip", value: measurement.hip, key: "hip" },
    { label: "Thigh", value: measurement.thigh, key: "thigh" },
    { label: "Knee", value: measurement.knee, key: "knee" },
    { label: "Bottom", value: measurement.bottom, key: "bottom" },
    { label: "Inseam", value: measurement.inseam, key: "inseam" },
    { label: "Outseam", value: measurement.outseam, key: "outseam" },
    { label: "Rise", value: measurement.rise, key: "rise" },
  ].filter((v) => v.value !== undefined);

  const suitValues: Array<{ label: string; value: number | undefined; key: string }> = [
    { label: "Chest", value: measurement.chest, key: "chest" },
    { label: "Shoulder", value: measurement.shoulder, key: "shoulder" },
    { label: "Sleeve Length", value: measurement.sleeveLength, key: "sleeveLength" },
    { label: "Jacket Length", value: measurement.jacketLength, key: "jacketLength" },
    { label: "Waist", value: measurement.waist, key: "waist" },
    { label: "Neck", value: measurement.neck, key: "neck" },
    { label: "Armhole", value: measurement.armhole, key: "armhole" },
  ].filter((v) => v.value !== undefined);

  const isUpperBody = ["Shirt", "T-Shirt", "Kurta", "Other"].includes(measurement.garmentType);
  const isLowerBody = ["Trouser", "Formal Pant"].includes(measurement.garmentType);
  const isSuitBlazer = ["Suit", "Blazer"].includes(measurement.garmentType);

  const unitLabel = measurement.unit === "cm" ? "cm" : "in";

  return (
    <DashboardShell>
      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <Link href="/measurements" className="inline-flex items-center gap-2 text-secondary-text hover:text-foreground text-sm font-medium mb-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Measurements
            </Link>
            <h1 className="text-2xl font-bold text-foreground mb-1">
              Measurement Record
            </h1>
            <p className="text-secondary-text text-sm">
              Recorded on {formatDate(measurement.recordedAt)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => router.push(`/customers/${measurement.customerId}`)}
              className="flex items-center gap-2"
            >
              <User className="h-4 w-4" />
              View Customer
            </Button>
            <Button
              variant="outline"
              onClick={handlePrint}
              className="flex items-center gap-2"
            >
              <Print className="h-4 w-4" />
              Print Sheet
            </Button>
          </div>
        </div>
      </div>

      {/* Printable Measurement Sheet */}
      <div
        className="print-only:hidden"
        id="measurement-sheet"
      >
        <div className="max-w-2xl mx-auto bg-bg-card p-8 border border-input-border shadow-lg">
          <div className="flex justify-between items-start mb-6">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-accent-gold flex items-center justify-center text-button-text font-bold">
                  IS
                </div>
                <div>
                  <div className="text-lg font-bold text-foreground">Imran Studio</div>
                  <div className="text-sm text-accent-gold">Premium Custom Tailoring</div>
                </div>
              </div>
              <div className="mt-2 text-sm text-muted-text">
                Measurement Record Sheet
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-medium text-secondary-text">ID: {measurement.id}</div>
              <div className="text-sm text-muted-text">{formatDate(measurement.recordedAt)}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-4 bg-accent-gold/10 rounded-lg border border-input-border">
              <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-1">Customer</div>
              <div className="text-lg font-bold text-foreground">{customer?.fullName || measurement.customerName}</div>
              <div className="text-sm text-secondary-text">{customer?.phone || ""}</div>
            </div>
            <div className="p-4 bg-accent-gold/10 rounded-lg border border-accent-gold/30">
              <div className="text-xs font-semibold text-accent-gold uppercase tracking-wider mb-1">Garment Category</div>
              <div className="text-lg font-bold text-foreground">{measurement.garmentType}</div>
              <div className="text-sm text-secondary-text">Unit: {unitLabel}</div>
            </div>
          </div>

          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Ruler className="h-4 w-4 text-secondary-text" />
              <span className="text-sm font-semibold text-foreground">Body Measurements</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-input-border">
                    <th className="pb-2 text-xs font-semibold text-muted-text uppercase">Measurement</th>
                    <th className="pb-2 text-xs font-semibold text-muted-text uppercase text-right">Value ({unitLabel})</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...upperBodyValues,
                    ...lowerBodyValues,
                    ...suitValues,
                  ].map((field) => (
                    <tr key={field.key} className="border-b border-input-border">
                      <td className="py-3 text-secondary-text">{field.label}</td>
                      <td className="py-3 text-right font-medium text-secondary-text">
                        {field.value}{" "}
                        <span className="text-xs text-muted-text">{unitLabel}</span>
                      </td>
                    </tr>
                  ))}
                  {measurement.customFields?.map((cf) => (
                    <tr key={cf.key} className="border-b border-input-border">
                      <td className="py-3 text-secondary-text">{cf.label}</td>
                      <td className="py-3 text-right font-medium text-secondary-text">
                        {cf.value} {unitLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {measurement.notes && (
            <div className="mb-6">
              <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-1">Notes</div>
              <p className="text-sm text-secondary-text">{measurement.notes}</p>
            </div>
          )}
          {measurement.tailorNotes && (
            <div className="mb-6">
              <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-1">Tailor Notes</div>
              <p className="text-sm text-secondary-text">{measurement.tailorNotes}</p>
            </div>
          )}
          {measurement.fittingPreferences && (
            <div className="mb-6">
              <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-1">Fitting Preferences</div>
              <p className="text-sm text-secondary-text">{measurement.fittingPreferences}</p>
            </div>
          )}

          <div className="mt-8 pt-4 border-t border-input-border flex justify-between text-xs text-muted-text">
            <span>Imran Studio - Premium Custom Tailoring</span>
            <span>Generated on {new Date().toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {/* Print View - hidden by default, shown when printing */}
      <div className="hidden print:block absolute inset-0 z-50 bg-bg-card">
        <div className="max-w-2xl mx-auto p-8">
          <div id="print-content" className="print-content">
            <div className="flex justify-between items-start mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg bg-accent-gold flex items-center justify-center text-button-text font-bold">
                    IS
                  </div>
                  <div>
                    <div className="text-lg font-bold text-foreground">Imran Studio</div>
                    <div className="text-sm text-accent-gold">Premium Custom Tailoring</div>
                  </div>
                </div>
                <div className="mt-2 text-sm text-muted-text">Measurement Record Sheet</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-secondary-text">ID: {measurement.id}</div>
                <div className="text-sm text-muted-text">{formatDate(measurement.recordedAt)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-accent-gold/10 rounded-lg border border-input-border">
                <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-1">Customer</div>
                <div className="text-lg font-bold text-foreground">{customer?.fullName || measurement.customerName}</div>
                <div className="text-sm text-secondary-text">{customer?.phone || ""}</div>
              </div>
              <div className="p-4 bg-accent-gold/10 rounded-lg border border-accent-gold/30">
                <div className="text-xs font-semibold text-accent-gold uppercase tracking-wider mb-1">Garment Category</div>
                <div className="text-lg font-bold text-foreground">{measurement.garmentType}</div>
                <div className="text-sm text-secondary-text">Unit: {unitLabel}</div>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Ruler className="h-4 w-4 text-secondary-text" />
                <span className="text-sm font-semibold text-foreground">Body Measurements</span>
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-input-border">
                    <th className="pb-2 text-xs font-semibold text-muted-text uppercase">Measurement</th>
                    <th className="pb-2 text-xs font-semibold text-muted-text uppercase text-right">Value ({unitLabel})</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...upperBodyValues,
                    ...lowerBodyValues,
                    ...suitValues,
                  ].map((field) => (
                    <tr key={field.key} className="border-b border-input-border">
                      <td className="py-3 text-secondary-text">{field.label}</td>
                      <td className="py-3 text-right font-medium text-secondary-text">
                        {field.value}{" "}
                        <span className="text-xs text-muted-text">{unitLabel}</span>
                      </td>
                    </tr>
                  ))}
                  {measurement.customFields?.map((cf) => (
                    <tr key={cf.key} className="border-b border-input-border">
                      <td className="py-3 text-secondary-text">{cf.label}</td>
                      <td className="py-3 text-right font-medium text-secondary-text">
                        {cf.value} {unitLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {measurement.notes && (
              <div className="mb-6">
                <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-1">Notes</div>
                <p className="text-sm text-secondary-text">{measurement.notes}</p>
              </div>
            )}
            {measurement.tailorNotes && (
              <div className="mb-6">
                <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-1">Tailor Notes</div>
                <p className="text-sm text-secondary-text">{measurement.tailorNotes}</p>
              </div>
            )}
            {measurement.fittingPreferences && (
              <div className="mb-6">
                <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-1">Fitting Preferences</div>
                <p className="text-sm text-secondary-text">{measurement.fittingPreferences}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customer Info Card */}
      <Card className="border-input-border shadow-sm">
        <CardHeader>
          <CardTitle>Customer Details</CardTitle>
          <CardDescription>
            Information for {customer?.fullName || measurement.customerName}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
          <div className="flex flex-col items-center text-center">
            <Avatar className="w-12 h-12 text-lg font-bold text-foreground bg-bg-input border-input-border">
              {(customer?.fullName || measurement.customerName).charAt(0)}
            </Avatar>
            <div className="mt-2">
              <div className="text-sm font-medium text-secondary-text">
                {customer?.fullName || measurement.customerName}
              </div>
              <div className="text-xs text-muted-text">
                {customer?.phone || ""}
              </div>
            </div>
          </div>
          <div className="space-y-2">
            {customer?.email && (
              <div className="flex items-center gap-3 p-2 bg-bg-input rounded-lg">
                <Mail className="h-4 w-4 text-muted-text" />
                <span className="text-sm text-secondary-text">{customer.email}</span>
              </div>
            )}
            {customer?.address && (
              <div className="flex items-center gap-3 p-2 bg-bg-input rounded-lg">
                <MapPin className="h-4 w-4 text-muted-text" />
                <span className="text-sm text-secondary-text">{customer.address}</span>
              </div>
            )}
            {customer?.city && (
              <div className="flex items-center gap-3 p-2 bg-bg-input rounded-lg">
                <span className="text-sm text-secondary-text">{customer.city}, {customer.postalCode}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Measurement Values */}
      <Card className="border-input-border shadow-sm mt-6">
        <CardHeader>
          <CardTitle>Measurement Values</CardTitle>
          <CardDescription>
            All recorded body measurements for {measurement.garmentType}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          <div className="space-y-4">
            {isUpperBody && (
              <div>
                <h3 className="text-sm font-semibold text-secondary-text mb-3">Upper Body</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {upperBodyValues.map((field) => (
                    <div key={field.key} className="p-3 rounded-lg border border-input-border bg-bg-input">
                      <div className="text-xs font-semibold text-muted-text uppercase tracking-wider">
                        {field.label}
                      </div>
                      <div className="text-lg font-bold text-foreground">
                        {field.value} {unitLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {isLowerBody && (
              <div>
                <h3 className="text-sm font-semibold text-secondary-text mb-3">Lower Body</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {lowerBodyValues.map((field) => (
                    <div key={field.key} className="p-3 rounded-lg border border-input-border bg-bg-input">
                      <div className="text-xs font-semibold text-muted-text uppercase tracking-wider">
                        {field.label}
                      </div>
                      <div className="text-lg font-bold text-foreground">
                        {field.value} {unitLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {isSuitBlazer && (
              <div>
                <h3 className="text-sm font-semibold text-secondary-text mb-3">Suit / Blazer</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {suitValues.map((field) => (
                    <div key={field.key} className="p-3 rounded-lg border border-input-border bg-bg-input">
                      <div className="text-xs font-semibold text-muted-text uppercase tracking-wider">
                        {field.label}
                      </div>
                      <div className="text-lg font-bold text-foreground">
                        {field.value} {unitLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {measurement.customFields && measurement.customFields.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-secondary-text mb-3">Custom Measurements</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {measurement.customFields.map((cf) => (
                    <div key={cf.key} className="p-3 rounded-lg border border-input-border bg-bg-input">
                      <div className="text-xs font-semibold text-muted-text uppercase tracking-wider">
                        {cf.label}
                      </div>
                      <div className="text-lg font-bold text-foreground">
                        {cf.value} {unitLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Notes Section */}
      {(measurement.notes || measurement.tailorNotes || measurement.fittingPreferences) && (
        <Card className="border-input-border shadow-sm mt-6">
          <CardHeader>
            <CardTitle>Notes & Preferences</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {measurement.notes && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-accent-gold/10 flex items-center justify-center text-accent-gold">
                  <span className="text-xs">N</span>
                </div>
                <div>
                  <div className="text-sm font-medium text-secondary-text">Notes</div>
                  <div className="text-sm text-secondary-text">{measurement.notes}</div>
                </div>
              </div>
            )}
            {measurement.tailorNotes && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-accent-gold/10 flex items-center justify-center text-accent-gold">
                  <span className="text-xs">T</span>
                </div>
                <div>
                  <div className="text-sm font-medium text-secondary-text">Tailor Notes</div>
                  <div className="text-sm text-secondary-text">{measurement.tailorNotes}</div>
                </div>
              </div>
            )}
            {measurement.fittingPreferences && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-success-10 flex items-center justify-center text-success-500">
                  <span className="text-xs">F</span>
                </div>
                <div>
                  <div className="text-sm font-medium text-secondary-text">Fitting Preferences</div>
                  <div className="text-sm text-secondary-text">{measurement.fittingPreferences}</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Print Button Overlay (shown during print) */}
      {printing && (
        <div className="fixed inset-0 z-50 bg-bg-card flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-gold mx-auto mb-4"></div>
            <p className="text-sm text-muted-text">Printing measurement sheet...</p>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}



