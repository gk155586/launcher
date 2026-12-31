import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest } from "next/server";
import { prisma } from "./prisma";

const PRIVATE_STORAGE_DIR = path.join(process.cwd(), "storage", "private");

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
  "text/csv",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".pdf",
  ".txt",
  ".csv",
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function getFileSecret(): string {
  return (
    process.env.FILE_SIGNING_SECRET ||
    "nanded-desk-file-url-signing-secret-change-in-production-2026"
  );
}

// ==========================================
// RATE LIMITER (In-Memory Sliding Window)
// ==========================================
interface Bucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const bucket = rateBuckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > windowStart);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    rateBuckets.set(key, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  rateBuckets.set(key, bucket);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "local";
  return req.headers.get("x-real-ip") || "local";
}

// ==========================================
// PRIVATE FILE STORAGE & SIGNED ACCESS URLS
// ==========================================
export async function savePrivateFile(
  file: File,
  folderPrefix: "problem" | "verification"
): Promise<{
  storedKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}> {
  if (file.size <= 0) {
    throw new Error("Empty file cannot be uploaded.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File exceeds the 5 MB size limit.");
  }

  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(
      "Unsupported file type. Allowed formats: PNG, JPG, WEBP, PDF, TXT, CSV."
    );
  }

  await fs.mkdir(PRIVATE_STORAGE_DIR, { recursive: true });
  const uniqueId = crypto.randomBytes(12).toString("hex");
  const safeKey = `${folderPrefix}-${Date.now()}-${uniqueId}${ext}`;
  const fullPath = path.join(PRIVATE_STORAGE_DIR, safeKey);

  const bytes = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(fullPath, bytes);

  return {
    storedKey: safeKey,
    originalName: path.basename(file.name).slice(0, 120),
    mimeType: file.type,
    sizeBytes: file.size,
  };
}

export async function readPrivateFile(storedKey: string): Promise<Buffer> {
  const cleanKey = path.basename(storedKey);
  if (cleanKey !== storedKey || cleanKey.includes("..")) {
    throw new Error("Invalid file key.");
  }
  const fullPath = path.join(PRIVATE_STORAGE_DIR, cleanKey);
  return fs.readFile(fullPath);
}

export function signFileUrl(storedKey: string, ttlSeconds = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = crypto
    .createHmac("sha256", getFileSecret())
    .update(`${storedKey}:${exp}`)
    .digest("hex");
  return `/api/files/${encodeURIComponent(storedKey)}?exp=${exp}&sig=${sig}`;
}

export function verifyFileSignature(
  storedKey: string,
  expParam: string | null,
  sigParam: string | null
): boolean {
  if (!expParam || !sigParam) return false;
  const exp = Number(expParam);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", getFileSecret())
    .update(`${storedKey}:${exp}`)
    .digest("hex");

  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(sigParam, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// ==========================================
// AUDIT LOGGING & WHATSAPP HANDOFF
// ==========================================
export async function recordAuditLog(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to record audit log:", err);
  }
}

export function buildWhatsAppUrl(
  rawNumber: string | null | undefined,
  message: string
): string | null {
  if (!rawNumber) return null;
  const digits = rawNumber.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
