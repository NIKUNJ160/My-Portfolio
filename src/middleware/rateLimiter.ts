import { MiddlewareHandler } from 'hono';
import { getBindings } from '../lib/env';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const ipStore = new Map<string, RateLimitRecord>();
const MAX_STORE_ENTRIES = 1000;
const MIN_KV_TTL_SECONDS = 60;

function pruneExpired(now: number) {
  if (ipStore.size < MAX_STORE_ENTRIES) return;
  for (const [ip, record] of ipStore.entries()) {
    if (now > record.resetTime) {
      ipStore.delete(ip);
    }
  }
}

export function rateLimiter(options: { maxRequests: number; windowMs: number }): MiddlewareHandler {
  const { maxRequests, windowMs } = options;

  return async (c, next) => {
    const clientIp = c.req.header('cf-connecting-ip') ||
      c.req.header('x-forwarded-for')?.split(',')[0].trim() ||
      c.req.header('x-real-ip') ||
      '127.0.0.1';

    const now = Date.now();
    const { KV } = getBindings(c);
    let record: RateLimitRecord | null = null;

    if (KV) {
      try {
        const raw = await KV.get(`rl:${clientIp}`);
        record = raw ? (JSON.parse(raw) as RateLimitRecord) : null;
      } catch {
        record = null;
      }
    } else {
      pruneExpired(now);
      record = ipStore.get(clientIp) || null;
    }

    if (!record || now > record.resetTime) {
      const nextRecord: RateLimitRecord = { count: 1, resetTime: now + windowMs };
      if (KV) {
        const ttl = Math.max(MIN_KV_TTL_SECONDS, Math.ceil(windowMs / 1000));
        await KV.put(`rl:${clientIp}`, JSON.stringify(nextRecord), { expirationTtl: ttl }).catch(() => {});
      } else {
        ipStore.set(clientIp, nextRecord);
      }
      return await next();
    }

    if (record.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((record.resetTime - now) / 1000));
      c.header('Retry-After', String(retryAfterSeconds));
      return c.html(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Too Many Requests — Nikunj Pateliya</title>
          <link rel="stylesheet" href="/assets/css/style.css">
        </head>
        <body style="display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:20px; box-sizing:border-box;">
          <div class="bento-box" style="max-width:480px; width:100%; text-align:center;">
            <h1 style="font-size:1.8rem; margin-bottom:0.5rem; color:var(--text-primary);">Too Many Requests</h1>
            <p style="color:var(--text-secondary); margin-bottom:1.5rem; line-height:1.5;">
              You have exceeded the maximum allowed login or authentication attempts. Please try again in <strong>${retryAfterSeconds} seconds</strong>.
            </p>
            <a href="/" class="btn">Return to Home</a>
          </div>
        </body>
        </html>
      `, 429);
    }

    const updatedRecord: RateLimitRecord = { count: record.count + 1, resetTime: record.resetTime };
    if (KV) {
      const ttl = Math.max(MIN_KV_TTL_SECONDS, Math.ceil((record.resetTime - now) / 1000));
      await KV.put(`rl:${clientIp}`, JSON.stringify(updatedRecord), { expirationTtl: ttl }).catch(() => {});
    } else {
      record.count += 1;
    }
    return await next();
  };
}
