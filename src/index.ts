import { Hono } from 'hono';
import { Bindings, Variables } from './lib/env';
import { rateLimiter } from './middleware/rateLimiter';
import publicRoutes from './routes/public';
import analyticsRoutes from './routes/analytics';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import adminCmsRoutes from './routes/admin-cms';
import clientRoutes from './routes/client';

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// Security headers middleware
app.use('*', async (c, next) => {
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  await next();
});

// Rate limiter middleware for sensitive auth routes (max 15 requests per 30 seconds per IP)
const authRateLimiter = rateLimiter({ maxRequests: 15, windowMs: 30 * 1000 });
app.use('/user/login', authRateLimiter);
app.use('/user/register', authRateLimiter);
app.use('/admin/login', authRateLimiter);
app.use('/user/forgot-password', authRateLimiter);

app.route('/', publicRoutes);
app.route('/', analyticsRoutes);
app.route('/', authRoutes);
app.route('/', adminRoutes);
app.route('/', adminCmsRoutes);
app.route('/', clientRoutes);

export default app;
