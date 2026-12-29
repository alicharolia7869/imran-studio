"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customerService = void 0;
const api_client_1 = require("@/lib/api-client");
function mapApiCustomer(apiCustomer) {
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
exports.customerService = {
    async list() {
        const result = await api_client_1.customersApi.list({ isActive: true });
        return result.customers?.map(mapApiCustomer) || [];
    },
    async listAll() {
        const result = await api_client_1.customersApi.list({ isActive: undefined });
        return result.customers?.map(mapApiCustomer) || [];
    },
    async get(id) {
        if (!id)
            return undefined;
        try {
            const customer = await api_client_1.customersApi.get(id);
            return mapApiCustomer(customer);
        }
        catch {
            return undefined;
        }
    },
    async create(input) {
        if (!input.fullName?.trim()) {
            throw new Error("Customer name is required");
        }
        if (!input.phone?.trim()) {
            throw new Error("Customer phone number is required");
        }
        const customer = await api_client_1.customersApi.create({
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
    async update(id, input) {
        try {
            const customer = await api_client_1.customersApi.update(id, {
                full_name: input.fullName?.trim(),
                phone: input.phone?.trim(),
                email: input.email?.trim() || null,
                address: input.address?.trim() || null,
                city: input.city?.trim() || null,
                postal_code: input.postalCode?.trim() || null,
                notes: input.notes?.trim() || null,
            });
            return mapApiCustomer(customer);
        }
        catch {
            return null;
        }
    },
    async remove(id) {
        try {
            await api_client_1.customersApi.delete(id);
            return true;
        }
        catch {
            return false;
        }
    },
    async getStats() {
        const result = await api_client_1.customersApi.list({ isActive: undefined });
        const allCustomers = result.customers?.map(mapApiCustomer) || [];
        const active = allCustomers.filter((c) => c.isActive !== false).length;
        const inactive = allCustomers.filter((c) => c.isActive === false).length;
        return { total: allCustomers.length, active, inactive };
    },
};
