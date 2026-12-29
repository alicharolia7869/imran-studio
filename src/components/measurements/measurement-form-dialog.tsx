"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectItem, SelectTrigger, SelectContent, SelectValue } from "@/components/ui/select";
import { FormField } from "@/components/ui/form";
import { Ruler } from "lucide-react";
import { toast } from "sonner";
import { measurementService } from "@/services/measurement.service";
import { customerService } from "@/services/customer.service";
import { cn } from "@/lib/utils";
import type { GarmentCategory, MeasurementUnit } from "@/types/measurement";

const measurementFormSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  garmentType: z.string().min(1, "Garment category is required"),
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

type MeasurementFormValues = z.infer<typeof measurementFormSchema>;

interface MeasurementFieldProps {
  key: string;
  label: string;
  placeholder: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}

function MeasurementField({
  fieldKey,
  label,
  placeholder,
  value,
  onChange,
}: MeasurementFieldProps & { fieldKey: string }) {
  return (
    <FormField
      name={fieldKey}
      label={label}
      error=""
    >
      <Input
        type="number"
        step="0.1"
        min={0}
        placeholder={placeholder}
        value={value ?? ""}
        onChange={(e) => {
          const val = e.target.value;
          onChange(val === "" ? undefined : parseFloat(val));
        }}
        className="w-full"
      />
    </FormField>
  );
}

interface MeasurementFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId?: string;
  onSuccess: () => void;
}

export function MeasurementFormDialog({
  open,
  onOpenChange,
  customerId: presetCustomerId,
  onSuccess,
}: MeasurementFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [customFields, setCustomFields] = React.useState<Array<{ key: string; label: string; value: number }>>([]);
  const [customFieldInput, setCustomFieldInput] = React.useState<{ key: string; value: string }>({ key: "", value: "" });

  const [customers, setCustomers] = React.useState<Array<{ id: string; fullName: string }>>([]);

  React.useEffect(() => {
    customerService.list().then((list) => {
      setCustomers(list.map((c) => ({ id: c.id, fullName: c.fullName })));
    });
  }, []);

  const form = useForm<MeasurementFormValues>({
    resolver: zodResolver(measurementFormSchema) as any,
    defaultValues: {
      customerId: presetCustomerId ?? "",
      garmentType: "Shirt",
      unit: "cm" as const,
    },
  });

  const UPPER_BODY_FIELDS = [
    { fieldKey: "chest", label: "Chest", placeholder: "e.g. 40" },
    { fieldKey: "shoulder", label: "Shoulder", placeholder: "e.g. 18" },
    { fieldKey: "sleeveLength", label: "Sleeve Length", placeholder: "e.g. 25" },
    { fieldKey: "shirtLength", label: "Shirt Length", placeholder: "e.g. 30" },
    { fieldKey: "neck", label: "Neck", placeholder: "e.g. 15" },
    { fieldKey: "waist", label: "Waist", placeholder: "e.g. 34" },
    { fieldKey: "cuff", label: "Cuff", placeholder: "e.g. 9" },
    { fieldKey: "armhole", label: "Armhole", placeholder: "e.g. 18" },
  ];

  const LOWER_BODY_FIELDS = [
    { fieldKey: "waist", label: "Waist", placeholder: "e.g. 34" },
    { fieldKey: "hip", label: "Hip", placeholder: "e.g. 40" },
    { fieldKey: "thigh", label: "Thigh", placeholder: "e.g. 22" },
    { fieldKey: "knee", label: "Knee", placeholder: "e.g. 16" },
    { fieldKey: "bottom", label: "Bottom", placeholder: "e.g. 18" },
    { fieldKey: "inseam", label: "Inseam", placeholder: "e.g. 32" },
    { fieldKey: "outseam", label: "Outseam", placeholder: "e.g. 42" },
    { fieldKey: "rise", label: "Rise", placeholder: "e.g. 12" },
  ];

  const SUIT_BLAZER_FIELDS = [
    { fieldKey: "chest", label: "Chest", placeholder: "e.g. 42" },
    { fieldKey: "shoulder", label: "Shoulder", placeholder: "e.g. 19" },
    { fieldKey: "sleeveLength", label: "Sleeve Length", placeholder: "e.g. 26" },
    { fieldKey: "jacketLength", label: "Jacket Length", placeholder: "e.g. 32" },
    { fieldKey: "waist", label: "Waist", placeholder: "e.g. 36" },
    { fieldKey: "neck", label: "Neck", placeholder: "e.g. 16" },
    { fieldKey: "armhole", label: "Armhole", placeholder: "e.g. 19" },
  ];

  const garmentType = (form.watch("garmentType") ?? "Shirt") as string;
  const unit = (form.watch("unit") ?? "cm") as MeasurementUnit;
  const unitLabel = unit === "cm" ? "cm" : "inches";

  const isUpperBody = ["Shirt", "T-Shirt", "Kurta", "Other"].includes(garmentType);
  const isLowerBody = ["Trouser", "Formal Pant"].includes(garmentType);
  const isSuitBlazer = ["Suit", "Blazer"].includes(garmentType);

  const onSubmit = async (data: MeasurementFormValues) => {
    setIsSubmitting(true);
    try {
      await measurementService.create({
        customerId: data.customerId,
        garmentType: data.garmentType as GarmentCategory,
        unit: data.unit as MeasurementUnit,
        chest: data.chest,
        shoulder: data.shoulder,
        sleeveLength: data.sleeveLength,
        shirtLength: data.shirtLength,
        neck: data.neck,
        waist: data.waist,
        cuff: data.cuff,
        armhole: data.armhole,
        hip: data.hip,
        thigh: data.thigh,
        knee: data.knee,
        bottom: data.bottom,
        inseam: data.inseam,
        outseam: data.outseam,
        rise: data.rise,
        jacketLength: data.jacketLength,
        customFields: customFields.length > 0 ? customFields : undefined,
        notes: data.notes,
        tailorNotes: data.tailorNotes,
        fittingPreferences: data.fittingPreferences,
      });
      toast.success("Measurement saved successfully");
      onSuccess();
      onOpenChange(false);
      form.reset();
      setCustomFields([]);
    } catch (error) {
      toast.error("Failed to save measurement. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogClose />
        <DialogHeader>
          <DialogTitle>Add New Measurement</DialogTitle>
          <DialogDescription>
            Record body measurements for a customer
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[85vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              name="customerId"
              label="Select Customer"
              required
            >
              <Select
                onValueChange={(val) => form.setValue("customerId", val)}
                defaultValue={presetCustomerId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a customer..." />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              name="garmentType"
              label="Clothing Category"
              required
            >
              <Select
                onValueChange={(val) => form.setValue("garmentType", val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select category..." />
                </SelectTrigger>
                <SelectContent>
                  {["Shirt", "T-Shirt", "Trouser", "Formal Pant", "Kurta", "Suit", "Blazer", "Other"].map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField name="unit" label="Measurement Unit">
            <Select
              onValueChange={(val) => form.setValue("unit", val as MeasurementUnit)}
              defaultValue="cm"
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={unitLabel} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cm">Centimeters (cm)</SelectItem>
                <SelectItem value="inches">Inches (in)</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          {/* Upper Body Fields */}
          {isUpperBody && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-2 bg-accent-gold/10 rounded-lg">
                <Ruler className="h-4 w-4 text-secondary-text" />
                <span className="text-sm font-semibold text-foreground">Upper Body Measurements</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {UPPER_BODY_FIELDS.map((field) => {
                    const fieldValue = form.getValues(field.fieldKey as keyof MeasurementFormValues) as number | undefined;
                    return (
                      <MeasurementField
                        key={field.fieldKey}
                        fieldKey={field.fieldKey}
                        label={field.label}
                        placeholder={field.placeholder}
                        value={fieldValue}
                        onChange={(val) => form.setValue(field.fieldKey as keyof MeasurementFormValues, val)}
                      />
                    );
                  })}
              </div>
            </div>
          )}

          {/* Lower Body Fields */}
          {isLowerBody && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-2 bg-accent-gold/10 rounded-lg">
                <Ruler className="h-4 w-4 text-secondary-text" />
                <span className="text-sm font-semibold text-foreground">Lower Body Measurements</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {LOWER_BODY_FIELDS.map((field) => {
                    const fieldValue = form.getValues(field.fieldKey as keyof MeasurementFormValues) as number | undefined;
                    return (
                      <MeasurementField
                        key={field.fieldKey}
                        fieldKey={field.fieldKey}
                        label={field.label}
                        placeholder={field.placeholder}
                        value={fieldValue}
                        onChange={(val) => form.setValue(field.fieldKey as keyof MeasurementFormValues, val)}
                      />
                    );
                  })}
              </div>
            </div>
          )}

          {/* Suit/Blazer Fields */}
          {isSuitBlazer && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-2 bg-accent-gold/10 rounded-lg">
                <Ruler className="h-4 w-4 text-secondary-text" />
                <span className="text-sm font-semibold text-foreground">Suit / Blazer Measurements</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {SUIT_BLAZER_FIELDS.map((field) => {
                    const fieldValue = form.getValues(field.fieldKey as keyof MeasurementFormValues) as number | undefined;
                    return (
                      <MeasurementField
                        key={field.fieldKey}
                        fieldKey={field.fieldKey}
                        label={field.label}
                        placeholder={field.placeholder}
                        value={fieldValue}
                        onChange={(val) => form.setValue(field.fieldKey as keyof MeasurementFormValues, val)}
                      />
                    );
                  })}
              </div>
            </div>
          )}

          {/* Custom Fields */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">Custom Measurements</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-text">Field Name</label>
                <Input
                  placeholder="e.g. Bicep"
                  value={customFieldInput.key}
                  onChange={(e) => setCustomFieldInput({ ...customFieldInput, key: e.target.value })}
                  className="w-full"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-text">Value</label>
                <Input
                  type="number"
                  placeholder="e.g. 14"
                  value={customFieldInput.value}
                  onChange={(e) => setCustomFieldInput({ ...customFieldInput, value: e.target.value })}
                  className="w-full"
                />
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (customFieldInput.key && customFieldInput.value) {
                  setCustomFields([...customFields, { key: customFieldInput.key, label: customFieldInput.key, value: parseFloat(customFieldInput.value) }]);
                  setCustomFieldInput({ key: "", value: "" });
                }
              }}
              disabled={!customFieldInput.key || !customFieldInput.value}
            >
              Add Custom Field
            </Button>
            {customFields.length > 0 && (
              <div className="mt-2 space-y-1">
                {customFields.map((field, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-bg-input rounded">
                    <span className="text-sm text-secondary-text">{field.label}: {field.value} {unitLabel}</span>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setCustomFields(customFields.filter((_, j) => j !== i))}
                      className="h-6 px-2"
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <FormField name="notes" label="Notes">
            <textarea
              {...form.register("notes")}
              placeholder="General notes about this measurement session..."
              className="h-24 resize-none w-full rounded-md border border-input-border bg-bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-bg-input"
            />
          </FormField>

          <FormField name="tailorNotes" label="Tailor Notes">
            <textarea
              {...form.register("tailorNotes")}
              placeholder="Internal notes for the tailor..."
              className="h-24 resize-none w-full rounded-md border border-input-border bg-bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-bg-input"
            />
          </FormField>

          <FormField name="fittingPreferences" label="Fitting Preferences">
            <Input
              {...form.register("fittingPreferences")}
              placeholder="e.g. Slim fit, Regular fit, Loose fit"
              className="w-full"
            />
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="w-fit"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="navy"
              disabled={isSubmitting}
              className="w-fit"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-button-text" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </>
              ) : "Save Measurement"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


