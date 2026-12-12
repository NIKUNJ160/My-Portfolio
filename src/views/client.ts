import { escapeHtml, safeUrl } from '../lib/html';
import { layout } from './layout';

export function clientDashboardPage(data: {
  client: any;
  project: any;
  milestones: any[];
  invoices: any[];
  assets: any[];
  error?: string;
  success?: string;
}): string {
  const { client, project, milestones, invoices, assets, error, success } = data;

  if (!project) {
    const noProjectContent = `
      <section class="auth-section" style="padding-top: 120px;">
        <div class="glass auth-card" style="text-align: center; max-width: 600px; border-radius:12px;">
          <h2>Client Portal</h2>
          <p style="margin: 1.5rem 0; color: var(--text-secondary);">Your client portal has been registered (Email: <strong>${escapeHtml(client.email)}</strong>), but there are currently no active projects assigned to your account.</p>
          <p style="color: var(--text-muted);">Please contact Nikunj Pateliya to setup and activate your dashboard.</p>
          <a href="/" class="btn" style="margin-top: 1.5rem;">Back to Home</a>
        </div>
      </section>
    `;
    return layout("Client Portal", noProjectContent, "My Portal", "user");
  }

  const milestonesHtml = milestones.length
    ? milestones.map(m => {
      let statusClass = 'pending';
      let statusLabel = 'Pending';
      if (m.status === 'completed') {
        statusClass = 'completed';
        statusLabel = 'Completed';
      } else if (m.status === 'in_progress') {
        statusClass = 'in_progress';
        statusLabel = 'In Progress';
      }

      return `
          <div class="timeline-item ${statusClass}">
            <div class="timeline-content">
              <div class="timeline-header">
                <h4 style="margin:0; font-weight:700;">${escapeHtml(m.title)}</h4>
                <span class="status-badge status-${statusClass}" style="font-size:0.7rem; padding:2px 8px;">${statusLabel}</span>
              </div>
              <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:0.25rem; margin-top:0.25rem;">${escapeHtml(m.description || '')}</p>
              ${m.due_date ? `<small style="color:var(--text-muted);">Due Date: ${new Date(m.due_date).toLocaleDateString()}</small>` : ''}
            </div>
          </div>
        `;
    }).join('')
    : '<p class="text-secondary">No project milestones scheduled yet.</p>';

  const invoicesHtml = invoices.length
    ? invoices.map(i => {
      const statusLabel = escapeHtml(String(i.status || '').toUpperCase());
      const statusClass = `invoice-${escapeHtml(i.status).replace(/[^a-zA-Z0-9_-]/g, '')}`;

      return `
          <tr>
            <td><strong>${escapeHtml(i.invoice_number)}</strong></td>
            <td>$${parseFloat(i.amount).toFixed(2)}</td>
            <td>${i.due_date ? new Date(i.due_date).toLocaleDateString() : 'N/A'}</td>
            <td><span class="invoice-status ${statusClass}">${statusLabel}</span></td>
            <td>
              ${i.status !== 'paid' && i.payment_url
                ? `<a href="${safeUrl(i.payment_url)}" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 4px 12px; font-size: 0.8rem;">Pay Invoice</a>`
                : i.status === 'paid' ? '<span style="color:#10B981; font-weight:600;">✓ Settled</span>' : 'Pending Link'}
            </td>
          </tr>
        `;
    }).join('')
    : '<tr><td colspan="5" class="text-secondary" style="text-align:center;">No invoices billed yet.</td></tr>';

  const assetsHtml = assets.length
    ? assets.map(a => `
        <div class="glass asset-card" style="border: 1px solid var(--border-glass); border-radius: 8px; padding: 1rem; position: relative;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem; gap:0.5rem;">
            <h4 style="margin:0; font-size:1.05rem;"><a href="${safeUrl(a.file_url)}" target="_blank" rel="noopener noreferrer" download="${escapeHtml(a.file_name)}" style="color:var(--accent-color); font-weight:600;">${escapeHtml(a.file_name)}</a></h4>
            <span class="role-badge role-user" style="font-size:0.7rem; padding:2px 8px;">${escapeHtml(a.category)}</span>
          </div>
          <p style="font-size:0.85rem; color:var(--text-secondary); margin:0 0 0.5rem;">${escapeHtml(a.description || 'No description notes added.')}</p>
          <small class="text-muted" style="font-size:0.75rem;">Uploaded on: ${new Date(a.created_at).toLocaleDateString()}</small>
        </div>
      `).join('')
    : '<p class="text-secondary" style="grid-column: 1/-1;">No files uploaded yet. Use the form below to upload your project assets.</p>';

  const projectStatus = escapeHtml(project.status).replace(/[^a-zA-Z0-9_-]/g, '');

  const content = `
    <style>
      .client-dashboard { padding: 120px 24px 60px; max-width: 1200px; margin: 0 auto; }
      .client-welcome { margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
      .client-welcome h1 { font-size: clamp(1.75rem, 4vw, 2.5rem); font-weight: 800; margin-bottom: 0.5rem; letter-spacing: -0.02em; overflow-wrap: break-word; }
      .status-badge { display: inline-block; padding: 6px 16px; border-radius: 99px; font-size: 0.85rem; font-weight: 700; text-transform: uppercase; }
      .status-onboarding { background: #3B82F6; color: white; }
      .status-wireframing { background: #8B5CF6; color: white; }
      .status-development { background: #F59E0B; color: white; }
      .status-testing { background: #EC4899; color: white; }
      .status-completed { background: #10B981; color: white; }
      .dashboard-section { margin-bottom: 3rem; }
      .dashboard-section h2 { font-size: 1.5rem; font-weight: 700; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; }
      .resources-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 1.5rem; }
      .resource-card { display: flex; align-items: center; gap: 1rem; padding: 1.5rem; transition: var(--transition-smooth); text-decoration: none; color: inherit; border-radius: 12px; }
      .resource-card:hover { border-color: var(--border-glass-hover); transform: translateY(-2px); }
      .resource-icon-box { width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; background: rgba(16, 185, 129, 0.1); border-radius: 8px; color: var(--accent-color); flex-shrink: 0; }
      .resource-info h3 { margin: 0 0 0.25rem 0; font-size: 1.1rem; font-weight: 700; }
      .timeline { position: relative; padding-left: 2rem; }
      .timeline::before { content: ''; position: absolute; top: 0; bottom: 0; left: 7px; width: 2px; background: var(--border-glass); }
      .timeline-item { position: relative; margin-bottom: 2rem; }
      .timeline-item::before { content: ''; position: absolute; left: -2rem; top: 6px; width: 16px; height: 16px; border-radius: 50%; background: var(--bg-primary); border: 3px solid var(--border-glass); transition: var(--transition-smooth); z-index: 2; }
      .timeline-item.completed::before { background: #10B981; border-color: #10B981; }
      .timeline-item.in_progress::before { background: #F59E0B; border-color: #F59E0B; }
      .timeline-item.pending::before { background: var(--text-muted); border-color: var(--border-glass); }
      .timeline-content { background: var(--bg-glass); border: 1px solid var(--border-glass); border-radius: 8px; padding: 1rem 1.5rem; }
      .timeline-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; }
      .upload-form, .message-form { display: flex; flex-direction: column; gap: 1rem; padding: 2rem; border-radius: 12px; }
      .alert-banner { padding: 1rem; border-radius: 8px; margin-bottom: 1.5rem; font-weight: 600; }
      .alert-success { background: rgba(16, 185, 129, 0.15); color: #10B981; border: 1px solid rgba(16, 185, 129, 0.3); }
      .alert-error { background: rgba(239, 68, 68, 0.15); color: #EF4444; border: 1px solid rgba(239, 68, 68, 0.3); }
      .invoices-table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
      .invoices-table th, .invoices-table td { padding: 12px 16px; text-align: left; border-bottom: 1px solid var(--border-glass); }
      .invoice-status { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; padding: 2px 8px; border-radius: 4px; }
      .invoice-paid { background: rgba(16, 185, 129, 0.15); color: #10B981; }
      .invoice-unpaid { background: rgba(245, 158, 11, 0.15); color: #F59E0B; }
      .invoice-overdue { background: rgba(239, 68, 68, 0.15); color: #EF4444; }
      .asset-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 1.5rem; margin-top: 1.5rem; }
      .asset-card { padding: 1rem; border: 1px solid var(--border-glass); border-radius: 8px; }
      .asset-card h4 { margin-bottom: 0.25rem; }
      .dashboard-grid-two { display: grid; grid-template-columns: 2fr 1fr; gap: clamp(1rem, 2.5cqi, 2rem); }
      @media (max-width: 900px) { .dashboard-grid-two { grid-template-columns: 1fr; } }
    </style>

    <div class="client-dashboard">
      <div class="client-welcome">
        <div>
          <span class="text-muted" style="font-family: var(--font-mono); font-size: 0.9rem;">CLIENT PORTAL</span>
          <h1>Project: ${escapeHtml(project.title)}</h1>
          <p class="text-secondary">${escapeHtml(project.description || 'Welcome to your project portal!')}</p>
        </div>
        <div>
          <span class="status-badge status-${projectStatus}">Status: ${escapeHtml(project.status)}</span>
        </div>
      </div>

      ${error ? `<div class="alert-banner alert-error">${escapeHtml(error)}</div>` : ''}
      ${success ? `<div class="alert-banner alert-success">${escapeHtml(success)}</div>` : ''}

      <section class="dashboard-section">
        <h2>Shared Resources</h2>
        <div class="resources-grid">
          ${project.figma_link ? `
            <a href="${safeUrl(project.figma_link)}" target="_blank" rel="noopener noreferrer" class="glass resource-card">
              <div class="resource-icon-box">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"></path><path d="M12 16C14.2091 16 16 14.2091 16 12C16 9.79086 14.2091 8 12 8C9.79086 8 8 9.79086 8 12C8 14.2091 9.79086 16 12 16Z"></path></svg>
              </div>
              <div class="resource-info">
                <h3>Figma Wireframes &amp; Design</h3>
                <span class="text-muted" style="font-size:0.85rem;">Click to view designs</span>
              </div>
            </a>
          ` : ''}
          ${project.staging_link ? `
            <a href="${safeUrl(project.staging_link)}" target="_blank" rel="noopener noreferrer" class="glass resource-card">
              <div class="resource-icon-box">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
              </div>
              <div class="resource-info">
                <h3>Staging Live Preview</h3>
                <span class="text-muted" style="font-size:0.85rem;">Inspect coded interface</span>
              </div>
            </a>
          ` : ''}
          ${project.production_link ? `
            <a href="${safeUrl(project.production_link)}" target="_blank" rel="noopener noreferrer" class="glass resource-card">
              <div class="resource-icon-box">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
              </div>
              <div class="resource-info">
                <h3>Production Launched Link</h3>
                <span class="text-muted" style="font-size:0.85rem;">Live website URL</span>
              </div>
            </a>
          ` : ''}
        </div>
      </section>

      <div class="dashboard-grid-two">
        <div>
          <section class="dashboard-section">
            <h2>Project Milestones &amp; Timeline</h2>
            <div class="timeline">
              ${milestonesHtml}
            </div>
          </section>

          <section class="dashboard-section">
            <h2>Billing &amp; Invoices</h2>
            <div class="glass" style="padding:1.5rem; border-radius:12px;">
              <div class="table-responsive">
                <table class="invoices-table">
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Amount</th>
                      <th>Due Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${invoicesHtml}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>

        <div>
          <section class="dashboard-section">
            <h2>Deliver Brand Assets &amp; Notes</h2>
            
            <form action="/client/upload" method="POST" enctype="multipart/form-data" class="glass upload-form">
              <h4 style="margin:0; color:var(--accent-color);">Submit Assets or Credentials</h4>
              
              <select name="category" required class="form-input" style="background:var(--bg-secondary); color:var(--text-primary); border: 1px solid var(--border-glass);">
                <option value="Logo">Logo / Brand Identity</option>
                <option value="Content/Copy">Website Content / Copywriting</option>
                <option value="Credentials">Credentials / API Keys</option>
                <option value="Design References">Design References / Inspiration</option>
                <option value="Other" selected>Other Assets</option>
              </select>

              <textarea name="description" placeholder="Write any notes, instructions, credentials or text briefs here..." class="form-textarea" style="height:100px;" required></textarea>

              <div>
                <label style="display:block; margin-bottom:0.5rem; font-size:0.9rem; font-weight:600;">Attach File (Max 10MB)</label>
                <input type="file" name="file" class="form-input" required style="padding:8px; background:var(--bg-secondary); border: 1px solid var(--border-glass);">
              </div>

              <button type="submit" class="btn">Upload Asset &amp; Submit Details</button>
            </form>

            <div style="margin-top: 2rem;">
              <h3 style="font-size:1.2rem; margin-bottom:1rem;">Your Uploaded Files</h3>
              <div style="display:flex; flex-direction:column; gap:1rem;">
                ${assetsHtml}
              </div>
            </div>
          </section>

          <section class="dashboard-section" style="margin-top:2rem;">
            <h2>Need Support or Have Feedback?</h2>
            <form action="/client/message" method="POST" class="glass message-form">
              <input type="text" name="subject" placeholder="Subject / Query topic" required class="form-input">
              <textarea name="body" placeholder="Write your message or detailed feedback..." required class="form-textarea" style="height:100px;"></textarea>
              <button type="submit" class="btn">Send Support Message</button>
            </form>
          </section>
        </div>
      </div>
    </div>
  `;
  return layout("Client Portal Dashboard", content, "My Portal", "user");
}

export function proposalRequestPage(): string {
  const content = `
    <div class="section-container" style="padding-top:120px;">
      <div class="bento-box">
        <h1 style="margin-bottom:1rem; font-size:clamp(1.5rem, 4vw, 2rem); letter-spacing:-0.03em; overflow-wrap:break-word;">Request a Project</h1>
        <p style="color:var(--text-secondary); margin-bottom:2rem;">Fill out the details below to submit a proposal. We will review it and get back to you shortly.</p>
        <form action="/api/proposals" method="POST" class="contact-form" data-track-event="proposal_request_submit" data-track-category="conversion" data-track-label="proposal_request_form">
          <input type="text" name="title" placeholder="Project Title" required class="form-input">
          <textarea name="content_description" placeholder="Project Description &amp; Content" required class="form-textarea" style="height:100px;"></textarea>
          <input type="number" name="budget" placeholder="Estimated Budget (USD)" class="form-input">
          <textarea name="tech_requirements" placeholder="Technical Requirements (Optional)" class="form-textarea" style="height:80px;"></textarea>
          <textarea name="design_requirements" placeholder="Design Requirements (Optional)" class="form-textarea" style="height:80px;"></textarea>
          <button type="submit" class="btn">Submit Proposal</button>
        </form>
      </div>
    </div>
  `;
  return layout("Request a Project", content, "Submit a project proposal", "user");
}

export function proposalListPage(proposals: any[], role: 'admin' | 'user'): string {
  const proposalsHtml = proposals.length > 0
    ? proposals.map(p => `
      <div class="bento-box" style="margin-bottom:1rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem; flex-wrap:wrap; gap:0.5rem;">
          <h3 style="margin:0; overflow-wrap:break-word;">${escapeHtml(p.title)}</h3>
          <span style="padding:4px 8px; border-radius:4px; font-size:0.8rem; background:var(--bg-card); border:1px solid var(--border-glass);">
            ${escapeHtml(String(p.status || '').toUpperCase())}
          </span>
        </div>
        <p style="color:var(--text-secondary); font-size:0.9rem; margin-bottom:1rem;">
          Budget: $${escapeHtml(p.budget ?? 'N/A')} | Created: ${new Date(p.created_at).toLocaleDateString()}
        </p>
        <a href="${role === 'admin' ? '/admin' : '/client'}/proposals/${escapeHtml(p.id)}" class="btn" style="display:inline-flex; font-size:0.85rem; padding:6px 12px; min-height:36px;">View Details</a>
      </div>
    `).join('')
    : '<p style="color:var(--text-secondary);">No proposals found.</p>';

  const content = `
    <div class="section-container" style="padding-top:120px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2rem; flex-wrap:wrap; gap:1rem;">
        <h1 style="font-size:clamp(1.5rem, 4vw, 2rem); letter-spacing:-0.03em; overflow-wrap:break-word;">Project Proposals</h1>
        ${role === 'user' ? `<a href="/client/proposals/new" class="btn">Request Project</a>` : ''}
      </div>
      <div style="display:grid; gap:1rem;">
        ${proposalsHtml}
      </div>
    </div>
  `;
  return layout("Project Proposals", content, "Manage project proposals", role);
}

export function proposalDetailsPage(proposal: any, comments: any[], role: 'admin' | 'user'): string {
  const commentsHtml = comments.length > 0
    ? comments.map(c => `
      <div style="margin-bottom:1rem; padding:1rem; background:var(--bg-card); border-radius:8px; border:1px solid var(--border-glass); overflow-wrap:break-word;">
        <div style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:0.5rem;">
          <strong>User ID: ${escapeHtml(c.user_id)}</strong> on ${new Date(c.created_at).toLocaleString()}
        </div>
        <div style="white-space:pre-wrap;">${escapeHtml(c.comment)}</div>
      </div>
    `).join('')
    : '<p style="color:var(--text-secondary);">No comments yet.</p>';

  const proposalId = escapeHtml(proposal.id);

  const actionForm = role === 'admin' && proposal.status !== 'approved' && proposal.status !== 'rejected'
    ? `
      <div style="margin-top:2rem; padding-top:1rem; border-top:1px solid var(--border-glass);">
        <form action="/api/proposals/${proposalId}/approve" method="POST" style="display:inline;">
          <button type="submit" class="btn" style="background:#22c55e; color:white;">Approve Proposal</button>
        </form>
      </div>
    ` : '';

  const content = `
    <div class="section-container" style="padding-top:120px;">
      <a href="${role === 'admin' ? '/admin' : '/client'}/proposals" style="color:var(--text-secondary); text-decoration:none; display:inline-block; margin-bottom:1rem;">&larr; Back to Proposals</a>
      <div class="bento-box" style="margin-bottom:2rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:0.5rem;">
          <h1 style="font-size:clamp(1.5rem, 4vw, 2rem); margin:0; overflow-wrap:break-word;">${escapeHtml(proposal.title)}</h1>
          <span style="padding:4px 8px; border-radius:4px; font-size:0.8rem; background:var(--bg-card); border:1px solid var(--border-glass);">
            STATUS: ${escapeHtml(String(proposal.status || '').toUpperCase())}
          </span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap:1rem; margin-bottom:1.5rem;">
          <div>
            <strong>Budget:</strong> $${escapeHtml(proposal.budget ?? 'N/A')}
          </div>
          <div>
            <strong>Client ID:</strong> ${escapeHtml(proposal.client_id)}
          </div>
        </div>
        <div style="margin-bottom:1.5rem;">
          <strong>Description:</strong>
          <p style="color:var(--text-secondary); white-space:pre-wrap; overflow-wrap:break-word;">${escapeHtml(proposal.content_description)}</p>
        </div>
        <div style="margin-bottom:1.5rem;">
          <strong>Tech Requirements:</strong>
          <p style="color:var(--text-secondary); white-space:pre-wrap; overflow-wrap:break-word;">${escapeHtml(proposal.tech_requirements || 'None')}</p>
        </div>
        <div style="margin-bottom:1.5rem;">
          <strong>Design Requirements:</strong>
          <p style="color:var(--text-secondary); white-space:pre-wrap; overflow-wrap:break-word;">${escapeHtml(proposal.design_requirements || 'None')}</p>
        </div>
        ${actionForm}
      </div>

      <div class="bento-box">
        <h2 style="font-size:clamp(1.25rem, 3vw, 1.5rem); margin-bottom:1rem;">Negotiation / Comments</h2>
        <div style="margin-bottom:1.5rem;">
          ${commentsHtml}
        </div>
        <form action="/api/proposals/${proposalId}/comments" method="POST" class="contact-form" data-track-event="proposal_comment_submit" data-track-category="engagement" data-track-label="proposal_comment_${proposalId}">
          <textarea name="comment" placeholder="Add a comment or ask for changes..." required class="form-textarea" style="height:80px;"></textarea>
          <button type="submit" class="btn">Post Comment</button>
        </form>
      </div>
    </div>
  `;
  return layout(proposal.title, content, "Proposal Details", role);
}
