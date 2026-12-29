"use strict";
/**
 * WhatsApp Business API Integration Types
 *
 * Types for WhatsApp Cloud API integration, message templates,
 * customer communication preferences, and notification tracking.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ORDER_STATUS_MESSAGES = exports.WHATSAPP_TEMPLATES = void 0;
exports.WHATSAPP_TEMPLATES = {
    order_confirmation: {
        name: "order_confirmation",
        language: "en",
        category: "utility",
        variables: ["customer_name", "order_id", "garment_name", "delivery_date", "business_name"],
    },
    order_status_update: {
        name: "order_status_update",
        language: "en",
        category: "utility",
        variables: ["customer_name", "order_id", "garment_name", "status", "business_name"],
    },
    trial_reminder: {
        name: "trial_reminder",
        language: "en",
        category: "utility",
        variables: ["customer_name", "order_id", "garment_name", "trial_date", "trial_time", "business_name"],
    },
    delivery_notification: {
        name: "delivery_notification",
        language: "en",
        category: "utility",
        variables: ["customer_name", "order_id", "garment_name", "delivery_date", "business_name"],
    },
    payment_confirmation: {
        name: "payment_confirmation",
        language: "en",
        category: "utility",
        variables: ["customer_name", "order_id", "amount_paid", "payment_method", "receipt_number", "outstanding_balance", "business_name"],
    },
    payment_reminder: {
        name: "payment_reminder",
        language: "en",
        category: "utility",
        variables: ["customer_name", "order_id", "outstanding_balance", "business_name"],
    },
    delivery_reminder: {
        name: "delivery_reminder",
        language: "en",
        category: "utility",
        variables: ["customer_name", "order_id", "garment_name", "delivery_date", "business_name"],
    },
};
exports.ORDER_STATUS_MESSAGES = {
    draft: "Order Received",
    confirmed: "Measurement Confirmed",
    in_progress: "Stitching In Progress",
    ready: "Ready for Trial/Delivery",
    delivered: "Delivered",
    cancelled: "Cancelled",
};
