import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, safeUrl, sanitizeRichHtml, safeJsonAttr } from '../src/lib/html';
import { createD1Client, D1DatabaseLike } from '../src/lib/d1';
import { KVNamespaceLike, R2BucketLike } from '../src/lib/env';
import { hashPassword } from '../src/auth';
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
          DB: baseEnv.DB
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

  describe('3. Cloudflare D1 Query Adapter', () => {
    it('executes parameterized SELECT, INSERT RETURNING, UPSERT, UPDATE, and DELETE queries', async () => {
      const queries: Array<{ sql: string; binds: unknown[] }> = [];
      const mockD1: D1DatabaseLike = {
        prepare(sql: string) {
          const entry = { sql, binds: [] as unknown[] };
          queries.push(entry);
          return {
            bind(...vals: unknown[]) {
              entry.binds = vals;
              return this;
            },
            async first() {
              return { id: 42, email: 'test@example.com' } as any;
            },
            async all() {
              return { results: [{ key: 'site_name', value: 'Nikunj' }], success: true };
            },
            async run() {
              return { success: true };
            }
          };
        }
      };

      const db = createD1Client(mockD1);

      const sel = await db.from('site_metadata').select('key, value').eq('key', 'site_name').order('key', { ascending: true }).limit(5);
      assert.equal(sel.error, null);
      assert.equal(queries[0].sql, 'SELECT key, value FROM site_metadata WHERE key = ? ORDER BY key ASC LIMIT 5');
      assert.deepEqual(queries[0].binds, ['site_name']);

      const ins = await db.from('users').insert({ email: 'a@b.com', role: 'user' }).select('id').single();
      assert.equal(ins.data.id, 42);
      assert.equal(queries[1].sql, 'INSERT INTO users (email, role) VALUES (?, ?) RETURNING id');
      assert.deepEqual(queries[1].binds, ['a@b.com', 'user']);

      await db.from('site_metadata').upsert({ key: 'site_name', value: 'Nikunj' }, { onConflict: 'key' });
      assert.equal(queries[2].sql, 'INSERT INTO site_metadata (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');

      await db.from('users').delete().eq('id', 9).neq('role', 'admin');
      assert.equal(queries[3].sql, 'DELETE FROM users WHERE id = ? AND role != ?');
      assert.deepEqual(queries[3].binds, [9, 'admin']);
    });

    it('rejects invalid SQL identifiers to prevent injection', () => {
      const mockD1: D1DatabaseLike = {
        prepare() { throw new Error('Should not be called'); }
      };
      const db = createD1Client(mockD1);
      assert.throws(() => db.from('users; DROP TABLE users;--'), /Invalid SQL identifier/);
      assert.throws(() => db.from('users').select('id; --'), /Invalid SQL identifier/);
    });

    it('routes app.fetch DB queries through D1 binding when DB is present', async () => {
      let calledSql = '';
      const mockD1: D1DatabaseLike = {
        prepare(sql: string) {
          calledSql = sql;
          return {
            bind() { return this; },
            async first() { return null; },
            async all() {
              return { results: [{ key: 'site_name', value: 'D1 Portfolio' }], success: true };
            },
            async run() { return { success: true }; }
          };
        }
      };
      const res = await app.fetch(new Request('http://localhost/api/metadata'), { DB: mockD1 });
      assert.equal(res.status, 200);
      const json = await res.json() as Record<string, string>;
      assert.equal(json.site_name, 'D1 Portfolio');
      assert.ok(calledSql.includes('FROM site_metadata'));
    });
  });

  describe('4. KV Caching/Rate-Limiting, R2 Uploads & Direct Google OAuth', () => {
    function createMockKV(): KVNamespaceLike & { store: Map<string, string> } {
      const store = new Map<string, string>();
      return {
        store,
        async get(k: string) { return store.get(k) ?? null; },
        async put(k: string, v: string) { store.set(k, v); },
        async delete(k: string) { store.delete(k); }
      };
    }

    function createMockR2(): R2BucketLike & { objects: Map<string, { data: ArrayBuffer; contentType?: string }> } {
      const objects = new Map<string, { data: ArrayBuffer; contentType?: string }>();
      return {
        objects,
        async put(key: string, value: ArrayBuffer | Uint8Array | string, opts?: { httpMetadata?: { contentType?: string } }) {
          const buf = typeof value === 'string'
            ? new TextEncoder().encode(value).buffer
            : value instanceof Uint8Array
              ? value.slice().buffer
              : value;
          objects.set(key, { data: buf, contentType: opts?.httpMetadata?.contentType });
          return { key };
        },
        async get(key: string) {
          const item = objects.get(key);
          if (!item) return null;
          return {
            httpMetadata: { contentType: item.contentType },
            async arrayBuffer() { return item.data; }
          };
        },
        async delete(key: string) { objects.delete(key); }
      };
    }

    it('caches portfolio data in KV and invalidates on admin metadata update', async () => {
      const kv = createMockKV();
      const envWithKv = { ...getTestEnv(), KV: kv };

      const res1 = await app.fetch(new Request('http://localhost/api/portfolio-data'), envWithKv);
      assert.equal(res1.status, 200);
      assert.ok(kv.store.has('cache:portfolio:v1'), 'Portfolio data should be cached in KV');

      const adminToken = await generateTestAdminToken('admin@example.com');
      const updRes = await app.fetch(new Request('http://localhost/admin/metadata/update', {
        method: 'POST',
        headers: {
          Cookie: `admin_session=${adminToken}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'site_name=Updated+Site'
      }), envWithKv);
      assert.equal(updRes.status, 302);
      assert.equal(kv.store.has('cache:portfolio:v1'), false, 'Admin metadata update must invalidate KV cache');
    });

    it('enforces KV-backed rate limiting across requests', async () => {
      const kv = createMockKV();
      const envWithKv = { ...getTestEnv(), KV: kv };
      const headers = { 'cf-connecting-ip': '203.0.113.99' };

      for (let i = 0; i < 15; i++) {
        const res = await app.fetch(new Request('http://localhost/user/login', { headers }), envWithKv);
        assert.equal(res.status, 200);
      }
      const blocked = await app.fetch(new Request('http://localhost/user/login', { headers }), envWithKv);
      assert.equal(blocked.status, 429);
    });

    it('stores uploads in R2 and enforces owner/admin authorization on /api/assets/*', async () => {
      const testEnv = getTestEnv();
      const r2 = createMockR2();
      const envWithR2 = { ...testEnv, UPLOADS: r2 };

      const db = createD1Client(testEnv.DB);
      const pw = await hashPassword('secret123');
      await db.from('users').insert({ email: 'owner@example.com', password_hash: pw, role: 'user' });
      await db.from('users').insert({ email: 'other@example.com', password_hash: pw, role: 'user' });

      const ownerToken = await generateTestUserToken('owner@example.com');
      const otherToken = await generateTestUserToken('other@example.com');
      const adminToken = await generateTestAdminToken('admin@example.com');

      const form = new FormData();
      form.append('category', 'Logo');
      form.append('description', 'Brand SVG');
      form.append('file', new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }));

      const uploadRes = await app.fetch(new Request('http://localhost/client/upload', {
        method: 'POST',
        headers: { Cookie: `user_session=${ownerToken}` },
        body: form
      }), envWithR2);
      assert.equal(uploadRes.status, 302);
      assert.ok(uploadRes.headers.get('location')?.includes('success=Asset'));
      assert.equal(r2.objects.size, 1);

      const assetsRow = await db.from('client_assets').select('file_url').single();
      const assetUrl = assetsRow.data.file_url as string;
      assert.ok(assetUrl.startsWith('/api/assets/1/'));

      const unauth = await app.fetch(new Request(`http://localhost${assetUrl}`), envWithR2);
      assert.equal(unauth.status, 401);

      const forbidden = await app.fetch(new Request(`http://localhost${assetUrl}`, {
        headers: { Cookie: `user_session=${otherToken}` }
      }), envWithR2);
      assert.equal(forbidden.status, 403);

      const ownerGet = await app.fetch(new Request(`http://localhost${assetUrl}`, {
        headers: { Cookie: `user_session=${ownerToken}` }
      }), envWithR2);
      assert.equal(ownerGet.status, 200);
      assert.equal(await ownerGet.text(), '<svg/>');

      const adminGet = await app.fetch(new Request(`http://localhost${assetUrl}`, {
        headers: { Cookie: `admin_session=${adminToken}` }
      }), envWithR2);
      assert.equal(adminGet.status, 200);
    });

    it('direct Google OAuth generates oauth_state cookie and validates state on callback', async () => {
      const oauthEnv = {
        ...getTestEnv(),
        GOOGLE_CLIENT_ID: 'test-client-id',
        GOOGLE_CLIENT_SECRET: 'test-client-secret'
      };
      const startRes = await app.fetch(new Request('http://localhost/auth/google'), oauthEnv);
      assert.equal(startRes.status, 302);
      const loc = startRes.headers.get('location') || '';
      assert.ok(loc.startsWith('https://accounts.google.com/o/oauth2/v2/auth?'));
      assert.ok(startRes.headers.get('set-cookie')?.includes('oauth_state='));

      const badCb = await app.fetch(new Request('http://localhost/auth/callback?code=abc&state=wrong', {
        headers: { Cookie: 'oauth_state=expected' }
      }), oauthEnv);
      assert.equal(badCb.status, 400);
    });
  });

});
