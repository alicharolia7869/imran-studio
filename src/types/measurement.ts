/**
 * Measurement domain type
 * Supports category-specific fields, unit tracking, and measurement history
 */

export type MeasurementUnit = "cm" | "inches";

export type GarmentCategory =
  | "Shirt"
  | "T-Shirt"
  | "Trouser"
  | "Formal Pant"
  | "Kurta"
  | "Suit"
  | "Blazer"
  | "Other";

export interface CustomMeasurementField {
  key: string;
  label: string;
  value: number;
}

export interface Measurement {
  id: string;
  customerId: string;
  customerName?: string;
  garmentType: GarmentCategory;
  unit: MeasurementUnit;

  // Upper body fields
  chest?: number;
  shoulder?: number;
  sleeveLength?: number;
  shirtLength?: number;
  neck?: number;
  waist?: number;
  cuff?: number;
  armhole?: number;

  // Lower body fields
  hip?: number;
  thigh?: number;
  knee?: number;
  bottom?: number;
  inseam?: number;
  outseam?: number;
  rise?: number;

  // Suit/Blazer specific
  jacketLength?: number;

  // Custom fields for any additional measurements
  customFields?: CustomMeasurementField[];

  notes?: string;
  tailorNotes?: string;
  fittingPreferences?: string;

  recordedAt: string;
  updatedAt: string;
}

export interface MeasurementFormInput {
  customerId: string;
  garmentType: GarmentCategory;
  unit: MeasurementUnit;
  chest?: number;
  shoulder?: number;
  sleeveLength?: number;
  shirtLength?: number;
  neck?: number;
  waist?: number;
  cuff?: number;
  armhole?: number;
  hip?: number;
  thigh?: number;
  knee?: number;
  bottom?: number;
  inseam?: number;
  outseam?: number;
  rise?: number;
  jacketLength?: number;
  customFields?: CustomMeasurementField[];
  notes?: string;
  tailorNotes?: string;
  fittingPreferences?: string;
}

export interface MeasurementSummary {
  id: string;
  customerId: string;
  customerName: string;
  garmentType: string;
  unit: MeasurementUnit;
  recordedAt: string;
}
