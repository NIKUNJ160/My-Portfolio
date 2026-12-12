import { escapeHtml, safeUrl } from '../lib/html';
import { layout } from './layout';
import { renderAdminModalsAndScript } from './admin-modals';


export function adminMenuPage(
  users: any[],
  messages: any[],
  projects: any[] = [],
  clientAssets: any[] = [],
  error?: string,
  success?: string,
  extra?: {
    allProjects?: any[];
    allBlogs?: any[];
    allServices?: any[];
    allTestimonials?: any[];
    metadata?: any;
  }
): string {
  const allBlogs = extra?.allBlogs || [];
  const allProjects = extra?.allProjects || [];
  const allServices = extra?.allServices || [];
  const allTestimonials = extra?.allTestimonials || [];
  const metadata = extra?.metadata || {};

  const usersHtml = users.map(u => {
    const email = escapeHtml(u.email);
    const role = escapeHtml(u.role);
    const id = escapeHtml(u.id);
    return `
    <tr>
      <td><strong>${email}</strong></td>
      <td><span class="role-badge role-${role}">${role}</span></td>
      <td>
        ${u.role !== 'admin' ? `
          <form action="/admin/menu/users/delete" method="POST" style="display:inline; margin:0;" data-confirm="Delete user ${email}?" onsubmit="return confirm(this.dataset.confirm)">
            <input type="hidden" name="id" value="${id}">
            <button type="submit" class="btn-delete">Delete</button>
          </form>
        ` : '<span class="text-muted" style="font-size:0.75rem;">Protected</span>'}
      </td>
    </tr>
  `;
  }).join('');

  const messagesHtml = messages.map(m => `
    <div class="glass message-card">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem; gap: 0.5rem;">
        <h4 style="margin: 0; font-size: 1rem; font-weight: 700;">${escapeHtml(m.subject)}</h4>
        <span class="status-badge" style="font-size:0.7rem; padding: 2px 8px; background: rgba(255,255,255,0.08); color: var(--text-primary);">${escapeHtml(m.status)}</span>
      </div>
      <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 0.5rem; line-height: 1.5; white-space: pre-wrap;">${escapeHtml(m.body)}</p>
      <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-glass); padding-top: 0.5rem; margin-top: 0.5rem;">
        <small class="text-muted">${new Date(m.created_at).toLocaleString()}</small>
        <form action="/admin/menu/messages/delete" method="POST" style="margin:0;" data-confirm="Delete message?" onsubmit="return confirm(this.dataset.confirm)">
          <input type="hidden" name="id" value="${escapeHtml(m.id)}">
          <button type="submit" class="btn-delete" style="padding: 3px 8px; font-size: 0.75rem;">Delete</button>
        </form>
      </div>
    </div>
  `).join('');

  const projectsOptionsHtml = projects.map(p => `
    <option value="${escapeHtml(p.id)}">${escapeHtml(p.title)} (${escapeHtml(p.client_email)})</option>
  `).join('');

  const projectsHtml = projects.map(p => {
    const status = escapeHtml(p.status).replace(/[^a-zA-Z0-9_-]/g, '');
    return `
    <div class="glass message-card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; gap: 0.5rem;">
        <h4 style="margin:0; font-weight: 700; font-size: 1rem;">${escapeHtml(p.title)}</h4>
        <span class="status-badge status-${status}" style="font-size:0.7rem; padding: 2px 8px;">${escapeHtml(p.status)}</span>
      </div>
      <small style="display:block; margin-bottom:0.5rem;" class="text-muted">Client: <strong>${escapeHtml(p.client_email)}</strong></small>
      <div style="display:flex; gap:0.75rem; flex-wrap:wrap; font-size:0.78rem; margin-bottom:0.5rem;">
        ${p.figma_link ? `<a href="${safeUrl(p.figma_link)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-color); font-weight:600;">Figma</a>` : ''}
        ${p.staging_link ? `<a href="${safeUrl(p.staging_link)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-color); font-weight:600;">Staging</a>` : ''}
        ${p.production_link ? `<a href="${safeUrl(p.production_link)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-color); font-weight:600;">Production</a>` : ''}
      </div>
      <div style="border-top:1px solid var(--border-glass); padding-top:0.5rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <small class="text-muted">Created: ${new Date(p.created_at).toLocaleDateString()}</small>
        <div style="display:flex; gap:0.5rem; align-items:center;">
          <a href="/admin/clients/${escapeHtml(p.id)}" class="btn" style="padding:4px 12px; font-size:0.75rem;">Manage Client &rarr;</a>
          <form action="/admin/client/delete" method="POST" style="margin:0;" data-confirm="Delete client portal and all milestones/invoices?" onsubmit="return confirm(this.dataset.confirm)">
            <input type="hidden" name="id" value="${escapeHtml(p.id)}">
            <button type="submit" class="btn-delete" style="padding: 4px 8px; font-size:0.75rem;">Delete</button>
          </form>
        </div>
      </div>
    </div>
  `;
  }).join('');

  const clientAssetsHtml = clientAssets.map(a => `
    <div class="glass message-card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; gap: 0.5rem;">
        <h4 style="margin: 0; font-size: 0.95rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"><a href="${safeUrl(a.file_url)}" target="_blank" rel="noopener noreferrer" download style="color:var(--accent-color); font-weight:600;">${escapeHtml(a.file_name)}</a></h4>
        <span class="role-badge role-user" style="font-size:0.65rem; padding: 2px 8px;">${escapeHtml(a.category)}</span>
      </div>
      <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:0.5rem;">${escapeHtml(a.description || 'No notes.')}</p>
      <small style="display:block; margin-bottom:0.25rem;" class="text-muted">Client: <strong>${escapeHtml(a.client_email)}</strong></small>
      <small class="text-muted" style="font-size: 0.75rem;">Uploaded: ${new Date(a.created_at).toLocaleDateString()}</small>
    </div>
  `).join('');

  const testimonialsListHtml = allTestimonials.map(t => {
    const name = escapeHtml(t.name);
    return `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0.8rem; background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-glass); border-radius: 8px; gap: 1rem; margin-bottom: 0.5rem;">
      <div style="flex: 1; font-size: 0.85rem; min-width: 0;">
        <strong style="color:var(--text-primary);">${name}</strong>
        <span style="font-size: 0.75rem; color: var(--text-secondary); display: block;">${escapeHtml(t.role)}</span>
        <span style="font-size: 0.75rem; color: var(--text-secondary); display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">"${escapeHtml(t.text)}"</span>
      </div>
      <form action="/admin/testimonial/delete" method="POST" style="margin:0; flex-shrink:0;" data-confirm="Delete testimonial from ${name}?" onsubmit="return confirm(this.dataset.confirm)">
        <input type="hidden" name="id" value="${escapeHtml(t.id)}">
        <button type="submit" class="btn-delete" style="padding: 3px 8px; font-size: 0.72rem;">Delete</button>
      </form>
    </div>
  `;
  }).join('');

  const servicesListHtml = allServices.map(s => {
    const title = escapeHtml(s.title);
    return `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0.8rem; background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-glass); border-radius: 8px; gap: 1rem; margin-bottom: 0.5rem;">
      <div style="flex: 1; font-size: 0.85rem; min-width: 0;">
        <strong style="color:var(--text-primary);">${title}</strong>
        <span style="font-size: 0.75rem; color: var(--text-secondary); display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(s.description)}</span>
      </div>
      <form action="/admin/service/delete" method="POST" style="margin:0; flex-shrink:0;" data-confirm="Delete service ${title}?" onsubmit="return confirm(this.dataset.confirm)">
        <input type="hidden" name="id" value="${escapeHtml(s.id)}">
        <button type="submit" class="btn-delete" style="padding: 3px 8px; font-size: 0.72rem;">Delete</button>
      </form>
    </div>
  `;
  }).join('');

  const projectsListHtml = allProjects.map(p => {
    const title = escapeHtml(p.title);
    return `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0.8rem; background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-glass); border-radius: 8px; gap: 1rem; margin-bottom: 0.5rem;">
      <div style="flex: 1; font-size: 0.85rem; min-width: 0;">
        <strong style="color:var(--text-primary);">${title}</strong>
        <span class="role-badge role-user" style="font-size:0.65rem; padding: 1px 6px; margin-left: 6px;">${escapeHtml(p.category || 'Portfolio')}</span>
      </div>
      <form action="/admin/content/delete" method="POST" style="margin:0; flex-shrink:0;" data-confirm="Delete project ${title}?" onsubmit="return confirm(this.dataset.confirm)">
        <input type="hidden" name="id" value="${escapeHtml(p.id)}">
        <button type="submit" class="btn-delete" style="padding: 3px 8px; font-size: 0.72rem;">Delete</button>
      </form>
    </div>
  `;
  }).join('');

  const blogsListHtml = allBlogs.map(b => {
    const title = escapeHtml(b.title);
    return `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0.8rem; background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-glass); border-radius: 8px; gap: 1rem; margin-bottom: 0.5rem;">
      <div style="flex: 1; font-size: 0.85rem; min-width: 0;">
        <strong style="color:var(--text-primary);">${title}</strong>
        <span class="role-badge role-admin" style="font-size:0.65rem; padding: 1px 6px; margin-left: 6px;">/blog/${escapeHtml(b.slug)}</span>
      </div>
      <form action="/admin/content/delete" method="POST" style="margin:0; flex-shrink:0;" data-confirm="Delete blog ${title}?" onsubmit="return confirm(this.dataset.confirm)">
        <input type="hidden" name="id" value="${escapeHtml(b.id)}">
        <button type="submit" class="btn-delete" style="padding: 3px 8px; font-size: 0.72rem;">Delete</button>
      </form>
    </div>
  `;
  }).join('');

  const jsonConfigText = escapeHtml(JSON.stringify({
    site_name: metadata.site_name || 'Nikunj Pateliya',
    public_role: metadata.public_role || 'Web Designer & Full-Stack Developer',
    location: metadata.location || 'Gujarat, India',
    contact_email: metadata.contact_email || 'hello@nikunjpateliya.site',
    contact_phone: metadata.contact_phone || '+91 93288 01435',
    meta_description: metadata.meta_description || 'Portfolio of Nikunj Pateliya, showcasing web design and full-stack development work.',
    about_bio_1: metadata.about_bio_1 || 'Hi, I’m Nikunj Pateliya — a freelance web developer, Android creator, and website tester. I build and fine-tune high-performance digital products from the ground up, combining solid code architecture, precise quality testing, and modern UI design.',
    about_bio_2: metadata.about_bio_2 || '',
    hero_image_url: metadata.hero_image_url || '/assets/images/uploads/hero-image.jpg',
    about_profile_image: metadata.about_profile_image || '/assets/images/uploads/nik.jpeg',
    about_cv_url: metadata.about_cv_url || '/assets/Nikunjkumar_Pateliya_CV.pdf',
    social_github: metadata.social_github || 'https://github.com/NIKUNJ160',
    social_linkedin: metadata.social_linkedin || 'https://www.linkedin.com/in/nikunjpateliya1608',
    social_instagram: metadata.social_instagram || 'https://www.instagram.com/_nik__16/',
    social_whatsapp: metadata.social_whatsapp || 'https://wa.me/919328801435'
  }, null, 2));

  const heroPreviewUrl = safeUrl(metadata.hero_image_url, '/assets/images/uploads/hero-image.jpg');
  const profilePreviewUrl = safeUrl(metadata.about_profile_image, '/assets/images/uploads/nik.jpeg');

  const content = `
    <div class="admin-dashboard-v2">
      
      <!-- Top Alert Banners -->
      ${error ? `<div class="alert-banner alert-error" style="margin-bottom:1.5rem; padding:1rem; border-radius:10px; background:rgba(239,68,68,0.12); color:#EF4444; border:1px solid rgba(239,68,68,0.3); font-weight:600;">${escapeHtml(error)}</div>` : ''}
      ${success ? `<div class="alert-banner alert-success" style="margin-bottom:1.5rem; padding:1rem; border-radius:10px; background:rgba(16,185,129,0.12); color:#10B981; border:1px solid rgba(16,185,129,0.3); font-weight:600;">${escapeHtml(success)}</div>` : ''}

      <div class="admin-layout-container">
        
        <!-- Sidebar Navigation -->
        <aside class="admin-sidebar-v2 glass">
          <div class="admin-sidebar-header">
            <h3 class="admin-sidebar-title">Admin Console</h3>
            <span class="admin-sidebar-subtitle">Nikunj Pateliya Portfolio</span>
          </div>

          <ul class="admin-nav-menu">
            <li>
              <button class="admin-nav-link active" data-tab="tab-overview">
                <svg class="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"></rect><rect x="14" y="3" width="7" height="5" rx="1"></rect><rect x="14" y="12" width="7" height="9" rx="1"></rect><rect x="3" y="16" width="7" height="5" rx="1"></rect></svg>
                Overview
              </button>
            </li>
            <li>
              <button class="admin-nav-link" data-tab="tab-clients">
                <svg class="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                Clients &amp; Proposals
              </button>
            </li>
            <li>
              <button class="admin-nav-link" data-tab="tab-content">
                <svg class="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                Content Manager
              </button>
            </li>
            <li>
              <button class="admin-nav-link" data-tab="tab-settings">
                <svg class="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                Settings &amp; Users
              </button>
            </li>
          </ul>

          <div style="margin-top:auto; padding-top:16px; border-top:1px solid var(--border-glass); display:flex; flex-direction:column; gap:10px;">
            <a href="/admin/data" class="btn-outline" style="text-align:center; font-size:0.82rem; padding:8px 12px;">Raw Database Data</a>
            <form action="/admin/logout" method="POST" style="margin:0;">
              <button type="submit" class="btn-delete" style="width:100%; padding:8px 12px; font-size:0.82rem;">Sign Out</button>
            </form>
          </div>
        </aside>

        <!-- Main Panel Content -->
        <main class="admin-main-panel">
          
          <!-- TAB 1: OVERVIEW -->
          <div id="tab-overview" class="admin-tab-pane active">
            
            <!-- KPI Stat Cards -->
            <div class="admin-kpi-grid">
              <div class="admin-kpi-card glass">
                <div class="admin-kpi-info">
                  <h4>Active Client Projects</h4>
                  <p class="admin-kpi-number">${projects.length}</p>
                </div>
                <div class="admin-kpi-icon-box">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>
                </div>
              </div>

              <div class="admin-kpi-card glass">
                <div class="admin-kpi-info">
                  <h4>Published Articles</h4>
                  <p class="admin-kpi-number">${allBlogs.length}</p>
                </div>
                <div class="admin-kpi-icon-box">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
                </div>
              </div>

              <div class="admin-kpi-card glass">
                <div class="admin-kpi-info">
                  <h4>Visitor Messages</h4>
                  <p class="admin-kpi-number">${messages.length}</p>
                </div>
                <div class="admin-kpi-icon-box">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                </div>
              </div>

              <div class="admin-kpi-card glass">
                <div class="admin-kpi-info">
                  <h4>System Users</h4>
                  <p class="admin-kpi-number">${users.length}</p>
                </div>
                <div class="admin-kpi-icon-box">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                </div>
              </div>
            </div>

            <!-- Quick Actions Grid -->
            <div class="glass" style="padding:20px; border-radius:16px;">
              <div class="admin-section-header" style="margin-bottom:16px;">
                <h3 class="admin-section-title">Quick Action Center</h3>
              </div>
              <div class="admin-actions-grid">
                <button class="admin-action-btn" onclick="openAdminModal('modal-add-milestone')">
                  <span>➕ Add Milestone</span>
                </button>
                <button class="admin-action-btn" onclick="openAdminModal('modal-add-invoice')">
                  <span>💳 Add Invoice</span>
                </button>
                <button class="admin-action-btn" onclick="openAdminModal('modal-create-blog')">
                  <span>✍️ Add Blog Post</span>
                </button>
                <button class="admin-action-btn" onclick="openAdminModal('modal-create-project')">
                  <span>🚀 Add Portfolio Project</span>
                </button>
                <button class="admin-action-btn" onclick="openAdminModal('modal-create-service')">
                  <span>🛠️ Add Service</span>
                </button>
                <a href="/admin/proposals" class="admin-action-btn">
                  <span>📑 Review Proposals</span>
                </a>
              </div>
            </div>

            <!-- Recent Activity Split -->
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:20px;">
              
              <!-- Recent Messages -->
              <div class="glass" style="padding:20px; border-radius:16px;">
                <div class="admin-section-header" style="margin-bottom:14px;">
                  <h3 class="admin-section-title">Recent Visitor Messages</h3>
                  <button class="btn-outline" style="font-size:0.75rem; padding:4px 10px;" onclick="switchAdminTab('tab-settings')">View All &rarr;</button>
                </div>
                <div style="display:flex; flex-direction:column; gap:10px;">
                  ${messages.length ? messages.slice(0, 3).map(m => `
                    <div style="padding:10px 12px; background:rgba(255,255,255,0.03); border:1px solid var(--border-glass); border-radius:10px;">
                      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <strong style="font-size:0.88rem;">${escapeHtml(m.subject)}</strong>
                        <small class="text-muted" style="font-size:0.7rem;">${new Date(m.created_at).toLocaleDateString()}</small>
                      </div>
                      <p style="font-size:0.82rem; color:var(--text-secondary); margin:0; overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">${escapeHtml(m.body)}</p>
                    </div>
                  `).join('') : '<p class="text-secondary" style="font-size:0.88rem;">No messages yet.</p>'}
                </div>
              </div>

              <!-- Active Projects Summary -->
              <div class="glass" style="padding:20px; border-radius:16px;">
                <div class="admin-section-header" style="margin-bottom:14px;">
                  <h3 class="admin-section-title">Client Projects Summary</h3>
                  <button class="btn-outline" style="font-size:0.75rem; padding:4px 10px;" onclick="switchAdminTab('tab-clients')">Manage All &rarr;</button>
                </div>
                <div style="display:flex; flex-direction:column; gap:10px;">
                  ${projects.length ? projects.slice(0, 3).map(p => `
                    <div style="padding:10px 12px; background:rgba(255,255,255,0.03); border:1px solid var(--border-glass); border-radius:10px; display:flex; justify-content:space-between; align-items:center;">
                      <div>
                        <strong style="font-size:0.88rem; display:block;">${escapeHtml(p.title)}</strong>
                        <small class="text-muted" style="font-size:0.75rem;">${escapeHtml(p.client_email)}</small>
                      </div>
                      <span class="status-badge status-${escapeHtml(p.status).replace(/[^a-zA-Z0-9_-]/g, '')}" style="font-size:0.68rem; padding:2px 8px;">${escapeHtml(p.status)}</span>
                    </div>
                  `).join('') : '<p class="text-secondary" style="font-size:0.88rem;">No client projects created yet.</p>'}
                </div>
              </div>

            </div>

          </div>

          <!-- TAB 2: CLIENTS & PROPOSALS -->
          <div id="tab-clients" class="admin-tab-pane">
            
            <!-- Proposal Reviewer Banner -->
            <div class="glass" style="padding:20px; border-radius:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px; background:linear-gradient(135deg, rgba(59,130,246,0.12), rgba(139,92,246,0.12));">
              <div>
                <h3 style="margin:0 0 4px 0; font-size:1.1rem; color:var(--text-primary);">Client Proposals Reviewer</h3>
                <p style="margin:0; font-size:0.85rem; color:var(--text-secondary);">Review incoming client scope requests and convert them automatically into project portals.</p>
              </div>
              <a href="/admin/proposals" class="btn">Open Proposals Reviewer &rarr;</a>
            </div>

            <!-- Client Projects Hub -->
            <div class="glass" style="padding:20px; border-radius:16px;">
              <div class="admin-section-header" style="margin-bottom:16px;">
                <h3 class="admin-section-title">Active Client Portals</h3>
                <div style="display:flex; gap:10px;">
                  <button class="btn" style="font-size:0.8rem; padding:6px 14px;" onclick="openAdminModal('modal-add-milestone')">+ Add Milestone</button>
                  <button class="btn" style="font-size:0.8rem; padding:6px 14px;" onclick="openAdminModal('modal-add-invoice')">+ Add Invoice</button>
                </div>
              </div>

              <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:16px;">
                ${projectsHtml.length ? projectsHtml : '<p class="text-secondary" style="grid-column:1/-1;">No client projects created yet.</p>'}
              </div>
            </div>

            <!-- Client Uploads & Deliverables -->
            <div class="glass" style="padding:20px; border-radius:16px;">
              <div class="admin-section-header" style="margin-bottom:16px;">
                <h3 class="admin-section-title">Client Files &amp; Assets</h3>
              </div>
              <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px;">
                ${clientAssetsHtml.length ? clientAssetsHtml : '<p class="text-secondary" style="grid-column:1/-1;">No files uploaded by clients yet.</p>'}
              </div>
            </div>

          </div>

          <!-- TAB 3: CONTENT MANAGER -->
          <div id="tab-content" class="admin-tab-pane">
            
            <div class="admin-section-header">
              <h3 class="admin-section-title">Website Content &amp; Portfolio Manager</h3>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn" style="font-size:0.8rem; padding:6px 12px;" onclick="openAdminModal('modal-create-blog')">+ New Blog</button>
                <button class="btn" style="font-size:0.8rem; padding:6px 12px;" onclick="openAdminModal('modal-create-project')">+ New Project</button>
                <button class="btn" style="font-size:0.8rem; padding:6px 12px;" onclick="openAdminModal('modal-create-service')">+ New Service</button>
                <button class="btn" style="font-size:0.8rem; padding:6px 12px;" onclick="openAdminModal('modal-create-testimonial')">+ New Testimonial</button>
              </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:20px;">
              
              <!-- 1. Blog Articles -->
              <div class="glass" style="padding:20px; border-radius:16px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                  <h4 style="margin:0; font-size:1.05rem; color:var(--accent-color);">Blog Articles (${allBlogs.length})</h4>
                  <button class="btn-outline" style="font-size:0.75rem; padding:3px 8px;" onclick="openAdminModal('modal-create-blog')">+ Add</button>
                </div>
                <div style="max-height:280px; overflow-y:auto; padding-right:4px;">
                  ${blogsListHtml.length ? blogsListHtml : '<p class="text-secondary" style="font-size:0.85rem;">No blog articles published.</p>'}
                </div>
              </div>

              <!-- 2. Portfolio Projects -->
              <div class="glass" style="padding:20px; border-radius:16px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                  <h4 style="margin:0; font-size:1.05rem; color:var(--accent-color);">Portfolio Projects (${allProjects.length})</h4>
                  <button class="btn-outline" style="font-size:0.75rem; padding:3px 8px;" onclick="openAdminModal('modal-create-project')">+ Add</button>
                </div>
                <div style="max-height:280px; overflow-y:auto; padding-right:4px;">
                  ${projectsListHtml.length ? projectsListHtml : '<p class="text-secondary" style="font-size:0.85rem;">No portfolio projects added.</p>'}
                </div>
              </div>

              <!-- 3. Services Offered -->
              <div class="glass" style="padding:20px; border-radius:16px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                  <h4 style="margin:0; font-size:1.05rem; color:var(--accent-color);">Services Offered (${allServices.length})</h4>
                  <button class="btn-outline" style="font-size:0.75rem; padding:3px 8px;" onclick="openAdminModal('modal-create-service')">+ Add</button>
                </div>
                <div style="max-height:280px; overflow-y:auto; padding-right:4px;">
                  ${servicesListHtml.length ? servicesListHtml : '<p class="text-secondary" style="font-size:0.85rem;">No services added.</p>'}
                </div>
              </div>

              <!-- 4. Testimonials -->
              <div class="glass" style="padding:20px; border-radius:16px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                  <h4 style="margin:0; font-size:1.05rem; color:var(--accent-color);">Testimonials (${allTestimonials.length})</h4>
                  <button class="btn-outline" style="font-size:0.75rem; padding:3px 8px;" onclick="openAdminModal('modal-create-testimonial')">+ Add</button>
                </div>
                <div style="max-height:280px; overflow-y:auto; padding-right:4px;">
                  ${testimonialsListHtml.length ? testimonialsListHtml : '<p class="text-secondary" style="font-size:0.85rem;">No testimonials added.</p>'}
                </div>
              </div>

            </div>

          </div>

          <!-- TAB 4: SETTINGS & USERS -->
          <div id="tab-settings" class="admin-tab-pane">
            
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:20px;">
              
              <!-- Website Bio & Metadata Config (Form + JSON Editor) -->
              <div class="glass" style="padding:24px; border-radius:16px; margin-bottom:20px; grid-column: 1 / -1;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px; border-bottom:1px solid var(--border-glass); padding-bottom:14px;">
                  <div>
                    <h3 class="admin-section-title" style="margin:0;">Website Bio &amp; Metadata Config</h3>
                    <p style="margin:4px 0 0 0; font-size:0.85rem; color:var(--text-secondary);">
                      Manage site profile details, bio paragraphs, social media links, and raw JSON database config in real-time.
                    </p>
                  </div>
                  <div style="display:flex; gap:8px;">
                    <button id="btn-mode-form" type="button" class="btn" style="font-size:0.8rem; padding:6px 14px;" onclick="switchMetadataMode('form')">Form Editor</button>
                    <button id="btn-mode-json" type="button" class="btn-outline" style="font-size:0.8rem; padding:6px 14px;" onclick="switchMetadataMode('json')">JSON Database Config</button>
                  </div>
                </div>

                <!-- Form Mode -->
                <div id="metadata-mode-form">
                  <form action="/admin/metadata/update" method="POST" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px;">
                    <div class="admin-form-group">
                      <label>Site / Public Name</label>
                      <input type="text" name="site_name" value="${escapeHtml(metadata.site_name || 'Nikunj Pateliya')}" required class="form-input">
                    </div>
                    <div class="admin-form-group">
                      <label>Public Role / Tagline</label>
                      <input type="text" name="public_role" value="${escapeHtml(metadata.public_role || 'Web Designer & Full-Stack Developer')}" required class="form-input">
                    </div>
                    <div class="admin-form-group">
                      <label>Location</label>
                      <input type="text" name="location" value="${escapeHtml(metadata.location || 'Gujarat, India')}" class="form-input">
                    </div>
                    <div class="admin-form-group">
                      <label>Contact Email</label>
                      <input type="email" name="contact_email" value="${escapeHtml(metadata.contact_email || 'hello@nikunjpateliya.site')}" class="form-input">
                    </div>
                    <div class="admin-form-group">
                      <label>Contact Phone / WhatsApp</label>
                      <input type="text" name="contact_phone" value="${escapeHtml(metadata.contact_phone || '+91 93288 01435')}" class="form-input">
                    </div>
                    <div class="admin-form-group" style="grid-column: 1 / -1;">
                      <label>Meta Description (SEO)</label>
                      <textarea name="meta_description" class="form-textarea" style="height:60px;">${escapeHtml(metadata.meta_description || 'Portfolio of Nikunj Pateliya, showcasing web design and full-stack development work.')}</textarea>
                    </div>
                    <div class="admin-form-group" style="grid-column: 1 / -1;">
                      <label>Intro Bio Paragraph 1</label>
                      <textarea name="about_bio_1" class="form-textarea" style="height:75px;" required>${escapeHtml(metadata.about_bio_1 || 'Hi, I’m Nikunj Pateliya — a freelance web developer, Android creator, and website tester. I build and fine-tune high-performance digital products from the ground up, combining solid code architecture, precise quality testing, and modern UI design.')}</textarea>
                    </div>
                    <div class="admin-form-group" style="grid-column: 1 / -1;">
                      <label>Detail Bio Paragraph 2</label>
                      <textarea name="about_bio_2" class="form-textarea" style="height:75px;">${escapeHtml(metadata.about_bio_2 || '')}</textarea>
                    </div>
                    <div class="admin-form-group">
                      <label>Hero Banner Image Link / URL</label>
                      <div style="display:flex; gap:10px; align-items:center;">
                        <input type="text" id="input-hero-image" name="hero_image_url" value="${heroPreviewUrl}" placeholder="https://... or /assets/images/..." required class="form-input" oninput="previewImage('input-hero-image', 'preview-hero-image')">
                        <img id="preview-hero-image" src="${heroPreviewUrl}" alt="Hero Banner Preview" style="width:54px; height:36px; object-fit:cover; border-radius:6px; border:1px solid var(--border-glass);" onerror="this.src='/assets/images/uploads/hero-image.jpg'">
                      </div>
                    </div>
                    <div class="admin-form-group">
                      <label>Profile Image Link / URL</label>
                      <div style="display:flex; gap:10px; align-items:center;">
                        <input type="text" id="input-profile-image" name="about_profile_image" value="${profilePreviewUrl}" placeholder="https://... or /assets/images/..." required class="form-input" oninput="previewImage('input-profile-image', 'preview-profile-image')">
                        <img id="preview-profile-image" src="${profilePreviewUrl}" alt="Profile Preview" style="width:36px; height:36px; object-fit:cover; border-radius:50%; border:1px solid var(--border-glass);" onerror="this.src='/assets/images/uploads/nik.jpeg'">
                      </div>
                    </div>
                    <div class="admin-form-group">
                      <label>CV Download URL / Path</label>
                      <input type="text" name="about_cv_url" value="${safeUrl(metadata.about_cv_url, '/assets/Nikunjkumar_Pateliya_CV.pdf')}" required class="form-input">
                    </div>
                    <div class="admin-form-group">
                      <label>GitHub Profile URL</label>
                      <input type="url" name="social_github" value="${safeUrl(metadata.social_github, 'https://github.com/NIKUNJ160')}" class="form-input">
                    </div>
                    <div class="admin-form-group">
                      <label>LinkedIn Profile URL</label>
                      <input type="url" name="social_linkedin" value="${safeUrl(metadata.social_linkedin, 'https://www.linkedin.com/in/nikunjpateliya1608')}" class="form-input">
                    </div>
                    <div class="admin-form-group">
                      <label>Instagram Profile URL</label>
                      <input type="url" name="social_instagram" value="${safeUrl(metadata.social_instagram, 'https://www.instagram.com/_nik__16/')}" class="form-input">
                    </div>
                    <div class="admin-form-group">
                      <label>WhatsApp Contact URL</label>
                      <input type="url" name="social_whatsapp" value="${safeUrl(metadata.social_whatsapp, 'https://wa.me/919328801435')}" class="form-input">
                    </div>
                    <div style="grid-column: 1 / -1; margin-top:8px;">
                      <button type="submit" class="btn">Save Form Config</button>
                    </div>
                  </form>
                </div>

                <!-- JSON Mode -->
                <div id="metadata-mode-json" style="display:none;">
                  <form action="/admin/metadata/json-update" method="POST" onsubmit="return validateJsonSubmit()">
                    <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                      <span style="font-size:0.85rem; color:var(--text-secondary);">Direct JSON Database Config Editor (Real-Time Upsert):</span>
                      <button type="button" class="btn-outline" style="font-size:0.75rem; padding:3px 10px;" onclick="formatJsonTextarea()">Format JSON</button>
                    </div>
                    <textarea id="json-config-textarea" name="config_json" class="form-textarea" style="height:320px; font-family:monospace; font-size:0.85rem; line-height:1.4; white-space:pre; tab-size:2;" required>${jsonConfigText}</textarea>
                    <div style="margin-top:12px; display:flex; gap:10px;">
                      <button type="submit" class="btn">Apply &amp; Save JSON Config</button>
                    </div>
                  </form>
                </div>
              </div>

              <!-- Registered Users Table -->
              <div class="glass" style="padding:20px; border-radius:16px;">
                <h3 class="admin-section-title" style="margin-bottom:14px;">System User Accounts</h3>
                <div class="table-responsive" style="max-height:360px; overflow-y:auto;">
                  <table class="users-table" style="width:100%;">
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${usersHtml}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

            <!-- Visitor Messages List -->
            <div class="glass" style="padding:20px; border-radius:16px;">
              <h3 class="admin-section-title" style="margin-bottom:14px;">All Visitor Contact Messages</h3>
              <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:14px; max-height:400px; overflow-y:auto; padding-right:4px;">
                ${messagesHtml.length ? messagesHtml : '<p class="text-secondary">No visitor messages received.</p>'}
              </div>
            </div>

          </div>

        </main>

      </div>
    </div>

    ${renderAdminModalsAndScript(projectsOptionsHtml)}
  `;
  return layout("Admin Management Console", content, "Admin Control Panel", "admin");
}
