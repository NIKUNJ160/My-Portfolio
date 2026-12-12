import { Hono } from 'hono';
import { SupabaseClient } from '@supabase/supabase-js';
import { Bindings, Variables, getSafeOrigin, getSupabaseClient, tryGetSupabaseClient } from '../lib/env';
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

async function fetchPortfolioData(supabase: SupabaseClient | null) {
  if (!supabase) {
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
      supabase.from('blog_posts').select('*').eq('is_published', 0).order('id', { ascending: false }),
      supabase.from('blog_posts').select('*').eq('is_published', 1).order('created_at', { ascending: false }),
      supabase.from('services').select('*').order('created_at', { ascending: true }),
      supabase.from('testimonials').select('*').order('created_at', { ascending: false }),
      supabase.from('site_metadata').select('*')
    ]);

    const skills = [
      { name: 'TypeScript' }, { name: 'JavaScript' }, { name: 'HTML/CSS' },
      { name: 'Hono' }, { name: 'Cloudflare Workers' }, { name: 'Supabase/PostgreSQL' }
    ];

    const metadata: Record<string, string> = {};
    if (meta) {
      meta.forEach((row: any) => {
        metadata[row.key] = row.value;
      });
    }

    const services = (dbServices || []).map((s: any) => ({
      title: s.title,
      desc: s.description,
      icon: s.icon
    }));

    const testimonials = (dbTestimonials || []).map((t: any) => ({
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
  const supabase = tryGetSupabaseClient(c);
  const data = await fetchPortfolioData(supabase);
  const role = await getCurrentUserRole(c);
  return c.html(homePage(data, role));
});

publicRoutes.get('/api/portfolio-data', async (c) => {
  const supabase = tryGetSupabaseClient(c);
  const data = await fetchPortfolioData(supabase);
  return c.json(data);
});

publicRoutes.get('/api/metadata', async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const { data: meta, error } = await supabase.from('site_metadata').select('*');
    if (error) throw new Error(error.message);

    const metadata: Record<string, string> = {};
    if (meta) {
      meta.forEach((row: any) => {
        metadata[row.key] = row.value;
      });
    }
    return c.json(metadata);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

publicRoutes.get('/sitemap.xml', async (c) => {
  let blogs: any[] = [];
  try {
    const supabase = tryGetSupabaseClient(c);
    if (supabase) {
      const { data } = await supabase.from('blog_posts').select('slug, updated_at').eq('is_published', 1);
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
    const supabase = getSupabaseClient(c);
    const contactDetails = phone ? `Reply to: ${email} | Phone: ${phone}` : `Reply to: ${email}`;
    const { error } = await supabase.from('messages').insert({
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
    const supabase = getSupabaseClient(c);
    const { data: posts, error } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('is_published', 1)
      .order('created_at', { ascending: false });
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
    const supabase = getSupabaseClient(c);
    const { data: post, error } = await supabase
      .from('blog_posts')
      .select('*')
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
