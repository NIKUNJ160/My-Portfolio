import { Hono } from 'hono';
import { hashPassword } from '../auth';
import { Bindings, Variables, getDbClient } from '../lib/env';
import {
  INVOICE_STATUSES,
  MILESTONE_STATUSES,
  PROJECT_STATUSES,
  isAllowedValue,
  parsePositiveInt
} from '../lib/validation';
import { adminAuthMiddleware } from '../middleware/auth';
import { adminMenuPage, adminDataPage, adminClientDetailPage } from '../templates';

const adminRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const ADMIN_LIST_LIMIT = 100;

adminRoutes.use('/admin/menu/*', adminAuthMiddleware);
adminRoutes.use('/admin/menu', adminAuthMiddleware);
adminRoutes.use('/admin/data', adminAuthMiddleware);
adminRoutes.use('/admin/clients/*', adminAuthMiddleware);
adminRoutes.use('/admin/client/*', adminAuthMiddleware);
adminRoutes.use('/admin/milestone/*', adminAuthMiddleware);
adminRoutes.use('/admin/invoice/*', adminAuthMiddleware);

adminRoutes.get('/admin/menu', async (c) => {
  try {
    const supabase = getDbClient(c);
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
      supabase.from('users').select('id, email, role').order('created_at', { ascending: false }).limit(ADMIN_LIST_LIMIT),
      supabase.from('messages').select('id, subject, body, status, created_at').order('created_at', { ascending: false }).limit(ADMIN_LIST_LIMIT),
      supabase.from('client_projects').select('id, client_id, title, status, figma_link, staging_link, production_link, created_at').order('created_at', { ascending: false }).limit(ADMIN_LIST_LIMIT),
      supabase.from('client_assets').select('id, client_id, category, description, file_name, file_url, created_at').order('created_at', { ascending: false }).limit(ADMIN_LIST_LIMIT),
      supabase.from('blog_posts').select('id, title, category').eq('is_published', 0).order('id', { ascending: false }).limit(ADMIN_LIST_LIMIT),
      supabase.from('blog_posts').select('id, title, slug').eq('is_published', 1).order('created_at', { ascending: false }).limit(ADMIN_LIST_LIMIT),
      supabase.from('services').select('id, title, description').order('created_at', { ascending: true }).limit(ADMIN_LIST_LIMIT),
      supabase.from('testimonials').select('id, name, role, text').order('created_at', { ascending: false }).limit(ADMIN_LIST_LIMIT),
      supabase.from('site_metadata').select('key, value').limit(ADMIN_LIST_LIMIT)
    ]);

    const userEmailById = new Map((users || []).map((u: { id: number; email: string }) => [u.id, u.email]));
    const enrichedProjects = (projects || []).map((p: { client_id: number; [k: string]: unknown }) => ({
      ...p,
      client_email: userEmailById.get(p.client_id) || p.client_id
    }));
    const enrichedAssets = (clientAssets || []).map((a: { client_id: number; [k: string]: unknown }) => ({
      ...a,
      client_email: userEmailById.get(a.client_id) || a.client_id
    }));

    const metadata: Record<string, string> = {};
    if (meta) {
      meta.forEach((row: { key: string; value: string }) => {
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
    const supabase = getDbClient(c);
    const { data: blogPosts, error: blogErr } = await supabase
      .from('blog_posts')
      .select('id, title, slug, is_published, created_at')
      .order('created_at', { ascending: false })
      .limit(ADMIN_LIST_LIMIT);
    if (blogErr) throw new Error(blogErr.message);

    const { data: metadata, error: metaErr } = await supabase
      .from('site_metadata')
      .select('key, value')
      .limit(ADMIN_LIST_LIMIT);
    if (metaErr) throw new Error(metaErr.message);

    return c.html(adminDataPage(blogPosts || [], metadata || []));
  } catch {
    return c.text('Admin data loading failed. Please check database configuration.', 500);
  }
});

adminRoutes.get('/admin/clients/:projectId', async (c) => {
  const projectId = parsePositiveInt(c.req.param('projectId'));
  if (!projectId) return c.redirect('/admin/menu?error=Invalid project ID.');

  const errorMsg = c.req.query('error');
  const successMsg = c.req.query('success');

  try {
    const supabase = getDbClient(c);
    const { data: project, error: projErr } = await supabase
      .from('client_projects')
      .select('id, client_id, title, description, status, figma_link, staging_link, production_link, created_at')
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
      supabase.from('project_milestones').select('id, title, description, due_date, status').eq('project_id', projectId).order('due_date', { ascending: true }).limit(ADMIN_LIST_LIMIT),
      supabase.from('invoices').select('id, invoice_number, amount, due_date, status, payment_url').eq('project_id', projectId).order('due_date', { ascending: true }).limit(ADMIN_LIST_LIMIT),
      supabase.from('client_assets').select('id, category, description, file_name, file_url, created_at').eq('client_id', project.client_id).order('created_at', { ascending: false }).limit(ADMIN_LIST_LIMIT)
    ]);

    return c.html(adminClientDetailPage({
      project: enrichedProject,
      milestones: milestones || [],
      invoices: invoices || [],
      assets: assets || [],
      error: errorMsg,
      success: successMsg
    }));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to load client details.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminRoutes.post('/admin/clients/:projectId/milestone', async (c) => {
  const projectId = parsePositiveInt(c.req.param('projectId'));
  if (!projectId) return c.redirect('/admin/menu?error=Invalid project ID.');

  const body = await c.req.parseBody();
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const dueDate = String(body.due_date || '').trim();
  const rawStatus = String(body.status || 'pending');
  const status = isAllowedValue(rawStatus, MILESTONE_STATUSES) ? rawStatus : 'pending';

  try {
    if (!title) throw new Error('Milestone title is required.');
    const supabase = getDbClient(c);
    const { error } = await supabase.from('project_milestones').insert({
      project_id: projectId,
      title,
      description: description || null,
      due_date: dueDate || null,
      status
    });
    if (error) throw new Error(error.message);
    return c.redirect(`/admin/clients/${projectId}?success=Milestone added successfully.`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to add milestone.';
    return c.redirect(`/admin/clients/${projectId}?error=${encodeURIComponent(msg)}`);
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
  const rawStatus = String(body.status || 'unpaid');
  const status = isAllowedValue(rawStatus, INVOICE_STATUSES) ? rawStatus : 'unpaid';

  try {
    if (!invoiceNumber || !Number.isFinite(amount) || amount < 0) {
      throw new Error('Valid invoice number and amount are required.');
    }
    const supabase = getDbClient(c);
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
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to add invoice.';
    return c.redirect(`/admin/clients/${projectId}?error=${encodeURIComponent(msg)}`);
  }
});

adminRoutes.post('/admin/clients/:projectId/project/update', async (c) => {
  const projectId = parsePositiveInt(c.req.param('projectId'));
  if (!projectId) return c.redirect('/admin/menu?error=Invalid project ID.');

  const body = await c.req.parseBody();
  const rawStatus = String(body.status || 'onboarding');
  const status = isAllowedValue(rawStatus, PROJECT_STATUSES) ? rawStatus : 'onboarding';
  const figmaLink = String(body.figma_link || '').trim();
  const stagingLink = String(body.staging_link || '').trim();
  const productionLink = String(body.production_link || '').trim();

  try {
    const supabase = getDbClient(c);
    const { error } = await supabase.from('client_projects').update({
      status,
      figma_link: figmaLink || null,
      staging_link: stagingLink || null,
      production_link: productionLink || null,
      updated_at: new Date().toISOString()
    }).eq('id', projectId);
    if (error) throw new Error(error.message);
    return c.redirect(`/admin/clients/${projectId}?success=Project settings updated.`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to update project settings.';
    return c.redirect(`/admin/clients/${projectId}?error=${encodeURIComponent(msg)}`);
  }
});

adminRoutes.post('/admin/menu/users/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid user ID.');
    const supabase = getDbClient(c);
    const { error } = await supabase.from('users').delete().eq('id', id).neq('role', 'admin');
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=User deleted successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to delete user.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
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
    const supabase = getDbClient(c);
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
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : 'Failed to create client.';
    const msg = rawMsg.includes('UNIQUE') || rawMsg.includes('duplicate key')
      ? 'Email is already registered.'
      : rawMsg;
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminRoutes.post('/admin/milestone/create', async (c) => {
  const body = await c.req.parseBody();
  const projectId = parsePositiveInt(String(body.project_id || ''));
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const dueDate = String(body.due_date || '').trim();
  const rawStatus = String(body.status || 'pending');
  const status = isAllowedValue(rawStatus, MILESTONE_STATUSES) ? rawStatus : 'pending';

  try {
    if (!projectId || !title) throw new Error('Project and milestone title are required.');
    const supabase = getDbClient(c);
    const { error } = await supabase.from('project_milestones').insert({
      project_id: projectId,
      title,
      description: description || null,
      due_date: dueDate || null,
      status
    });
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Milestone added successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to add milestone.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminRoutes.post('/admin/invoice/create', async (c) => {
  const body = await c.req.parseBody();
  const projectId = parsePositiveInt(String(body.project_id || ''));
  const invoiceNumber = String(body.invoice_number || '').trim();
  const amount = Number.parseFloat(String(body.amount || ''));
  const dueDate = String(body.due_date || '').trim();
  const paymentUrl = String(body.payment_url || '').trim();
  const rawStatus = String(body.status || 'unpaid');
  const status = isAllowedValue(rawStatus, INVOICE_STATUSES) ? rawStatus : 'unpaid';

  try {
    if (!projectId || !invoiceNumber || !Number.isFinite(amount) || amount < 0) {
      throw new Error('Project, invoice number, and valid amount are required.');
    }
    const supabase = getDbClient(c);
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
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to bill invoice.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminRoutes.post('/admin/client/delete', async (c) => {
  const body = await c.req.parseBody();
  const projectId = parsePositiveInt(String(body.id || ''));

  try {
    if (!projectId) throw new Error('Invalid project ID.');
    const supabase = getDbClient(c);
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
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to delete client portal.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

adminRoutes.post('/admin/menu/messages/delete', async (c) => {
  const body = await c.req.parseBody();
  const id = parsePositiveInt(String(body.id || ''));

  try {
    if (!id) throw new Error('Invalid message ID.');
    const supabase = getDbClient(c);
    const { error } = await supabase.from('messages').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return c.redirect('/admin/menu?success=Message deleted successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to delete message.';
    return c.redirect(`/admin/menu?error=${encodeURIComponent(msg)}`);
  }
});

export default adminRoutes;
