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
import { Plus, Search, User, Filter, ChevronUp, ChevronDown, Calendar, X } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { customerService } from "@/services/customer.service";
import { orderService } from "@/services/order.service";
import { useEffect, useState, useMemo } from "react";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { CustomerFormDialog } from "@/components/customers/customer-form-dialog";
import { DeleteConfirmation } from "@/components/ui/confirmation-dialog";

const PAGE_SIZE = 10;

interface CustomerTableRow {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  notes?: string;
  totalOrders: number;
  totalSpent: number;
  createdAt: string;
  isActive: boolean;
}

interface DateRange {
  from: string;
  to: string;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerTableRow[]>([]);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<keyof CustomerTableRow>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [customerToEdit, setCustomerToEdit] = useState<{
    id: string;
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
    city?: string;
    postalCode?: string;
    notes?: string;
  } | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<{ id: string; fullName: string } | null>(null);

  // Advanced filters
  const [registrationDateRange, setRegistrationDateRange] = useState<DateRange>({ from: "", to: "" });
  const [filterActiveOrders, setFilterActiveOrders] = useState(false);
  const [filterRepeatCustomers, setFilterRepeatCustomers] = useState(false);

  useEffect(() => {
    const load = async () => {
      const [customerData, orderData] = await Promise.all([
        customerService.list(),
        orderService.list(),
      ]);

      // Calculate order stats for each customer
      const customerOrderMap = new Map<string, { orders: number; spent: number }>();
      for (const order of orderData) {
        const existing = customerOrderMap.get(order.customerId) || { orders: 0, spent: 0 };
        existing.orders += 1;
        existing.spent += order.totalAmount;
        customerOrderMap.set(order.customerId, existing);
      }

      setCustomers(
        customerData.map((c) => {
          const stats = customerOrderMap.get(c.id) || { orders: 0, spent: 0 };
          return {
            id: c.id,
            fullName: c.fullName,
            phone: c.phone,
            email: c.email,
            address: c.address,
            city: c.city,
            postalCode: c.postalCode,
            notes: c.notes,
            totalOrders: stats.orders,
            totalSpent: stats.spent,
            createdAt: c.createdAt,
            isActive: c.isActive !== false,
          };
        })
      );
      setLoading(false);
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      // Search filter
      const matchesSearch =
        c.fullName.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search) ||
        c.email?.toLowerCase().includes(search.toLowerCase()) ||
        c.city?.toLowerCase().includes(search.toLowerCase());

      // Registration date range filter
      let matchesDateRange = true;
      if (registrationDateRange.from || registrationDateRange.to) {
        const createdDate = c.createdAt.split("T")[0];
        if (registrationDateRange.from && createdDate < registrationDateRange.from) {
          matchesDateRange = false;
        }
        if (registrationDateRange.to && createdDate > registrationDateRange.to) {
          matchesDateRange = false;
        }
      }

      // Active orders filter
      const matchesActiveOrders = !filterActiveOrders || c.totalOrders > 0;

      // Repeat customers filter (more than 1 order)
      const matchesRepeatCustomers = !filterRepeatCustomers || c.totalOrders > 1;

      return matchesSearch && matchesDateRange && matchesActiveOrders && matchesRepeatCustomers;
    });
  }, [customers, search, registrationDateRange, filterActiveOrders, filterRepeatCustomers]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField] as string | number;
      const bVal = b[sortField] as string | number;
      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [filtered, sortField, sortDirection]);

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const paginated = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hasActiveFilters =
    search ||
    registrationDateRange.from ||
    registrationDateRange.to ||
    filterActiveOrders ||
    filterRepeatCustomers;

  const handleAdd = () => {
    setCustomerToEdit(null);
    setAddDialogOpen(true);
  };

  const handleEdit = (customer: CustomerTableRow) => {
    setCustomerToEdit({
      id: customer.id,
      fullName: customer.fullName,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      city: customer.city,
      postalCode: customer.postalCode,
      notes: customer.notes,
    });
    setEditDialogOpen(true);
  };

  const handleDelete = (customer: CustomerTableRow) => {
    setCustomerToDelete({ id: customer.id, fullName: customer.fullName });
    setDeleteDialogOpen(true);
  };

  const handleSuccess = () => {
    setAddDialogOpen(false);
    setEditDialogOpen(false);
    const load = async () => {
      const [customerData, orderData] = await Promise.all([
        customerService.list(),
        orderService.list(),
      ]);
      const customerOrderMap = new Map<string, { orders: number; spent: number }>();
      for (const order of orderData) {
        const existing = customerOrderMap.get(order.customerId) || { orders: 0, spent: 0 };
        existing.orders += 1;
        existing.spent += order.totalAmount;
        customerOrderMap.set(order.customerId, existing);
      }
      setCustomers(
        customerData.map((c) => {
          const stats = customerOrderMap.get(c.id) || { orders: 0, spent: 0 };
          return {
            id: c.id,
            fullName: c.fullName,
            phone: c.phone,
            email: c.email,
            address: c.address,
            city: c.city,
            postalCode: c.postalCode,
            notes: c.notes,
            totalOrders: stats.orders,
            totalSpent: stats.spent,
            createdAt: c.createdAt,
            isActive: c.isActive !== false,
          };
        })
      );
    };
    load();
  };

  const handleClearFilters = () => {
    setSearch("");
    setRegistrationDateRange({ from: "", to: "" });
    setFilterActiveOrders(false);
    setFilterRepeatCustomers(false);
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2"></div>
          <p className="text-sm text-muted-text">Loading customers...</p>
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
            <h1 className="text-2xl font-bold text-foreground">Customers</h1>
            <p className="text-secondary-text text-sm">
              Manage your customer database at Imran Studio
            </p>
          </div>
          <Button variant="navy" onClick={handleAdd} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Customer
          </Button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <Card className="border-input-border shadow-sm mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {/* Search */}
            <div className="relative lg:col-span-3 xl:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <Input
                placeholder="Search by name, phone, email, city..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 w-full"
              />
            </div>

            {/* Registration Date Range */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <Input
                type="date"
                value={registrationDateRange.from}
                onChange={(e) => {
                  setRegistrationDateRange((prev) => ({ ...prev, from: e.target.value }));
                  setCurrentPage(1);
                }}
                placeholder="From"
                className="pl-10 w-full"
              />
            </div>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <Input
                type="date"
                value={registrationDateRange.to}
                onChange={(e) => {
                  setRegistrationDateRange((prev) => ({ ...prev, to: e.target.value }));
                  setCurrentPage(1);
                }}
                placeholder="To"
                className="pl-10 w-full"
              />
            </div>

            {/* Filter Toggles */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterActiveOrders}
                  onChange={(e) => {
                    setFilterActiveOrders(e.target.checked);
                    setCurrentPage(1);
                  }}
                  className="rounded border-input-border text-secondary-text focus:ring-accent-gold h-4 w-4"
                />
                <span className="text-sm text-secondary-text">Has Orders</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterRepeatCustomers}
                  onChange={(e) => {
                    setFilterRepeatCustomers(e.target.checked);
                    setCurrentPage(1);
                  }}
                  className="rounded border-input-border text-secondary-text focus:ring-accent-gold h-4 w-4"
                />
                <span className="text-sm text-secondary-text">Repeat Customers</span>
              </label>
            </div>

            {/* Reset & Sort */}
            <div className="flex flex-col gap-2 lg:flex-row lg:items-end">
              {hasActiveFilters && (
                <Button variant="outline" onClick={handleClearFilters} className="w-full lg:w-auto">
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
              <div className="flex items-center gap-2 w-full lg:w-auto">
                <span className="text-sm text-muted-text">Sort by:</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSortField("fullName");
                    setSortDirection(sortField === "fullName" && sortDirection === "asc" ? "desc" : "asc");
                  }}
                  className="h-8 px-3 text-xs flex-1"
                >
                  Name {sortField === "fullName" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSortField("createdAt");
                    setSortDirection(sortField === "createdAt" && sortDirection === "asc" ? "desc" : "asc");
                  }}
                  className="h-8 px-3 text-xs flex-1"
                >
                  Date {sortField === "createdAt" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSortField("totalOrders");
                    setSortDirection(sortField === "totalOrders" && sortDirection === "asc" ? "desc" : "asc");
                  }}
                  className="h-8 px-3 text-xs flex-1"
                >
                  Orders {sortField === "totalOrders" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSortField("totalSpent");
                    setSortDirection(sortField === "totalSpent" && sortDirection === "asc" ? "desc" : "asc");
                  }}
                  className="h-8 px-3 text-xs flex-1"
                >
                  Spent {sortField === "totalSpent" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 && (
        <EmptyState
          icon={<User className="h-8 w-8" />}
          title="No Customers"
          description="No customers found. Add your first customer to get started."
          action={
            <Button variant="navy" onClick={handleAdd}>
              Add Customer
            </Button>
          }
        />
      )}

      {filtered.length > 0 && (
        <Card className="border-input-border shadow-sm">
          <CardHeader>
            <CardTitle>Customer List</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-center">Phone</TableHead>
                    <TableHead className="text-center">Email</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead className="text-center">Orders</TableHead>
                    <TableHead className="text-right">Total Spent</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((customer) => (
                    <TableRow key={customer.id}>
                      <TableCell className="font-medium text-secondary-text">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8 text-xs font-bold text-foreground bg-bg-input border-input-border">
                            {customer.fullName.charAt(0)}
                          </Avatar>
                          <span>{customer.fullName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-sm text-secondary-text">
                        {customer.phone}
                      </TableCell>
                      <TableCell className="text-center text-sm text-muted-text">
                        {customer.email || "-"}
                      </TableCell>
                      <TableCell className="text-sm text-secondary-text">
                        {customer.address || "-"}
                        {customer.city && <span className="text-muted-text text-xs block mt-0.5">{customer.city}</span>}
                      </TableCell>
                      <TableCell className="text-center text-sm text-secondary-text">
                        {customer.totalOrders}
                      </TableCell>
                      <TableCell className="text-right text-sm font-medium text-secondary-text">
                        {formatCurrency(customer.totalSpent)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={customer.isActive !== false ? "green" : "red"} className="text-xs">
                          {customer.isActive !== false ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2"
                            onClick={() => handleEdit(customer)}
                          >
                            <User className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 px-2 text-xs"
                            onClick={() => handleDelete(customer)}
                          >
                            <span className="flex items-center gap-1">Del</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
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

      {/* Add Customer Dialog */}
      <CustomerFormDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} onSuccess={handleSuccess} />

      {/* Edit Customer Dialog */}
      {customerToEdit && (
        <CustomerFormDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          customerToEdit={customerToEdit}
          onSuccess={handleSuccess}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {customerToDelete && (
        <DeleteConfirmation
          open={deleteDialogOpen}
          onOpenChange={(open) => setDeleteDialogOpen(open)}
          itemName={customerToDelete.fullName}
          onConfirm={async () => {
            if (customerToDelete) {
              await customerService.remove(customerToDelete.id);
              setCustomerToDelete(null);
              setDeleteDialogOpen(false);
              const [customerData, orderData] = await Promise.all([
                customerService.list(),
                orderService.list(),
              ]);
              const customerOrderMap = new Map<string, { orders: number; spent: number }>();
              for (const order of orderData) {
                const existing = customerOrderMap.get(order.customerId) || { orders: 0, spent: 0 };
                existing.orders += 1;
                existing.spent += order.totalAmount;
                customerOrderMap.set(order.customerId, existing);
              }
              setCustomers(
                customerData.map((c) => {
                  const stats = customerOrderMap.get(c.id) || { orders: 0, spent: 0 };
                  return {
                    id: c.id,
                    fullName: c.fullName,
                    phone: c.phone,
                    email: c.email,
                    address: c.address,
            city: c.city,
            postalCode: c.postalCode,
            notes: c.notes,
            totalOrders: stats.orders,
                    totalSpent: stats.spent,
                    createdAt: c.createdAt,
                    isActive: c.isActive !== false,
                  };
                })
              );
            }
          }}
        />
      )}
    </DashboardShell>
  );
}

