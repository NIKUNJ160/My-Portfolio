import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, safeUrl, sanitizeRichHtml, safeJsonAttr } from '../src/lib/html';
import { homePage, adminMenuPage, privacyPage } from '../src/templates';
import { generateTestAdminToken, generateTestUserToken, getTestEnv } from './test-utils';

const baseEnv = getTestEnv();
Object.assign(process.env, baseEnv);

import app from '../src/index';

describe('Security & Runtime Regression Suite', () => {

  describe('1. HTML Escaping & XSS Prevention', () => {
    it('escapeHtml escapes dangerous HTML characters', () => {
      const payload = `<script>alert("xss")</script>'&\``;
      const escaped = escapeHtml(payload);
      assert.equal(escaped.includes('<'), false);
      assert.equal(escaped.includes('>'), false);
      assert.equal(escaped.includes('"'), false);
      assert.equal(escaped.includes("'"), false);
      assert.equal(escaped.includes('`'), false);
    });

    it('safeUrl blocks javascript: and vbscript: URIs', () => {
      assert.equal(safeUrl('javascript:alert(1)'), '#');
      assert.equal(safeUrl('vbscript:msgbox(1)'), '#');
      assert.equal(safeUrl('data:text/html,<script>alert(1)</script>'), '#');
      assert.equal(safeUrl('https://github.com/NIKUNJ160'), 'https://github.com/NIKUNJ160');
      assert.equal(safeUrl('/assets/Nikunjkumar_Pateliya_CV.pdf'), '/assets/Nikunjkumar_Pateliya_CV.pdf');
    });

    it('sanitizeRichHtml strips script tags and inline event handlers', () => {
      const dirty = `<p onclick="alert(1)">Hello</p><script>evil()</script><a href="javascript:alert(2)">link</a>`;
      const clean = sanitizeRichHtml(dirty);
      assert.equal(clean.includes('<script'), false);
      assert.equal(clean.includes('onclick='), false);
      assert.equal(clean.includes('javascript:'), false);
      assert.ok(clean.includes('<p>Hello</p>'));
    });

    it('adminMenuPage escapes reflected query banners, messages, and defines previewImage()', () => {
      const html = adminMenuPage(
        [{ id: 1, email: "x'<script>alert(1)</script>@test.com", role: 'user' }],
        [{ id: 2, subject: '<img src=x onerror=alert(1)>', body: '<script>steal()</script>', status: 'new', created_at: '2026-01-01T00:00:00Z' }],
        [],
        [],
        '<script>alert("err")</script>',
        '<img src=x onerror=alert("ok")>'
      );

      assert.equal(html.includes('<script>alert("err")</script>'), false);
      assert.equal(html.includes('<img src=x onerror=alert(1)>'), false);
      assert.equal(html.includes('<script>steal()</script>'), false);
      assert.ok(html.includes('function previewImage(inputId, previewId)'), 'adminMenuPage must define previewImage()');
    });

    it('homePage escapes metadata and encodes data-words JSON safely', () => {
      const html = homePage({
        projects: [],
        skills: [],
        services: [],
        blogPosts: [],
        testimonials: [],
        metadata: {
          site_name: 'Nikunj <script>x</script>',
          public_role: `Engineer "Test" & 'Builder'`,
          meta_description: 'Custom SEO "Description"'
        }
      });

      assert.equal(html.includes('Nikunj <script>x</script>'), false);
      assert.ok(html.includes('<meta name="description" content="Custom SEO &quot;Description&quot;">'));
      const expectedWords = safeJsonAttr([`Engineer "Test" & 'Builder'`, 'Full-Stack Developer', 'Creative Concept Architect']);
      assert.ok(html.includes(`data-words="${expectedWords}"`));
    });
  });

  describe('2. Auth Fail-Closed, Cookies & Disabled Reset', () => {
    it('fails closed when JWT_SECRET_KEY is missing (does not accept fallback secret)', async () => {
      const prevSecret = process.env.JWT_SECRET_KEY;
      delete process.env.JWT_SECRET_KEY;
      try {
        const forgedToken = await generateTestAdminToken('admin@example.com', 'default-jwt-secret-key-fallback');
        const res = await app.fetch(new Request('http://localhost/admin/menu', {
          headers: { Cookie: `admin_session=${forgedToken}` }
        }), {
          SUPABASE_URL: baseEnv.SUPABASE_URL,
          SUPABASE_ANON_KEY: baseEnv.SUPABASE_ANON_KEY
        });
        assert.equal(res.status, 302);
        assert.ok(res.headers.get('location')?.includes('/admin/login'));
      } finally {
        if (prevSecret !== undefined) process.env.JWT_SECRET_KEY = prevSecret;
      }
    });

    it('POST /user/reset-password and /user/forgot-password are disabled (HTTP 410)', async () => {
      const resReset = await app.fetch(new Request('http://localhost/user/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'password=newpass123&confirm_password=newpass123'
      }), baseEnv);
      assert.equal(resReset.status, 410);

      const resForgot = await app.fetch(new Request('http://localhost/user/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'email=user@example.com'
      }), baseEnv);
      assert.equal(resForgot.status, 410);
    });

    it('/privacy and /terms recognize admin_session and user_session cookies', async () => {
      const adminToken = await generateTestAdminToken();
      const adminRes = await app.fetch(new Request('http://localhost/privacy', {
        headers: { Cookie: `admin_session=${adminToken}` }
      }), baseEnv);
      assert.equal(adminRes.status, 200);
      const adminHtml = await adminRes.text();
      assert.ok(adminHtml.includes('/admin/menu'), 'Privacy page should show Admin Panel link for authenticated admin');

      const userToken = await generateTestUserToken();
      const userRes = await app.fetch(new Request('http://localhost/terms', {
        headers: { Cookie: `user_session=${userToken}` }
      }), baseEnv);
      assert.equal(userRes.status, 200);
      const userHtml = await userRes.text();
      assert.ok(userHtml.includes('/client/dashboard'), 'Terms page should show My Portal link for authenticated user');

      const privacyDoc = privacyPage();
      assert.equal(privacyDoc.includes('auth_token'), false, 'Privacy page must reference user_session/admin_session instead of auth_token');
    });

    it('POST /contact validates required fields and returns HTTP 400 when empty', async () => {
      const res = await app.fetch(new Request('http://localhost/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'name=&email=&message='
      }), baseEnv);
      assert.equal(res.status, 400);
      const json = await res.json() as any;
      assert.equal(json.ok, false);
    });

    it('POST /api/proposals/:id/comments rejects unauthenticated or invalid proposal IDs', async () => {
      const unauthRes = await app.fetch(new Request('http://localhost/api/proposals/1/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'comment=hello'
      }), baseEnv);
      assert.equal(unauthRes.status, 302);
      assert.ok(unauthRes.headers.get('location')?.includes('/user/login'));

      const badIdRes = await app.fetch(new Request('http://localhost/api/proposals/not-a-number/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'comment=hello'
      }), baseEnv);
      assert.equal(badIdRes.status, 400);
    });
  });

});
