import { Hono } from 'hono';
import { Bindings, Variables, getSafeOrigin, getDbClient, tryGetDbClient } from '../lib/env';
import { getCachedPortfolio, setCachedPortfolio } from '../lib/cache';
import { DbClient } from '../lib/d1';
import { escapeHtml } from '../lib/html';
import { getCurrentUserRole } from '../middleware/auth';
import {
  homePage,
  blogListPage,
  blogDetailPage,
  privacyPage,
  termsPage
} from '../templates';

const publicRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const PUBLIC_LIST_LIMIT = 50;

async function fetchPortfolioData(db: DbClient | null) {
  if (!db) {
    return { projects: [], skills: [], services: [], blogPosts: [], metadata: {}, testimonials: [] };
  }
  try {
    const [
      { data: projects },
      { data: blogPosts },
      { data: dbServices },
      { data: dbTestimonials },
      { data: meta }
    ] = await Promise.all([
      db
        .from('blog_posts')
        .select('id, title, slug, content, category, class_name, image_url, created_at')
        .eq('is_published', 0)
        .order('id', { ascending: false })
        .limit(PUBLIC_LIST_LIMIT),
      db
        .from('blog_posts')
        .select('id, title, slug, content, created_at')
        .eq('is_published', 1)
        .order('created_at', { ascending: false })
        .limit(PUBLIC_LIST_LIMIT),
      db
        .from('services')
        .select('id, title, description, icon')
        .order('created_at', { ascending: true })
        .limit(PUBLIC_LIST_LIMIT),
      db
        .from('testimonials')
        .select('id, name, role, text, img')
        .order('created_at', { ascending: false })
        .limit(PUBLIC_LIST_LIMIT),
      db
        .from('site_metadata')
        .select('key, value')
        .limit(100)
    ]);

    const skills = [
      { name: 'TypeScript' }, { name: 'JavaScript' }, { name: 'HTML/CSS' },
      { name: 'Hono' }, { name: 'Cloudflare Workers' }, { name: 'Supabase/PostgreSQL' }
    ];

    const metadata: Record<string, string> = {};
    if (meta) {
      meta.forEach((row: { key: string; value: string }) => {
        metadata[row.key] = row.value;
      });
    }

    const services = (dbServices || []).map((s: { title: string; description: string; icon: string }) => ({
      title: s.title,
      desc: s.description,
      icon: s.icon
    }));

    const testimonials = (dbTestimonials || []).map((t: { name: string; role: string; text: string; img?: string }) => ({
      name: t.name,
      role: t.role,
      text: t.text,
      img: t.img || '/assets/images/uploads/testi_01.png'
    }));

    return { projects: projects || [], skills, services, blogPosts: blogPosts || [], metadata, testimonials };
  } catch {
    return { projects: [], skills: [], services: [], blogPosts: [], metadata: {}, testimonials: [] };
  }
}

publicRoutes.get('/', async (c) => {
  let portfolioData = await getCachedPortfolio<Awaited<ReturnType<typeof fetchPortfolioData>>>(c);
  if (!portfolioData) {
    const db = tryGetDbClient(c);
    portfolioData = await fetchPortfolioData(db);
    if (db) await setCachedPortfolio(c, portfolioData);
  }
  const role = await getCurrentUserRole(c);
  return c.html(homePage(portfolioData, role));
});

publicRoutes.get('/api/portfolio-data', async (c) => {
  let portfolioData = await getCachedPortfolio<Awaited<ReturnType<typeof fetchPortfolioData>>>(c);
  if (!portfolioData) {
    const db = tryGetDbClient(c);
    portfolioData = await fetchPortfolioData(db);
    if (db) await setCachedPortfolio(c, portfolioData);
  }
  return c.json(portfolioData);
});

publicRoutes.get('/api/metadata', async (c) => {
  try {
    const db = getDbClient(c);
    const { data: meta, error } = await db.from('site_metadata').select('key, value').limit(100);
    if (error) throw new Error(error.message);

    const metadata: Record<string, string> = {};
    if (meta) {
      meta.forEach((row: { key: string; value: string }) => {
        metadata[row.key] = row.value;
      });
    }
    return c.json(metadata);
  } catch {
    return c.json({ error: 'Failed to load site metadata.' }, 500);
  }
});

publicRoutes.get('/sitemap.xml', async (c) => {
  let blogs: Array<{ slug: string }> = [];
  try {
    const db = tryGetDbClient(c);
    if (db) {
      const { data } = await db
        .from('blog_posts')
        .select('slug')
        .eq('is_published', 1)
        .limit(200);
      blogs = data || [];
    }
  } catch {}

  const baseUrl = getSafeOrigin(c);

  const urls = [
    { loc: `${baseUrl}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${baseUrl}/blog`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${baseUrl}/privacy`, changefreq: 'yearly', priority: '0.3' },
    { loc: `${baseUrl}/terms`, changefreq: 'yearly', priority: '0.3' }
  ];

  blogs.forEach(b => {
    if (b.slug) {
      urls.push({
        loc: `${baseUrl}/blog/${encodeURIComponent(String(b.slug))}`,
        changefreq: 'monthly',
        priority: '0.8'
      });
    }
  });

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${urls.map(u => `
  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('')}
</urlset>`;

  c.header('Content-Type', 'application/xml');
  c.header('Cache-Control', 'public, max-age=3600');
  return c.text(sitemapXml.trim());
});

publicRoutes.get('/contact', (c) => c.redirect('/user/login'));

publicRoutes.post('/contact', async (c) => {
  const body = await c.req.parseBody();
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').trim();
  const message = String(body.message || '').trim();

  if (!name || !email || !message) {
    return c.json({ ok: false, message: 'Name, email, and message are required.' }, 400);
  }

  try {
    const db = getDbClient(c);
    const contactDetails = phone ? `Reply to: ${email} | Phone: ${phone}` : `Reply to: ${email}`;
    const { error } = await db.from('messages').insert({
      subject: `Contact from ${name}`,
      body: `${message} (${contactDetails})`,
      status: 'new'
    });
    if (error) throw new Error(error.message);

    return c.json({ ok: true, message: "Your message has been sent! We'll get back to you soon." });
  } catch {
    return c.json({ ok: false, message: 'Something went wrong. Please try again.' }, 500);
  }
});

publicRoutes.get('/privacy', async (c) => {
  const role = await getCurrentUserRole(c);
  return c.html(privacyPage(role));
});

publicRoutes.get('/terms', async (c) => {
  const role = await getCurrentUserRole(c);
  return c.html(termsPage(role));
});

publicRoutes.get('/blog', async (c) => {
  const role = await getCurrentUserRole(c);
  try {
    const db = getDbClient(c);
    const { data: posts, error } = await db
      .from('blog_posts')
      .select('id, title, slug, content, created_at')
      .eq('is_published', 1)
      .order('created_at', { ascending: false })
      .limit(PUBLIC_LIST_LIMIT);
    if (error) throw new Error(error.message);
    return c.html(blogListPage(posts || [], role));
  } catch {
    return c.html(blogListPage([], role));
  }
});

publicRoutes.get('/blog/:slug', async (c) => {
  const slug = c.req.param('slug');
  const role = await getCurrentUserRole(c);
  try {
    const db = getDbClient(c);
    const { data: post, error } = await db
      .from('blog_posts')
      .select('id, title, slug, content, created_at')
      .eq('slug', slug)
      .eq('is_published', 1)
      .single();
    if (error || !post) return c.notFound();
    return c.html(blogDetailPage(post, role));
  } catch {
    return c.notFound();
  }
});

export default publicRoutes;
