/**
 * Imran Studio - Design Tokens & Constants
 * Luxury Black & Gold Theme
 */

import type { MeasurementUnit } from "@/types/measurement";

export const COLORS = {
  // Luxury Black & Gold
  background: {
    primary: "#171717", // Deep Charcoal
    secondary: "#222222", // Dark Graphite
    sidebar: "#111111", // Rich Black
    card: "#2A2A2A", // Charcoal Grey
    input: "#303030", // Graphite
    table: "#222222", // Dark Graphite
    modal: "#222222", // Dark Graphite
    footer: "#111111", // Rich Black
  },
  // Luxury Gold
  gold: {
    50: "#fdfbf3",
    100: "#f7efd9",
    200: "#f0e3b1",
    300: "#e9d789",
    400: "#e2cb60",
    500: "#D4AF37", // Primary Gold - Luxury Gold
    600: "#E5C45A", // Button Hover - Light Gold
    700: "#937a24",
    800: "#73611d",
    900: "#584917",
  },
  champagne: "#C5A572",
  text: {
    primary: "#F5F1E8", // Warm White
    secondary: "#B8B8B8", // Soft Grey
    muted: "#8A8A8A",
    button: "#171717", // Deep Black
  },
  border: "#3A3A3A", // Dark Grey

  /* Semantic Colors */
  success: "#22C55E", // Emerald Green
  warning: "#F59E0B", // Amber
  danger: "#EF4444", // Soft Red
} as const;

export const APP_NAME = "Imran Studio";
export const APP_TAGLINE = "Premium Custom Tailoring";

export const ORDER_STATUS = [
  { value: "draft", label: "Draft", color: "border-input-border text-secondary-text bg-bg-input" },
  { value: "confirmed", label: "Confirmed", color: "bg-accent-gold/10 text-accent-gold border-accent-gold/30" },
  { value: "in_progress", label: "In Progress", color: "bg-accent-gold/10 text-accent-gold border-accent-gold/30" },
  { value: "ready", label: "Ready for Delivery", color: "bg-accent-gold/10 text-accent-gold border-accent-gold/30" },
  { value: "delivered", label: "Delivered", color: "bg-success-10 text-success-500 border-success-10" },
  { value: "cancelled", label: "Cancelled", color: "bg-danger-10 text-danger-500 border-danger-10" },
] as const;

export const PAYMENT_STATUS = [
  { value: "unpaid", label: "Unpaid", color: "bg-danger-10 text-danger-500 border-danger-10" },
  { value: "partial", label: "Partial", color: "bg-warning-10 text-warning-700 border-warning-10" },
  { value: "paid", label: "Paid", color: "bg-success-10 text-success-500 border-success-10" },
] as const;

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank", label: "Bank Transfer" },
  { value: "online", label: "Online Payment" },
] as const;

export const GARMENT_TYPES = [
  "Men's Suit",
  "Women's Dress",
  "Shirt",
  "Trousers",
  "Kurta",
  "Blazer",
  "Skirt",
  "Coat",
  "Other",
] as const;

export const MEASUREMENT_CATEGORIES: GarmentCategory[] = [
  "Shirt",
  "T-Shirt",
  "Trouser",
  "Formal Pant",
  "Kurta",
  "Suit",
  "Blazer",
  "Other",
];

export const MEASUREMENT_UNITS: MeasurementUnit[] = ["cm", "inches"];

export const UPPER_BODY_FIELDS = [
  { key: "chest", label: "Chest", placeholder: "e.g. 40" },
  { key: "shoulder", label: "Shoulder", placeholder: "e.g. 18" },
  { key: "sleeveLength", label: "Sleeve Length", placeholder: "e.g. 25" },
  { key: "shirtLength", label: "Shirt Length", placeholder: "e.g. 30" },
  { key: "neck", label: "Neck", placeholder: "e.g. 15" },
  { key: "waist", label: "Waist", placeholder: "e.g. 34" },
  { key: "cuff", label: "Cuff", placeholder: "e.g. 9" },
  { key: "armhole", label: "Armhole", placeholder: "e.g. 18" },
];

export const LOWER_BODY_FIELDS = [
  { key: "waist", label: "Waist", placeholder: "e.g. 34" },
  { key: "hip", label: "Hip", placeholder: "e.g. 40" },
  { key: "thigh", label: "Thigh", placeholder: "e.g. 22" },
  { key: "knee", label: "Knee", placeholder: "e.g. 16" },
  { key: "bottom", label: "Bottom", placeholder: "e.g. 18" },
  { key: "inseam", label: "Inseam", placeholder: "e.g. 32" },
  { key: "outseam", label: "Outseam", placeholder: "e.g. 42" },
  { key: "rise", label: "Rise", placeholder: "e.g. 12" },
];

export const SUIT_BLAZER_FIELDS = [
  { key: "chest", label: "Chest", placeholder: "e.g. 42" },
  { key: "shoulder", label: "Shoulder", placeholder: "e.g. 19" },
  { key: "sleeveLength", label: "Sleeve Length", placeholder: "e.g. 26" },
  { key: "jacketLength", label: "Jacket Length", placeholder: "e.g. 32" },
  { key: "waist", label: "Waist", placeholder: "e.g. 36" },
  { key: "neck", label: "Neck", placeholder: "e.g. 16" },
  { key: "armhole", label: "Armhole", placeholder: "e.g. 19" },
];

export type GarmentCategory =
  | "Shirt"
  | "T-Shirt"
  | "Trouser"
  | "Formal Pant"
  | "Kurta"
  | "Suit"
  | "Blazer"
  | "Other";

export const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  customers: "Customers",
  measurements: "Measurements",
  orders: "Orders",
  tracking: "Order Tracking",
  deliveries: "Deliveries",
  payments: "Payments",
  reports: "Reports",
  settings: "Settings",
};

export const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: "LayoutDashboard", href: "/dashboard" },
  { key: "customers", label: "Customers", icon: "Users", href: "/customers" },
  { key: "measurements", label: "Measurements", icon: "Ruler", href: "/measurements" },
  { key: "orders", label: "Orders", icon: "ShoppingBag", href: "/orders" },
  { key: "tracking", label: "Order Tracking", icon: "Ship", href: "/tracking" },
  { key: "deliveries", label: "Deliveries", icon: "Truck", href: "/deliveries" },
  { key: "payments", label: "Payments", icon: "CreditCard", href: "/payments" },
  { key: "reports", label: "Reports", icon: "BarChart", href: "/reports" },
  { key: "settings", label: "Settings", icon: "Settings", href: "/settings" },
] as const;
