/**
 * WhatsApp Business API Service
 * 
 * Handles sending template messages via WhatsApp Cloud API,
 * webhook verification, and delivery status tracking.
 */

import type {
  WhatsAppConfig,
  WhatsAppMessageRequest,
  WhatsAppMessageResponse,
  WhatsAppErrorResponse,
  WhatsAppWebhookPayload,
  WhatsAppMessageStatus,
  WhatsAppTemplateName,
  TemplateVariableMap,
  CustomerCommunicationPreferences,
  WhatsAppNotificationLog,
} from "@/types/whatsapp";
import { WHATSAPP_TEMPLATES, ORDER_STATUS_MESSAGES } from "@/types/whatsapp";

const WHATSAPP_STORAGE_KEY = "imran-studio-whatsapp-settings";
const WHATSAPP_LOGS_KEY = "imran-studio-whatsapp-logs";
const CUSTOMER_PREFS_KEY = "imran-studio-customer-comm-prefs";

function getStoredSettings(): WhatsAppConfig | null {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(WHATSAPP_STORAGE_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

function saveSettings(config: WhatsAppConfig): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WHATSAPP_STORAGE_KEY, JSON.stringify(config));
}

function getStoredLogs(): WhatsAppNotificationLog[] {
  if (typeof window === "undefined") return [];
  const stored = window.localStorage.getItem(WHATSAPP_LOGS_KEY);
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLogs(logs: WhatsAppNotificationLog[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WHATSAPP_LOGS_KEY, JSON.stringify(logs));
}

function getCustomerPreferences(customerId: string): CustomerCommunicationPreferences | null {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(CUSTOMER_PREFS_KEY);
  if (!stored) return null;
  try {
    const prefs = JSON.parse(stored);
    return prefs[customerId] || null;
  } catch {
    return null;
  }
}

function saveCustomerPreferences(customerId: string, prefs: CustomerCommunicationPreferences): void {
  if (typeof window === "undefined") return;
  const stored = window.localStorage.getItem(CUSTOMER_PREFS_KEY);
  let allPrefs: Record<string, CustomerCommunicationPreferences> = {};
  if (stored) {
    try {
      allPrefs = JSON.parse(stored);
    } catch {
      allPrefs = {};
    }
  }
  allPrefs[customerId] = prefs;
  window.localStorage.setItem(CUSTOMER_PREFS_KEY, JSON.stringify(allPrefs));
}

function generateId(): string {
  return `wa_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("91") && cleaned.length === 12) {
    return cleaned;
  }
  if (cleaned.length === 10) {
    return `91${cleaned}`;
  }
  return cleaned;
}

function buildTemplateComponents(templateName: WhatsAppTemplateName, variables: TemplateVariableMap): any[] {
  const template = WHATSAPP_TEMPLATES[templateName];
  const components: any[] = [];

  const headerParams: any[] = [];
  const bodyParams: any[] = [];
  const footerParams: any[] = [];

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

async function sendWhatsAppMessage(config: WhatsAppConfig, request: WhatsAppMessageRequest): Promise<{ success: boolean; data?: WhatsAppMessageResponse; error?: string }> {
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
      const errorData = data as WhatsAppErrorResponse;
      return { success: false, error: errorData.error?.message || "Failed to send WhatsApp message" };
    }

    return { success: true, data: data as WhatsAppMessageResponse };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Network error" };
  }
}

async function retryFailedMessages(config: WhatsAppConfig, maxRetries: number = 3): Promise<number> {
  const logs = getStoredLogs();
  let retried = 0;

  for (const log of logs) {
    if (log.status === "failed" && log.retry_count < maxRetries) {
      const customerPrefs = getCustomerPreferences(log.customer_id);
      if (!customerPrefs?.whatsappOptIn) continue;

      const variables = JSON.parse(log.template_parameters) as TemplateVariableMap;
      const components = buildTemplateComponents(log.template_name as WhatsAppTemplateName, variables);

      const request: WhatsAppMessageRequest = {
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
      } else {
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

export const whatsappService = {
  getConfig(): WhatsAppConfig | null {
    return getStoredSettings();
  },

  async saveConfig(config: WhatsAppConfig): Promise<void> {
    saveSettings(config);
  },

  async testConnection(config: WhatsAppConfig): Promise<{ success: boolean; error?: string }> {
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
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Connection failed" };
    }
  },

  async sendTemplateMessage(
    templateName: WhatsAppTemplateName,
    customerId: string,
    customerPhone: string,
    variables: TemplateVariableMap,
    relatedIds?: { orderId?: string; paymentId?: string; deliveryId?: string }
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const config = getStoredSettings();
    if (!config || !config.enabled) {
      return { success: false, error: "WhatsApp notifications are disabled" };
    }

    const customerPrefs = getCustomerPreferences(customerId);
    if (!customerPrefs?.whatsappOptIn) {
      return { success: false, error: "Customer has not opted in to WhatsApp notifications" };
    }

    const template = WHATSAPP_TEMPLATES[templateName];
    const enabledKey = templateName.replace("_", "") as keyof CustomerCommunicationPreferences;
    if (customerPrefs[enabledKey] === false) {
      return { success: false, error: "Customer has disabled this notification type" };
    }

    const components = buildTemplateComponents(templateName, variables);

    const request: WhatsAppMessageRequest = {
      messaging_product: "whatsapp",
      to: formatPhoneNumber(customerPhone),
      type: "template",
      template: {
        name: template.name,
        language: { code: template.language },
        components,
      },
    };

    const log: WhatsAppNotificationLog = {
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
    } else {
      log.status = "failed";
      log.failed_at = new Date().toISOString();
      log.failure_reason = result.error;
      log.updated_at = new Date().toISOString();
      saveLogs(logs);
      return { success: false, error: result.error };
    }
  },

  async processWebhook(payload: WhatsAppWebhookPayload): Promise<void> {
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

  async verifyWebhook(mode: string, token: string, challenge: string): Promise<string | null> {
    const config = getStoredSettings();
    if (!config) return null;

    if (mode === "subscribe" && token === config.webhookVerifyToken) {
      return challenge;
    }
    return null;
  },

  getLogs(filters?: { customerId?: string; orderId?: string; status?: WhatsAppMessageStatus; limit?: number }): WhatsAppNotificationLog[] {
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

  getCustomerPreferences(customerId: string): CustomerCommunicationPreferences | null {
    return getCustomerPreferences(customerId);
  },

  async updateCustomerPreferences(customerId: string, prefs: Partial<CustomerCommunicationPreferences>): Promise<CustomerCommunicationPreferences> {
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

    const updated: CustomerCommunicationPreferences = {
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

  async retryFailedMessages(maxRetries: number = 3): Promise<number> {
    const config = getStoredSettings();
    if (!config) return 0;
    return retryFailedMessages(config, maxRetries);
  },

  async deleteLog(logId: string): Promise<boolean> {
    const logs = getStoredLogs();
    const index = logs.findIndex(l => l.id === logId);
    if (index === -1) return false;
    logs.splice(index, 1);
    saveLogs(logs);
    return true;
  },

  async clearLogs(): Promise<void> {
    saveLogs([]);
  },

  buildOrderConfirmationVariables(order: {
    orderNumber: string;
    garmentType: string;
    expectedDelivery: string;
    customerName: string;
  }): TemplateVariableMap {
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

  buildOrderStatusUpdateVariables(order: {
    orderNumber: string;
    garmentType: string;
    status: string;
    customerName: string;
  }): TemplateVariableMap {
    return {
      customer_name: order.customerName,
      order_id: order.orderNumber,
      garment_name: order.garmentType,
      status: ORDER_STATUS_MESSAGES[order.status] || order.status,
      business_name: "Imran Studio",
    };
  },

  buildTrialReminderVariables(order: {
    orderNumber: string;
    garmentType: string;
    trialDate: string;
    trialTime: string;
    customerName: string;
  }): TemplateVariableMap {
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

  buildDeliveryNotificationVariables(order: {
    orderNumber: string;
    garmentType: string;
    deliveryDate: string;
    customerName: string;
  }): TemplateVariableMap {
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

  buildPaymentConfirmationVariables(payment: {
    orderNumber: string;
    amount: number;
    method: string;
    receiptNumber: string;
    outstanding: number;
    customerName: string;
  }): TemplateVariableMap {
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

  buildPaymentReminderVariables(order: {
    orderNumber: string;
    outstanding: number;
    customerName: string;
  }): TemplateVariableMap {
    return {
      customer_name: order.customerName,
      order_id: order.orderNumber,
      outstanding_balance: `₹${order.outstanding.toLocaleString("en-IN")}`,
      business_name: "Imran Studio",
    };
  },

  buildDeliveryReminderVariables(order: {
    orderNumber: string;
    garmentType: string;
    deliveryDate: string;
    customerName: string;
  }): TemplateVariableMap {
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