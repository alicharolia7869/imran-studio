"use strict";
/**
 * Imran Studio - Demo data entry point.
 *
 * The generated demo dataset lives in `demoData.ts`. These exports keep the
 * existing imports working while every module reads the same shared records.
 * No real customer information is used.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.demoMeta = exports.deliveries = exports.payments = exports.orders = exports.measurements = exports.customers = void 0;
var demoData_1 = require("./demoData");
Object.defineProperty(exports, "customers", { enumerable: true, get: function () { return demoData_1.demoCustomers; } });
Object.defineProperty(exports, "measurements", { enumerable: true, get: function () { return demoData_1.demoMeasurements; } });
Object.defineProperty(exports, "orders", { enumerable: true, get: function () { return demoData_1.demoOrders; } });
Object.defineProperty(exports, "payments", { enumerable: true, get: function () { return demoData_1.demoPayments; } });
Object.defineProperty(exports, "deliveries", { enumerable: true, get: function () { return demoData_1.demoDeliveries; } });
Object.defineProperty(exports, "demoMeta", { enumerable: true, get: function () { return demoData_1.demoMeta; } });
