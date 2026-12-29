/**
 * Imran Studio - Auth file-backed storage.
 *
 * Users, roles, sessions, audit logs and password-reset tokens are persisted
 * as JSON files under `src/data/auth/`. This keeps Phase 19 self-contained
 * without requiring an external database while remaining easy to migrate to
 * a real database later.
 *
 * Server-side only (Node.js fs). Do not import from client components.
 */

import { promises as fs } from "fs";
import path from "path";

const AUTH_DIR = path.join(process.cwd(), "src", "data", "auth");

export type JsonStoreName = (typeof STORE_FILES)[number];

const STORE_FILES = [
  "users.json",
  "roles.json",
  "sessions.json",
  "audit-logs.json",
  "reset-tokens.json",
] as const;

export const STORE_PATHS: Record<string, string> = {
  users: path.join(AUTH_DIR, "users.json"),
  roles: path.join(AUTH_DIR, "roles.json"),
  sessions: path.join(AUTH_DIR, "sessions.json"),
  auditLogs: path.join(AUTH_DIR, "audit-logs.json"),
  resetTokens: path.join(AUTH_DIR, "reset-tokens.json"),
};

async function ensureDir(): Promise<void> {
  await fs.mkdir(AUTH_DIR, { recursive: true });
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  await ensureDir();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw err;
  }
}

async function writeJsonFile<T>(filePath: string, data: T): Promise<void> {
  await ensureDir();
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

/** Generic typed store for an array of records keyed by a stable file name. */
export class JsonStore<T extends { id: string }> {
  private filePath: string;
  private fallback: T[];

  constructor(filePath: string, fallback: T[] = []) {
    this.filePath = filePath;
    this.fallback = fallback;
  }

  async list(): Promise<T[]> {
    return readJsonFile<T[]>(this.filePath, this.fallback);
  }

  async get(id: string): Promise<T | undefined> {
    const records = await this.list();
    return records.find((record) => record.id === id);
  }

  async create(record: T): Promise<T> {
    const records = await this.list();
    records.push(record);
    await writeJsonFile(this.filePath, records);
    return record;
  }

  async update(id: string, patch: Partial<T>): Promise<T | null> {
    const records = await this.list();
    const index = records.findIndex((record) => record.id === id);
    if (index === -1) return null;
    records[index] = { ...records[index], ...patch };
    await writeJsonFile(this.filePath, records);
    return records[index];
  }

  async remove(id: string): Promise<boolean> {
    const records = await this.list();
    const filtered = records.filter((record) => record.id !== id);
    if (filtered.length === records.length) return false;
    await writeJsonFile(this.filePath, filtered);
    return true;
  }

  async replaceAll(records: T[]): Promise<void> {
    await writeJsonFile(this.filePath, records);
  }
}
