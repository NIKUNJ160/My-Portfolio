import { Hono } from 'hono';
import { hashPassword } from '../auth';
import { Bindings, Variables, getSupabaseClient } from '../lib/env';
import { adminAuthMiddleware } from '../middleware/auth';
import {
  adminMenuPage,
  adminDataPage,
  adminClientDetailPage,
  proposalListPage,
  proposalDetailsPage
} from '../templates';

const adminRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw) return null;
  const num = Number.parseInt(raw, 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

adminRoutes.use('/admin/menu/*', adminAuthMiddleware);
adminRoutes.use('/admin/menu', adminAuthMiddleware);
adminRoutes.use('/admin/data', adminAuthMiddleware);
adminRoutes.use('/admin/clients/*', adminAuthMiddleware);
adminRoutes.use('/admin/client/*', adminAuthMiddleware);
adminRoutes.use('/admin/milestone/*', adminAuthMiddleware);
adminRoutes.use('/admin/invoice/*', adminAuthMiddleware);
adminRoutes.use('/admin/metadata/*', adminAuthMiddleware);
adminRoutes.use('/admin/about/*', adminAuthMiddleware);
adminRoutes.use('/admin/service/*', adminAuthMiddleware);
adminRoutes.use('/admin/content/*', adminAuthMiddleware);
adminRoutes.use('/admin/testimonial/*', adminAuthMiddleware);
adminRoutes.use('/admin/proposals/*', adminAuthMiddleware);
adminRoutes.use('/admin/proposals', adminAuthMiddleware);

adminRoutes.get('/admin/menu', async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const errorMsg = c.req.query('error');
    const successMsg = c.req.query('success');

    const [
      { data: users },
      { data: messages },
      { data: projects },
      { data: clientAssets },
      { data: allProjects },
      { data: allBlogs },
      { data: allServices },
      { data: allTestimonials },
      { data: meta }
    ] = await Promise.all([
      supabase.from('users').select('id, email, role').order('created_at', { ascending: false }),
      supabase.from('messages').select('*').order('created_at', { ascending: false }),
      supabase.from('client_projects').select('*').order('created_at', { ascending: false }),
      supabase.from('client_assets').select('*').order('created_at', { ascending: false }),
      supabase.from('blog_posts').select('*').eq('is_published', 0).order('id', { ascending: false }),
      supabase.from('blog_posts').select('*').eq('is_published', 1).order('created_at', { ascending: false }),
      supabase.from('services').select('*').order('created_at', { ascending: true }),
      supabase.from('testimonials').select('*').order('created_at', { ascending: false }),
      supabase.from('site_metadata').select('*')
    ]);

    const userEmailById = new Map((users || []).map((u: any) => [u.id, u.email]));
    const enrichedProjects = (projects || []).map((p: any) => ({
      ...p,
      client_email: userEmailById.get(p.client_id) || p.client_id
    }));
    const enrichedAssets = (clientAssets || []).map((a: any) => ({
      ...a,
      client_email: userEmailById.get(a.client_id) || a.client_id
    }));

    const metadata: Record<string, string> = {};
    if (meta) {
      meta.forEach((row: any) => {
        metadata[row.key] = row.value;
      });
    }

    return c.html(adminMenuPage(
      users || [],
      messages || [],
      enrichedProjects,
      enrichedAssets,
      errorMsg,
      successMsg,
      {
        allProjects: allProjects || [],
        allBlogs: allBlogs || [],
        allServices: allServices || [],
        allTestimonials: allTestimonials || [],
        metadata
      }
    ));
  } catch {
    return c.text('Admin menu loading failed. Please check database configuration.', 500);
  }
});

adminRoutes.get('/admin/data', async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const { data: blogPosts, error: blogErr } = await supabase
      .from('blog_posts')
      .select('id, title, slug, is_published, created_at')
      .order('created_at', { ascending: false });
    if (blogErr) throw new Error(blogErr.message);

    const { data: metadata, error: metaErr } = await supabase.from('site_metadata').select('*');
    if (metaErr) throw new Error(metaErr.message);

    return c.html(adminDataPage(blogPosts || [], metadata || []));
  } catch {
    return c.text('Admin data loading failed. Please check database configuration.', 500);
  }
});

/* --- Per-Client Detail Pages --- */

adminRoutes.get('/admin/clients/:projectId', async (c) => {
  const projectId = parsePositiveInt(c.req.param('projectId'));
  if (!projectId) {
    return c.redirect('/admin/menu?error=Invalid project ID.');
  }
  const errorMsg = c.req.query('error');
  const successMsg = c.req.query('success');

  try {
    const supabase = getSupabaseClient(c);
    const { data: project, error: projErr } = await supabase
      .from('client_projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (projErr || !project) {
      return c.redirect('/admin/menu?error=Client project not found.');
    }

    const { data: usr } = await supabase.from('users').select('email').eq('id', project.client_id).single();
    const enrichedProject = { ...project, client_email: usr?.email || project.client_id };

    const [
      { data: milestones },
      { data: invoices },
      { data: assets }
    ] = await Promise.all([
      supabase.from('project_milestones').select('*').eq('project_id', projectId).order('due_date', { ascending: true }),
      supabase.from('invoices').select('*').eq('project_id', projectId).order('due_date', { ascending: true }),
      supabase.from('client_assets').select('*').eq('client_id', project.client_id).order('created_at', { ascending: false })
    ]);

    return c.html(adminClientDetailPage({
      project: enrichedProject,
      milestones: milestones || [],
      invoices: invoices || [],
      assets: assets || [],
      error: errorMsg,
      success: successMsg
    }));
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/clients/:projectId/milestone', async (c) => {
  const projectId = parsePositiveInt(c.req.param('projectId'));
  if (!projectId) return c.redirect('/admin/menu?error=Invalid project ID.');

  const body = await c.req.parseBody();
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const dueDate = String(body.due_date || '').trim();
  const status = String(body.status || 'pending');

  try {
    if (!title) throw new Error('Milestone title is required.');
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('project_milestones').insert({
      project_id: projectId,
      title,
      description: description || null,
      due_date: dueDate || null,
      status
    });
    if (error) throw new Error(error.message);
    return c.redirect(`/admin/clients/${projectId}?success=Milestone added successfully.`);
  } catch (err: any) {
    return c.redirect(`/admin/clients/${projectId}?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/clients/:projectId/invoice', async (c) => {
  const projectId = parsePositiveInt(c.req.param('projectId'));
  if (!projectId) return c.redirect('/admin/menu?error=Invalid project ID.');

  const body = await c.req.parseBody();
  const invoiceNumber = String(body.invoice_number || '').trim();
  const amount = Number.parseFloat(String(body.amount || ''));
  const dueDate = String(body.due_date || '').trim();
  const paymentUrl = String(body.payment_url || '').trim();
  const status = String(body.status || 'unpaid');

  try {
    if (!invoiceNumber || !Number.isFinite(amount) || amount < 0) {
      throw new Error('Valid invoice number and amount are required.');
    }
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('invoices').insert({
      project_id: projectId,
      invoice_number: invoiceNumber,
      amount,
      due_date: dueDate || null,
      payment_url: paymentUrl || null,
      status
    });
    if (error) throw new Error(error.message);
    return c.redirect(`/admin/clients/${projectId}?success=Invoice added successfully.`);
  } catch (err: any) {
    return c.redirect(`/admin/clients/${projectId}?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/clients/:projectId/project/update', async (c) => {
  const projectId = parsePositiveInt(c.req.param('projectId'));
  if (!projectId) return c.redirect('/admin/menu?error=Invalid project ID.');

  const body = await c.req.parseBody();
  const status = String(body.status || 'onboarding');
  const figmaLink = String(body.figma_link || '').trim();
  const stagingLink = String(body.staging_link || '').trim();
  const productionLink = String(body.production_link || '').trim();

  try {
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('client_projects').update({
      status,
      figma_link: figmaLink || null,
      staging_link: stagingLink || null,
      production_link: productionLink || null,
      updated_at: new Date().toISOString()
    }).eq('id', projectId);
    if (error) throw new Error(error.message);
    return c.redirect(`/admin/clients/${projectId}?success=Project settings updated.`);
  } catch (err: any) {
    return c.redirect(`/admin/clients/${projectId}?error=${encodeURIComponent(err.message)}`);
  }
});

/* --- Users, Clients & Messages Management --- */

adminRoutes.post('/admin/menu/users/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid user ID.');
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('users').delete().eq('id', id).neq('role', 'admin');
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=User deleted successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/client/create', async (c) => {
  const body = await c.req.parseBody();
  const email = String(body.email || '').trim();
  const password = String(body.password || '');
  const projectTitle = String(body.project_title || '').trim();
  const projectDesc = String(body.project_description || '').trim();
  const figmaLink = String(body.figma_link || '').trim();
  const stagingLink = String(body.staging_link || '').trim();
  const productionLink = String(body.production_link || '').trim();

  try {
    if (!email || !password || !projectTitle) {
      throw new Error('Email, password, and project title are required.');
    }
    const supabase = getSupabaseClient(c);
    const hashed = await hashPassword(password);
    const { data: user, error: userError } = await supabase.from('users').insert({
      email,
      password_hash: hashed,
      role: 'user'
    }).select('id').single();

    if (userError || !user) {
      throw new Error(userError?.message || 'Failed to create client user account');
    }

    const { error: projectError } = await supabase.from('client_projects').insert({
      client_id: user.id,
      title: projectTitle,
      description: projectDesc,
      status: 'onboarding',
      figma_link: figmaLink || null,
      staging_link: stagingLink || null,
      production_link: productionLink || null
    });

    if (projectError) {
      await supabase.from('users').delete().eq('id', user.id);
      throw new Error(projectError.message);
    }

    return c.redirect('/admin/menu?success=Client account and project created successfully.');
  } catch (err: any) {
    const msg = err.message?.includes('UNIQUE') || err.message?.includes('duplicate key')
      ? 'Email is already registered.'
      : err.message;
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminRoutes.post('/admin/milestone/create', async (c) => {
  const body = await c.req.parseBody();
  const projectId = parsePositiveInt(String(body.project_id || ''));
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const dueDate = String(body.due_date || '').trim();
  const status = String(body.status || 'pending');

  try {
    if (!projectId || !title) throw new Error('Project and milestone title are required.');
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('project_milestones').insert({
      project_id: projectId,
      title,
      description: description || null,
      due_date: dueDate || null,
      status
    });
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Milestone added successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/invoice/create', async (c) => {
  const body = await c.req.parseBody();
  const projectId = parsePositiveInt(String(body.project_id || ''));
  const invoiceNumber = String(body.invoice_number || '').trim();
  const amount = Number.parseFloat(String(body.amount || ''));
  const dueDate = String(body.due_date || '').trim();
  const paymentUrl = String(body.payment_url || '').trim();
  const status = String(body.status || 'unpaid');

  try {
    if (!projectId || !invoiceNumber || !Number.isFinite(amount) || amount < 0) {
      throw new Error('Project, invoice number, and valid amount are required.');
    }
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('invoices').insert({
      project_id: projectId,
      invoice_number: invoiceNumber,
      amount,
      due_date: dueDate || null,
      payment_url: paymentUrl || null,
      status
    });
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Invoice billed successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/client/delete', async (c) => {
  const body = await c.req.parseBody();
  const projectId = parsePositiveInt(String(body.id || ''));

  try {
    if (!projectId) throw new Error('Invalid project ID.');
    const supabase = getSupabaseClient(c);
    const { data: project, error: fetchErr } = await supabase
      .from('client_projects')
      .select('client_id')
      .eq('id', projectId)
      .single();
    if (fetchErr) throw new Error(fetchErr.message);

    if (project) {
      const { error: delErr } = await supabase.from('users').delete().eq('id', project.client_id).neq('role', 'admin');
      if (delErr) throw new Error(delErr.message);
    }
    return c.redirect('/admin/menu?success=Client portal deleted successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

/* --- Metadata, Services, Content & Testimonials --- */

adminRoutes.post('/admin/metadata/update', async (c) => {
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
    const supabase = getSupabaseClient(c);
    for (const key of allowedKeys) {
      if (body[key] !== undefined) {
        const { error } = await supabase.from('site_metadata').upsert(
          { key, value: String(body[key]) },
          { onConflict: 'key' }
        );
        if (error) throw new Error(error.message);
      }
    }
    return c.redirect('/admin/menu?success=Website metadata updated successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/about/update', (c) => {
  return c.redirect('/admin/metadata/update', 307);
});

adminRoutes.post('/admin/metadata/json-update', async (c) => {
  let config: Record<string, any> = {};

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
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent('Invalid JSON format: ' + err.message)}`);
  }

  try {
    const supabase = getSupabaseClient(c);

    const { error: cfgErr } = await supabase.from('site_metadata').upsert(
      { key: 'site_config', value: JSON.stringify(config) },
      { onConflict: 'key' }
    );
    if (cfgErr) throw new Error(cfgErr.message);

    for (const [key, value] of Object.entries(config)) {
      const valString = typeof value === 'object' ? JSON.stringify(value) : String(value);
      const { error } = await supabase.from('site_metadata').upsert(
        { key, value: valString },
        { onConflict: 'key' }
      );
      if (error) throw new Error(error.message);
    }

    return c.redirect('/admin/menu?success=Website metadata JSON configuration updated successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/service/create', async (c) => {
  const body = await c.req.parseBody();
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const icon = String(body.icon || '').trim();

  try {
    if (!title || !description || !icon) throw new Error('All service fields are required.');
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('services').insert({ title, description, icon });
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Service added successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/service/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid service ID.');
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('services').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Service deleted successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/content/create', async (c) => {
  const body = await c.req.parseBody();
  const type = String(body.type || '');
  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();

  try {
    if (!title || !content) throw new Error('Title and content are required.');
    const supabase = getSupabaseClient(c);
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
      return c.redirect('/admin/menu?success=Project added successfully.');
    } else {
      const slug = String(body.slug || '').trim();
      if (!slug) throw new Error('Slug is required for blog articles.');
      const { error } = await supabase.from('blog_posts').insert({
        title,
        slug,
        content,
        is_published: 1
      });
      if (error) throw new Error(error.message);
      return c.redirect('/admin/menu?success=Blog article published successfully.');
    }
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/content/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid content ID.');
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('blog_posts').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Content entry deleted successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/testimonial/create', async (c) => {
  const body = await c.req.parseBody();
  const name = String(body.name || '').trim();
  const role = String(body.role || '').trim();
  const text = String(body.text || '').trim();
  const img = String(body.img || '').trim() || '/assets/images/uploads/testi_01.png';

  try {
    if (!name || !role || !text) throw new Error('Name, role, and text are required.');
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('testimonials').insert({ name, role, text, img });
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Feedback testimonial added successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/testimonial/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid testimonial ID.');
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('testimonials').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Feedback testimonial deleted successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.post('/admin/menu/messages/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid message ID.');
    const supabase = getSupabaseClient(c);
    const { error } = await supabase.from('messages').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Message deleted successfully.');
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

/* --- Project Proposals (Admin) --- */

adminRoutes.get('/admin/proposals', async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const { data: proposals, error } = await supabase
      .from('project_proposals')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return c.html(proposalListPage(proposals || [], 'admin'));
  } catch (err: any) {
    return c.redirect(`/admin/menu?error=${encodeURIComponent(err.message)}`);
  }
});

adminRoutes.get('/admin/proposals/:id', async (c) => {
  const id = parsePositiveInt(c.req.param('id'));
  if (!id) return c.redirect('/admin/proposals?error=Invalid proposal ID.');

  try {
    const supabase = getSupabaseClient(c);
    const { data: proposal, error: propErr } = await supabase
      .from('project_proposals')
      .select('*')
      .eq('id', id)
      .single();
    if (propErr || !proposal) throw new Error('Proposal not found');

    const { data: comments, error: commErr } = await supabase
      .from('proposal_comments')
      .select('*')
      .eq('proposal_id', id)
      .order('created_at', { ascending: true });
    if (commErr) throw new Error(commErr.message);

    return c.html(proposalDetailsPage(proposal, comments || [], 'admin'));
  } catch (err: any) {
    return c.redirect(`/admin/proposals?error=${encodeURIComponent(err.message)}`);
  }
});

export default adminRoutes;
