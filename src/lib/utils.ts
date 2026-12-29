import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-PK", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`;
  return `In ${diffDays} days`;
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `IMR-${year}-${random}`;
}

export function generateReceiptNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `RCP-${year}-${random}`;
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

export function getDaysRemaining(expectedDelivery: string): number {
  const now = new Date();
  const deliveryDate = new Date(expectedDelivery);
  const diffDays = Math.ceil(
    (deliveryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays;
}

export function isOverdue(expectedDelivery: string): boolean {
  return getDaysRemaining(expectedDelivery) < 0;
}

export function getOrderStatusConfig(status: string): { label: string; variant: "secondary" | "gold" | "green" | "red" | "amber" | "blue" | "default" | "destructive" | "outline"; color: string } {
  const config: Record<string, { label: string; variant: "secondary" | "gold" | "green" | "red" | "amber" | "blue" | "default" | "destructive" | "outline"; color: string }> = {
    draft: { label: "Draft", variant: "secondary", color: "bg-bg-input" },
    confirmed: { label: "Confirmed", variant: "gold", color: "text-accent-gold" },
    in_progress: { label: "In Progress", variant: "gold", color: "text-accent-gold" },
    ready: { label: "Ready for Delivery", variant: "gold", color: "text-accent-gold" },
    delivered: { label: "Delivered", variant: "green", color: "text-success-500" },
    cancelled: { label: "Cancelled", variant: "red", color: "text-danger-500" },
  };
  return (config[status] || config.draft) as { label: string; variant: "secondary" | "gold" | "green" | "red" | "amber" | "blue" | "default" | "destructive" | "outline"; color: string };
}

export function getPaymentStatusBadge(status: string): { label: string; variant: "secondary" | "gold" | "green" | "red" | "amber" | "blue" | "default" | "destructive" | "outline" } {
  const config: Record<string, { label: string; variant: "secondary" | "gold" | "green" | "red" | "amber" | "blue" | "default" | "destructive" | "outline" }> = {
    unpaid: { label: "Unpaid", variant: "red" },
    partial: { label: "Partial", variant: "amber" },
    paid: { label: "Paid", variant: "green" },
  };
  return (config[status] || config.unpaid) as { label: string; variant: "secondary" | "gold" | "green" | "red" | "amber" | "blue" | "default" | "destructive" | "outline" };
}
