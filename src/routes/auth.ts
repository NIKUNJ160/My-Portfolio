import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import {
  verifyPassword,
  hashPassword,
  createSession,
  buildGoogleOAuthUrl,
  exchangeGoogleCodeForEmail
} from '../auth';
import {
  Bindings,
  Variables,
  getBindings,
  getDbClient,
  getJwtSecret,
  getSafeOrigin
} from '../lib/env';
import { getCurrentUserRole, setAuthCookie } from '../middleware/auth';
import {
  loginPage,
  registerPage,
  forgotPasswordPage,
  resetPasswordPage
} from '../templates';

const authRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const MIN_PASSWORD_LENGTH = 6;

authRoutes.get('/user/login', async (c) => {
  const role = await getCurrentUserRole(c);
  return c.html(loginPage('user', undefined, undefined, role));
});

authRoutes.post('/user/login', async (c) => {
  const body = await c.req.parseBody();
  const email = String(body.email || '').trim();
  const password = String(body.password || '');

  try {
    const secret = getJwtSecret(c);
    const db = getDbClient(c);
    const { data: user } = await db
      .from('users')
      .select('email, password_hash, role')
      .eq('email', email)
      .single();
    if (user && await verifyPassword(password, user.password_hash as string)) {
      const token = await createSession(email, user.role as 'admin' | 'user', secret);
      setAuthCookie(c, 'user_session', token);
      return c.redirect('/client/dashboard');
    }
  } catch {
    return c.html(loginPage('user', 'Authentication service unavailable. Please try again later.'), 500);
  }

  return c.html(loginPage('user', 'Invalid email or password.'), 401);
});

authRoutes.get('/user/register', (c) => {
  if (getBindings(c).ALLOW_REGISTRATION === 'false') {
    return c.text('Registration is disabled in this environment.', 403);
  }
  return c.html(registerPage());
});

authRoutes.post('/user/register', async (c) => {
  if (getBindings(c).ALLOW_REGISTRATION === 'false') {
    return c.text('Registration is disabled.', 403);
  }

  const body = await c.req.parseBody();
  const email = String(body.email || '').trim();
  const password = String(body.password || '');

  if (!email || password.length < MIN_PASSWORD_LENGTH) {
    return c.html(registerPage('Valid email and password (min 6 characters) are required.'), 400);
  }

  try {
    const secret = getJwtSecret(c);
    const hashed = await hashPassword(password);
    const db = getDbClient(c);
    const { error } = await db.from('users').insert({
      email,
      password_hash: hashed,
      role: 'user'
    });
    if (error) throw new Error(error.message);

    const token = await createSession(email, 'user', secret);
    setAuthCookie(c, 'user_session', token);
    return c.redirect('/client/dashboard');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    const errorMsg = msg.includes('UNIQUE') || msg.includes('duplicate key')
      ? 'Email is already registered.'
      : 'Registration failed. Please check your details and try again.';
    return c.html(registerPage(errorMsg), 400);
  }
});

authRoutes.post('/user/logout', (c) => {
  deleteCookie(c, 'user_session', { path: '/' });
  return c.redirect('/');
});

/* --- Password Reset Disabled (Fail Closed) --- */

authRoutes.get('/user/forgot-password', (c) => {
  return c.html(forgotPasswordPage(), 410);
});

authRoutes.post('/user/forgot-password', (c) => {
  return c.html(forgotPasswordPage('Self-service password reset is disabled. Please sign in with Google or contact support.'), 410);
});

authRoutes.get('/user/reset-password', (c) => {
  return c.html(resetPasswordPage(), 410);
});

authRoutes.post('/user/reset-password', (c) => {
  return c.html(resetPasswordPage('Self-service password reset is disabled.'), 410);
});

/* --- Direct Google OAuth 2.0 Integration --- */

authRoutes.get('/auth/google', (c) => {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = getBindings(c);
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return c.html(loginPage('user', 'Google Sign-In is not configured yet. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.'), 503);
  }

  const origin = getSafeOrigin(c);
  const redirectUrl = `${origin}/auth/callback`;
  const state = crypto.randomUUID();

  setCookie(c, 'oauth_state', state, {
    httpOnly: true,
    secure: origin.startsWith('https://'),
    sameSite: 'Lax',
    path: '/',
    maxAge: 600
  });

  const oauthUrl = buildGoogleOAuthUrl(GOOGLE_CLIENT_ID, redirectUrl, state);
  return c.redirect(oauthUrl);
});

authRoutes.get('/auth/callback', async (c) => {
  const code = c.req.query('code');
  const state = c.req.query('state');
  const expectedState = getCookie(c, 'oauth_state');
  deleteCookie(c, 'oauth_state', { path: '/' });

  if (!code || !state || !expectedState || state !== expectedState) {
    return c.html(loginPage('user', 'Invalid or expired Google sign-in state. Please try again.'), 400);
  }

  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = getBindings(c);
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return c.html(loginPage('user', 'Google Sign-In is not configured.'), 503);
  }

  try {
    const secret = getJwtSecret(c);
    const redirectUrl = `${getSafeOrigin(c)}/auth/callback`;
    const email = await exchangeGoogleCodeForEmail(code, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, redirectUrl);

    const db = getDbClient(c);
    const { data: existingUser } = await db.from('users').select('id').eq('email', email).single();
    if (!existingUser) {
      const dummyHash = await hashPassword(crypto.randomUUID());
      const { error: insertErr } = await db.from('users').insert({
        email,
        password_hash: dummyHash,
        role: 'user'
      });
      if (insertErr) throw new Error(insertErr.message);
    }

    const token = await createSession(email, 'user', secret);
    setAuthCookie(c, 'user_session', token);
    return c.redirect('/client/dashboard');
  } catch {
    return c.html(loginPage('user', 'Google sign-in failed. Please try again.'), 500);
  }
});

/* --- Admin Authentication --- */

authRoutes.get('/admin/login', async (c) => {
  const role = await getCurrentUserRole(c);
  return c.html(loginPage('admin', undefined, undefined, role));
});

authRoutes.post('/admin/login', async (c) => {
  const body = await c.req.parseBody();
  const email = String(body.email || '').trim();
  const password = String(body.password || '');

  try {
    const secret = getJwtSecret(c);
    const db = getDbClient(c);
    const { data: user } = await db
      .from('users')
      .select('email, password_hash, role')
      .eq('email', email)
      .eq('role', 'admin')
      .single();
    if (user && await verifyPassword(password, user.password_hash as string)) {
      const token = await createSession(email, 'admin', secret);
      setAuthCookie(c, 'admin_session', token);
      return c.redirect('/admin/menu');
    }
  } catch {
    return c.html(loginPage('admin', 'Authentication service unavailable. Please check configuration.'), 500);
  }

  return c.html(loginPage('admin', 'Invalid admin credentials.'), 401);
});

authRoutes.post('/admin/logout', (c) => {
  deleteCookie(c, 'admin_session', { path: '/' });
  return c.redirect('/admin/login');
});

export default authRoutes;
