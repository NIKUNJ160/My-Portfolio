import { escapeHtml, safeJsonAttr, safeUrl, sanitizeRichHtml } from '../lib/html';
import { layout } from './layout';

export function homePage(
  data: { projects: any[]; skills: any[]; services: any[]; blogPosts: any[]; testimonials?: any[]; metadata?: Record<string, string> },
  role?: 'admin' | 'user'
): string {
  const meta = data.metadata || {};
  const siteName = escapeHtml(meta.site_name || 'Nikunj Pateliya');
  const rawPublicRole = meta.public_role || 'Web Designer';
  const publicRole = escapeHtml(rawPublicRole);
  const aboutBio1 = escapeHtml(meta.about_bio_1 || 'Hi, I’m Nikunj Pateliya — a freelance web developer, Android creator, and website tester. I build and fine-tune high-performance digital products from the ground up, combining solid code architecture, precise quality testing, and modern UI design.');
  const aboutBio2 = escapeHtml(meta.about_bio_2 || '');
  const heroImage = safeUrl(meta.hero_image_url, '/assets/images/uploads/hero-image.jpg');
  const profileImage = safeUrl(meta.about_profile_image, '/assets/images/uploads/about.jpeg');
  const cvUrl = safeUrl(meta.about_cv_url, '/assets/Nikunjkumar_Pateliya_CV.pdf');
  const instagramUrl = safeUrl(meta.social_instagram, 'https://www.instagram.com/_nik__16/');
  const githubUrl = safeUrl(meta.social_github, 'https://github.com/NIKUNJ160');
  const linkedinUrl = safeUrl(meta.social_linkedin, 'https://www.linkedin.com/in/nikunjpateliya1608');
  const whatsappUrl = safeUrl(meta.social_whatsapp, 'https://wa.me/919328801435');
  const metaDescription = meta.meta_description || 'Portfolio of Nikunj Pateliya';

  const defaultWebIcon = `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`;

  const servicesList = (data.services && data.services.length > 0) ? data.services : [];
  const servicesHtml = servicesList.length > 0
    ? servicesList.map((s: any) => `
      <div class="glass service-card" data-scroll>
        <div class="service-icon-box">
          ${sanitizeRichHtml(s.icon, defaultWebIcon)}
        </div>
        <h3>${escapeHtml(s.title)}</h3>
        <p>${escapeHtml(s.desc || s.description || '')}</p>
      </div>
    `).join('')
    : `<p class="text-secondary" style="grid-column: 1 / -1; text-align: center; padding: 2rem;">No services listed yet.</p>`;

  const defaultProjects = [
    { title: 'Corporate Portal', category: 'Web Development', class_name: 'gal_a', image_url: '/assets/images/uploads/gallery_img-01.jpg', content: 'Modern enterprise dashboard with secure client authentication and real-time project management.' },
    { title: 'Creative Layout', category: 'Creative Design', class_name: 'gal_b', image_url: '/assets/images/uploads/gallery_img-02.jpg', content: 'Bespoke design system featuring modular bento structures and custom fluid typography.' },
    { title: 'Brand Identity', category: 'Graphic Design', class_name: 'gal_c', image_url: '/assets/images/uploads/gallery_img-03.jpg', content: 'Complete brand guidelines, modern vector typography, and digital asset kit.' },
    { title: 'SaaS Dashboard', category: 'Web Development', class_name: 'gal_a', image_url: '/assets/images/uploads/gallery_img-04.jpg', content: 'High-performance metrics visualization interface with dark and light glassmorphism themes.' },
    { title: 'E-commerce App', category: 'Web Development', class_name: 'gal_a', image_url: '/assets/images/uploads/gallery_img-05.jpg', content: 'Responsive edge-rendered store with fast checkout workflows and instant search.' },
    { title: 'Digital Agency', category: 'Creative Design', class_name: 'gal_b', image_url: '/assets/images/uploads/gallery_img-06.jpg', content: 'Interactive showcase website with smooth GSAP animations and accessible navigation.' }
  ];

  const portfolioList = (data.projects && data.projects.length > 0) ? data.projects : defaultProjects;
  const portfolioHtml = portfolioList.map((p: any, idx: number) => {
    const title = escapeHtml(p.title || 'Portfolio Project');
    const cat = escapeHtml(p.category || p.cat || 'Portfolio');
    const img = safeUrl(p.image_url || p.img, '/assets/images/uploads/gallery_img-01.jpg');
    const desc = escapeHtml(p.content || p.description || p.desc || 'High-performance digital project crafted with modern web architecture and responsive design.');
    const className = escapeHtml(p.class_name || p.class || 'gal_a').replace(/[^a-zA-Z0-9_-]/g, '');
    const isOverflow = idx >= 6;
    return `
      <div class="glass gallery-item ${className} ${isOverflow ? 'hidden' : ''}" 
           data-scroll 
           data-overflow="${isOverflow ? 'true' : 'false'}"
           data-title="${title}" 
           data-category="${cat}" 
           data-img="${img}" 
           data-desc="${desc}"
           tabindex="0"
           role="button"
           aria-label="View project: ${title}"
           data-track-event="project_click" 
           data-track-category="engagement" 
           data-track-label="${title}">
        <div class="gallery-image-wrapper">
          <img src="${img}" alt="${title}" class="gallery-image" loading="lazy">
          <span class="gallery-hover-cta">Quick View ↗</span>
        </div>
        <div class="gallery-info">
          <h4>${title}</h4>
          <span class="gallery-category">${cat}</span>
        </div>
      </div>
    `;
  }).join('');

  const testimonialsList = (data.testimonials && data.testimonials.length > 0) ? data.testimonials : [];
  const testimonialsHtml = testimonialsList.length > 0
    ? testimonialsList.map((t: any) => `
      <div class="glass testimonial-card" data-scroll>
        <div class="testimonial-header">
          <img src="${safeUrl(t.img, '/assets/images/uploads/testi_01.png')}" alt="${escapeHtml(t.name)}" class="testimonial-avatar">
          <div class="testimonial-meta">
            <h4>${escapeHtml(t.name)}</h4>
            <span class="text-muted">${escapeHtml(t.role)}</span>
          </div>
        </div>
        <p class="testimonial-text">"${escapeHtml(t.text)}"</p>
      </div>
    `).join('')
    : `<p class="text-secondary" style="grid-column: 1 / -1; text-align: center; padding: 2rem;">No testimonials published yet.</p>`;

  const latestBlogPosts = (data.blogPosts || []).slice(0, 3);
  const blogHtml = latestBlogPosts.length > 0
    ? latestBlogPosts.map((p: any) => {
      const slug = encodeURIComponent(String(p.slug || ''));
      return `
      <article class="glass blog-card" data-scroll>
        <div class="blog-card-meta">
          <span class="blog-card-date">${new Date(p.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
        </div>
        <h3><a href="/blog/${slug}">${escapeHtml(p.title)}</a></h3>
        ${p.excerpt ? `<p class="text-secondary">${escapeHtml(p.excerpt)}</p>` : ''}
        <a href="/blog/${slug}" class="blog-read-more">Read More &rarr;</a>
      </article>
    `;
    }).join('')
    : `<p class="text-secondary" style="grid-column: 1 / -1; text-align: center; padding: 2rem;">No blog articles published yet.</p>`;

  const typewriterWords = safeJsonAttr([rawPublicRole, 'Full-Stack Developer', 'Creative Concept Architect']);

  const content = `
    <section id="home" class="main-banner" style="background-image: url('${heroImage}');" data-scroll-section>
      <div class="heading">
        <span class="banner-greeting">HELLO, I'M</span>
        <h1 class="hero-title">${siteName}</h1>
        <h2 class="cd-headline">
          <span class="typewriter-text" data-words="${typewriterWords}">${publicRole}</span>
        </h2>
        <div class="hero-actions">
          <a href="#about" class="btn">Learn More</a>
          <a href="#portfolio" class="btn-outline" data-track-event="project_click" data-track-category="engagement" data-track-label="View Projects Done">View Projects Done</a>
        </div>
      </div>
    </section>

    <section id="about" class="section-container" data-scroll-section>
      <div class="about-row">
        <div class="about-col text-col" data-scroll>
          <span class="section-tag">INTRODUCTION</span>
          <h2 class="section-heading">About ${siteName}</h2>
          <p>${aboutBio1}</p>
          ${aboutBio2 ? `<p style="margin-top: 1rem;">${aboutBio2}</p>` : ''}
          <a href="${cvUrl}" class="btn" style="margin-top: 1.5rem;" target="_blank" download data-track-event="cv_download" data-track-category="conversion" data-track-label="cv_pdf">Download CV</a>
        </div>
        <div class="about-col image-col" data-scroll>
          <div class="profile-image-wrapper glass">
            <img src="${profileImage}" alt="${siteName}" class="profile-image">
          </div>
        </div>
      </div>
    </section>

    <section id="services" class="section-container" data-scroll-section>
      <div class="section-header">
        <span class="section-tag">CAPABILITIES</span>
        <h2 class="section-heading">Services Offered</h2>
      </div>
      <div class="services-grid">
        ${servicesHtml}
      </div>
    </section>

    <section id="portfolio" class="section-container" data-scroll-section>
      <div class="section-header">
        <div>
          <span class="section-tag">GALLERY</span>
          <h2 class="section-heading">Projects Done</h2>
        </div>
        <div class="gallery-menu">
          <button class="active filter-btn" data-filter="all" data-track-event="portfolio_filter" data-track-category="interaction" data-track-label="all">All</button>
          <button class="filter-btn" data-filter="gal_a" data-track-event="portfolio_filter" data-track-category="interaction" data-track-label="gal_a">Web Dev</button>
          <button class="filter-btn" data-filter="gal_b" data-track-event="portfolio_filter" data-track-category="interaction" data-track-label="gal_b">Creative</button>
          <button class="filter-btn" data-filter="gal_c" data-track-event="portfolio_filter" data-track-category="interaction" data-track-label="gal_c">Graphic</button>
        </div>
      </div>
      <div class="gallery-list">
        ${portfolioHtml}
      </div>
      ${portfolioList.length > 6 ? `
        <div class="section-cta" style="margin-top: 1.5rem; text-align: center;">
          <button id="toggleMoreProjects" class="btn-outline" style="font-size: 0.82rem; padding: 7px 22px; cursor: pointer;">
            Show All (${portfolioList.length}) &darr;
          </button>
        </div>` : ''}
    </section>

    <!-- Project Quick-View Modal -->
    <div id="projectModal" class="project-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="projectModalTitle">
      <div class="project-modal-backdrop" id="projectModalBackdrop"></div>
      <div class="project-modal-dialog glass">
        <button class="project-modal-close" id="projectModalClose" aria-label="Close dialog">&times;</button>
        <div class="project-modal-media">
          <img id="projectModalImg" src="" alt="Project Preview" class="project-modal-img">
        </div>
        <div class="project-modal-body">
          <span id="projectModalCat" class="project-modal-cat"></span>
          <h3 id="projectModalTitle" class="project-modal-title"></h3>
          <p id="projectModalDesc" class="project-modal-desc"></p>
        </div>
      </div>
    </div>

    <section id="testimonials" class="section-container" data-scroll-section>
      <div class="section-header">
        <span class="section-tag">FEEDBACK</span>
        <h2 class="section-heading">Testimonials</h2>
      </div>
      <div class="testimonials-grid">
        ${testimonialsHtml}
      </div>
    </section>

    <section id="blog" class="section-container" data-scroll-section>
      <div class="section-header">
        <span class="section-tag">ARTICLES</span>
        <h2 class="section-heading">Blog &amp; Writing</h2>
      </div>
      <div class="blog-grid">
        ${blogHtml}
      </div>
      <div class="section-cta">
        <a href="/blog" class="btn-outline">View All Articles &rarr;</a>
      </div>
    </section>

    <section id="contact" class="section-container" data-scroll-section>
      <div class="section-header" style="text-align: center;">
        <span class="section-tag">LET'S TALK</span>
        <h2 class="section-heading">Contact Us</h2>
      </div>
      <div id="contact-msg" style="display:none; padding:1rem 1.5rem; border-radius:10px; font-weight:600; font-size:0.95rem; text-align:center; margin-bottom:1.2rem;"></div>
      <form id="contact-form" class="glass contact-form" data-scroll data-track-event="contact_form_submit" data-track-category="conversion" data-track-label="contact_form" novalidate>
        <div class="form-row">
          <input type="text" name="name" placeholder="Your Name" required class="form-input">
          <input type="email" name="email" placeholder="Your Email" required class="form-input">
        </div>
        <input type="tel" name="phone" placeholder="Your Phone Number" class="form-input">
        <textarea name="message" placeholder="Your Message" required class="form-textarea"></textarea>
        <button type="submit" id="contact-btn" class="btn" style="align-self: center;">Send Message</button>
      </form>
      <script>
        (function() {
          var form = document.getElementById('contact-form');
          var msgBox = document.getElementById('contact-msg');
          var btn = document.getElementById('contact-btn');
          if (!form) return;
          form.addEventListener('submit', function(e) {
            e.preventDefault();
            if (!form.checkValidity()) { form.reportValidity(); return; }
            btn.disabled = true;
            btn.textContent = 'Sending\\u2026';
            msgBox.style.display = 'none';
            var data = new URLSearchParams(new FormData(form));
            fetch('/contact', { method: 'POST', body: data })
              .then(function(r) { return r.json(); })
              .then(function(res) {
                if (res.ok) {
                  msgBox.textContent = res.message;
                  msgBox.style.background = 'rgba(16,185,129,0.15)';
                  msgBox.style.color = '#10B981';
                  msgBox.style.border = '1px solid rgba(16,185,129,0.3)';
                  form.reset();
                } else {
                  msgBox.textContent = res.message;
                  msgBox.style.background = 'rgba(239,68,68,0.15)';
                  msgBox.style.color = '#EF4444';
                  msgBox.style.border = '1px solid rgba(239,68,68,0.3)';
                }
                msgBox.style.display = 'block';
              })
              .catch(function() {
                msgBox.textContent = 'Network error. Please check your connection and try again.';
                msgBox.style.background = 'rgba(239,68,68,0.15)';
                msgBox.style.color = '#EF4444';
                msgBox.style.border = '1px solid rgba(239,68,68,0.3)';
                msgBox.style.display = 'block';
              })
              .finally(function() {
                btn.disabled = false;
                btn.textContent = 'Send Message';
              });
          });
        })();
      </script>
    </section>

    <footer class="copyrights" data-scroll-section>
      <div class="footer-container">
        <div class="footer-top-row">
          <div class="footer-links">
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#services">Services</a>
            <a href="#portfolio">Projects Done</a>
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms &amp; Conditions</a>
            <a href="/user/login">Contact</a>
          </div>
          <div class="footer-social">
            <a href="${instagramUrl}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="Instagram" data-track-event="social_link_click" data-track-category="outbound" data-track-label="instagram">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
            </a>
            <a href="${githubUrl}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="GitHub" data-track-event="social_link_click" data-track-category="outbound" data-track-label="github">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.2 11.38.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 3-.4c1.02.005 2.04.14 3 .4 2.28-1.55 3.29-1.23 3.29-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.82.58C20.56 21.8 24 17.3 24 12c0-6.63-5.37-12-12-12z"/></svg>
            </a>
            <a href="${linkedinUrl}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="LinkedIn" data-track-event="social_link_click" data-track-category="outbound" data-track-label="linkedin">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14zM3.56 20.45h3.56V9H3.56v11.45zM22.22 0H1.78C.8 0 0 .78 0 1.74v20.52C0 23.22.8 24 1.78 24h20.44C23.2 24 24 23.22 24 22.26V1.74C24 .78 23.2 0 22.22 0z"/></svg>
            </a>
            <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="WhatsApp" data-track-event="social_link_click" data-track-category="outbound" data-track-label="whatsapp">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.77-.87-2.04-.97-.28-.1-.48-.15-.68.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.79-1.68-2.09-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.68-1.63-.93-2.23-.24-.58-.49-.5-.68-.51l-.58-.01c-.2 0-.52.07-.79.37-.27.3-1.03 1.01-1.03 2.46s1.05 2.85 1.2 3.05c.15.2 2.07 3.16 5.01 4.43.7.3 1.25.48 1.67.62.7.22 1.34.19 1.84.12.56-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35zM12 21.7A9.7 9.7 0 0 1 5.14 5.14 9.7 9.7 0 1 1 12 21.7zm0-21.7C5.37 0 0 5.37 0 12c0 2.12.55 4.1 1.52 5.82L0 24l6.35-1.49A11.94 11.94 0 0 0 12 24c6.63 0 12-5.37 12-12S18.63 0 12 0z"/></svg>
            </a>
          </div>
        </div>
        <p class="footer-copyright">&copy; 2026 ${siteName}. All Rights Reserved.</p>
      </div>
    </footer>
  `;

  return layout(rawPublicRole || "Web Designer & Developer", content, metaDescription, role);
}

export function blogListPage(posts: any[], role?: 'admin' | 'user'): string {
  const postsHtml = posts.length
    ? posts.map(p => {
      const slug = encodeURIComponent(String(p.slug || ''));
      return `
      <article class="glass blog-list-card" data-scroll>
        <div class="blog-list-meta">
          <span class="blog-card-date">${new Date(p.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <h2 class="blog-list-title"><a href="/blog/${slug}">${escapeHtml(p.title)}</a></h2>
        ${p.excerpt ? `<p class="blog-list-excerpt">${escapeHtml(p.excerpt)}</p>` : ''}
        <a href="/blog/${slug}" class="blog-read-more">Read Article &rarr;</a>
      </article>
    `;
    }).join('')
    : `<div class="glass blog-list-card" style="text-align:center; padding: 3rem;">
        <h3 style="margin-bottom:0.5rem;">No articles published yet</h3>
        <p class="text-secondary">Check back soon for new writing.</p>
      </div>`;

  const content = `
    <section class="section-container blog-page-hero" data-scroll-section>
      <div class="section-header">
        <span class="section-tag">ARTICLES</span>
        <h1 class="section-heading">Blog &amp; Writing</h1>
        <p class="text-secondary" style="margin-top:0.75rem; max-width:540px;">Thoughts on web development, performance, and building at the edge.</p>
      </div>
    </section>

    <section class="section-container" data-scroll-section>
      <div class="blog-list">
        ${postsHtml}
      </div>
      <div style="text-align:center; margin-top: 3rem;">
        <a href="/#blog" class="btn-outline">&larr; Back to Home</a>
      </div>
    </section>

    <footer class="copyrights" data-scroll-section>
      <div class="footer-container">
        <p>&copy; 2026 Nikunj Pateliya. All Rights Reserved.</p>
        <div class="footer-links">
          <a href="/">Home</a>
          <a href="/#about">About</a>
          <a href="/#services">Services</a>
          <a href="/#portfolio">Portfolio</a>
          <a href="/blog">Blog</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms &amp; Conditions</a>
        </div>
      </div>
    </footer>
  `;

  return layout("Blog & Writing", content, "Articles and writing by Nikunj Pateliya on web development, performance, and edge computing.", role);
}

export function blogDetailPage(post: any, role?: 'admin' | 'user'): string {
  const formattedDate = new Date(post.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const safeBody = sanitizeRichHtml(post.body || post.content, '<p>Content coming soon.</p>');

  const content = `
    <section class="section-container blog-post-page" data-scroll-section>
      <div class="blog-post-header">
        <a href="/blog" class="blog-back-link">&larr; All Articles</a>
        <span class="blog-card-date" style="margin-top: 1rem; display:block;">${formattedDate}</span>
        <h1 class="blog-post-title">${escapeHtml(post.title)}</h1>
        ${post.excerpt ? `<p class="blog-post-excerpt">${escapeHtml(post.excerpt)}</p>` : ''}
      </div>
    </section>

    <section class="section-container" data-scroll-section>
      <div class="glass blog-post-body">
        ${safeBody}
      </div>
      <div style="text-align:center; margin-top: 3rem;">
        <a href="/blog" class="btn-outline">&larr; Back to All Articles</a>
      </div>
    </section>

    <footer class="copyrights" data-scroll-section>
      <div class="footer-container">
        <p>&copy; 2026 Nikunj Pateliya. All Rights Reserved.</p>
        <div class="footer-links">
          <a href="/">Home</a>
          <a href="/#about">About</a>
          <a href="/#services">Services</a>
          <a href="/#portfolio">Portfolio</a>
          <a href="/blog">Blog</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms &amp; Conditions</a>
        </div>
      </div>
    </footer>
  `;

  return layout(post.title, content, post.excerpt || `${post.title} — Blog by Nikunj Pateliya`, role);
}

export function privacyPage(role?: 'admin' | 'user'): string {
  const content = `
    <div class="section-container" style="padding-top:120px; padding-bottom:60px;">
      <a href="/" style="color:var(--text-secondary); text-decoration:none; display:inline-block; margin-bottom:1.5rem;">&larr; Back to Home</a>
      <div class="bento-box" style="margin-bottom:2rem;">
        <h1 style="font-size:clamp(1.8rem, 4vw, 2.5rem); letter-spacing:-0.03em; margin-bottom:0.5rem; overflow-wrap:break-word;">Privacy Policy</h1>
        <p style="color:var(--text-secondary); font-size:0.9rem; margin-bottom:2rem;">Effective Date: August 20, 2026 | Last Updated: August 20, 2026</p>
        
        <div style="display:grid; gap:1.75rem; line-height:1.7; color:var(--text-primary);">
          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">1. Data Controller &amp; Overview</h2>
            <p style="color:var(--text-secondary);">
              This Privacy Policy explains how <strong>Nikunj Pateliya</strong> ("we", "us", or "our"), operating as a Web Designer &amp; Full-Stack Developer based in Gujarat, India, collects, uses, and protects your information when you visit <strong>nikunjpateliya.site</strong> (the "Website").
            </p>
            <p style="color:var(--text-secondary);">
              We are committed to maintaining data privacy and fulfilling our obligations under applicable data protection frameworks, including the EU General Data Protection Regulation (GDPR), the California Consumer Privacy Act (CCPA), and the Information Technology Act of India.
            </p>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">2. Information We Collect</h2>
            <ul style="color:var(--text-secondary); padding-left:1.25rem;">
              <li><strong>Contact &amp; Inquiry Data:</strong> When you submit messages via our Contact Form or Project Proposal Request page, we collect your Name, Email Address, Project Budget, and Message details.</li>
              <li><strong>Essential Session Data:</strong> For authenticated users (administrators and registered clients), we store essential HTTP-only cookies (<code>user_session</code> / <code>admin_session</code>) to maintain your secure login session.</li>
              <li><strong>Server Logs &amp; Security Data:</strong> Edge network infrastructure automatically collects temporary access records, including IP addresses, browser user-agent strings, and request timestamps to monitor server health and prevent malicious rate-limiting abuse.</li>
            </ul>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">3. Legal Basis for Processing (GDPR Art. 6)</h2>
            <p style="color:var(--text-secondary);">We process your personal information under the following legal bases:</p>
            <ul style="color:var(--text-secondary); padding-left:1.25rem;">
              <li><strong>Pre-contractual &amp; Contractual Steps (Art. 6(1)(b)):</strong> To respond to your portfolio inquiries, discuss service proposals, or deliver client portal services.</li>
              <li><strong>Legitimate Interests (Art. 6(1)(f)):</strong> To safeguard network security, prevent DDoS attacks, and optimize website stability.</li>
            </ul>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">4. Third-Party Cloud Sub-Processors</h2>
            <p style="color:var(--text-secondary);">We do not sell, rent, or trade your personal data. We utilize trusted cloud sub-processors exclusively to operate and host this website:</p>
            <ul style="color:var(--text-secondary); padding-left:1.25rem;">
              <li><strong>Cloudflare, Inc. / Vercel, Inc.:</strong> Global Edge CDN network, DNS routing, and serverless runtime infrastructure.</li>
              <li><strong>Supabase, Inc.:</strong> Serverless PostgreSQL database cloud hosting for contact submissions, blog posts, and authenticated user profiles.</li>
            </ul>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">5. Cookies &amp; Local Storage</h2>
            <p style="color:var(--text-secondary);">
              We use strictly necessary cookies (<code>user_session</code> and <code>admin_session</code>) for client portal and admin authentication. We do not deploy intrusive third-party cross-site advertising trackers. Your cookie preferences are remembered locally in your browser (<code>localStorage</code>).
            </p>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">6. Your Legal Rights</h2>
            <p style="color:var(--text-secondary);">Depending on your location (e.g. EU/EEA, UK, California, India), you possess specific data rights:</p>
            <ul style="color:var(--text-secondary); padding-left:1.25rem;">
              <li><strong>Right to Access:</strong> Request details or copies of the personal data held about you.</li>
              <li><strong>Right to Rectification &amp; Erasure:</strong> Request correction or complete deletion ("Right to be Forgotten") of your contact messages.</li>
              <li><strong>Right to Data Portability &amp; Objection:</strong> Request export of your data or object to processing.</li>
            </ul>
            <p style="color:var(--text-secondary); margin-top:0.5rem;">To exercise any of these rights, please reach out via our contact form.</p>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">7. Contact Information</h2>
            <p style="color:var(--text-secondary);">
              If you have any questions or privacy inquiries, contact:<br>
              <strong>Nikunj Pateliya</strong><br>
              Web Designer &amp; Full-Stack Developer<br>
              Gujarat, India<br>
              Website: <a href="/#contact" style="color:var(--text-primary); text-decoration:underline;">nikunjpateliya.site/#contact</a>
            </p>
          </section>
        </div>
      </div>
    </div>
  `;
  return layout("Privacy Policy", content, "Privacy Policy for Nikunj Pateliya's portfolio website", role);
}

export function termsPage(role?: 'admin' | 'user'): string {
  const content = `
    <div class="section-container" style="padding-top:120px; padding-bottom:60px;">
      <a href="/" style="color:var(--text-secondary); text-decoration:none; display:inline-block; margin-bottom:1.5rem;">&larr; Back to Home</a>
      <div class="bento-box" style="margin-bottom:2rem;">
        <h1 style="font-size:clamp(1.8rem, 4vw, 2.5rem); letter-spacing:-0.03em; margin-bottom:0.5rem; overflow-wrap:break-word;">Terms &amp; Conditions</h1>
        <p style="color:var(--text-secondary); font-size:0.9rem; margin-bottom:2rem;">Effective Date: August 20, 2026 | Last Updated: August 20, 2026</p>
        
        <div style="display:grid; gap:1.75rem; line-height:1.7; color:var(--text-primary);">
          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">1. Acceptance of Terms</h2>
            <p style="color:var(--text-secondary);">
              By accessing, browsing, or using <strong>nikunjpateliya.site</strong> (the "Website"), you agree to comply with and be bound by these Terms and Conditions. If you do not agree to these terms, please discontinue site usage immediately.
            </p>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">2. Intellectual Property Rights</h2>
            <p style="color:var(--text-secondary);">
              All original content, site architecture, responsive designs, custom code, logos, visual graphics, articles, and documentation published on this Website are the sole intellectual property of <strong>Nikunj Pateliya</strong>, unless explicitly stated otherwise.
            </p>
            <p style="color:var(--text-secondary);">
              You may view and share portfolio links for informational purposes. You may not copy, re-sell, re-license, reverse-engineer, or commercially exploit any software, design, or asset from this Website without explicit written consent.
            </p>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">3. Professional Freelance Services &amp; Inquiries</h2>
            <p style="color:var(--text-secondary);">
              The work samples, service descriptions, and capabilities displayed on this Website represent professional freelance web development and design services.
            </p>
            <p style="color:var(--text-secondary);">
              Submitting a contact form message or project proposal request does not create a binding service contract or obligation. Professional engagements commence only upon mutual execution of a formal Master Services Agreement or contract detailing project scope, deliverables, and payment terms.
            </p>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">4. Acceptable Website Usage</h2>
            <p style="color:var(--text-secondary);">When utilizing our contact form or client portal, you agree not to:</p>
            <ul style="color:var(--text-secondary); padding-left:1.25rem;">
              <li>Transmit unsolicited spam, commercial advertisements, or phishing attempts.</li>
              <li>Attempt unauthorized administrative access, brute-force security controls, or probe server infrastructure.</li>
              <li>Deploy automated bots or scrapers in a manner that degrades service performance.</li>
            </ul>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">5. Limitation of Liability &amp; Warranty Disclaimer</h2>
            <p style="color:var(--text-secondary);">
              This Website is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, whether express or implied. Nikunj Pateliya does not warrant that the website will operate uninterrupted or error-free.
            </p>
            <p style="color:var(--text-secondary);">
              To the maximum extent permitted by applicable law, Nikunj Pateliya shall not be liable for any direct, indirect, incidental, or consequential damages resulting from site availability, data loss, or reliance on information presented herein.
            </p>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">6. Third-Party Links</h2>
            <p style="color:var(--text-secondary);">
              The Website contains links to third-party platforms (e.g., GitHub, LinkedIn, Instagram, WhatsApp). We are not responsible for the privacy practices, content, or availability of third-party external services.
            </p>
          </section>

          <section>
            <h2 style="font-size:1.3rem; margin-bottom:0.5rem; color:var(--text-primary);">7. Governing Law &amp; Dispute Resolution</h2>
            <p style="color:var(--text-secondary);">
              These Terms and Conditions shall be governed by and construed in accordance with the laws of <strong>India</strong>. Any legal action or dispute arising under these Terms shall be subject to the exclusive jurisdiction of the competent courts situated in <strong>Gujarat, India</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  `;
  return layout("Terms & Conditions", content, "Terms & Conditions for Nikunj Pateliya's portfolio website", role);
}
