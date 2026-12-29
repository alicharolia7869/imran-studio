import { z } from "zod";

export const customerSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  address: z.string().optional(),
  notes: z.string().optional(),
});

export const measurementSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  garmentType: z.string().min(1, "Garment type is required"),
  unit: z.enum(["cm", "inches"]),
  chest: z.coerce.number().optional(),
  shoulder: z.coerce.number().optional(),
  sleeveLength: z.coerce.number().optional(),
  shirtLength: z.coerce.number().optional(),
  neck: z.coerce.number().optional(),
  waist: z.coerce.number().optional(),
  cuff: z.coerce.number().optional(),
  armhole: z.coerce.number().optional(),
  hip: z.coerce.number().optional(),
  thigh: z.coerce.number().optional(),
  knee: z.coerce.number().optional(),
  bottom: z.coerce.number().optional(),
  inseam: z.coerce.number().optional(),
  outseam: z.coerce.number().optional(),
  rise: z.coerce.number().optional(),
  jacketLength: z.coerce.number().optional(),
  notes: z.string().optional(),
  tailorNotes: z.string().optional(),
  fittingPreferences: z.string().optional(),
});

export const orderSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  garmentType: z.string().min(1, "Garment type is required"),
  measurementId: z.string().optional(),
  status: z.string().min(1, "Status is required"),
  expectedDelivery: z.string().min(1, "Expected delivery date is required"),
  totalAmount: z.coerce.number().min(0, "Total amount must be positive"),
  depositAmount: z.coerce.number().min(0, "Deposit must be positive"),
  notes: z.string().optional(),
});

export const paymentSchema = z.object({
  orderId: z.string().min(1, "Order is required"),
  amount: z.coerce.number().min(1, "Amount must be greater than zero"),
  method: z.string().min(1, "Payment method is required"),
  paymentType: z.string().min(1, "Payment type is required"),
  paidAt: z.string().min(1, "Payment date is required"),
  transactionReference: z.string().optional(),
  notes: z.string().optional(),
});

export type CustomerFormValues = z.infer<typeof customerSchema>;
export type MeasurementFormValues = z.infer<typeof measurementSchema>;
export type OrderFormValues = z.infer<typeof orderSchema>;
export type PaymentFormValues = z.infer<typeof paymentSchema>;
