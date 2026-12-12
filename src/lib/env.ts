import { Context } from 'hono';
import { env } from 'hono/adapter';
import { D1DatabaseLike, DbClient, createD1Client } from './d1';

export interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface R2ObjectLike {
  arrayBuffer(): Promise<ArrayBuffer>;
  httpMetadata?: { contentType?: string };
}

export interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | string,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectLike | null>;
  delete(key: string): Promise<void>;
}

export type Bindings = {
  DB?: D1DatabaseLike;
  KV?: KVNamespaceLike;
  UPLOADS?: R2BucketLike;
  JWT_SECRET_KEY?: string;
  ALLOW_REGISTRATION?: string;
  ALLOWED_ORIGIN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
};

export type Variables = {
  admin_user: { email: string; role: 'admin' | 'user' };
  client_user: { email: string; role: 'admin' | 'user' };
};

/**
 * Reads runtime bindings from Hono context/adapter and Node process.env without mutating process.env.
 */
export function getBindings(c: Context): Partial<Bindings> {
  let adapterEnv: Partial<Bindings> = {};
  try {
    adapterEnv = env<Bindings>(c) || {};
  } catch {
    adapterEnv = {};
  }
  const cEnv = (c.env || {}) as Partial<Bindings>;
  const procEnv = typeof process !== 'undefined' && process.env ? process.env : {};
  return {
    DB: cEnv.DB || adapterEnv.DB,
    KV: cEnv.KV || adapterEnv.KV,
    UPLOADS: cEnv.UPLOADS || adapterEnv.UPLOADS,
    JWT_SECRET_KEY: cEnv.JWT_SECRET_KEY || adapterEnv.JWT_SECRET_KEY || procEnv.JWT_SECRET_KEY,
    ALLOW_REGISTRATION: cEnv.ALLOW_REGISTRATION ?? adapterEnv.ALLOW_REGISTRATION ?? procEnv.ALLOW_REGISTRATION,
    ALLOWED_ORIGIN: cEnv.ALLOWED_ORIGIN || adapterEnv.ALLOWED_ORIGIN || procEnv.ALLOWED_ORIGIN,
    GOOGLE_CLIENT_ID: cEnv.GOOGLE_CLIENT_ID || adapterEnv.GOOGLE_CLIENT_ID || procEnv.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: cEnv.GOOGLE_CLIENT_SECRET || adapterEnv.GOOGLE_CLIENT_SECRET || procEnv.GOOGLE_CLIENT_SECRET
  };
}

/**
 * Returns JWT signing secret. Fails closed (throws) if JWT_SECRET_KEY is missing.
 */
export function getJwtSecret(c: Context): string {
  const secret = getBindings(c).JWT_SECRET_KEY;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET_KEY is not configured');
  }
  return secret;
}

/**
 * Returns the Cloudflare D1 database client. Throws if DB binding is not configured.
 */
export function getDbClient(c: Context): DbClient {
  const { DB } = getBindings(c);
  if (!DB) {
    throw new Error('Cloudflare D1 database binding (DB) is not configured');
  }
  return createD1Client(DB);
}

/**
 * Non-throwing variant for graceful degradation on public/analytics routes.
 */
export function tryGetDbClient(c: Context): DbClient | null {
  try {
    return getDbClient(c);
  } catch {
    return null;
  }
}

/**
 * Resolves a safe origin from ALLOWED_ORIGIN or validated request Host header.
 */
export function getSafeOrigin(c: Context): string {
  const configured = getBindings(c).ALLOWED_ORIGIN;
  if (configured && /^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(configured.trim())) {
    return configured.trim().replace(/\/$/, '');
  }
  const rawHost = (c.req.header('host') || '').trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : 'nikunjpateliya.site';
  const protocol = safeHost.startsWith('localhost') || safeHost.startsWith('127.0.0.1') ? 'http' : 'https';
  return `${protocol}://${safeHost}`;
}
