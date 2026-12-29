/**
 * Customer domain type
 */

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  notes?: string;
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerFormInput {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  notes: string;
}

export interface CustomerSummary {
  id: string;
  fullName: string;
  phone: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate?: string;
}
