import { Hono } from 'hono';
import { Bindings, Variables, getDbClient } from '../lib/env';
import { invalidatePortfolioCache } from '../lib/cache';
import { parsePositiveInt } from '../lib/validation';
import { adminAuthMiddleware } from '../middleware/auth';
import { proposalListPage, proposalDetailsPage } from '../templates';

const adminCmsRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const ADMIN_LIST_LIMIT = 100;

adminCmsRoutes.use('/admin/metadata/*', adminAuthMiddleware);
adminCmsRoutes.use('/admin/about/*', adminAuthMiddleware);
adminCmsRoutes.use('/admin/service/*', adminAuthMiddleware);
adminCmsRoutes.use('/admin/content/*', adminAuthMiddleware);
adminCmsRoutes.use('/admin/testimonial/*', adminAuthMiddleware);
adminCmsRoutes.use('/admin/proposals/*', adminAuthMiddleware);
adminCmsRoutes.use('/admin/proposals', adminAuthMiddleware);

adminCmsRoutes.post('/admin/metadata/update', async (c) => {
  const body = await c.req.parseBody();

  const allowedKeys = [
    'site_name',
    'public_role',
    'location',
    'contact_email',
    'contact_phone',
    'meta_description',
    'about_bio_1',
    'about_bio_2',
    'hero_image_url',
    'about_profile_image',
    'about_cv_url',
    'social_github',
    'social_linkedin',
    'social_instagram',
    'social_whatsapp'
  ];

  try {
    const supabase = getDbClient(c);
    for (const key of allowedKeys) {
      if (body[key] !== undefined) {
        const { error } = await supabase.from('site_metadata').upsert(
          { key, value: String(body[key]) },
          { onConflict: 'key' }
        );
        if (error) throw new Error(error.message);
      }
    }
    await invalidatePortfolioCache(c);
    return c.redirect('/admin/menu?success=Website metadata updated successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Metadata update failed.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminCmsRoutes.post('/admin/about/update', (c) => {
  return c.redirect('/admin/metadata/update', 307);
});

adminCmsRoutes.post('/admin/metadata/json-update', async (c) => {
  let config: Record<string, unknown> = {};

  try {
    const contentType = c.req.header('content-type') || '';
    if (contentType.includes('application/json')) {
      config = await c.req.json();
    } else {
      const body = await c.req.parseBody();
      const rawJson = body.config_json as string;
      config = JSON.parse(rawJson);
    }
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      throw new Error('Config must be a JSON object');
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON';
    return c.redirect(`/admin/menu?error=${encodeURIComponent('Invalid JSON format: ' + msg)}`);
  }

  try {
    const supabase = getDbClient(c);

    const { error: cfgErr } = await supabase.from('site_metadata').upsert(
      { key: 'site_config', value: JSON.stringify(config) },
      { onConflict: 'key' }
    );
    if (cfgErr) throw new Error(cfgErr.message);

    for (const [key, value] of Object.entries(config)) {
      const valString = typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value ?? '');
      const { error } = await supabase.from('site_metadata').upsert(
        { key, value: valString },
        { onConflict: 'key' }
      );
      if (error) throw new Error(error.message);
    }

    await invalidatePortfolioCache(c);
    return c.redirect('/admin/menu?success=Website metadata JSON configuration updated successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'JSON metadata update failed.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminCmsRoutes.post('/admin/service/create', async (c) => {
  const body = await c.req.parseBody();
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const icon = String(body.icon || '').trim();

  try {
    if (!title || !description || !icon) throw new Error('All service fields are required.');
    const supabase = getDbClient(c);
    const { error } = await supabase.from('services').insert({ title, description, icon });
    if (error) throw new Error(error.message);
    await invalidatePortfolioCache(c);
    return c.redirect('/admin/menu?success=Service added successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to create service.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminCmsRoutes.post('/admin/service/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid service ID.');
    const supabase = getDbClient(c);
    const { error } = await supabase.from('services').delete().eq('id', id);
    if (error) throw new Error(error.message);
    await invalidatePortfolioCache(c);
    return c.redirect('/admin/menu?success=Service deleted successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to delete service.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminCmsRoutes.post('/admin/content/create', async (c) => {
  const body = await c.req.parseBody();
  const type = String(body.type || '');
  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();

  try {
    if (!title || !content) throw new Error('Title and content are required.');
    const supabase = getDbClient(c);
    if (type === 'project') {
      const category = String(body.category || '').trim();
      const className = String(body.class_name || '').trim();
      const imageUrl = String(body.image_url || '').trim();
      const tempSlug = `project-${Date.now()}`;

      const { error } = await supabase.from('blog_posts').insert({
        title,
        slug: tempSlug,
        content,
        is_published: 0,
        category,
        class_name: className,
        image_url: imageUrl
      });
      if (error) throw new Error(error.message);
      await invalidatePortfolioCache(c);
      return c.redirect('/admin/menu?success=Project added successfully.');
    }

    const slug = String(body.slug || '').trim();
    if (!slug) throw new Error('Slug is required for blog articles.');
    const { error } = await supabase.from('blog_posts').insert({
      title,
      slug,
      content,
      is_published: 1
    });
    if (error) throw new Error(error.message);
    await invalidatePortfolioCache(c);
    return c.redirect('/admin/menu?success=Blog article published successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to create content.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminCmsRoutes.post('/admin/content/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid content ID.');
    const supabase = getDbClient(c);
    const { error } = await supabase.from('blog_posts').delete().eq('id', id);
    if (error) throw new Error(error.message);
    await invalidatePortfolioCache(c);
    return c.redirect('/admin/menu?success=Content entry deleted successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to delete content.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminCmsRoutes.post('/admin/testimonial/create', async (c) => {
  const body = await c.req.parseBody();
  const name = String(body.name || '').trim();
  const role = String(body.role || '').trim();
  const text = String(body.text || '').trim();
  const img = String(body.img || '').trim() || '/assets/images/uploads/testi_01.png';

  try {
    if (!name || !role || !text) throw new Error('Name, role, and text are required.');
    const supabase = getDbClient(c);
    const { error } = await supabase.from('testimonials').insert({ name, role, text, img });
    if (error) throw new Error(error.message);
    await invalidatePortfolioCache(c);
    return c.redirect('/admin/menu?success=Feedback testimonial added successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to add testimonial.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminCmsRoutes.post('/admin/testimonial/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid testimonial ID.');
    const supabase = getDbClient(c);
    const { error } = await supabase.from('testimonials').delete().eq('id', id);
    if (error) throw new Error(error.message);
    await invalidatePortfolioCache(c);
    return c.redirect('/admin/menu?success=Feedback testimonial deleted successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to delete testimonial.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminCmsRoutes.get('/admin/proposals', async (c) => {
  try {
    const supabase = getDbClient(c);
    const { data: proposals, error } = await supabase
      .from('project_proposals')
      .select('id, client_id, title, budget, status, created_at')
      .order('created_at', { ascending: false })
      .limit(ADMIN_LIST_LIMIT);
    if (error) throw new Error(error.message);
    return c.html(proposalListPage(proposals || [], 'admin'));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to load proposals.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminCmsRoutes.get('/admin/proposals/:id', async (c) => {
  const id = parsePositiveInt(c.req.param('id'));
  if (!id) return c.redirect('/admin/proposals?error=Invalid proposal ID.');

  try {
    const supabase = getDbClient(c);
    const { data: proposal, error: propErr } = await supabase
      .from('project_proposals')
      .select('id, client_id, title, content_description, budget, tech_requirements, design_requirements, status, created_at')
      .eq('id', id)
      .single();
    if (propErr || !proposal) throw new Error('Proposal not found');

    const { data: comments, error: commErr } = await supabase
      .from('proposal_comments')
      .select('id, proposal_id, user_id, comment, created_at')
      .eq('proposal_id', id)
      .order('created_at', { ascending: true })
      .limit(ADMIN_LIST_LIMIT);
    if (commErr) throw new Error(commErr.message);

    return c.html(proposalDetailsPage(proposal, comments || [], 'admin'));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to load proposal.';
    return c.redirect(`/admin/proposals?error=${encodeURIComponent(msg)}`);
  }
});

export default adminCmsRoutes;
