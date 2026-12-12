import { escapeHtml } from '../lib/html';
import { layout } from './layout';

export function loginPage(role: 'admin' | 'user', error?: string, success?: string, currentRole?: 'admin' | 'user'): string {
  const title = role === 'admin' ? 'Admin Portal' : 'Client Login';
  const action = role === 'admin' ? '/admin/login' : '/user/login';

  const googleOAuthHtml = role === 'user' ? `
    <div style="margin: 1.25rem 0; text-align: center; position: relative;">
      <span style="background: var(--bg-card); padding: 0 10px; font-size: 0.8rem; color: var(--text-secondary); position: relative; z-index: 1;">OR</span>
      <div style="position: absolute; top: 50%; left: 0; right: 0; border-top: 1px solid var(--border-glass); z-index: 0;"></div>
    </div>
    <a href="/auth/google" class="btn-outline" style="display: flex; align-items: center; justify-content: center; gap: 10px; text-decoration: none; width: 100%; min-height: 42px; font-size: 0.9rem; font-weight: 600; box-sizing: border-box;">
      <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
      Continue with Google
    </a>
  ` : '';

  const content = `
    <section class="auth-section">
      <div class="glass auth-card">
        <h2>${escapeHtml(title)}</h2>
        ${error ? `<div class="auth-error">${escapeHtml(error)}</div>` : ''}
        ${success ? `<div class="auth-success" style="padding:10px; background:rgba(34,197,94,0.1); border:1px solid rgba(34,197,94,0.3); color:#22c55e; border-radius:8px; margin-bottom:1rem; font-size:0.9rem;">${escapeHtml(success)}</div>` : ''}
        <form action="${action}" method="POST" class="auth-form">
          <input type="email" name="email" placeholder="Email Address" required class="form-input">
          <div style="display:flex; flex-direction:column; gap:4px;">
            <input type="password" name="password" placeholder="Password" required class="form-input">
            ${role === 'user' ? `<div style="text-align:right;"><a href="/user/forgot-password" style="font-size:0.8rem; color:var(--text-secondary); text-decoration:underline;">Forgot password?</a></div>` : ''}
          </div>
          <button type="submit" class="btn">Sign In</button>
        </form>
        ${googleOAuthHtml}
        ${role === 'user' ? `<p class="auth-footer" style="margin-top:1.5rem;">New here? <a href="/user/register">Register account</a></p>` : ''}
      </div>
    </section>
  `;
  return layout(title, content, undefined, currentRole);
}

export function registerPage(error?: string, success?: string): string {
  const googleOAuthHtml = `
    <div style="margin: 1.25rem 0; text-align: center; position: relative;">
      <span style="background: var(--bg-card); padding: 0 10px; font-size: 0.8rem; color: var(--text-secondary); position: relative; z-index: 1;">OR</span>
      <div style="position: absolute; top: 50%; left: 0; right: 0; border-top: 1px solid var(--border-glass); z-index: 0;"></div>
    </div>
    <a href="/auth/google" class="btn-outline" style="display: flex; align-items: center; justify-content: center; gap: 10px; text-decoration: none; width: 100%; min-height: 42px; font-size: 0.9rem; font-weight: 600; box-sizing: border-box;">
      <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
      Continue with Google
    </a>
  `;

  const content = `
    <section class="auth-section">
      <div class="glass auth-card">
        <h2>Create Account</h2>
        ${error ? `<div class="auth-error">${escapeHtml(error)}</div>` : ''}
        ${success ? `<div class="auth-success" style="padding:10px; background:rgba(34,197,94,0.1); border:1px solid rgba(34,197,94,0.3); color:#22c55e; border-radius:8px; margin-bottom:1rem; font-size:0.9rem;">${escapeHtml(success)}</div>` : ''}
        <form action="/user/register" method="POST" class="auth-form">
          <input type="email" name="email" placeholder="Email Address" required class="form-input">
          <input type="password" name="password" placeholder="Password (min 6 chars)" required minlength="6" class="form-input">
          <button type="submit" class="btn">Register</button>
        </form>
        ${googleOAuthHtml}
        <p class="auth-footer" style="margin-top:1.5rem;">Already have an account? <a href="/user/login">Login here</a></p>
      </div>
    </section>
  `;
  return layout("Register", content);
}

export function forgotPasswordPage(error?: string, success?: string): string {
  const content = `
    <section class="auth-section">
      <div class="glass auth-card">
        <h2>Reset Password</h2>
        <p style="color:var(--text-secondary); font-size:0.9rem; margin-bottom:1.5rem;">
          Self-service password reset is currently unavailable. Please sign in with Google or contact the site administrator via the <a href="/#contact" style="color:var(--text-primary); text-decoration:underline;">contact form</a>.
        </p>
        ${error ? `<div class="auth-error">${escapeHtml(error)}</div>` : ''}
        ${success ? `<div class="auth-success" style="padding:10px; background:rgba(34,197,94,0.1); border:1px solid rgba(34,197,94,0.3); color:#22c55e; border-radius:8px; margin-bottom:1rem; font-size:0.9rem;">${escapeHtml(success)}</div>` : ''}
        <p class="auth-footer" style="margin-top:1.5rem;"><a href="/user/login">&larr; Back to Login</a></p>
      </div>
    </section>
  `;
  return layout("Forgot Password", content);
}

export function resetPasswordPage(error?: string, success?: string): string {
  const content = `
    <section class="auth-section">
      <div class="glass auth-card">
        <h2>Password Reset Disabled</h2>
        <p style="color:var(--text-secondary); font-size:0.9rem; margin-bottom:1.5rem;">
          Direct password reset is disabled for security. Please contact the administrator or sign in with Google.
        </p>
        ${error ? `<div class="auth-error">${escapeHtml(error)}</div>` : ''}
        ${success ? `<div class="auth-success" style="padding:10px; background:rgba(34,197,94,0.1); border:1px solid rgba(34,197,94,0.3); color:#22c55e; border-radius:8px; margin-bottom:1rem; font-size:0.9rem;">${escapeHtml(success)}</div>` : ''}
        <p class="auth-footer" style="margin-top:1.5rem;"><a href="/user/login">&larr; Back to Login</a></p>
      </div>
    </section>
  `;
  return layout("Reset Password", content);
}
