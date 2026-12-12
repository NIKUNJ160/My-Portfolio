import { Context } from 'hono';
import { getBindings } from './env';

const PORTFOLIO_CACHE_KEY = 'cache:portfolio:v1';
const PORTFOLIO_CACHE_TTL_SECONDS = 60;

export async function getCachedPortfolio<T>(c: Context): Promise<T | null> {
  const { KV } = getBindings(c);
  if (!KV) return null;
  try {
    const raw = await KV.get(PORTFOLIO_CACHE_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function setCachedPortfolio<T>(c: Context, data: T): Promise<void> {
  const { KV } = getBindings(c);
  if (!KV) return;
  try {
    await KV.put(PORTFOLIO_CACHE_KEY, JSON.stringify(data), {
      expirationTtl: PORTFOLIO_CACHE_TTL_SECONDS
    });
  } catch {
    // Cache writes are best-effort
  }
}

export async function invalidatePortfolioCache(c: Context): Promise<void> {
  const { KV } = getBindings(c);
  if (!KV) return;
  try {
    await KV.delete(PORTFOLIO_CACHE_KEY);
  } catch {
    // Cache invalidation is best-effort
  }
}
