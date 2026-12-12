import { Context, MiddlewareHandler } from 'hono';
import { getCookie, deleteCookie, setCookie } from 'hono/cookie';
import { verifySession } from '../auth';
import { getJwtSecret, getSafeOrigin } from '../lib/env';

/**
 * Verifies a named session cookie against JWT_SECRET_KEY. Fails closed if secret is missing or invalid.
 */
export async function getSessionFromCookie(
  c: Context,
  cookieName: 'admin_session' | 'user_session',
  expectedRole?: 'admin' | 'user'
): Promise<{ email: string; role: 'admin' | 'user' } | null> {
  const token = getCookie(c, cookieName);
  if (!token) return null;

  try {
    const secret = getJwtSecret(c);
    const session = await verifySession(token, secret);
    if (!session || (expectedRole && session.role !== expectedRole)) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

/**
 * Determines the current authenticated role from admin_session / user_session cookies.
 */
export async function getCurrentUserRole(c: Context): Promise<'admin' | 'user' | undefined> {
  const adminSession = await getSessionFromCookie(c, 'admin_session', 'admin');
  if (adminSession) return 'admin';
  const userSession = await getSessionFromCookie(c, 'user_session', 'user');
  if (userSession) return 'user';
  return undefined;
}

/**
 * Sets an HttpOnly session cookie (marking Secure on HTTPS requests).
 */
export function setAuthCookie(c: Context, name: 'admin_session' | 'user_session', token: string) {
  const origin = getSafeOrigin(c);
  const isHttps = origin.startsWith('https://') || c.req.header('x-forwarded-proto') === 'https';
  setCookie(c, name, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Strict',
    path: '/',
    maxAge: 2 * 60 * 60
  });
}

export const adminAuthMiddleware: MiddlewareHandler = async (c, next) => {
  const session = await getSessionFromCookie(c, 'admin_session', 'admin');
  if (!session) {
    deleteCookie(c, 'admin_session');
    return c.redirect('/admin/login');
  }
  c.set('admin_user', session);
  await next();
};

export const userAuthMiddleware: MiddlewareHandler = async (c, next) => {
  const session = await getSessionFromCookie(c, 'user_session', 'user');
  if (!session) {
    deleteCookie(c, 'user_session');
    return c.redirect('/user/login');
  }
  c.set('client_user', session);
  await next();
};
