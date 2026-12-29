"use strict";
/**
 * Customer order tracking domain types.
 *
 * Tracking access is granted via an unpredictable, non-sequential token that is
 * scoped to a single order, optionally expires, and can be revoked. Internal
 * database IDs are never used as access credentials.
 */
Object.defineProperty(exports, "__esModule", { value: true });
