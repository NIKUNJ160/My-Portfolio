import { Hono } from 'hono';
import { deleteCookie } from 'hono/cookie';
import { Bindings, Variables, getBindings, getDbClient } from '../lib/env';
import { ASSET_CATEGORIES, isAllowedValue, parsePositiveInt } from '../lib/validation';
import {
  adminAuthMiddleware,
  getSessionFromCookie,
  userAuthMiddleware
} from '../middleware/auth';
import {
  clientDashboardPage,
  proposalRequestPage,
  proposalListPage,
  proposalDetailsPage
} from '../templates';

const clientRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const CLIENT_LIST_LIMIT = 50;

clientRoutes.get('/client/dashboard', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  const errorMsg = c.req.query('error');
  const successMsg = c.req.query('success');

  try {
    const db = getDbClient(c);
    const { data: user } = await db
      .from('users')
      .select('id, email, role')
      .eq('email', session.email)
      .single();
    if (!user) {
      deleteCookie(c, 'user_session', { path: '/' });
      return c.redirect('/user/login');
    }

    const { data: project } = await db
      .from('client_projects')
      .select('id, client_id, title, description, status, figma_link, staging_link, production_link')
      .eq('client_id', user.id)
      .single();

    let milestones: unknown[] = [];
    let invoices: unknown[] = [];
    let assets: unknown[] = [];

    if (project) {
      const [
        { data: ms },
        { data: invs },
        { data: asts }
      ] = await Promise.all([
        db
          .from('project_milestones')
          .select('id, title, description, due_date, status')
          .eq('project_id', project.id)
          .order('due_date', { ascending: true })
          .limit(CLIENT_LIST_LIMIT),
        db
          .from('invoices')
          .select('id, invoice_number, amount, due_date, status, payment_url')
          .eq('project_id', project.id)
          .order('due_date', { ascending: true })
          .limit(CLIENT_LIST_LIMIT),
        db
          .from('client_assets')
          .select('id, category, description, file_name, file_url, created_at')
          .eq('client_id', user.id)
          .order('created_at', { ascending: false })
          .limit(CLIENT_LIST_LIMIT)
      ]);
      milestones = ms || [];
      invoices = invs || [];
      assets = asts || [];
    } else {
      const { data: proposals } = await db
        .from('project_proposals')
        .select('id')
        .eq('client_id', user.id)
        .limit(1);
      if (!proposals || proposals.length === 0) {
        return c.redirect('/client/proposals/new');
      }
    }

    return c.html(clientDashboardPage({
      client: user,
      project,
      milestones,
      invoices,
      assets,
      error: errorMsg,
      success: successMsg
    }));
  } catch {
    return c.html(clientDashboardPage({
      client: { email: session.email },
      project: null,
      milestones: [],
      invoices: [],
      assets: [],
      error: 'An error occurred loading your dashboard. Please try again.'
    }));
  }
});

clientRoutes.post('/client/upload', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  const body = await c.req.parseBody();
  const rawCategory = String(body.category || 'Other');
  const category = isAllowedValue(rawCategory, ASSET_CATEGORIES) ? rawCategory : 'Other';
  const description = String(body.description || '').trim();
  const file = body.file as File;

  try {
    const db = getDbClient(c);
    const { UPLOADS } = getBindings(c);
    if (!UPLOADS) {
      throw new Error('Object storage (Cloudflare R2) is not configured yet.');
    }

    const { data: user } = await db.from('users').select('id').eq('email', session.email).single();
    if (!user) throw new Error('User not found');

    if (!file || typeof file === 'string' || file.size === 0) {
      throw new Error('Please select a valid file to upload.');
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('File exceeds the maximum allowed size of 10MB.');
    }

    const fileName = file.name;
    const fileType = file.type || 'application/octet-stream';
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const objectName = `${Date.now()}_${cleanFileName}`;
    const objectKey = `${user.id}/${objectName}`;

    const fileBuffer = await file.arrayBuffer();
    await UPLOADS.put(objectKey, fileBuffer, {
      httpMetadata: { contentType: fileType }
    });

    const fileUrl = `/api/assets/${user.id}/${encodeURIComponent(objectName)}`;

    const { error: dbError } = await db.from('client_assets').insert({
      client_id: user.id,
      category,
      description,
      file_name: fileName,
      file_url: fileUrl
    });

    if (dbError) {
      await UPLOADS.delete(objectKey).catch(() => {});
      throw new Error('Failed to save uploaded asset record.');
    }

    return c.redirect('/client/dashboard?success=Asset uploaded successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Upload failed.';
    return c.redirect(`/client/dashboard?error=${encodeURIComponent(msg)}`);
  }
});

clientRoutes.get('/api/assets/:userId/:fileName', async (c) => {
  const userId = parsePositiveInt(c.req.param('userId'));
  const rawFileName = c.req.param('fileName');
  if (!userId || !rawFileName || rawFileName.includes('..') || rawFileName.includes('/')) {
    return c.text('Invalid asset path.', 400);
  }

  const adminSession = await getSessionFromCookie(c, 'admin_session', 'admin');
  const userSession = adminSession ? null : await getSessionFromCookie(c, 'user_session', 'user');
  if (!adminSession && !userSession) {
    return c.text('Unauthorized', 401);
  }

  const { UPLOADS } = getBindings(c);
  if (!UPLOADS) {
    return c.text('Object storage (Cloudflare R2) is not configured.', 503);
  }

  if (!adminSession && userSession) {
    const db = getDbClient(c);
    const { data: user } = await db.from('users').select('id').eq('email', userSession.email).single();
    if (!user || user.id !== userId) {
      return c.text('Forbidden', 403);
    }
  }

  const objectKey = `${userId}/${decodeURIComponent(rawFileName)}`;
  const obj = await UPLOADS.get(objectKey);
  if (!obj) {
    return c.notFound();
  }

  const data = await obj.arrayBuffer();
  const contentType = obj.httpMetadata?.contentType || 'application/octet-stream';
  return new Response(data, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=300'
    }
  });
});

clientRoutes.post('/client/message', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  const body = await c.req.parseBody();
  const subject = String(body.subject || '').trim();
  const messageBody = String(body.body || '').trim();

  try {
    if (!subject || !messageBody) throw new Error('Subject and message are required.');
    const db = getDbClient(c);
    const { data: user } = await db.from('users').select('id').eq('email', session.email).single();
    if (!user) throw new Error('User not found');

    const { error } = await db.from('messages').insert({
      user_id: user.id,
      subject: `[Client Portal] ${subject}`,
      body: `${messageBody} (Reply to client: ${session.email})`,
      status: 'new'
    });
    if (error) throw new Error('Failed to send message.');

    return c.redirect('/client/dashboard?success=Message sent to Nikunj successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to send message.';
    return c.redirect(`/client/dashboard?error=${encodeURIComponent(msg)}`);
  }
});

/* --- Project Proposals (Client & Shared Negotiation) --- */

clientRoutes.get('/client/proposals/new', userAuthMiddleware, (c) => {
  return c.html(proposalRequestPage());
});

clientRoutes.post('/api/proposals', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  const body = await c.req.parseBody();
  const title = String(body.title || '').trim();
  const contentDescription = String(body.content_description || '').trim();
  const rawBudget = body.budget ? Number.parseFloat(String(body.budget)) : null;
  const budget = rawBudget !== null && Number.isFinite(rawBudget) && rawBudget >= 0 ? rawBudget : null;
  const techRequirements = String(body.tech_requirements || '').trim();
  const designRequirements = String(body.design_requirements || '').trim();

  try {
    if (!title || !contentDescription) throw new Error('Title and description are required.');
    const db = getDbClient(c);
    const { data: user } = await db.from('users').select('id').eq('email', session.email).single();
    if (!user) throw new Error('User not found');

    const { error } = await db.from('project_proposals').insert({
      client_id: user.id,
      title,
      content_description: contentDescription,
      budget,
      tech_requirements: techRequirements || null,
      design_requirements: designRequirements || null,
      status: 'pending'
    });
    if (error) throw new Error('Failed to submit proposal.');

    return c.redirect('/client/proposals?success=Proposal submitted successfully.');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Proposal submission failed.';
    return c.redirect(`/client/dashboard?error=${encodeURIComponent(msg)}`);
  }
});

clientRoutes.get('/client/proposals', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  try {
    const db = getDbClient(c);
    const { data: user } = await db.from('users').select('id').eq('email', session.email).single();
    if (!user) throw new Error('User not found');

    const { data: proposals, error } = await db
      .from('project_proposals')
      .select('id, client_id, title, budget, status, created_at')
      .eq('client_id', user.id)
      .order('created_at', { ascending: false })
      .limit(CLIENT_LIST_LIMIT);
    if (error) throw new Error('Failed to load proposals.');

    return c.html(proposalListPage(proposals || [], 'user'));
  } catch {
    return c.redirect('/client/dashboard?error=Unable+to+load+proposals.');
  }
});

clientRoutes.get('/client/proposals/:id', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  const id = parsePositiveInt(c.req.param('id'));
  if (!id) return c.redirect('/client/proposals?error=Invalid proposal ID.');

  try {
    const db = getDbClient(c);
    const { data: user } = await db.from('users').select('id').eq('email', session.email).single();
    if (!user) throw new Error('User not found');

    const { data: proposal, error: propErr } = await db
      .from('project_proposals')
      .select('id, client_id, title, content_description, budget, tech_requirements, design_requirements, status, created_at')
      .eq('id', id)
      .eq('client_id', user.id)
      .single();
    if (propErr || !proposal) throw new Error('Proposal not found');

    const { data: comments, error: commErr } = await db
      .from('proposal_comments')
      .select('id, proposal_id, user_id, comment, created_at')
      .eq('proposal_id', id)
      .order('created_at', { ascending: true })
      .limit(100);
    if (commErr) throw new Error('Failed to load comments.');

    return c.html(proposalDetailsPage(proposal, comments || [], 'user'));
  } catch {
    return c.redirect('/client/proposals?error=Proposal+not+found.');
  }
});

clientRoutes.post('/api/proposals/:id/comments', async (c) => {
  const id = parsePositiveInt(c.req.param('id'));
  if (!id) return c.text('Invalid proposal ID.', 400);

  const body = await c.req.parseBody();
  const comment = String(body.comment || '').trim();
  if (!comment) return c.text('Comment cannot be empty.', 400);

  let role: 'admin' | 'user' = 'user';
  let email = '';

  const adminSession = await getSessionFromCookie(c, 'admin_session', 'admin');
  if (adminSession) {
    role = 'admin';
    email = adminSession.email;
  } else {
    const userSession = await getSessionFromCookie(c, 'user_session', 'user');
    if (userSession) {
      role = 'user';
      email = userSession.email;
    }
  }

  if (!email) return c.redirect('/user/login');

  try {
    const db = getDbClient(c);
    const { data: user } = await db.from('users').select('id').eq('email', email).single();
    if (!user) return c.text('User not found.', 404);

    const { data: proposal, error: propErr } = await db
      .from('project_proposals')
      .select('id, client_id, status')
      .eq('id', id)
      .single();
    if (propErr || !proposal) {
      return c.text('Proposal not found.', 404);
    }

    if (role === 'user' && proposal.client_id !== user.id) {
      return c.text('Forbidden: you do not own this proposal.', 403);
    }

    const { error: commentErr } = await db.from('proposal_comments').insert({
      proposal_id: id,
      user_id: user.id,
      comment
    });
    if (commentErr) throw new Error(commentErr.message);

    if (proposal.status === 'pending') {
      const { error: statusErr } = await db
        .from('project_proposals')
        .update({ status: 'negotiating' })
        .eq('id', id);
      if (statusErr) throw new Error(statusErr.message);
    }

    const redirectPath = role === 'admin' ? `/admin/proposals/${id}` : `/client/proposals/${id}`;
    return c.redirect(redirectPath);
  } catch {
    return c.text('Failed to post comment.', 500);
  }
});

clientRoutes.post('/api/proposals/:id/approve', adminAuthMiddleware, async (c) => {
  const id = parsePositiveInt(c.req.param('id'));
  if (!id) return c.redirect('/admin/proposals?error=Invalid proposal ID.');

  try {
    const db = getDbClient(c);
    const { data: proposal, error: propErr } = await db
      .from('project_proposals')
      .select('id, client_id, title, content_description')
      .eq('id', id)
      .single();
    if (propErr || !proposal) throw new Error('Proposal not found');

    const { error: updateErr } = await db
      .from('project_proposals')
      .update({ status: 'approved' })
      .eq('id', id);
    if (updateErr) throw new Error(updateErr.message);

    const { data: existingProject } = await db
      .from('client_projects')
      .select('id')
      .eq('client_id', proposal.client_id)
      .single();

    if (!existingProject) {
      const { error: projErr } = await db.from('client_projects').insert({
        client_id: proposal.client_id,
        title: proposal.title,
        description: proposal.content_description,
        status: 'onboarding'
      });
      if (projErr) throw new Error(projErr.message);
    }

    return c.redirect(`/admin/proposals/${id}?success=Proposal approved and project created!`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Approval failed.';
    return c.redirect(`/admin/proposals/${id}?error=${encodeURIComponent(msg)}`);
  }
});

export default clientRoutes;
