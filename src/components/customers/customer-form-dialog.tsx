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
import { FormField, Label } from "@/components/ui/form";
import { Phone, Mail, MapPin, Home, Tag, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { customerService } from "@/services/customer.service";
import { cn } from "@/lib/utils";

const customerFormSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  phone: z.string().min(10, "Valid mobile number is required").max(15, "Mobile number too long"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  address: z.string().optional(),
  city: z.string().optional(),
  postalCode: z.string().optional(),
  notes: z.string().optional(),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

function InputWithIcon({ icon, className, children }: { icon: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("relative", className)}>
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-text h-4 w-4">
        {icon}
      </span>
      {children}
    </div>
  );
}

interface CustomerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerToEdit?: {
    id: string;
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
    city?: string;
    postalCode?: string;
    notes?: string;
  };
  onSuccess: () => void;
}

export function CustomerFormDialog({
  open,
  onOpenChange,
  customerToEdit,
  onSuccess,
}: CustomerFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [duplicateError, setDuplicateError] = React.useState<string | null>(null);

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      fullName: customerToEdit?.fullName ?? "",
      phone: customerToEdit?.phone ?? "",
      email: customerToEdit?.email ?? "",
      address: customerToEdit?.address ?? "",
      city: customerToEdit?.city ?? "",
      postalCode: customerToEdit?.postalCode ?? "",
      notes: customerToEdit?.notes ?? "",
    },
  });

  const isEditMode = !!customerToEdit;

  React.useEffect(() => {
    if (!open) return;
    form.reset({
      fullName: customerToEdit?.fullName ?? "",
      phone: customerToEdit?.phone ?? "",
      email: customerToEdit?.email ?? "",
      address: customerToEdit?.address ?? "",
      city: customerToEdit?.city ?? "",
      postalCode: customerToEdit?.postalCode ?? "",
      notes: customerToEdit?.notes ?? "",
    });
    setDuplicateError(null);
    // Reset only when the dialog opens or the edited customer changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customerToEdit?.id]);

  const onSubmit = async (data: CustomerFormValues) => {
    setIsSubmitting(true);
    setDuplicateError(null);

    try {
      if (isEditMode && customerToEdit) {
        await customerService.update(customerToEdit.id, {
          fullName: data.fullName,
          phone: data.phone,
          email: data.email,
          address: data.address,
          city: data.city,
          postalCode: data.postalCode,
          notes: data.notes,
        });
        toast.success("Customer updated successfully");
      } else {
        await customerService.create({
          fullName: data.fullName,
          phone: data.phone,
          email: data.email ?? "",
          address: data.address ?? "",
          city: data.city ?? "",
          postalCode: data.postalCode ?? "",
          notes: data.notes ?? "",
        });
        toast.success("Customer created successfully");
      }
      onSuccess();
      onOpenChange(false);
      form.reset();
    } catch (error: any) {
      if (error.message.includes("already exists")) {
        setDuplicateError(error.message);
      } else {
        toast.error("Failed to save customer. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getFieldError = (name: string) => {
    return form.formState.errors[name as keyof CustomerFormValues]?.message;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogClose />
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "Edit Customer" : "Add New Customer"}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Update customer information below."
              : "Enter customer details to register a new client."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              name="fullName"
              label="Full Name"
              required
              error={getFieldError("fullName")}
            >
              <InputWithIcon icon={<Phone className="h-4 w-4 text-muted-text" />}>
                <Input
                  {...form.register("fullName")}
                  placeholder="e.g. Ahmed Khan"
                  className="pl-10"
                />
              </InputWithIcon>
            </FormField>
            <FormField
              name="phone"
              label="Mobile Number"
              required
              error={getFieldError("phone") || duplicateError || undefined}
            >
              <InputWithIcon icon={<Phone className="h-4 w-4 text-muted-text" />}>
                <Input
                  {...form.register("phone")}
                  placeholder="e.g. +91 98765 43210"
                  className="pl-10"
                />
              </InputWithIcon>
            </FormField>
          </div>

          <FormField
            name="email"
            label="Email Address"
            error={getFieldError("email")}
          >
            <InputWithIcon icon={<Mail className="h-4 w-4 text-muted-text" />}>
              <Input
                {...form.register("email")}
                placeholder="e.g. ahmed@example.com"
                className="pl-10"
              />
            </InputWithIcon>
          </FormField>

          <FormField name="address" label="Address">
            <InputWithIcon icon={<MapPin className="h-4 w-4 text-muted-text" />}>
              <Input
                {...form.register("address")}
                placeholder="e.g. House 12, Street 4, Gulberg"
                className="pl-10"
              />
            </InputWithIcon>
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField name="city" label="City">
              <InputWithIcon icon={<Home className="h-4 w-4 text-muted-text" />}>
                <Input
                  {...form.register("city")}
                  placeholder="e.g. Lahore"
                  className="pl-10"
                />
              </InputWithIcon>
            </FormField>
            <FormField name="postalCode" label="Postal Code">
              <InputWithIcon icon={<Tag className="h-4 w-4 text-muted-text" />}>
                <Input
                  {...form.register("postalCode")}
                  placeholder="e.g. 54000"
                  className="pl-10"
                />
              </InputWithIcon>
            </FormField>
          </div>

          <FormField name="notes" label="Notes">
            <textarea
              {...form.register("notes")}
              placeholder="Special preferences or notes..."
              className="h-24 resize-none w-full rounded-md border border-input-border bg-bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-bg-input"
            />
          </FormField>

          {duplicateError && (
            <div className="flex items-center gap-2 p-3 bg-danger-10 border border-danger-10 rounded-lg text-danger-500 text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>{duplicateError}</span>
            </div>
          )}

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
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-button-text"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </>
              ) : isEditMode
                ? "Update Customer"
                : "Add Customer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


