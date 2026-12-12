import { Hono } from 'hono';
import { deleteCookie } from 'hono/cookie';
import { Bindings, Variables, getSupabaseClient } from '../lib/env';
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

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw) return null;
  const num = Number.parseInt(raw, 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

clientRoutes.get('/client/dashboard', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  const errorMsg = c.req.query('error');
  const successMsg = c.req.query('success');

  try {
    const supabase = getSupabaseClient(c);
    const { data: user } = await supabase.from('users').select('*').eq('email', session.email).single();
    if (!user) {
      deleteCookie(c, 'user_session', { path: '/' });
      return c.redirect('/user/login');
    }

    const { data: project } = await supabase.from('client_projects').select('*').eq('client_id', user.id).single();

    let milestones: any[] = [];
    let invoices: any[] = [];
    let assets: any[] = [];

    if (project) {
      const [
        { data: ms },
        { data: invs },
        { data: asts }
      ] = await Promise.all([
        supabase.from('project_milestones').select('*').eq('project_id', project.id).order('due_date', { ascending: true }),
        supabase.from('invoices').select('*').eq('project_id', project.id).order('due_date', { ascending: true }),
        supabase.from('client_assets').select('*').eq('client_id', user.id).order('created_at', { ascending: false })
      ]);
      milestones = ms || [];
      invoices = invs || [];
      assets = asts || [];
    } else {
      const { data: proposals } = await supabase.from('project_proposals').select('id').eq('client_id', user.id).limit(1);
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
  } catch (err: any) {
    return c.html(clientDashboardPage({
      client: { email: session.email },
      project: null,
      milestones: [],
      invoices: [],
      assets: [],
      error: 'An error occurred loading your dashboard: ' + err.message
    }));
  }
});

clientRoutes.post('/client/upload', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  const body = await c.req.parseBody();
  const category = String(body.category || 'Other');
  const description = String(body.description || '').trim();
  const file = body.file as File;

  try {
    const supabase = getSupabaseClient(c);
    const { data: user } = await supabase.from('users').select('id').eq('email', session.email).single();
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
    const filePath = `${user.id}/${Date.now()}_${cleanFileName}`;

    const fileBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from('client-uploads')
      .upload(filePath, fileBuffer, {
        contentType: fileType,
        duplex: 'half'
      });

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    const { data: urlData } = supabase.storage
      .from('client-uploads')
      .getPublicUrl(filePath);

    const fileUrl = urlData?.publicUrl;
    if (!fileUrl) {
      throw new Error('Failed to generate uploaded file URL.');
    }

    const { error: dbError } = await supabase.from('client_assets').insert({
      client_id: user.id,
      category,
      description,
      file_name: fileName,
      file_url: fileUrl
    });

    if (dbError) throw new Error(dbError.message);

    return c.redirect('/client/dashboard?success=Asset uploaded successfully.');
  } catch (err: any) {
    return c.redirect(`/client/dashboard?error=${encodeURIComponent(err.message)}`);
  }
});

clientRoutes.post('/client/message', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  const body = await c.req.parseBody();
  const subject = String(body.subject || '').trim();
  const messageBody = String(body.body || '').trim();

  try {
    if (!subject || !messageBody) throw new Error('Subject and message are required.');
    const supabase = getSupabaseClient(c);
    const { data: user } = await supabase.from('users').select('id').eq('email', session.email).single();
    if (!user) throw new Error('User not found');

    const { error } = await supabase.from('messages').insert({
      user_id: user.id,
      subject: `[Client Portal] ${subject}`,
      body: `${messageBody} (Reply to client: ${session.email})`,
      status: 'new'
    });
    if (error) throw new Error(error.message);

    return c.redirect('/client/dashboard?success=Message sent to Nikunj successfully.');
  } catch (err: any) {
    return c.redirect(`/client/dashboard?error=${encodeURIComponent(err.message)}`);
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
  const content_description = String(body.content_description || '').trim();
  const rawBudget = body.budget ? Number.parseFloat(String(body.budget)) : null;
  const budget = rawBudget !== null && Number.isFinite(rawBudget) ? rawBudget : null;
  const tech_requirements = String(body.tech_requirements || '').trim();
  const design_requirements = String(body.design_requirements || '').trim();

  try {
    if (!title || !content_description) throw new Error('Title and description are required.');
    const supabase = getSupabaseClient(c);
    const { data: user } = await supabase.from('users').select('id').eq('email', session.email).single();
    if (!user) throw new Error('User not found');

    const { error } = await supabase.from('project_proposals').insert({
      client_id: user.id,
      title,
      content_description,
      budget,
      tech_requirements: tech_requirements || null,
      design_requirements: design_requirements || null,
      status: 'pending'
    });
    if (error) throw new Error(error.message);

    return c.redirect('/client/proposals?success=Proposal submitted successfully.');
  } catch (err: any) {
    return c.redirect(`/client/dashboard?error=${encodeURIComponent(err.message)}`);
  }
});

clientRoutes.get('/client/proposals', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  try {
    const supabase = getSupabaseClient(c);
    const { data: user } = await supabase.from('users').select('id').eq('email', session.email).single();
    if (!user) throw new Error('User not found');

    const { data: proposals, error } = await supabase
      .from('project_proposals')
      .select('*')
      .eq('client_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    return c.html(proposalListPage(proposals || [], 'user'));
  } catch (err: any) {
    return c.redirect(`/client/dashboard?error=${encodeURIComponent(err.message)}`);
  }
});

clientRoutes.get('/client/proposals/:id', userAuthMiddleware, async (c) => {
  const session = c.get('client_user');
  const id = parsePositiveInt(c.req.param('id'));
  if (!id) return c.redirect('/client/proposals?error=Invalid proposal ID.');

  try {
    const supabase = getSupabaseClient(c);
    const { data: user } = await supabase.from('users').select('id').eq('email', session.email).single();
    if (!user) throw new Error('User not found');

    const { data: proposal, error: propErr } = await supabase
      .from('project_proposals')
      .select('*')
      .eq('id', id)
      .eq('client_id', user.id)
      .single();
    if (propErr || !proposal) throw new Error('Proposal not found');

    const { data: comments, error: commErr } = await supabase
      .from('proposal_comments')
      .select('*')
      .eq('proposal_id', id)
      .order('created_at', { ascending: true });
    if (commErr) throw new Error(commErr.message);

    return c.html(proposalDetailsPage(proposal, comments || [], 'user'));
  } catch (err: any) {
    return c.redirect(`/client/proposals?error=${encodeURIComponent(err.message)}`);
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
    const supabase = getSupabaseClient(c);
    const { data: user } = await supabase.from('users').select('id').eq('email', email).single();
    if (!user) throw new Error('User not found');

    const { data: proposal, error: propErr } = await supabase
      .from('project_proposals')
      .select('id, client_id, status')
      .eq('id', id)
      .single();
    if (propErr || !proposal) {
      return c.text('Proposal not found.', 404);
    }

    // Enforce ownership: regular users can only comment on their own proposals
    if (role === 'user' && proposal.client_id !== user.id) {
      return c.text('Forbidden: you do not own this proposal.', 403);
    }

    const { error: commentErr } = await supabase.from('proposal_comments').insert({
      proposal_id: id,
      user_id: user.id,
      comment
    });
    if (commentErr) throw new Error(commentErr.message);

    if (proposal.status === 'pending') {
      const { error: statusErr } = await supabase
        .from('project_proposals')
        .update({ status: 'negotiating' })
        .eq('id', id);
      if (statusErr) throw new Error(statusErr.message);
    }

    const redirectPath = role === 'admin' ? `/admin/proposals/${id}` : `/client/proposals/${id}`;
    return c.redirect(redirectPath);
  } catch (err: any) {
    return c.text('Failed to post comment: ' + err.message, 500);
  }
});

clientRoutes.post('/api/proposals/:id/approve', adminAuthMiddleware, async (c) => {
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

    const { error: updateErr } = await supabase
      .from('project_proposals')
      .update({ status: 'approved' })
      .eq('id', id);
    if (updateErr) throw new Error(updateErr.message);

    const { data: existingProject } = await supabase
      .from('client_projects')
      .select('id')
      .eq('client_id', proposal.client_id)
      .single();

    if (!existingProject) {
      const { error: projErr } = await supabase.from('client_projects').insert({
        client_id: proposal.client_id,
        title: proposal.title,
        description: proposal.content_description,
        status: 'onboarding'
      });
      if (projErr) throw new Error(projErr.message);
    }

    return c.redirect(`/admin/proposals/${id}?success=Proposal approved and project created!`);
  } catch (err: any) {
    return c.redirect(`/admin/proposals/${id}?error=${encodeURIComponent(err.message)}`);
  }
});

export default clientRoutes;
