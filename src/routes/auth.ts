import { Hono } from 'hono';
import { deleteCookie } from 'hono/cookie';
import {
  verifyPassword,
  hashPassword,
  createSession,
  getGoogleOAuthUrl
} from '../auth';
import {
  Bindings,
  Variables,
  getBindings,
  getJwtSecret,
  getSafeOrigin,
  getSupabaseClient
} from '../lib/env';
import { getCurrentUserRole, setAuthCookie } from '../middleware/auth';
import {
  loginPage,
  registerPage,
  forgotPasswordPage,
  resetPasswordPage
} from '../templates';

const authRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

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
    const supabase = getSupabaseClient(c);
    const { data: user } = await supabase.from('users').select('*').eq('email', email).single();
    if (user && await verifyPassword(password, user.password_hash as string)) {
      const token = await createSession(email, user.role as 'admin' | 'user', secret);
      setAuthCookie(c, 'user_session', token);
      return c.redirect('/client/dashboard');
    }
  } catch (err: any) {
    return c.html(loginPage('user', `Error: ${err.message}`), 500);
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

  if (!email || password.length < 6) {
    return c.html(registerPage('Valid email and password (min 6 characters) are required.'), 400);
  }

  try {
    const secret = getJwtSecret(c);
    const hashed = await hashPassword(password);
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('users').insert({
      email,
      password_hash: hashed,
      role: 'user'
    });
    if (error) throw new Error(error.message);

    const token = await createSession(email, 'user', secret);
    setAuthCookie(c, 'user_session', token);
    return c.redirect('/client/dashboard');
  } catch (err: any) {
    const errorMsg = err.message?.includes('UNIQUE') || err.message?.includes('duplicate key')
      ? 'Email is already registered.'
      : `Registration failed: ${err.message}`;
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

/* --- Google OAuth Integration --- */

authRoutes.get('/auth/google', async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const redirectUrl = `${getSafeOrigin(c)}/auth/callback`;
    const oauthUrl = await getGoogleOAuthUrl(supabase, redirectUrl);
    return c.redirect(oauthUrl);
  } catch (err: any) {
    const errorText = err.msg || err.message || String(err);
    if (errorText.includes('provider is not enabled')) {
      return c.html(loginPage('user', 'Google Sign-In is not enabled in your Supabase Dashboard yet. Please enable Google under Authentication -> Providers in Supabase.'));
    }
    return c.html(loginPage('user', `Google sign-in failed: ${errorText}`), 500);
  }
});

authRoutes.get('/auth/callback', async (c) => {
  const code = c.req.query('code');
  if (!code) {
    return c.redirect('/user/login');
  }

  try {
    const secret = getJwtSecret(c);
    const supabase = getSupabaseClient(c);
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !data?.user?.email) {
      return c.html(loginPage('user', `OAuth verification failed: ${error?.message || 'Unknown error'}`), 401);
    }

    const email = data.user.email;
    const { data: existingUser } = await supabase.from('users').select('id, role').eq('email', email).single();
    if (!existingUser) {
      const dummyHash = await hashPassword(crypto.randomUUID());
      const { error: insertErr } = await supabase.from('users').insert({
        email,
        password_hash: dummyHash,
        role: 'user'
      });
      if (insertErr) throw new Error(insertErr.message);
    }

    const token = await createSession(email, 'user', secret);
    setAuthCookie(c, 'user_session', token);
    return c.redirect('/client/dashboard');
  } catch (err: any) {
    return c.html(loginPage('user', `Google OAuth callback error: ${err.message}`), 500);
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
    const supabase = getSupabaseClient(c);
    const { data: user } = await supabase.from('users').select('*').eq('email', email).eq('role', 'admin').single();
    if (user && await verifyPassword(password, user.password_hash as string)) {
      const token = await createSession(email, 'admin', secret);
      setAuthCookie(c, 'admin_session', token);
      return c.redirect('/admin/menu');
    }
  } catch (err: any) {
    return c.html(loginPage('admin', `Error: ${err.message}`), 500);
  }

  return c.html(loginPage('admin', 'Invalid admin credentials.'), 401);
});

authRoutes.post('/admin/logout', (c) => {
  deleteCookie(c, 'admin_session', { path: '/' });
  return c.redirect('/admin/login');
});

export default authRoutes;
