/**
 * Phase 22 — Automated security & functional tests.
 *
 * Runs under Node via tsx. Tests pure/logic modules that do not require the
 * Next.js server runtime, plus static source checks for authorization guards.
 */

import assert from "node:assert";
import { readFileSync } from "node:fs";
import { rateLimit, resetRateLimit } from "@/lib/auth/rate-limit";
import { hashPassword, comparePassword, validatePassword } from "@/lib/auth/crypto";
import {
  deriveOrderPayments,
  withDerivedPayments,
  recalculateOrderRecord,
} from "@/lib/data-store";
import { randomUUID } from "crypto";

let passed = 0;
let failed = 0;
const pending: Array<Promise<void>> = [];

async function check(name: string, fn: () => void | Promise<void>) {
  const p = (async () => {
    try {
      await fn();
      passed++;
      console.log(`PASS: ${name}`);
    } catch (err) {
      failed++;
      console.error(`FAIL: ${name} — ${err instanceof Error ? err.message : String(err)}`);
    }
  })();
  pending.push(p);
}

async function main() {
  // ---------------------------------------------------------------
  // 1. Rate limiting
  // ---------------------------------------------------------------
  resetRateLimit("t2:rl");
  const rl = (k: string) => rateLimit({ key: k, maxRequests: 3, windowMs: 60_000 });
  const r1 = rl("t2:rl"), r2 = rl("t2:rl"), r3 = rl("t2:rl"), r4 = rl("t2:rl");
  check("rate limit: first three allowed", () => {
    assert.strictEqual(r1.allowed, true);
    assert.strictEqual(r2.allowed, true);
    assert.strictEqual(r3.allowed, true);
  });
  check("rate limit: fourth denied", () => {
    assert.strictEqual(r4.allowed, false);
    assert.strictEqual(r4.remaining, 0);
  });
  resetRateLimit("t2:rl");
  check("rate limit: allowed after reset", () => {
    assert.strictEqual(rateLimit({ key: "t2:rl", maxRequests: 3, windowMs: 60_000 }).allowed, true);
  });

  // ---------------------------------------------------------------
  // 2. Password hashing
  // ---------------------------------------------------------------
  check("bcrypt salt produces different hashes", async () => {
    const h1 = await hashPassword("Secret123!");
    const h2 = await hashPassword("Secret123!");
    assert.notStrictEqual(h1, h2);
  });
  check("correct password matches", async () => {
    const h = await hashPassword("Secret123!");
    assert.ok(await comparePassword("Secret123!", h));
  });
  check("wrong password rejected", async () => {
    const h = await hashPassword("Secret123!");
    assert.ok(!(await comparePassword("Wrong!", h)));
  });
  check("password validation", () => {
    assert.strictEqual(validatePassword("short").valid, false);
    assert.strictEqual(validatePassword("a".repeat(129)).valid, false);
    assert.strictEqual(validatePassword("GoodPass1!").valid, true);
  });

  // ---------------------------------------------------------------
  // 3. Tracking token unpredictability
  // ---------------------------------------------------------------
  check("tokens are unique UUID v4", () => {
    const tokens = new Set<string>();
    for (let i = 0; i < 50; i++) tokens.add(randomUUID());
    assert.strictEqual(tokens.size, 50);
    const re = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    for (const t of tokens) assert.ok(re.test(t), `bad token ${t}`);
    const numeric = Array.from(tokens).filter((t) => /^\d+$/.test(t));
    assert.strictEqual(numeric.length, 0, "no sequential/numeric tokens");
  });

  // ---------------------------------------------------------------
  // 4. Payment derivation
  // ---------------------------------------------------------------
  const order = { id: "ord_1", totalAmount: 10000, status: "in_progress" } as any;
  check("unpaid order", () => {
    assert.deepStrictEqual(deriveOrderPayments(order, []), {
      totalPaid: 0, outstanding: 10000, paymentStatus: "unpaid",
    });
  });
  check("partial payment", () => {
    assert.deepStrictEqual(deriveOrderPayments(order, [
      { id: "p1", orderId: "ord_1", amount: 4000, isRefunded: false },
    ]), { totalPaid: 4000, outstanding: 6000, paymentStatus: "partial" });
  });
  check("paid order", () => {
    assert.deepStrictEqual(deriveOrderPayments(order, [
      { id: "p1", orderId: "ord_1", amount: 10000, isRefunded: false },
    ]), { totalPaid: 10000, outstanding: 0, paymentStatus: "paid" });
  });
  check("refunded payment ignored", () => {
    assert.deepStrictEqual(deriveOrderPayments(order, [
      { id: "p1", orderId: "ord_1", amount: 10000, isRefunded: true },
    ]), { totalPaid: 0, outstanding: 10000, paymentStatus: "unpaid" });
  });
  check("cross-order payment ignored", () => {
    assert.deepStrictEqual(deriveOrderPayments(order, [
      { id: "p1", orderId: "other", amount: 50000, isRefunded: false },
    ]), { totalPaid: 0, outstanding: 10000, paymentStatus: "unpaid" });
  });
  check("cancelled order outstanding forced to zero", () => {
    const cancelled = { ...order, status: "cancelled" };
    assert.deepStrictEqual(deriveOrderPayments(cancelled, [
      { id: "p1", orderId: "ord_1", amount: 3000, isRefunded: false },
    ]), { totalPaid: 3000, outstanding: 0, paymentStatus: "refunded" });
  });

  // ---------------------------------------------------------------
  // 5. withDerivedPayments / recalculateOrderRecord
  // ---------------------------------------------------------------
  check("withDerivedPayments derives statuses", () => {
    const orders = [
      { id: "o1", totalAmount: 5000, status: "draft" },
      { id: "o2", totalAmount: 5000, status: "in_progress" },
    ];
    const payments = [{ id: "p1", orderId: "o1", amount: 5000, isRefunded: false }];
    const derived = withDerivedPayments(orders, payments);
    assert.strictEqual(derived[0].paymentStatus, "paid");
    assert.strictEqual(derived[0].outstanding, 0);
    assert.strictEqual(derived[1].paymentStatus, "unpaid");
    assert.strictEqual(derived[1].outstanding, 5000);
  });
  check("recalculateOrderRecord", () => {
    const orders = [
      { id: "o1", totalAmount: 5000, status: "draft" },
      { id: "o2", totalAmount: 5000, status: "in_progress" },
    ];
    const payments = [{ id: "p1", orderId: "o2", amount: 2000, isRefunded: false }];
    const rec = recalculateOrderRecord("o2", [...orders], payments);
    assert.ok(rec, "returns record");
    assert.strictEqual(rec!.outstanding, 3000);
    assert.strictEqual(recalculateOrderRecord("missing", orders, payments), null);
  });

  // ---------------------------------------------------------------
  // 6. Static: authorization guards on detail API routes
  // ---------------------------------------------------------------
  const detailRoutes = [
    "src/app/api/customers/[id]/route.ts",
    "src/app/api/orders/[id]/route.ts",
    "src/app/api/measurements/[id]/route.ts",
    "src/app/api/deliveries/[id]/route.ts",
    "src/app/api/payments/[id]/route.ts",
    "src/app/api/settings/business/route.ts",
    "src/app/api/garment-categories/route.ts",
  ];
  for (const route of detailRoutes) {
    const src = readFileSync(route, "utf8");
    check(`${route} uses requirePermission`, () => {
      assert.ok(src.includes("requirePermission"), "missing requirePermission");
    });
  }

  const verifySrc = readFileSync("src/app/api/tracking/verify/[token]/route.ts", "utf8");
  check("tracking verify route is public (no requirePermission)", () => {
    assert.ok(!verifySrc.includes("requirePermission"), "should not require permission");
  });
  check("tracking verify route has rate limiting", () => {
    assert.ok(verifySrc.includes("rateLimit"), "missing rateLimit");
  });

  // ---------------------------------------------------------------
  // 7. Database tracking tables present
  // ---------------------------------------------------------------
  const clientSrc = readFileSync("src/db/client.ts", "utf8");
  check("tracking_access table created", () => {
    assert.ok(clientSrc.includes("order_tracking_access"), "missing table");
  });
  check("tracking_access_log table created", () => {
    assert.ok(clientSrc.includes("order_tracking_access_log"), "missing log table");
  });
  check("createOrderTrackingAccess exists", () => {
    assert.ok(clientSrc.includes("createOrderTrackingAccess"));
  });
  check("revokeOrderTrackingAccess exists", () => {
    assert.ok(clientSrc.includes("revokeOrderTrackingAccess"));
  });
  check("recordOrderTrackingAccess exists", () => {
    assert.ok(clientSrc.includes("recordOrderTrackingAccess"));
  });

  await Promise.all(pending);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
