import { customersApi } from "@/lib/api-client";
import type { Customer, CustomerFormInput } from "@/types";

function mapApiCustomer(apiCustomer: any): Customer {
  return {
    id: apiCustomer.id,
    fullName: apiCustomer.full_name,
    phone: apiCustomer.phone,
    email: apiCustomer.email,
    address: apiCustomer.address,
    city: apiCustomer.city,
    postalCode: apiCustomer.postal_code,
    notes: apiCustomer.notes,
    isActive: apiCustomer.is_active,
    createdAt: apiCustomer.created_at,
    updatedAt: apiCustomer.updated_at,
  };
}

export const customerService = {
  async list(): Promise<Customer[]> {
    const result = await customersApi.list({ isActive: true });
    return (result || []).map(mapApiCustomer);
  },

  async listAll(): Promise<Customer[]> {
    const result = await customersApi.list({ isActive: undefined });
    return (result || []).map(mapApiCustomer);
  },

  async get(id: string): Promise<Customer | undefined> {
    if (!id) return undefined;
    try {
      const customer = await customersApi.get(id);
      return mapApiCustomer(customer);
    } catch {
      return undefined;
    }
  },

  async create(input: CustomerFormInput): Promise<Customer> {
    if (!input.fullName?.trim()) {
      throw new Error("Customer name is required");
    }
    if (!input.phone?.trim()) {
      throw new Error("Customer phone number is required");
    }

    const customer = await customersApi.create({
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() || null,
      address: input.address?.trim() || null,
      city: input.city?.trim() || null,
      postal_code: input.postalCode?.trim() || null,
      notes: input.notes?.trim() || null,
    });

    return mapApiCustomer(customer);
  },

  async update(id: string, input: Partial<CustomerFormInput>): Promise<Customer | null> {
    try {
      const customer = await customersApi.update(id, {
        full_name: input.fullName?.trim(),
        phone: input.phone?.trim(),
        email: input.email?.trim() || null,
        address: input.address?.trim() || null,
        city: input.city?.trim() || null,
        postal_code: input.postalCode?.trim() || null,
        notes: input.notes?.trim() || null,
      });
      return mapApiCustomer(customer);
    } catch {
      return null;
    }
  },

  async remove(id: string): Promise<boolean> {
    try {
      await customersApi.delete(id);
      return true;
    } catch {
      return false;
    }
  },

  async getStats() {
    const result = await customersApi.list({ isActive: undefined });
    const allCustomers: Customer[] = (result || []).map(mapApiCustomer);
    const active = allCustomers.filter((c) => c.isActive !== false).length;
    const inactive = allCustomers.filter((c) => c.isActive === false).length;
    return { total: allCustomers.length, active, inactive };
  },
};
