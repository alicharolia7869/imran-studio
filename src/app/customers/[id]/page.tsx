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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { customerService } from "@/services/customer.service";
import { orderService } from "@/services/order.service";
import { paymentService } from "@/services/payment.service";
import { measurementService } from "@/services/measurement.service";
import { useEffect, useState } from "react";
import {
  User,
  Phone,
  Mail,
  MapPin,
  Home,
  Tag,
  ShoppingBag,
  CreditCard,
  Clock,
  CheckCircle2,
  ArrowLeft,
  Users,
  Ruler,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CustomerFormDialog } from "@/components/customers/customer-form-dialog";
import { MeasurementFormDialog } from "@/components/measurements/measurement-form-dialog";
import { PaymentFormDialog } from "@/components/payments/payment-form-dialog";
import type { Measurement } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/loading";

interface CustomerProfilePageProps {
  params: { id: string };
}

export default function CustomerProfilePage({ params }: CustomerProfilePageProps) {
  const router = useRouter();
  const customerId = params.id;

  const [customer, setCustomer] = useState<any>(null);
  const [customerOrders, setCustomerOrders] = useState<any[]>([]);
  const [customerPayments, setCustomerPayments] = useState<any[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [addMeasurementOpen, setAddMeasurementOpen] = useState(false);
  const [addPaymentOpen, setAddPaymentOpen] = useState(false);

  const loadCustomer = async () => {
    const [c, o, paymentList, measurementList] = await Promise.all([
      customerService.get(customerId),
      orderService.listByCustomer(customerId),
      paymentService.listByCustomer(customerId),
      measurementService.listByCustomer(customerId),
    ]);
    setCustomer(c);
    setCustomerOrders(o);
    setCustomerPayments(paymentList);
    setMeasurements(measurementList);
  };

  useEffect(() => {
    const load = async () => {
      await loadCustomer();
      setLoading(false);
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <Spinner size="lg" />
          <p className="mt-2 text-sm text-muted-text">Loading customer profile...</p>
        </div>
      </DashboardShell>
    );
  }

  if (!customer) {
    return (
      <DashboardShell>
        <EmptyState
          icon={<User className="h-8 w-8" />}
          title="Customer Not Found"
          description="The customer you're looking for doesn't exist."
          action={
            <Button variant="outline" onClick={() => router.push("/customers")}>
              Back to Customers
            </Button>
          }
        />
      </DashboardShell>
    );
  }

  const activeOrderList = customerOrders.filter(
    (order) => order.status !== "cancelled"
  );
  const totalSpent = activeOrderList.reduce(
    (sum, order) => sum + order.totalAmount,
    0
  );
  const totalPaid = customerPayments
    .filter((payment) => !payment.isRefunded)
    .reduce((sum, payment) => sum + payment.amount, 0);
  const outstanding = activeOrderList.reduce(
    (sum, order) => sum + Math.max(0, order.outstanding ?? 0),
    0
  );
  const completedOrders = customerOrders.filter(
    (order) => order.status === "delivered"
  ).length;
  const activeOrders = customerOrders.filter(
    (order) => order.status !== "delivered" && order.status !== "cancelled"
  ).length;

  return (
    <DashboardShell>
      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/customers")}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Customers
            </Button>
            <h1 className="text-2xl font-bold text-foreground mt-4">
              {customer.fullName}
            </h1>
            <p className="text-secondary-text text-sm">
              Customer since {formatDate(customer.createdAt)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setEditOpen(true)}
              className="flex items-center gap-2"
            >
              <User className="h-4 w-4" />
              Edit
            </Button>
            <Button
              variant="navy"
              size="sm"
              onClick={() => setAddMeasurementOpen(true)}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Measurement
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              className="flex items-center gap-2"
            >
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Customer Info Card */}
      <Card className="border-input-border shadow-sm">
        <CardHeader>
          <CardTitle>Customer Information</CardTitle>
          <CardDescription>
            Contact and address details for {customer.fullName}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
          <div className="flex flex-col items-center text-center">
            <Avatar className="w-16 h-16 text-xl font-bold text-foreground bg-bg-input border-input-border">
              {customer.fullName.charAt(0)}
            </Avatar>
            <div className="mt-4">
              <span className="text-sm font-medium text-secondary-text">
                {customer.isActive !== false ? "Active" : "Inactive"}
              </span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                customer.isActive !== false
                  ? "bg-success-100 text-success-500"
                  : "bg-danger-10 text-danger-500"
              }`}>
                {customer.isActive !== false ? "Active" : "Inactive"}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <InfoRow icon={<Phone className="h-4 w-4 text-accent-gold" />} label="Phone" value={customer.phone} />
            {customer.email && (
              <InfoRow icon={<Mail className="h-4 w-4 text-accent-gold" />} label="Email" value={customer.email} />
            )}
            {customer.address && (
              <InfoRow icon={<MapPin className="h-4 w-4 text-accent-gold" />} label="Address" value={customer.address} />
            )}
            {customer.city && (
              <InfoRow icon={<Home className="h-4 w-4 text-accent-gold" />} label="City" value={customer.city} />
            )}
            {customer.postalCode && (
              <InfoRow icon={<Tag className="h-4 w-4 text-accent-gold" />} label="Postal Code" value={customer.postalCode} />
            )}
            {customer.notes && (
              <div className="pt-2">
                <div className="text-xs font-semibold text-muted-text uppercase tracking-wider mb-1">
                  Notes
                </div>
                <p className="text-sm text-secondary-text">{customer.notes}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
        <StatCardMini title="Total Orders" value={customerOrders.length} icon={<ShoppingBag className="h-5 w-5" />} iconColor="navy" />
        <StatCardMini title="Completed" value={completedOrders} icon={<CheckCircle2 className="h-5 w-5" />} iconColor="green" />
        <StatCardMini title="Active Orders" value={activeOrders} icon={<Clock className="h-5 w-5" />} iconColor="gold" />
        <StatCardMini title="Total Order Value" value={formatCurrency(totalSpent)} icon={<Tag className="h-5 w-5" />} iconColor="navy" />
        <StatCardMini title="Total Amount Paid" value={formatCurrency(totalPaid)} icon={<CreditCard className="h-5 w-5" />} iconColor="green" />
        <StatCardMini title="Outstanding Balance" value={formatCurrency(outstanding)} icon={<CreditCard className="h-5 w-5" />} iconColor={outstanding > 0 ? "red" : "green"} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {/* Order History */}
        <div>
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Order History</CardTitle>
              <CardDescription>
                All tailoring orders for {customer.fullName}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {customerOrders.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead className="text-center">Garment Type</TableHead>
                        <TableHead className="text-center">Amount</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-center">Date</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customerOrders.map((order) => {
                        const statusConfig = getOrderStatusConfig(order.status);
                        return (
                          <TableRow key={order.id}>
                            <TableCell className="font-medium text-secondary-text">
                              {order.orderNumber}
                            </TableCell>
                            <TableCell className="text-center text-sm">{order.garmentType}</TableCell>
                            <TableCell className="text-center text-sm">{formatCurrency(order.totalAmount)}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant={statusConfig.variant as any}>
                                {statusConfig.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center text-sm text-muted-text">
                              {formatDate(order.createdAt)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Link
                                href={`/orders/${order.id}`}
                                className="text-secondary-text hover:text-foreground text-sm font-medium"
                              >
                                View Order
                              </Link>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <EmptyState
                  icon={<ShoppingBag className="h-6 w-6" />}
                  title="No Orders"
                  description="This customer hasn't placed any orders yet."
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Payment History */}
        <div>
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>
                All payments made by {customer.fullName}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {customerPayments.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order</TableHead>
                        <TableHead className="text-center">Amount</TableHead>
                        <TableHead className="text-center">Method</TableHead>
                        <TableHead className="text-center">Type</TableHead>
                        <TableHead className="text-center">Date</TableHead>
                        <TableHead className="text-center">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customerPayments.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium text-secondary-text">
                            {p.orderNumber}
                          </TableCell>
                          <TableCell className="text-center text-sm">{formatCurrency(p.amount)}</TableCell>
                          <TableCell className="text-center text-sm">
                            <Badge variant="gold" className="text-[10px] px-2 py-0.5 capitalize">
                              {p.method}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center text-sm">
                            <Badge
                              variant={({
                                advance: "bg-accent-gold/10 text-accent-gold border-accent-gold/30",
                                partial: "bg-warning-10 text-warning-700 border-warning-10",
                                final: "bg-success-10 text-success-500 border-success-10",
                                refund: "bg-danger-10 text-danger-500 border-danger-10",
                              } as Record<string, string>)[p.paymentType] as any}
                              className="text-[10px] px-2 py-0.5 capitalize"
                            >
                              {p.paymentType}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center text-sm text-muted-text">
                            {formatDate(p.paidAt)}
                          </TableCell>
                          <TableCell className="text-center">
                            <Link
                              href={`/orders/${p.orderId}`}
                              className="text-secondary-text hover:text-foreground text-sm font-medium"
                            >
                              View Order
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <EmptyState
                  icon={<CreditCard className="h-6 w-6" />}
                  title="No Payments"
                  description="This customer hasn't made any payments yet."
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Measurements */}
        <div>
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Measurements</CardTitle>
              <CardDescription>
                Saved measurement records for {customer.fullName}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {measurements.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Garment</TableHead>
                        <TableHead className="text-center">Chest</TableHead>
                        <TableHead className="text-center">Waist</TableHead>
                        <TableHead className="text-center">Recorded</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {measurements.map((measurement) => (
                        <TableRow key={measurement.id}>
                          <TableCell className="font-medium text-secondary-text">{measurement.garmentType}</TableCell>
                          <TableCell className="text-center text-sm">
                            {measurement.chest ?? "-"} {measurement.unit}
                          </TableCell>
                          <TableCell className="text-center text-sm">
                            {measurement.waist ?? "-"} {measurement.unit}
                          </TableCell>
                          <TableCell className="text-center text-sm text-muted-text">
                            {formatDate(measurement.recordedAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Link
                              href={`/measurements/${measurement.id}`}
                              className="text-secondary-text hover:text-foreground text-sm font-medium"
                            >
                              View
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <EmptyState
                  icon={<Ruler className="h-6 w-6" />}
                  title="No Measurements"
                  description="No measurements recorded for this customer yet."
                  action={
                    <Button variant="navy" onClick={() => setAddMeasurementOpen(true)} className="mt-4">
                      Add First Measurement
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Navigation */}
        <div>
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common tasks for this customer
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <Button
                variant="outline"
                onClick={() => router.push(`/measurements?customer=${customer.id}`)}
                className="w-full flex items-center justify-start gap-3"
              >
                <Users className="h-4 w-4 text-secondary-text" />
                <span>View Measurements</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push(`/orders?customer=${customer.id}`)}
                className="w-full flex items-center justify-start gap-3"
              >
                <ShoppingBag className="h-4 w-4 text-secondary-text" />
                <span>View All Orders</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => setAddPaymentOpen(true)}
                className="w-full flex items-center justify-start gap-3"
                disabled={customerOrders.length === 0}
              >
                <CreditCard className="h-4 w-4 text-secondary-text" />
                <span>{customerOrders.length === 0 ? "No orders to pay" : "Record Payment"}</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push(`/orders/new?customer=${customer.id}`)}
                className="w-full flex items-center justify-start gap-3"
              >
                <Plus className="h-4 w-4 text-secondary-text" />
                <span>Create New Order</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  // Compose email or WhatsApp
                  const phone = customer.phone.replace(/\s/g, "");
                  const message = `Hello ${customer.fullName}, this is Imran Studio.`;
                  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank");
                }}
                className="w-full flex items-center justify-start gap-3"
              >
                <Phone className="h-4 w-4 text-secondary-text" />
                <span>Message on WhatsApp</span>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle>Delete Customer</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate {customer.fullName}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} className="w-fit">
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                await customerService.remove(customer.id);
                toast.success("Customer deactivated");
                setDeleteOpen(false);
                router.push("/customers");
              }}
              className="w-fit"
            >
              Deactivate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CustomerFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        customerToEdit={{
          id: customer.id,
          fullName: customer.fullName,
          phone: customer.phone,
          email: customer.email,
          address: customer.address,
          city: customer.city,
          postalCode: customer.postalCode,
          notes: customer.notes,
        }}
        onSuccess={async () => {
          await loadCustomer();
          toast.success("Customer profile updated");
        }}
      />

      <MeasurementFormDialog
        open={addMeasurementOpen}
        onOpenChange={setAddMeasurementOpen}
        customerId={customer.id}
        onSuccess={async () => {
          await loadCustomer();
          toast.success("Measurement saved");
        }}
      />

      <PaymentFormDialog
        open={addPaymentOpen}
        onOpenChange={setAddPaymentOpen}
        presetOrderId={customerOrders[0]?.id}
        onSuccess={async () => {
          await loadCustomer();
          toast.success("Payment recorded");
        }}
      />
    </DashboardShell>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-accent-gold/10 flex items-center justify-center text-secondary-text">
        {icon}
      </div>
      <div>
        <div className="text-xs font-semibold text-muted-text uppercase tracking-wider">{label}</div>
        <div className="text-sm text-secondary-text">{value}</div>
      </div>
    </div>
  );
}

function StatCardMini({ title, value, icon, iconColor = "navy" }: { title: string; value: React.ReactNode; icon: React.ReactNode; iconColor?: string }) {
  const iconBg = iconColor === "gold" ? "bg-accent-gold/10" : iconColor === "green" ? "bg-success-10" : iconColor === "red" ? "bg-danger-10" : "bg-accent-gold/10";
  const iconText = iconColor === "gold" ? "text-accent-gold" : iconColor === "green" ? "text-success-500" : iconColor === "red" ? "text-danger-500" : "text-secondary-text";

  return (
    <div className="p-4 rounded-xl border border-input-border bg-bg-card shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold text-muted-text uppercase tracking-wider">{title}</div>
          <div className="text-lg font-bold text-foreground mt-1">{value}</div>
        </div>
        <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center ${iconText}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function getOrderStatusConfig(status: string) {
  const config: Record<string, { label: string; variant: string; color: string }> = {
    draft: { label: "Draft", variant: "bg-bg-input text-secondary-text border-input-border", color: "text-muted-text" },
    confirmed: { label: "Confirmed", variant: "bg-accent-gold/10 text-accent-gold border-accent-gold/30", color: "text-accent-gold" },
    in_progress: { label: "In Progress", variant: "bg-accent-gold/10 text-secondary-text border-input-border", color: "text-secondary-text" },
    ready: { label: "Ready for Delivery", variant: "bg-accent-gold/10 text-accent-gold border-accent-gold/30", color: "text-accent-gold" },
    delivered: { label: "Delivered", variant: "bg-success-10 text-success-500 border-success-10", color: "text-success-500" },
    cancelled: { label: "Cancelled", variant: "bg-danger-10 text-danger-500 border-danger-10", color: "text-danger-500" },
  };
  return config[status] || config.draft;
}




