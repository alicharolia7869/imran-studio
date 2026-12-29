"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectItem, SelectTrigger, SelectContent, SelectValue } from "@/components/ui/select";
import { Search, Filter, ChevronUp, ChevronDown, Ruler, Clock } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { measurementService } from "@/services/measurement.service";
import { customerService } from "@/services/customer.service";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MeasurementFormDialog } from "@/components/measurements/measurement-form-dialog";
import { DeleteConfirmation } from "@/components/ui/confirmation-dialog";
import type { Measurement } from "@/types/measurement";

const PAGE_SIZE = 10;

interface CustomerLookup {
  id: string;
  fullName: string;
  phone: string;
}

export default function MeasurementsPage() {
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [customers, setCustomers] = useState<CustomerLookup[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortField, setSortField] = useState<keyof Measurement>("recordedAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [measurementToDelete, setMeasurementToDelete] = useState<{ id: string; customerName: string } | null>(null);
  const [presetCustomerId, setPresetCustomerId] = useState<string | undefined>(undefined);
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      const [meas, cust] = await Promise.all([
        measurementService.list(),
        customerService.list(),
      ]);
      setMeasurements(meas);
      setCustomers(cust.map((c) => ({ id: c.id, fullName: c.fullName, phone: c.phone })));
      setLoading(false);
    };
    load();
  }, []);

  // Handle customer query parameter from customer profile integration
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const customerParam = params.get("customer");
    if (customerParam) {
      setPresetCustomerId(customerParam);
      setSearch(customerParam);
    }
  }, []);

  const customerMap = new Map(customers.map((c) => [c.id, c]));

  const filtered = measurements.filter((m) => {
    const customer = customerMap.get(m.customerId);
    const customerName = customer?.fullName || m.customerName || "Unknown";
    const customerPhone = customer?.phone || "";
    const matchesSearch =
      customerName.toLowerCase().includes(search.toLowerCase()) ||
      customerPhone.includes(search) ||
      m.garmentType.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = !categoryFilter || m.garmentType === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const sorted = [...filtered].sort((a, b) => {
    const aVal = a[sortField] as string | number;
    const bVal = b[sortField] as string | number;
    if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
    if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const paginated = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleAdd = () => setAddDialogOpen(true);

  const handleDelete = (measurement: Measurement) => {
    const customer = customerMap.get(measurement.customerId);
    setMeasurementToDelete({
      id: measurement.id,
      customerName: customer?.fullName || measurement.customerName || "Unknown",
    });
    setDeleteDialogOpen(true);
  };

  const handleSuccess = () => {
    setAddDialogOpen(false);
    const load = async () => {
      const meas = await measurementService.list();
      setMeasurements(meas);
    };
    load();
  };

  const categories = [...new Set(measurements.map((m) => m.garmentType))];

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2"></div>
          <p className="text-sm text-muted-text">Loading measurements...</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Customer Measurements</h1>
            <p className="text-secondary-text text-sm">Record and manage body measurements</p>
          </div>
          <Button
            variant="navy"
            onClick={handleAdd}
            className="flex items-center gap-2"
          >
            <Ruler className="h-4 w-4" />
            Add Measurement
          </Button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <Card className="border-input-border shadow-sm mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <Input
                placeholder="Search by customer name, phone, or garment..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 w-full"
              />
            </div>
            <SelectCategoryFilter
              value={categoryFilter}
              onChange={(val) => {
                setCategoryFilter(val);
                setCurrentPage(1);
              }}
              categories={categories}
            />
            <div className="flex items-end gap-2">
              <span className="text-sm text-muted-text">Sort by:</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortField("recordedAt");
                  setSortDirection(sortField === "recordedAt" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs"
              >
                Date {sortField === "recordedAt" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortField("garmentType");
                  setSortDirection(sortField === "garmentType" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs"
              >
                Category {sortField === "garmentType" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {measurements.length === 0 && (
        <div className="flex flex-col items-center justify-center text-center py-12">
          <div className="w-16 h-16 rounded-full bg-bg-input flex items-center justify-center mb-4 text-muted-text">
            <Ruler className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No Measurements</h3>
          <p className="text-muted-text mb-6 max-w-sm">
            No measurement records found. Add your first measurement to get started.
          </p>
          <Button variant="navy" onClick={handleAdd}>
            Add Measurement
          </Button>
        </div>
      )}

      {measurements.length > 0 && (
        <Card className="border-input-border shadow-sm">
          <CardHeader>
            <CardTitle>All Measurements</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-center">Phone</TableHead>
                    <TableHead>Garment</TableHead>
                    <TableHead className="text-center">Unit</TableHead>
                    <TableHead className="text-center">Recorded</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((m) => {
                    const customer = customerMap.get(m.customerId);
                    const customerName = customer?.fullName || m.customerName || "Unknown Customer";
                    const customerPhone = customer?.phone || "";
                    return (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium text-secondary-text">
                          {customerName}
                        </TableCell>
                        <TableCell className="text-center text-sm text-secondary-text">
                          {customerPhone}
                        </TableCell>
                        <TableCell className="text-sm text-secondary-text">
                          {m.garmentType}
                        </TableCell>
                        <TableCell className="text-center text-sm">
                          <Badge variant="gold" className="text-[10px] px-2 py-0.5">
                            {m.unit === "cm" ? "cm" : "in"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center text-sm text-muted-text">
                          {formatDate(m.recordedAt)}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-2"
                              onClick={() => router.push(`/measurements/${m.id}`)}
                            >
                              <Clock className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-8 px-2 text-xs"
                              onClick={() => handleDelete(m)}
                            >
                              Del
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-input-border bg-bg-input">
                <div className="text-sm text-muted-text">
                  Showing <span className="font-medium">{((currentPage - 1) * PAGE_SIZE) + 1}</span> to{" "}
                  <span className="font-medium">{Math.min(currentPage * PAGE_SIZE, sorted.length)}</span> of{" "}
                  <span className="font-medium">{sorted.length}</span> results
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                    className="h-8 px-3"
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(currentPage + 1)}
                    className="h-8 px-3"
                  >
                    Next
                  </Button>
                  <span className="text-xs text-muted-text">
                    Page {currentPage} of {totalPages}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Measurement Dialog */}
      <MeasurementFormDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        customerId={presetCustomerId}
        onSuccess={handleSuccess}
      />

      {/* Delete Confirmation Dialog */}
      {measurementToDelete && (
        <DeleteConfirmation
          open={deleteDialogOpen}
          onOpenChange={(open) => setDeleteDialogOpen(open)}
          itemName={`measurement for ${measurementToDelete.customerName}`}
          onConfirm={async () => {
            if (measurementToDelete) {
              await measurementService.remove(measurementToDelete.id);
              setMeasurementToDelete(null);
              setDeleteDialogOpen(false);
              const meas = await measurementService.list();
              setMeasurements(meas);
            }
          }}
        />
      )}
    </DashboardShell>
  );
}

function SelectCategoryFilter({ value, onChange, categories }: { value: string; onChange: (val: string) => void; categories: string[] }) {
  return (
    <Select onValueChange={onChange} defaultValue={value}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={value || "All Categories"} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="">All Categories</SelectItem>
        {categories.map((cat) => (
          <SelectItem key={cat} value={cat}>
            {cat}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}


