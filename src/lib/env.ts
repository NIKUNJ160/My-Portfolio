import { Context } from 'hono';
import { env } from 'hono/adapter';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type Bindings = {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  JWT_SECRET_KEY?: string;
  ALLOW_REGISTRATION?: string;
  ALLOWED_ORIGIN?: string;
};

export type Variables = {
  admin_user: { email: string; role: 'admin' | 'user' };
  client_user: { email: string; role: 'admin' | 'user' };
};

/**
 * Reads runtime bindings from Hono adapter or Node process.env without mutating process.env.
 */
export function getBindings(c: Context): Partial<Bindings> {
  let adapterEnv: Partial<Bindings> = {};
  try {
    adapterEnv = env<Bindings>(c) || {};
  } catch {
    adapterEnv = {};
  }
  const procEnv = typeof process !== 'undefined' && process.env ? process.env : {};
  return {
    SUPABASE_URL: adapterEnv.SUPABASE_URL || procEnv.SUPABASE_URL || '',
    SUPABASE_ANON_KEY: adapterEnv.SUPABASE_ANON_KEY || procEnv.SUPABASE_ANON_KEY || '',
    SUPABASE_SERVICE_ROLE_KEY: adapterEnv.SUPABASE_SERVICE_ROLE_KEY || procEnv.SUPABASE_SERVICE_ROLE_KEY,
    JWT_SECRET_KEY: adapterEnv.JWT_SECRET_KEY || procEnv.JWT_SECRET_KEY,
    ALLOW_REGISTRATION: adapterEnv.ALLOW_REGISTRATION ?? procEnv.ALLOW_REGISTRATION,
    ALLOWED_ORIGIN: adapterEnv.ALLOWED_ORIGIN || procEnv.ALLOWED_ORIGIN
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
 * Creates a server-side Supabase client preferring SUPABASE_SERVICE_ROLE_KEY when present.
 */
export function getSupabaseClient(c: Context): SupabaseClient {
  const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY } = getBindings(c);
  const key = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;
  if (!SUPABASE_URL || !key) {
    throw new Error('Supabase credentials are not configured');
  }
  return createClient(SUPABASE_URL, key);
}

/**
 * Returns true if Supabase credentials are available for non-fatal endpoints (e.g. analytics).
 */
export function tryGetSupabaseClient(c: Context): SupabaseClient | null {
  try {
    return getSupabaseClient(c);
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
