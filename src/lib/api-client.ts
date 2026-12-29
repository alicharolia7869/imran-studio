const API_BASE = "/api";

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || `API error: ${response.status}`);
  }

  return data.data || data;
}

// Customers API
export const customersApi = {
  list: (params?: {
    search?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set("search", params.search);
    if (params?.isActive !== undefined) searchParams.set("isActive", String(params.isActive));
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    return request<any>(`/customers?${searchParams.toString()}`);
  },

  get: (id: string) => request<any>(`/customers/${id}`),

  create: (data: any) => request<any>("/customers", { method: "POST", body: JSON.stringify(data) }),

  update: (id: string, data: any) => request<any>(`/customers/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  delete: (id: string) => request<any>(`/customers/${id}`, { method: "DELETE" }),
};

// Measurements API
export const measurementsApi = {
  list: (params?: {
    customerId?: string;
    garmentType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.customerId) searchParams.set("customerId", params.customerId);
    if (params?.garmentType) searchParams.set("garmentType", params.garmentType);
    if (params?.search) searchParams.set("search", params.search);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    return request<any>(`/measurements?${searchParams.toString()}`);
  },

  get: (id: string) => request<any>(`/measurements/${id}`),

  create: (data: any) => request<any>("/measurements", { method: "POST", body: JSON.stringify(data) }),

  update: (id: string, data: any) => request<any>(`/measurements/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  delete: (id: string) => request<any>(`/measurements/${id}`, { method: "DELETE" }),

  history: (id: string) => request<any>(`/measurements/${id}/history`),
};

// Orders API
export const ordersApi = {
  list: (params?: {
    customerId?: string;
    status?: string;
    garmentType?: string;
    search?: string;
    overdueOnly?: boolean;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortDir?: "asc" | "desc";
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.customerId) searchParams.set("customerId", params.customerId);
    if (params?.status) searchParams.set("status", params.status);
    if (params?.garmentType) searchParams.set("garmentType", params.garmentType);
    if (params?.search) searchParams.set("search", params.search);
    if (params?.overdueOnly) searchParams.set("overdueOnly", "true");
    if (params?.dateFrom) searchParams.set("dateFrom", params.dateFrom);
    if (params?.dateTo) searchParams.set("dateTo", params.dateTo);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    if (params?.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params?.sortDir) searchParams.set("sortDir", params.sortDir);
    return request<any>(`/orders?${searchParams.toString()}`);
  },

  get: (id: string) => request<any>(`/orders/${id}`),

  create: (data: any) => request<any>("/orders", { method: "POST", body: JSON.stringify(data) }),

  update: (id: string, data: any) => request<any>(`/orders/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  delete: (id: string) => request<any>(`/orders/${id}`, { method: "DELETE" }),

  updateStatus: (id: string, status: string, reason?: string, changedBy?: string) =>
    request<any>(`/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, reason, changedBy }) }),

  payments: {
    list: (orderId: string) => request<any>(`/orders/${orderId}/payments`),
    create: (orderId: string, data: any) => request<any>(`/orders/${orderId}/payments`, { method: "POST", body: JSON.stringify(data) }),
  },
};

// Payments API
export const paymentsApi = {
  list: (params?: {
    orderId?: string;
    method?: string;
    paymentType?: string;
    page?: number;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.orderId) searchParams.set("orderId", params.orderId);
    if (params?.method) searchParams.set("method", params.method);
    if (params?.paymentType) searchParams.set("paymentType", params.paymentType);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    return request<any>(`/payments?${searchParams.toString()}`);
  },

  get: (id: string) => request<any>(`/payments/${id}`),

  refund: (id: string) => request<any>(`/payments/${id}/refund`, { method: "POST" }),
};

// Deliveries API
export const deliveriesApi = {
  list: (params?: {
    status?: string;
    orderId?: string;
    page?: number;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set("status", params.status);
    if (params?.orderId) searchParams.set("orderId", params.orderId);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    return request<any>(`/deliveries?${searchParams.toString()}`);
  },

  get: (id: string) => request<any>(`/deliveries/${id}`),

  create: (data: any) => request<any>("/deliveries", { method: "POST", body: JSON.stringify(data) }),

  update: (id: string, data: any) => request<any>(`/deliveries/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  markDelivered: (id: string, deliveredAt?: string) =>
    request<any>(`/deliveries/${id}/status`, { method: "PATCH", body: JSON.stringify({ deliveredAt }) }),
};

// Dashboard API
export const dashboardApi = {
  getStats: () => request<any>("/dashboard/stats"),
};

// Garment Categories API
export const garmentCategoriesApi = {
  list: () => request<any>("/garment-categories"),
  create: (data: any) => request<any>("/garment-categories", { method: "POST", body: JSON.stringify(data) }),
};

// Settings API
export const settingsApi = {
  getBusiness: () => request<any>("/settings/business"),
  updateBusiness: (data: any) => request<any>("/settings/business", { method: "PUT", body: JSON.stringify(data) }),
};

// Tracking API (customer order tracking portal)
export const trackingApi = {
  listAccess: (params?: {
    orderId?: string;
    customerId?: string;
    page?: number;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.orderId) searchParams.set("orderId", params.orderId);
    if (params?.customerId) searchParams.set("customerId", params.customerId);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    return request<any>(`/tracking/access?${searchParams.toString()}`);
  },

  createAccess: (data: any) =>
    request<any>("/tracking/access", { method: "POST", body: JSON.stringify(data) }),

  getAccess: (id: string) => request<any>(`/tracking/access/${id}`),

  revokeAccess: (id: string) =>
    request<any>(`/tracking/access/${id}`, { method: "DELETE" }),

  getLogs: (trackingAccessId: string) =>
    request<any>(`/tracking/access/${trackingAccessId}/logs`),

  verify: (token: string) => request<any>(`/tracking/verify/${token}`),
};

// Error handling helper
export function handleApiError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "An unexpected error occurred";
}
