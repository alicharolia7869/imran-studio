"use strict";
/**
 * WhatsApp Business API Service
 *
 * Handles sending template messages via WhatsApp Cloud API,
 * webhook verification, and delivery status tracking.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.whatsappService = void 0;
const whatsapp_1 = require("@/types/whatsapp");
const WHATSAPP_STORAGE_KEY = "imran-studio-whatsapp-settings";
const WHATSAPP_LOGS_KEY = "imran-studio-whatsapp-logs";
const CUSTOMER_PREFS_KEY = "imran-studio-customer-comm-prefs";
function getStoredSettings() {
    if (typeof window === "undefined")
        return null;
    const stored = window.localStorage.getItem(WHATSAPP_STORAGE_KEY);
    if (!stored)
        return null;
    try {
        return JSON.parse(stored);
    }
    catch {
        return null;
    }
}
function saveSettings(config) {
    if (typeof window === "undefined")
        return;
    window.localStorage.setItem(WHATSAPP_STORAGE_KEY, JSON.stringify(config));
}
function getStoredLogs() {
    if (typeof window === "undefined")
        return [];
    const stored = window.localStorage.getItem(WHATSAPP_LOGS_KEY);
    if (!stored)
        return [];
    try {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
function saveLogs(logs) {
    if (typeof window === "undefined")
        return;
    window.localStorage.setItem(WHATSAPP_LOGS_KEY, JSON.stringify(logs));
}
function getCustomerPreferences(customerId) {
    if (typeof window === "undefined")
        return null;
    const stored = window.localStorage.getItem(CUSTOMER_PREFS_KEY);
    if (!stored)
        return null;
    try {
        const prefs = JSON.parse(stored);
        return prefs[customerId] || null;
    }
    catch {
        return null;
    }
}
function saveCustomerPreferences(customerId, prefs) {
    if (typeof window === "undefined")
        return;
    const stored = window.localStorage.getItem(CUSTOMER_PREFS_KEY);
    let allPrefs = {};
    if (stored) {
        try {
            allPrefs = JSON.parse(stored);
        }
        catch {
            allPrefs = {};
        }
    }
    allPrefs[customerId] = prefs;
    window.localStorage.setItem(CUSTOMER_PREFS_KEY, JSON.stringify(allPrefs));
}
function generateId() {
    return `wa_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
function formatPhoneNumber(phone) {
    const cleaned = phone.replace(/\D/g, "");
    if (cleaned.startsWith("91") && cleaned.length === 12) {
        return cleaned;
    }
    if (cleaned.length === 10) {
        return `91${cleaned}`;
    }
    return cleaned;
}
function buildTemplateComponents(templateName, variables) {
    const template = whatsapp_1.WHATSAPP_TEMPLATES[templateName];
    const components = [];
    const headerParams = [];
    const bodyParams = [];
    const footerParams = [];
    for (const variable of template.variables) {
        const value = variables[variable];
        if (value !== undefined && value !== "") {
            bodyParams.push({ type: "text", text: value });
        }
    }
    if (bodyParams.length > 0) {
        components.push({
            type: "body",
            parameters: bodyParams,
        });
    }
    return components;
}
async function sendWhatsAppMessage(config, request) {
    try {
        const response = await fetch(`${config.baseUrl}/${config.apiVersion}/${config.phoneNumberId}/messages`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${config.accessToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(request),
        });
        const data = await response.json();
        if (!response.ok) {
            const errorData = data;
            return { success: false, error: errorData.error?.message || "Failed to send WhatsApp message" };
        }
        return { success: true, data: data };
    }
    catch (error) {
        return { success: false, error: error instanceof Error ? error.message : "Network error" };
    }
}
async function retryFailedMessages(config, maxRetries = 3) {
    const logs = getStoredLogs();
    let retried = 0;
    for (const log of logs) {
        if (log.status === "failed" && log.retry_count < maxRetries) {
            const customerPrefs = getCustomerPreferences(log.customer_id);
            if (!customerPrefs?.whatsappOptIn)
                continue;
            const variables = JSON.parse(log.template_parameters);
            const components = buildTemplateComponents(log.template_name, variables);
            const request = {
                messaging_product: "whatsapp",
                to: formatPhoneNumber(log.customer_id),
                type: "template",
                template: {
                    name: log.template_name,
                    language: { code: log.template_language },
                    components,
                },
            };
            const result = await sendWhatsAppMessage(config, request);
            if (result.success && result.data?.messages?.[0]?.id) {
                log.status = "sent";
                log.whatsapp_message_id = result.data.messages[0].id;
                log.sent_at = new Date().toISOString();
                log.retry_count += 1;
                log.last_retry_at = new Date().toISOString();
                retried++;
            }
            else {
                log.retry_count += 1;
                log.last_retry_at = new Date().toISOString();
                log.failure_reason = result.error;
                if (log.retry_count >= maxRetries) {
                    log.status = "failed";
                    log.failed_at = new Date().toISOString();
                }
            }
        }
    }
    saveLogs(logs);
    return retried;
}
exports.whatsappService = {
    getConfig() {
        return getStoredSettings();
    },
    async saveConfig(config) {
        saveSettings(config);
    },
    async testConnection(config) {
        try {
            const response = await fetch(`${config.baseUrl}/${config.apiVersion}/${config.phoneNumberId}`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${config.accessToken}`,
                },
            });
            if (!response.ok) {
                const errorData = await response.json();
                return { success: false, error: errorData.error?.message || "Invalid configuration" };
            }
            return { success: true };
        }
        catch (error) {
            return { success: false, error: error instanceof Error ? error.message : "Connection failed" };
        }
    },
    async sendTemplateMessage(templateName, customerId, customerPhone, variables, relatedIds) {
        const config = getStoredSettings();
        if (!config || !config.enabled) {
            return { success: false, error: "WhatsApp notifications are disabled" };
        }
        const customerPrefs = getCustomerPreferences(customerId);
        if (!customerPrefs?.whatsappOptIn) {
            return { success: false, error: "Customer has not opted in to WhatsApp notifications" };
        }
        const template = whatsapp_1.WHATSAPP_TEMPLATES[templateName];
        const enabledKey = templateName.replace("_", "");
        if (customerPrefs[enabledKey] === false) {
            return { success: false, error: "Customer has disabled this notification type" };
        }
        const components = buildTemplateComponents(templateName, variables);
        const request = {
            messaging_product: "whatsapp",
            to: formatPhoneNumber(customerPhone),
            type: "template",
            template: {
                name: template.name,
                language: { code: template.language },
                components,
            },
        };
        const log = {
            id: generateId(),
            customer_id: customerId,
            order_id: relatedIds?.orderId,
            payment_id: relatedIds?.paymentId,
            delivery_id: relatedIds?.deliveryId,
            template_name: templateName,
            template_language: template.language,
            template_parameters: JSON.stringify(variables),
            status: "pending",
            retry_count: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };
        const logs = getStoredLogs();
        logs.unshift(log);
        saveLogs(logs);
        const result = await sendWhatsAppMessage(config, request);
        if (result.success && result.data?.messages?.[0]?.id) {
            log.status = "sent";
            log.whatsapp_message_id = result.data.messages[0].id;
            log.sent_at = new Date().toISOString();
            log.updated_at = new Date().toISOString();
            saveLogs(logs);
            return { success: true, messageId: result.data.messages[0].id };
        }
        else {
            log.status = "failed";
            log.failed_at = new Date().toISOString();
            log.failure_reason = result.error;
            log.updated_at = new Date().toISOString();
            saveLogs(logs);
            return { success: false, error: result.error };
        }
    },
    async processWebhook(payload) {
        const logs = getStoredLogs();
        let updated = false;
        for (const entry of payload.entry) {
            for (const change of entry.changes) {
                if (change.field === "messages") {
                    if (change.value.statuses) {
                        for (const status of change.value.statuses) {
                            const logIndex = logs.findIndex(l => l.whatsapp_message_id === status.id);
                            if (logIndex !== -1) {
                                const log = logs[logIndex];
                                log.status = status.status;
                                log.updated_at = new Date().toISOString();
                                const timestamp = new Date(parseInt(status.timestamp) * 1000).toISOString();
                                switch (status.status) {
                                    case "sent":
                                        log.sent_at = timestamp;
                                        break;
                                    case "delivered":
                                        log.delivered_at = timestamp;
                                        break;
                                    case "read":
                                        log.read_at = timestamp;
                                        break;
                                    case "failed":
                                    case "bounced":
                                        log.failed_at = timestamp;
                                        log.failure_reason = status.errors?.[0]?.details || "Message delivery failed";
                                        break;
                                }
                                updated = true;
                            }
                        }
                    }
                }
            }
        }
        if (updated) {
            saveLogs(logs);
        }
    },
    async verifyWebhook(mode, token, challenge) {
        const config = getStoredSettings();
        if (!config)
            return null;
        if (mode === "subscribe" && token === config.webhookVerifyToken) {
            return challenge;
        }
        return null;
    },
    getLogs(filters) {
        let logs = getStoredLogs();
        if (filters?.customerId) {
            logs = logs.filter(l => l.customer_id === filters.customerId);
        }
        if (filters?.orderId) {
            logs = logs.filter(l => l.order_id === filters.orderId);
        }
        if (filters?.status) {
            logs = logs.filter(l => l.status === filters.status);
        }
        if (filters?.limit) {
            logs = logs.slice(0, filters.limit);
        }
        return logs.sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    getCustomerPreferences(customerId) {
        return getCustomerPreferences(customerId);
    },
    async updateCustomerPreferences(customerId, prefs) {
        const existing = getCustomerPreferences(customerId) || {
            customerId,
            whatsappOptIn: false,
            orderConfirmation: true,
            orderProgressUpdates: true,
            deliveryReminders: true,
            paymentNotifications: true,
            trialReminders: true,
            preferredLanguage: "en",
            timezone: "Asia/Kolkata",
        };
        const updated = {
            ...existing,
            ...prefs,
            customerId,
        };
        if (prefs.whatsappOptIn === true && !existing.whatsappOptIn) {
            updated.whatsappOptInAt = new Date().toISOString();
        }
        if (prefs.whatsappOptIn === false && existing.whatsappOptIn) {
            updated.whatsappOptOutAt = new Date().toISOString();
        }
        saveCustomerPreferences(customerId, updated);
        return updated;
    },
    async retryFailedMessages(maxRetries = 3) {
        const config = getStoredSettings();
        if (!config)
            return 0;
        return retryFailedMessages(config, maxRetries);
    },
    async deleteLog(logId) {
        const logs = getStoredLogs();
        const index = logs.findIndex(l => l.id === logId);
        if (index === -1)
            return false;
        logs.splice(index, 1);
        saveLogs(logs);
        return true;
    },
    async clearLogs() {
        saveLogs([]);
    },
    buildOrderConfirmationVariables(order) {
        return {
            customer_name: order.customerName,
            order_id: order.orderNumber,
            garment_name: order.garmentType,
            delivery_date: new Date(order.expectedDelivery).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
            }),
            business_name: "Imran Studio",
        };
    },
    buildOrderStatusUpdateVariables(order) {
        return {
            customer_name: order.customerName,
            order_id: order.orderNumber,
            garment_name: order.garmentType,
            status: whatsapp_1.ORDER_STATUS_MESSAGES[order.status] || order.status,
            business_name: "Imran Studio",
        };
    },
    buildTrialReminderVariables(order) {
        return {
            customer_name: order.customerName,
            order_id: order.orderNumber,
            garment_name: order.garmentType,
            trial_date: new Date(order.trialDate).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
            }),
            trial_time: order.trialTime,
            business_name: "Imran Studio",
        };
    },
    buildDeliveryNotificationVariables(order) {
        return {
            customer_name: order.customerName,
            order_id: order.orderNumber,
            garment_name: order.garmentType,
            delivery_date: new Date(order.deliveryDate).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
            }),
            business_name: "Imran Studio",
        };
    },
    buildPaymentConfirmationVariables(payment) {
        return {
            customer_name: payment.customerName,
            order_id: payment.orderNumber,
            amount_paid: `₹${payment.amount.toLocaleString("en-IN")}`,
            payment_method: payment.method,
            receipt_number: payment.receiptNumber,
            outstanding_balance: `₹${payment.outstanding.toLocaleString("en-IN")}`,
            business_name: "Imran Studio",
        };
    },
    buildPaymentReminderVariables(order) {
        return {
            customer_name: order.customerName,
            order_id: order.orderNumber,
            outstanding_balance: `₹${order.outstanding.toLocaleString("en-IN")}`,
            business_name: "Imran Studio",
        };
    },
    buildDeliveryReminderVariables(order) {
        return {
            customer_name: order.customerName,
            order_id: order.orderNumber,
            garment_name: order.garmentType,
            delivery_date: new Date(order.deliveryDate).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
            }),
            business_name: "Imran Studio",
        };
    },
};
