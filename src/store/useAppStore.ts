/**
 * Zustand store for global demo state
 * Persists mock data to localStorage so the demo survives page refreshes.
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Customer, Measurement, Order, Payment } from "@/types";

interface AppState {
  // Data
  customers: Customer[];
  measurements: Measurement[];
  orders: Order[];
  payments: Payment[];

  // Actions
  setCustomers: (customers: Customer[]) => void;
  setMeasurements: (measurements: Measurement[]) => void;
  setOrders: (orders: Order[]) => void;
  setPayments: (payments: Payment[]) => void;
  addCustomer: (customer: Customer) => void;
  updateCustomer: (id: string, data: Partial<Customer>) => void;
  removeCustomer: (id: string) => void;
  addMeasurement: (measurement: Measurement) => void;
  updateMeasurement: (id: string, data: Partial<Measurement>) => void;
  removeMeasurement: (id: string) => void;
  addOrder: (order: Order) => void;
  updateOrderStatus: (id: string, status: Order["status"]) => void;
  addPayment: (payment: Payment) => void;
  refundPayment: (id: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      customers: [],
      measurements: [],
      orders: [],
      payments: [],

      setCustomers: (customers) => set({ customers }),
      setMeasurements: (measurements) => set({ measurements }),
      setOrders: (orders) => set({ orders }),
      setPayments: (payments) => set({ payments }),
      addCustomer: (customer) =>
        set((state) => ({ customers: [...state.customers, customer] })),
      updateCustomer: (id, data) =>
        set((state) => ({
          customers: state.customers.map((c) =>
            c.id === id ? { ...c, ...data, updatedAt: new Date().toISOString() } : c
          ),
        })),
      removeCustomer: (id) =>
        set((state) => ({
          customers: state.customers.map((c) =>
            c.id === id ? { ...c, isActive: false, updatedAt: new Date().toISOString() } : c
          ),
        })),
      addMeasurement: (measurement) =>
        set((state) => ({ measurements: [...state.measurements, measurement] })),
      updateMeasurement: (id, data) =>
        set((state) => ({
          measurements: state.measurements.map((m) =>
            m.id === id ? { ...m, ...data, updatedAt: new Date().toISOString() } : m
          ),
        })),
      removeMeasurement: (id) =>
        set((state) => ({
          measurements: state.measurements.filter((m) => m.id !== id),
        })),
      addOrder: (order) => set((state) => ({ orders: [...state.orders, order] })),
      updateOrderStatus: (id, status) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === id ? { ...o, status, updatedAt: new Date().toISOString() } : o
          ),
        })),
      addPayment: (payment) =>
        set((state) => ({ payments: [...state.payments, payment] })),
      refundPayment: (id) =>
        set((state) => ({
          payments: state.payments.map((p) =>
            p.id === id ? { ...p, isRefunded: true, refundedAt: new Date().toISOString() } : p
          ),
        })),
    }),
    {
      name: "imran-studio-demo",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
