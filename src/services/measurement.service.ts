import { measurementsApi, customersApi } from "@/lib/api-client";
import type { Measurement, MeasurementFormInput } from "@/types/measurement";
import type { Customer } from "@/types/customer";

function mapApiMeasurement(apiMeasurement: any): Measurement {
  return {
    id: apiMeasurement.id,
    customerId: apiMeasurement.customer_id,
    customerName: apiMeasurement.customer_name,
    garmentType: apiMeasurement.garment_type,
    unit: apiMeasurement.unit,
    chest: apiMeasurement.chest,
    shoulder: apiMeasurement.shoulder,
    sleeveLength: apiMeasurement.sleeve_length,
    shirtLength: apiMeasurement.shirt_length,
    neck: apiMeasurement.neck,
    waist: apiMeasurement.waist,
    cuff: apiMeasurement.cuff,
    armhole: apiMeasurement.armhole,
    hip: apiMeasurement.hip,
    thigh: apiMeasurement.thigh,
    knee: apiMeasurement.knee,
    bottom: apiMeasurement.bottom,
    inseam: apiMeasurement.inseam,
    outseam: apiMeasurement.outseam,
    rise: apiMeasurement.rise,
    jacketLength: apiMeasurement.jacket_length,
    customFields: apiMeasurement.custom_fields ? JSON.parse(apiMeasurement.custom_fields) : undefined,
    notes: apiMeasurement.notes,
    tailorNotes: apiMeasurement.tailor_notes,
    fittingPreferences: apiMeasurement.fitting_preferences,
    recordedAt: apiMeasurement.recorded_at,
    updatedAt: apiMeasurement.updated_at,
  };
}

export const measurementService = {
  async list(): Promise<Measurement[]> {
    const result = await measurementsApi.list();
    return (result || []).map(mapApiMeasurement);
  },

  async get(id: string): Promise<Measurement | undefined> {
    if (!id) return undefined;
    try {
      const measurement = await measurementsApi.get(id);
      return mapApiMeasurement(measurement);
    } catch {
      return undefined;
    }
  },

  async listByCustomer(customerId: string): Promise<Measurement[]> {
    if (!customerId) return [];
    const result = await measurementsApi.list({ customerId });
    return (result || []).map(mapApiMeasurement);
  },

  async create(input: MeasurementFormInput): Promise<Measurement> {
    if (!input.customerId) {
      throw new Error("Please select a customer");
    }
    const customerResult = await customersApi.get(input.customerId);
    const customerName = customerResult?.full_name;
    if (!customerName) {
      throw new Error("Customer not found. It may have been removed.");
    }
    if (!input.garmentType) {
      throw new Error("Garment type is required");
    }

    const measurement = await measurementsApi.create({
      customer_id: input.customerId,
      garment_type: input.garmentType,
      unit: input.unit,
      chest: input.chest,
      shoulder: input.shoulder,
      sleeve_length: input.sleeveLength,
      shirt_length: input.shirtLength,
      neck: input.neck,
      waist: input.waist,
      cuff: input.cuff,
      armhole: input.armhole,
      hip: input.hip,
      thigh: input.thigh,
      knee: input.knee,
      bottom: input.bottom,
      inseam: input.inseam,
      outseam: input.outseam,
      rise: input.rise,
      jacket_length: input.jacketLength,
      custom_fields: input.customFields ? JSON.stringify(input.customFields) : "{}",
      notes: input.notes,
      tailor_notes: input.tailorNotes,
      fitting_preferences: input.fittingPreferences,
    });

    return mapApiMeasurement(measurement);
  },

  async update(id: string, input: Partial<MeasurementFormInput>): Promise<Measurement | null> {
    try {
      const updateData: any = {};
      if (input.customerId) updateData.customer_id = input.customerId;
      if (input.garmentType) updateData.garment_type = input.garmentType;
      if (input.unit) updateData.unit = input.unit;
      if (input.chest !== undefined) updateData.chest = input.chest;
      if (input.shoulder !== undefined) updateData.shoulder = input.shoulder;
      if (input.sleeveLength !== undefined) updateData.sleeve_length = input.sleeveLength;
      if (input.shirtLength !== undefined) updateData.shirt_length = input.shirtLength;
      if (input.neck !== undefined) updateData.neck = input.neck;
      if (input.waist !== undefined) updateData.waist = input.waist;
      if (input.cuff !== undefined) updateData.cuff = input.cuff;
      if (input.armhole !== undefined) updateData.armhole = input.armhole;
      if (input.hip !== undefined) updateData.hip = input.hip;
      if (input.thigh !== undefined) updateData.thigh = input.thigh;
      if (input.knee !== undefined) updateData.knee = input.knee;
      if (input.bottom !== undefined) updateData.bottom = input.bottom;
      if (input.inseam !== undefined) updateData.inseam = input.inseam;
      if (input.outseam !== undefined) updateData.outseam = input.outseam;
      if (input.rise !== undefined) updateData.rise = input.rise;
      if (input.jacketLength !== undefined) updateData.jacket_length = input.jacketLength;
      if (input.customFields !== undefined) updateData.custom_fields = JSON.stringify(input.customFields);
      if (input.notes !== undefined) updateData.notes = input.notes;
      if (input.tailorNotes !== undefined) updateData.tailor_notes = input.tailorNotes;
      if (input.fittingPreferences !== undefined) updateData.fitting_preferences = input.fittingPreferences;

      const measurement = await measurementsApi.update(id, updateData);
      return mapApiMeasurement(measurement);
    } catch {
      return null;
    }
  },

  async remove(id: string): Promise<boolean> {
    try {
      await measurementsApi.delete(id);
      return true;
    } catch {
      return false;
    }
  },

  async getStats() {
    const result = await measurementsApi.list();
    const measurements: Measurement[] = (result || []).map(mapApiMeasurement);
    const total = measurements.length;
    const byCategory = measurements.reduce(
      (acc, m) => {
        acc[m.garmentType] = (acc[m.garmentType] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );
    return { total, byCategory };
  },
};
