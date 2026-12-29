/**
 * Imran Studio - Demo dataset
 *
 * Fully fictional demo data: 20 customers, 30 clothing orders, measurement
 * history, advance/partial/final payments and delivery records.
 * All records reference real customer / order ids so the modules stay in sync.
 *
 * Dates are generated relative to "today" so the demo always shows upcoming,
 * due-today and overdue work whenever it is opened.
 */

import type { Customer, Measurement, Order, Payment, Delivery } from "@/types";
import type { OrderStatus, PaymentMethod } from "@/types";
import type { GarmentCategory } from "@/types/measurement";

const now = new Date();
const DEMO_TAG = "demo";

function at(daysFromNow: number, hour = 10): Date {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, 0, 0, 0);
  date.setDate(date.getDate() + daysFromNow);
  return date;
}

const iso = (date: Date) => date.toISOString();
const daysAgo = (days: number, hour = 10) => iso(at(-days, hour));

interface CustomerSeed {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  notes: string;
  createdDaysAgo: number;
}

const customerSeeds: CustomerSeed[] = [
  { name: "Aarav Sharma", phone: "+91 98200 11001", email: "aarav.sharma@example.com", address: "12 Marine Drive, Colaba", city: "Mumbai", postalCode: "400005", notes: "Prefers slim-fit suits", createdDaysAgo: 150 },
  { name: "Fatima Sheikh", phone: "+91 98200 11002", email: "fatima.sheikh@example.com", address: "Flat 5B, Bandra West", city: "Mumbai", postalCode: "400050", notes: "Loves embroidered dresses", createdDaysAgo: 138 },
  { name: "Rohan Mehta", phone: "+91 98200 11003", email: "rohan.mehta@example.com", address: "22 Hauz Khas Village", city: "New Delhi", postalCode: "110016", notes: "Regular customer for formal shirts", createdDaysAgo: 126 },
  { name: "Ayesha Khan", phone: "+91 98200 11004", email: "ayesha.khan@example.com", address: "8 Jubilee Hills, Road 36", city: "Hyderabad", postalCode: "500033", notes: "Wedding outfits - plan early", createdDaysAgo: 117 },
  { name: "Vikram Singh", phone: "+91 98200 11005", email: "vikram.singh@example.com", address: "44 Sector 17", city: "Chandigarh", postalCode: "160017", notes: "Business suits only", createdDaysAgo: 109 },
  { name: "Priya Nair", phone: "+91 98200 11006", email: "priya.nair@example.com", address: "3 Indiranagar 100 Feet Road", city: "Bengaluru", postalCode: "560038", notes: "Prefers cotton fabrics", createdDaysAgo: 101 },
  { name: "Imran Qureshi", phone: "+91 98200 11007", email: "imran.qureshi@example.com", address: "17 Civil Lines", city: "Lucknow", postalCode: "226001", notes: "Sherwani for family wedding", createdDaysAgo: 94 },
  { name: "Sneha Patil", phone: "+91 98200 11008", email: "sneha.patil@example.com", address: "9 Koregaon Park", city: "Pune", postalCode: "411001", notes: "Designer blouses", createdDaysAgo: 86 },
  { name: "Arjun Reddy", phone: "+91 98200 11009", email: "arjun.reddy@example.com", address: "21 Banjara Hills", city: "Hyderabad", postalCode: "500034", notes: "First-time customer", createdDaysAgo: 78 },
  { name: "Zoya Ahmed", phone: "+91 98200 11010", email: "zoya.ahmed@example.com", address: "6 C-Scheme", city: "Jaipur", postalCode: "302001", notes: "Pastel colours preferred", createdDaysAgo: 70 },
  { name: "Karan Malhotra", phone: "+91 98200 11011", email: "karan.malhotra@example.com", address: "31 Defence Colony", city: "New Delhi", postalCode: "110024", notes: "Corporate uniform order", createdDaysAgo: 62 },
  { name: "Neha Joshi", phone: "+91 98200 11012", email: "neha.joshi@example.com", address: "14 Vastrapur", city: "Ahmedabad", postalCode: "380015", notes: "Kurta sets for festivals", createdDaysAgo: 55 },
  { name: "Sameer Ali", phone: "+91 98200 11013", email: "sameer.ali@example.com", address: "27 Park Street", city: "Kolkata", postalCode: "700016", notes: "Needs alterations on existing suits", createdDaysAgo: 48 },
  { name: "Ananya Iyer", phone: "+91 98200 11014", email: "ananya.iyer@example.com", address: "5 Adyar, 2nd Main Road", city: "Chennai", postalCode: "600020", notes: "Bridal consultation booked", createdDaysAgo: 41 },
  { name: "Rahul Verma", phone: "+91 98200 11015", email: "rahul.verma@example.com", address: "18 Gomti Nagar", city: "Lucknow", postalCode: "226010", notes: "Trousers and shirts", createdDaysAgo: 34 },
  { name: "Sana Mirza", phone: "+91 98200 11016", email: "sana.mirza@example.com", address: "11 Banjara Hills, Road 12", city: "Hyderabad", postalCode: "500034", notes: "Prefers loose fitting", createdDaysAgo: 27 },
  { name: "Aditya Kulkarni", phone: "+91 98200 11017", email: "aditya.kulkarni@example.com", address: "7 Aundh Road", city: "Pune", postalCode: "411007", notes: "Referral from Rohan Mehta", createdDaysAgo: 20 },
  { name: "Meera Kapoor", phone: "+91 98200 11018", email: "meera.kapoor@example.com", address: "25 Greater Kailash II", city: "New Delhi", postalCode: "110048", notes: "Anniversary lehenga", createdDaysAgo: 13 },
  { name: "Faisal Ansari", phone: "+91 98200 11019", email: "faisal.ansari@example.com", address: "4 Hazratganj", city: "Lucknow", postalCode: "226001", notes: "Walk-in customer", createdDaysAgo: 6 },
  { name: "Ritika Desai", phone: "+91 98200 11020", email: "ritika.desai@example.com", address: "16 Juhu Tara Road", city: "Mumbai", postalCode: "400049", notes: "New customer - trial order", createdDaysAgo: 2 },
];

export const demoCustomers: Customer[] = customerSeeds.map((seed, index) => {
  const id = `cust_${String(index + 1).padStart(3, "0")}`;
  const created = daysAgo(seed.createdDaysAgo);
  return {
    id,
    fullName: seed.name,
    phone: seed.phone,
    email: seed.email,
    address: seed.address,
    city: seed.city,
    postalCode: seed.postalCode,
    notes: seed.notes,
    isActive: true,
    createdAt: created,
    updatedAt: created,
  };
});

interface MeasurementSeed {
  customerIndex: number;
  category: GarmentCategory;
  chest: number;
  shoulder: number;
  sleeveLength: number;
  shirtLength: number;
  neck: number;
  waist: number;
  hip?: number;
  cuff?: number;
  armhole?: number;
  jacketLength?: number;
  notes: string;
  tailorNotes: string;
  fittingPreferences: string;
  recordedDaysAgo: number;
}

const measurementSeeds: MeasurementSeed[] = [
  { customerIndex: 0, category: "Suit", chest: 100, shoulder: 46, sleeveLength: 65, shirtLength: 78, neck: 40, waist: 84, cuff: 15, armhole: 25, jacketLength: 76, notes: "Slim fit preference", tailorNotes: "Taper the waist slightly", fittingPreferences: "Slim", recordedDaysAgo: 140 },
  { customerIndex: 0, category: "Shirt", chest: 100, shoulder: 46, sleeveLength: 64, shirtLength: 79, neck: 40, waist: 84, cuff: 15, notes: "Formal shirts", tailorNotes: "Single cuff", fittingPreferences: "Regular", recordedDaysAgo: 90 },
  { customerIndex: 1, category: "Other", chest: 90, shoulder: 38, sleeveLength: 56, shirtLength: 112, neck: 34, waist: 70, hip: 94, notes: "Embroidered neckline", tailorNotes: "Add ease for comfort", fittingPreferences: "Standard", recordedDaysAgo: 130 },
  { customerIndex: 1, category: "Kurta", chest: 90, shoulder: 38, sleeveLength: 57, shirtLength: 108, neck: 34, waist: 70, notes: "Cotton kurtas", tailorNotes: "Side slits", fittingPreferences: "Comfortable", recordedDaysAgo: 75 },
  { customerIndex: 2, category: "Shirt", chest: 102, shoulder: 47, sleeveLength: 63, shirtLength: 81, neck: 41, waist: 88, cuff: 16, notes: "Regular fit", tailorNotes: "Standard collar", fittingPreferences: "Regular", recordedDaysAgo: 118 },
  { customerIndex: 2, category: "Formal Pant", chest: 102, shoulder: 47, sleeveLength: 63, shirtLength: 100, neck: 41, waist: 88, hip: 100, notes: "Formal trousers", tailorNotes: "No pleats", fittingPreferences: "Regular", recordedDaysAgo: 60 },
  { customerIndex: 3, category: "Other", chest: 86, shoulder: 37, sleeveLength: 55, shirtLength: 120, neck: 33, waist: 66, hip: 92, notes: "Bridal lehenga", tailorNotes: "Heavy embroidery - add ease", fittingPreferences: "Close fit", recordedDaysAgo: 110 },
  { customerIndex: 3, category: "Blazer", chest: 88, shoulder: 38, sleeveLength: 57, shirtLength: 70, neck: 34, waist: 70, armhole: 23, jacketLength: 72, notes: "Reception blazer", tailorNotes: "Structured shoulders", fittingPreferences: "Tailored", recordedDaysAgo: 52 },
  { customerIndex: 4, category: "Suit", chest: 104, shoulder: 48, sleeveLength: 66, shirtLength: 80, neck: 42, waist: 90, cuff: 16, armhole: 26, jacketLength: 78, notes: "Business suits", tailorNotes: "Two-button jacket", fittingPreferences: "Regular", recordedDaysAgo: 100 },
  { customerIndex: 5, category: "Kurta", chest: 88, shoulder: 38, sleeveLength: 56, shirtLength: 106, neck: 34, waist: 68, notes: "Pastel cottons", tailorNotes: "Three-quarter sleeves", fittingPreferences: "Comfortable", recordedDaysAgo: 92 },
  { customerIndex: 6, category: "Suit", chest: 106, shoulder: 49, sleeveLength: 67, shirtLength: 82, neck: 43, waist: 92, cuff: 16, armhole: 27, jacketLength: 80, notes: "Wedding sherwani", tailorNotes: "Long coat style", fittingPreferences: "Close fit", recordedDaysAgo: 85 },
  { customerIndex: 7, category: "Blazer", chest: 90, shoulder: 40, sleeveLength: 58, shirtLength: 72, neck: 35, waist: 74, armhole: 23, jacketLength: 74, notes: "Designer blouses", tailorNotes: "Padded shoulders", fittingPreferences: "Tailored", recordedDaysAgo: 78 },
  { customerIndex: 8, category: "Shirt", chest: 98, shoulder: 45, sleeveLength: 62, shirtLength: 80, neck: 40, waist: 84, cuff: 15, notes: "Casual shirts", tailorNotes: "Slim through waist", fittingPreferences: "Slim", recordedDaysAgo: 70 },
  { customerIndex: 9, category: "Kurta", chest: 92, shoulder: 39, sleeveLength: 58, shirtLength: 110, neck: 35, waist: 72, notes: "Festival kurtas", tailorNotes: "Contrast piping", fittingPreferences: "Standard", recordedDaysAgo: 64 },
  { customerIndex: 10, category: "Shirt", chest: 108, shoulder: 50, sleeveLength: 66, shirtLength: 83, neck: 43, waist: 94, cuff: 17, notes: "Corporate uniforms", tailorNotes: "Bulk order - consistent fit", fittingPreferences: "Regular", recordedDaysAgo: 56 },
  { customerIndex: 11, category: "Kurta", chest: 90, shoulder: 38, sleeveLength: 56, shirtLength: 108, neck: 34, waist: 70, notes: "Festive sets", tailorNotes: "Side pockets", fittingPreferences: "Comfortable", recordedDaysAgo: 50 },
  { customerIndex: 12, category: "Suit", chest: 102, shoulder: 47, sleeveLength: 64, shirtLength: 79, neck: 41, waist: 86, cuff: 15, armhole: 25, jacketLength: 77, notes: "Alteration customer", tailorNotes: "Take in waist by 2 cm", fittingPreferences: "Slim", recordedDaysAgo: 44 },
  { customerIndex: 13, category: "Other", chest: 84, shoulder: 36, sleeveLength: 54, shirtLength: 124, neck: 32, waist: 64, hip: 90, notes: "Bridal consultation", tailorNotes: "Trial fitting required", fittingPreferences: "Custom", recordedDaysAgo: 38 },
  { customerIndex: 14, category: "Trouser", chest: 96, shoulder: 44, sleeveLength: 61, shirtLength: 100, neck: 39, waist: 84, hip: 98, notes: "Office wear", tailorNotes: "Flat front", fittingPreferences: "Regular", recordedDaysAgo: 30 },
  { customerIndex: 15, category: "Other", chest: 88, shoulder: 38, sleeveLength: 55, shirtLength: 116, neck: 34, waist: 70, hip: 92, notes: "Relaxed fit dresses", tailorNotes: "Add extra ease", fittingPreferences: "Loose", recordedDaysAgo: 24 },
  { customerIndex: 16, category: "Shirt", chest: 100, shoulder: 46, sleeveLength: 64, shirtLength: 80, neck: 40, waist: 86, cuff: 15, notes: "Referral customer", tailorNotes: "Cutaway collar", fittingPreferences: "Slim", recordedDaysAgo: 18 },
  { customerIndex: 17, category: "Other", chest: 86, shoulder: 37, sleeveLength: 55, shirtLength: 118, neck: 33, waist: 68, hip: 92, notes: "Anniversary lehenga", tailorNotes: "Gold thread detailing", fittingPreferences: "Fitted", recordedDaysAgo: 11 },
  { customerIndex: 18, category: "Kurta", chest: 98, shoulder: 45, sleeveLength: 61, shirtLength: 112, neck: 39, waist: 84, notes: "Walk-in customer", tailorNotes: "Mandarin collar", fittingPreferences: "Regular", recordedDaysAgo: 5 },
  { customerIndex: 19, category: "Blazer", chest: 88, shoulder: 39, sleeveLength: 57, shirtLength: 71, neck: 34, waist: 70, armhole: 22, jacketLength: 73, notes: "Trial order", tailorNotes: "Soft shoulders", fittingPreferences: "Tailored", recordedDaysAgo: 1 },
];

export const demoMeasurements: Measurement[] = measurementSeeds.map((seed, index) => {
  const customer = demoCustomers[seed.customerIndex];
  const recorded = daysAgo(seed.recordedDaysAgo);
  return {
    id: `meas_${String(index + 1).padStart(3, "0")}`,
    customerId: customer.id,
    customerName: customer.fullName,
    garmentType: seed.category,
    unit: "cm",
    chest: seed.chest,
    shoulder: seed.shoulder,
    sleeveLength: seed.sleeveLength,
    shirtLength: seed.shirtLength,
    neck: seed.neck,
    waist: seed.waist,
    hip: seed.hip,
    cuff: seed.cuff,
    armhole: seed.armhole,
    jacketLength: seed.jacketLength,
    notes: seed.notes,
    tailorNotes: seed.tailorNotes,
    fittingPreferences: seed.fittingPreferences,
    recordedAt: recorded,
    updatedAt: recorded,
  };
});

/** Pick the most recent measurement that matches a garment category. */
function measurementFor(customerIndex: number, category: GarmentCategory): string | undefined {
  const customer = demoCustomers[customerIndex];
  const matches = demoMeasurements
    .filter((measurement) => measurement.customerId === customer.id && measurement.garmentType === category)
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  return matches[0]?.id;
}

type PaymentPlan = "full" | "partial" | "unpaid" | "refunded";

interface OrderSeed {
  customerIndex: number;
  garmentType: string;
  category: GarmentCategory;
  amount: number;
  status: OrderStatus;
  createdDaysAgo: number;
  expectedInDays: number;
  actualOffset?: number;
  plan: PaymentPlan;
  notes: string;
}

const orderSeeds: OrderSeed[] = [
  { customerIndex: 0, garmentType: "Men's Suit", category: "Suit", amount: 18500, status: "delivered", createdDaysAgo: 58, expectedInDays: -49, actualOffset: -47, plan: "full", notes: "Client happy with the fit" },
  { customerIndex: 1, garmentType: "Women's Dress", category: "Other", amount: 12000, status: "delivered", createdDaysAgo: 52, expectedInDays: -42, actualOffset: -41, plan: "full", notes: "Embroidered neckline completed" },
  { customerIndex: 2, garmentType: "Formal Shirt", category: "Shirt", amount: 3500, status: "delivered", createdDaysAgo: 47, expectedInDays: -38, actualOffset: -39, plan: "full", notes: "Delivered early" },
  { customerIndex: 3, garmentType: "Wedding Lehenga", category: "Other", amount: 45000, status: "delivered", createdDaysAgo: 44, expectedInDays: -30, actualOffset: -29, plan: "full", notes: "Wedding outfit delivered" },
  { customerIndex: 4, garmentType: "Men's Suit", category: "Suit", amount: 22000, status: "delivered", createdDaysAgo: 40, expectedInDays: -24, actualOffset: -24, plan: "full", notes: "Two-piece navy suit" },
  { customerIndex: 5, garmentType: "Cotton Kurta", category: "Kurta", amount: 5500, status: "delivered", createdDaysAgo: 36, expectedInDays: -20, actualOffset: -18, plan: "full", notes: "Delivered after minor alteration" },
  { customerIndex: 6, garmentType: "Wedding Sherwani", category: "Suit", amount: 38000, status: "delivered", createdDaysAgo: 34, expectedInDays: -14, actualOffset: -13, plan: "full", notes: "Sherwani delivered before function" },
  { customerIndex: 7, garmentType: "Designer Blazer", category: "Blazer", amount: 12500, status: "delivered", createdDaysAgo: 30, expectedInDays: -9, actualOffset: -8, plan: "full", notes: "Reception blazer" },
  { customerIndex: 8, garmentType: "Casual Shirt", category: "Shirt", amount: 4200, status: "delivered", createdDaysAgo: 26, expectedInDays: -5, actualOffset: -6, plan: "full", notes: "Delivered ahead of schedule" },
  { customerIndex: 9, garmentType: "Festive Kurta", category: "Kurta", amount: 6500, status: "delivered", createdDaysAgo: 22, expectedInDays: -2, actualOffset: -1, plan: "full", notes: "Piping detail appreciated" },
  { customerIndex: 10, garmentType: "Corporate Shirts", category: "Shirt", amount: 25000, status: "ready", createdDaysAgo: 18, expectedInDays: -3, plan: "partial", notes: "Bulk order ready for dispatch" },
  { customerIndex: 11, garmentType: "Festive Kurta Set", category: "Kurta", amount: 4800, status: "ready", createdDaysAgo: 16, expectedInDays: -1, plan: "partial", notes: "Final fitting done" },
  { customerIndex: 12, garmentType: "Suit Alteration", category: "Suit", amount: 1800, status: "ready", createdDaysAgo: 12, expectedInDays: 1, plan: "full", notes: "Alteration complete" },
  { customerIndex: 13, garmentType: "Bridal Lehenga", category: "Other", amount: 52000, status: "ready", createdDaysAgo: 14, expectedInDays: 4, plan: "partial", notes: "Second trial approved" },
  { customerIndex: 14, garmentType: "Formal Trousers", category: "Trouser", amount: 3200, status: "in_progress", createdDaysAgo: 10, expectedInDays: -4, plan: "full", notes: "Paid in full - running behind schedule" },
  { customerIndex: 15, garmentType: "Relaxed Kurta", category: "Kurta", amount: 3800, status: "in_progress", createdDaysAgo: 9, expectedInDays: 2, plan: "partial", notes: "Stitching in progress" },
  { customerIndex: 16, garmentType: "Formal Shirt", category: "Shirt", amount: 2800, status: "in_progress", createdDaysAgo: 8, expectedInDays: 6, plan: "partial", notes: "Collar and cuffs attached" },
  { customerIndex: 17, garmentType: "Anniversary Lehenga", category: "Other", amount: 28000, status: "in_progress", createdDaysAgo: 7, expectedInDays: 10, plan: "partial", notes: "Hand embroidery underway" },
  { customerIndex: 18, garmentType: "Cotton Kurta", category: "Kurta", amount: 3200, status: "in_progress", createdDaysAgo: 6, expectedInDays: -2, plan: "unpaid", notes: "Walk-in order, advance pending" },
  { customerIndex: 19, garmentType: "Trial Blazer", category: "Blazer", amount: 9500, status: "in_progress", createdDaysAgo: 4, expectedInDays: 8, plan: "partial", notes: "First order from new customer" },
  { customerIndex: 0, garmentType: "Formal Shirt", category: "Shirt", amount: 4200, status: "confirmed", createdDaysAgo: 5, expectedInDays: 12, plan: "partial", notes: "Repeat customer - two shirts" },
  { customerIndex: 2, garmentType: "Formal Trousers", category: "Formal Pant", amount: 3800, status: "confirmed", createdDaysAgo: 5, expectedInDays: 9, plan: "unpaid", notes: "Awaiting fabric selection" },
  { customerIndex: 5, garmentType: "Summer Kurta", category: "Kurta", amount: 4500, status: "confirmed", createdDaysAgo: 4, expectedInDays: 15, plan: "partial", notes: "Cotton fabric chosen" },
  { customerIndex: 7, garmentType: "Formal Blazer", category: "Blazer", amount: 14000, status: "confirmed", createdDaysAgo: 3, expectedInDays: 18, plan: "partial", notes: "Structured shoulder requested" },
  { customerIndex: 10, garmentType: "Corporate Shirts", category: "Shirt", amount: 18000, status: "confirmed", createdDaysAgo: 2, expectedInDays: 20, plan: "partial", notes: "Second batch of uniforms" },
  { customerIndex: 15, garmentType: "Evening Dress", category: "Other", amount: 0, status: "draft", createdDaysAgo: 1, expectedInDays: 30, plan: "unpaid", notes: "Measurements and fabric pending" },
  { customerIndex: 18, garmentType: "Men's Suit", category: "Suit", amount: 0, status: "draft", createdDaysAgo: 1, expectedInDays: 28, plan: "unpaid", notes: "Consultation booked for next week" },
  { customerIndex: 4, garmentType: "Reception Suit", category: "Suit", amount: 16500, status: "cancelled", createdDaysAgo: 20, expectedInDays: 5, plan: "refunded", notes: "Customer cancelled - advance refunded" },
  { customerIndex: 9, garmentType: "Bridal Dress", category: "Other", amount: 21000, status: "cancelled", createdDaysAgo: 15, expectedInDays: 9, plan: "refunded", notes: "Event postponed - order cancelled" },
  { customerIndex: 1, garmentType: "Festive Kurta", category: "Kurta", amount: 5200, status: "delivered", createdDaysAgo: 32, expectedInDays: -11, actualOffset: -10, plan: "full", notes: "Repeat order delivered" },
];

export const demoOrders: Order[] = orderSeeds.map((seed, index) => {
  const customer = demoCustomers[seed.customerIndex];
  const created = iso(at(-seed.createdDaysAgo, 11));
  const expected = iso(at(seed.expectedInDays, 17));
  const actual = seed.actualOffset !== undefined ? iso(at(seed.actualOffset, 15)) : undefined;
  return {
    id: `ord_${String(index + 1).padStart(3, "0")}`,
    orderNumber: `IMR-${new Date().getFullYear()}-${1001 + index}`,
    customerId: customer.id,
    garmentType: seed.garmentType,
    measurementId: measurementFor(seed.customerIndex, seed.category),
    status: seed.status,
    expectedDelivery: expected,
    actualDelivery: actual,
    totalAmount: seed.amount,
    depositAmount: 0,
    totalPaid: 0,
    outstanding: 0,
    paymentStatus: "unpaid",
    notes: seed.notes,
    createdAt: created,
    updatedAt: actual ?? created,
  };
});

const methodCycle: PaymentMethod[] = ["cash", "upi", "bank", "card", "online"];

let receiptCounter = 1001;
function nextReceipt(): string {
  const receipt = `RCP-${new Date().getFullYear()}-${receiptCounter}`;
  receiptCounter += 1;
  return receipt;
}

function buildPayment(
  order: Order,
  customer: Customer,
  amount: number,
  type: Payment["paymentType"],
  paidAt: string,
  note: string,
  method: PaymentMethod
): Payment {
  return {
    id: `pay_${String(receiptCounter).padStart(3, "0")}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerName: customer.fullName,
    customerPhone: customer.phone,
    amount,
    method,
    paymentType: type,
    paidAt,
    receiptNumber: nextReceipt(),
    transactionReference:
      method === "cash" ? "" : `${method.toUpperCase()}-${100000 + receiptCounter}`,
    notes: note,
    isRefunded: false,
  };
}

export const demoPayments: Payment[] = (() => {
  const records: Payment[] = [];
  orderSeeds.forEach((seed, index) => {
    const order = demoOrders[index];
    const customer = demoCustomers[seed.customerIndex];
    if (seed.amount <= 0 || seed.plan === "unpaid") {
      order.depositAmount = 0;
      return;
    }

    const method = methodCycle[index % methodCycle.length];
    const advance = Math.round(seed.amount * 0.4);
    const createdDate = new Date(order.createdAt);

    if (seed.plan === "full") {
      const advanceAt = iso(new Date(createdDate.getTime() + 2 * 3600 * 1000));
      const finalAt = order.actualDelivery
        ? iso(new Date(new Date(order.actualDelivery).getTime() - 2 * 3600 * 1000))
        : iso(new Date(createdDate.getTime() + 5 * 86400000));
      records.push(buildPayment(order, customer, advance, "advance", advanceAt, "Booking advance", method));
      records.push(
        buildPayment(order, customer, seed.amount - advance, "final", finalAt, "Final payment on delivery", "cash")
      );
      order.depositAmount = advance;
    } else if (seed.plan === "partial") {
      const advanceAt = iso(new Date(createdDate.getTime() + 3 * 3600 * 1000));
      records.push(buildPayment(order, customer, advance, "advance", advanceAt, "Advance payment", method));
      if (index % 3 === 0) {
        const extra = Math.round(seed.amount * 0.2);
        const extraAt = iso(new Date(createdDate.getTime() + 3 * 86400000));
        records.push(buildPayment(order, customer, extra, "partial", extraAt, "Part payment received", "upi"));
      }
      order.depositAmount = advance;
    } else if (seed.plan === "refunded") {
      const advanceAt = iso(new Date(createdDate.getTime() + 4 * 3600 * 1000));
      const refundedPayment = buildPayment(
        order,
        customer,
        advance,
        "refund",
        iso(new Date(createdDate.getTime() + 3 * 86400000)),
        "Advance refunded - order cancelled",
        method
      );
      refundedPayment.isRefunded = true;
      refundedPayment.refundedAt = refundedPayment.paidAt;
      records.push(refundedPayment);
      order.depositAmount = 0;
    }
  });

  // Derive the shared payment fields on each order from the payment records.
  for (const order of demoOrders) {
    const orderPayments = records.filter((payment) => payment.orderId === order.id && !payment.isRefunded);
    const totalPaid = orderPayments.reduce((sum, payment) => sum + payment.amount, 0);
    order.totalPaid = totalPaid;
    order.outstanding = Math.max(0, order.totalAmount - totalPaid);
    if (order.totalAmount <= 0) {
      order.paymentStatus = "unpaid";
    } else if (totalPaid >= order.totalAmount) {
      order.paymentStatus = "paid";
    } else if (totalPaid > 0) {
      order.paymentStatus = "partial";
    } else {
      order.paymentStatus = "unpaid";
    }
  }

  return records;
})();

export const demoDeliveries: Delivery[] = demoOrders
  .map((order) => {
    const customer = demoCustomers.find((item) => item.id === order.customerId);
    if (!customer) return null;
    if (order.status === "cancelled" || order.status === "draft") return null;

    const delivered = order.status === "delivered";
    return {
      id: `del_${order.id.slice(4)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: customer.fullName,
      customerPhone: customer.phone,
      deliveryAddress: `${customer.address ?? ""}, ${customer.city ?? ""}`,
      expectedDelivery: order.expectedDelivery,
      actualDelivery: order.actualDelivery,
      status: delivered ? "delivered" : "pending",
      notes: delivered ? "Delivered and confirmed with customer" : "Scheduled from order delivery date",
    } as Delivery;
  })
  .filter((delivery): delivery is Delivery => delivery !== null);

export const demoMeta = {
  tag: DEMO_TAG,
  version: 1,
  generatedAt: iso(now),
  counts: {
    customers: demoCustomers.length,
    measurements: demoMeasurements.length,
    orders: demoOrders.length,
    payments: demoPayments.length,
    deliveries: demoDeliveries.length,
  },
};
