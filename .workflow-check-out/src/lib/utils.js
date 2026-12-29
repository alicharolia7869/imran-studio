"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cn = cn;
exports.formatCurrency = formatCurrency;
exports.formatDate = formatDate;
exports.formatRelativeDate = formatRelativeDate;
exports.generateOrderNumber = generateOrderNumber;
exports.generateReceiptNumber = generateReceiptNumber;
exports.slugify = slugify;
exports.getDaysRemaining = getDaysRemaining;
exports.isOverdue = isOverdue;
exports.getOrderStatusConfig = getOrderStatusConfig;
exports.getPaymentStatusBadge = getPaymentStatusBadge;
const clsx_1 = require("clsx");
const tailwind_merge_1 = require("tailwind-merge");
function cn(...inputs) {
    return (0, tailwind_merge_1.twMerge)((0, clsx_1.clsx)(inputs));
}
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString("en-PK", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}
function formatRelativeDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0)
        return "Today";
    if (diffDays === 1)
        return "Tomorrow";
    if (diffDays < 0)
        return `${Math.abs(diffDays)} days overdue`;
    return `In ${diffDays} days`;
}
function generateOrderNumber() {
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 9000) + 1000;
    return `IMR-${year}-${random}`;
}
function generateReceiptNumber() {
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 9000) + 1000;
    return `RCP-${year}-${random}`;
}
function slugify(text) {
    return text.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}
function getDaysRemaining(expectedDelivery) {
    const now = new Date();
    const deliveryDate = new Date(expectedDelivery);
    const diffDays = Math.ceil((deliveryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays;
}
function isOverdue(expectedDelivery) {
    return getDaysRemaining(expectedDelivery) < 0;
}
function getOrderStatusConfig(status) {
    const config = {
        draft: { label: "Draft", variant: "bg-gray-100 text-gray-700 border-gray-200", color: "text-gray-500" },
        confirmed: { label: "Confirmed", variant: "bg-blue-50 text-blue-700 border-blue-100", color: "text-blue-600" },
        in_progress: { label: "In Progress", variant: "bg-navy-50 text-navy-700 border-navy-200", color: "text-navy-600" },
        ready: { label: "Ready for Delivery", variant: "bg-gold-50 text-gold-700 border-gold-200", color: "text-gold-600" },
        delivered: { label: "Delivered", variant: "bg-green-50 text-green-700 border-green-100", color: "text-success-600" },
        cancelled: { label: "Cancelled", variant: "bg-red-50 text-red-700 border-red-100", color: "text-danger-600" },
    };
    return config[status] || config.draft;
}
function getPaymentStatusBadge(status) {
    const config = {
        unpaid: { label: "Unpaid", variant: "bg-danger-50 text-danger-700 border-danger-100" },
        partial: { label: "Partial", variant: "bg-warning-50 text-warning-700 border-warning-100" },
        paid: { label: "Paid", variant: "bg-success-50 text-success-700 border-success-100" },
    };
    return config[status] || config.unpaid;
}
