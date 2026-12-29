/**
 * WhatsApp Business API Integration Types
 * 
 * Types for WhatsApp Cloud API integration, message templates,
 * customer communication preferences, and notification tracking.
 */

export type WhatsAppMessageStatus =
  | "pending"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "bounced";

export type WhatsAppTemplateCategory = "utility" | "marketing" | "authentication";

export interface WhatsAppConfig {
  phoneNumberId: string;
  businessAccountId: string;
  accessToken: string;
  webhookVerifyToken: string;
  apiVersion: string;
  baseUrl: string;
  enabled: boolean;
}

export interface WhatsAppMessageTemplate {
  name: string;
  language: string;
  category: WhatsAppTemplateCategory;
  components: WhatsAppTemplateComponent[];
}

export interface WhatsAppTemplateComponent {
  type: "header" | "body" | "footer" | "buttons";
  format?: "text" | "image" | "document" | "video" | "location";
  text?: string;
  parameters?: WhatsAppTemplateParameter[];
}

export interface WhatsAppTemplateParameter {
  type: "text" | "currency" | "date_time" | "image" | "document" | "video";
  text?: string;
  currency?: {
    fallback_value: string;
    code: string;
    amount_1000: number;
  };
  date_time?: {
    fallback_value: string;
  };
}

export interface WhatsAppMessageRequest {
  messaging_product: "whatsapp";
  to: string;
  type: "template";
  template: {
    name: string;
    language: {
      code: string;
      policy?: "deterministic";
    };
    components: WhatsAppTemplateComponent[];
  };
}

export interface WhatsAppMessageResponse {
  messaging_product: "whatsapp";
  contacts: Array<{
    input: string;
    wa_id: string;
  }>;
  messages: Array<{
    id: string;
  }>;
}

export interface WhatsAppErrorResponse {
  error: {
    message: string;
    type: string;
    code: number;
    error_data?: {
      details: string;
    };
    error_subcode?: number;
    fbtrace_id: string;
  };
}

export interface WhatsAppWebhookPayload {
  object: "whatsapp_business_account";
  entry: Array<{
    id: string;
    changes: Array<{
      value: {
        messaging_product: "whatsapp";
        metadata: {
          display_phone_number: string;
          phone_number_id: string;
        };
        contacts?: Array<{
          profile: {
            name: string;
          };
          wa_id: string;
        }>;
        messages?: Array<{
          from: string;
          id: string;
          timestamp: string;
          type: string;
          text?: {
            body: string;
          };
        }>;
        statuses?: Array<{
          id: string;
          status: WhatsAppMessageStatus;
          timestamp: string;
          recipient_id: string;
          conversation?: {
            id: string;
            origin: {
              type: string;
            };
          };
          pricing?: {
            billable: boolean;
            pricing_model: string;
            category: string;
          };
          errors?: Array<{
            code: number;
            title: string;
            details: string;
          }>;
        }>;
      };
      field: "messages";
    }>;
  }>;
}

export interface CustomerCommunicationPreferences {
  customerId: string;
  whatsappOptIn: boolean;
  whatsappOptInAt?: string;
  whatsappOptOutAt?: string;
  orderConfirmation: boolean;
  orderProgressUpdates: boolean;
  deliveryReminders: boolean;
  paymentNotifications: boolean;
  trialReminders: boolean;
  preferredLanguage: string;
  timezone: string;
}

export interface WhatsAppNotificationLog {
  id: string;
  customer_id: string;
  order_id?: string;
  payment_id?: string;
  delivery_id?: string;
  template_name: string;
  template_language: string;
  template_parameters: string;
  whatsapp_message_id?: string;
  status: WhatsAppMessageStatus;
  sent_at?: string;
  delivered_at?: string;
  read_at?: string;
  failed_at?: string;
  failure_reason?: string;
  retry_count: number;
  last_retry_at?: string;
  created_at: string;
  updated_at: string;
}

export interface WhatsAppNotificationTrigger {
  type: "order_created" | "order_status_changed" | "delivery_scheduled" | "payment_received" | "trial_scheduled" | "delivery_reminder";
  orderId: string;
  customerId: string;
  previousStatus?: string;
  newStatus?: string;
  customData?: Record<string, any>;
}

export type WhatsAppTemplateName =
  | "order_confirmation"
  | "order_status_update"
  | "trial_reminder"
  | "delivery_notification"
  | "payment_confirmation"
  | "payment_reminder"
  | "delivery_reminder";

export interface TemplateVariableMap {
  customer_name?: string;
  order_id?: string;
  garment_name?: string;
  delivery_date?: string;
  status?: string;
  trial_date?: string;
  trial_time?: string;
  amount_paid?: string;
  outstanding_balance?: string;
  payment_method?: string;
  receipt_number?: string;
  business_name?: string;
}

export const WHATSAPP_TEMPLATES: Record<WhatsAppTemplateName, {
  name: string;
  language: string;
  category: WhatsAppTemplateCategory;
  variables: (keyof TemplateVariableMap)[];
}> = {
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

export const ORDER_STATUS_MESSAGES: Record<string, string> = {
  draft: "Order Received",
  confirmed: "Measurement Confirmed",
  in_progress: "Stitching In Progress",
  ready: "Ready for Trial/Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};