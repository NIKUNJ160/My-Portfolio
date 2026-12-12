import { sign, verify } from 'hono/jwt';

const PBKDF2_ITERATIONS = 100000;
const SALT_BYTES = 16;
const SESSION_TTL_SECONDS = 2 * 60 * 60; // 2 hours

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

async function derivePasswordHashHex(password: string, salt: Uint8Array): Promise<string> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedKey = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    baseKey,
    256
  );

  return Array.from(new Uint8Array(derivedKey))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const saltHex = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('');
  const hashHex = await derivePasswordHashHex(password, salt);
  return `${saltHex}:${hashHex}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [saltHex, originalHashHex] = storedHash.split(':');
  if (!saltHex || !originalHashHex) return false;

  const pairs = saltHex.match(/.{1,2}/g);
  if (!pairs || pairs.length !== SALT_BYTES) return false;

  const salt = new Uint8Array(pairs.map(byte => parseInt(byte, 16)));
  const hashHex = await derivePasswordHashHex(password, salt);
  return timingSafeEqual(hashHex, originalHashHex);
}

export async function createSession(email: string, role: 'admin' | 'user', secret: string): Promise<string> {
  const payload = {
    email,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  };
  return await sign(payload, secret, 'HS256');
}

export async function verifySession(token: string, secret: string): Promise<{ email: string; role: 'admin' | 'user' } | null> {
  try {
    const payload = await verify(token, secret, 'HS256');
    return payload as { email: string; role: 'admin' | 'user' };
  } catch {
    return null;
  }
}

export function buildGoogleOAuthUrl(clientId: string, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'online',
    prompt: 'select_account'
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCodeForEmail(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string
): Promise<string> {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code'
    })
  });

  if (!tokenRes.ok) {
    throw new Error('Failed to exchange Google authorization code');
  }

  const tokenData = await tokenRes.json() as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error('Missing Google access token');
  }

  const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` }
  });

  if (!userRes.ok) {
    throw new Error('Failed to fetch Google user profile');
  }

  const profile = await userRes.json() as { email?: string; email_verified?: boolean };
  if (!profile.email || profile.email_verified === false) {
    throw new Error('Verified Google email address is required');
  }

  return profile.email;
}
