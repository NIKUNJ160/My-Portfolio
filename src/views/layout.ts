import { escapeHtml } from '../lib/html';

export function layout(title: string, content: string, description: string = "Portfolio of Nikunj Pateliya", role?: 'admin' | 'user'): string {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);

  let roleHtml = '';
  let drawerRoleHtml = '';
  if (role === 'admin') {
    roleHtml = `
      <li><a class="nav-link" href="/admin/menu">Admin Panel</a></li>
      <li>
        <form action="/admin/logout" method="POST" style="display:inline; margin:0; padding:0;">
          <button type="submit" class="nav-link-btn" style="background:none; border:1px solid var(--border-glass); color:var(--text-primary); cursor:pointer; font-weight:600; font-size:0.85rem; padding:6px 16px; border-radius:99px;">Logout</button>
        </form>
      </li>
    `;
    drawerRoleHtml = `
      <li><a class="drawer-link" href="/admin/menu">Admin Panel</a></li>
      <li>
        <form action="/admin/logout" method="POST" style="margin:0; padding:0;">
          <button type="submit" class="drawer-link drawer-btn-logout" style="width:100%; text-align:left; background:none; border:1px solid var(--border-glass); color:var(--text-primary); cursor:pointer; font-weight:600; font-size:1rem; padding:12px 16px; border-radius:12px;">Logout</button>
        </form>
      </li>
    `;
  } else if (role === 'user') {
    roleHtml = `
      <li><a class="nav-link" href="/client/dashboard">My Portal</a></li>
      <li>
        <form action="/user/logout" method="POST" style="display:inline; margin:0; padding:0;">
          <button type="submit" class="nav-link-btn" style="background:none; border:1px solid var(--border-glass); color:var(--text-primary); cursor:pointer; font-weight:600; font-size:0.85rem; padding:6px 16px; border-radius:99px;">Logout</button>
        </form>
      </li>
    `;
    drawerRoleHtml = `
      <li><a class="drawer-link" href="/client/dashboard">My Portal</a></li>
      <li>
        <form action="/user/logout" method="POST" style="margin:0; padding:0;">
          <button type="submit" class="drawer-link drawer-btn-logout" style="width:100%; text-align:left; background:none; border:1px solid var(--border-glass); color:var(--text-primary); cursor:pointer; font-weight:600; font-size:1rem; padding:12px 16px; border-radius:12px;">Logout</button>
        </form>
      </li>
    `;
  } else {
    roleHtml = `<li><a class="nav-link-btn" href="/user/login">Clients</a></li>`;
    drawerRoleHtml = `<li><a class="drawer-link drawer-link-btn" href="/user/login">Clients</a></li>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle} — Nikunj Pateliya</title>
  <meta name="description" content="${safeDescription}">
  <link rel="icon" type="image/png" href="/favicon.png">
  <link rel="stylesheet" href="/assets/css/style.css">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <script>
    (function() {
      const savedTheme = localStorage.getItem('theme') || 'light';
      document.documentElement.className = savedTheme + '-theme';
    })();
  </script>
</head>
<body id="page-top">
  <nav class="navbar" id="mainNav">
    <div class="nav-container">
      <a class="nav-brand" href="/">Nikunj.P</a>
      <ul class="nav-menu">
        <li><a class="nav-link" href="/#home">Home</a></li>
        <li><a class="nav-link" href="/#about">About</a></li>
        <li><a class="nav-link" href="/#services">Services</a></li>
        <li><a class="nav-link" href="/#portfolio">Projects</a></li>
        <li><a class="nav-link" href="/#testimonials">Testimonials</a></li>
        <li><a class="nav-link" href="/#blog">Blog</a></li>
        <li><a class="nav-link" href="/user/login">Contact</a></li>
        ${roleHtml}
      </ul>
      <div class="nav-actions">
        <button id="theme-toggle" class="btn-theme" aria-label="Toggle visual theme" data-track-event="theme_toggle" data-track-category="ui">Theme</button>
        <button id="navToggle" class="nav-toggle-btn" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="mobileDrawer">
          <span class="hamburger-icon">
            <span class="hamburger-bar"></span>
            <span class="hamburger-bar"></span>
            <span class="hamburger-bar"></span>
          </span>
        </button>
      </div>
    </div>
  </nav>

  <div id="navBackdrop" class="nav-drawer-backdrop"></div>
  <aside id="mobileDrawer" class="nav-drawer" aria-hidden="true">
    <div class="drawer-header">
      <a class="nav-brand" href="/">Nikunj.P</a>
      <button id="drawerClose" class="drawer-close-btn" aria-label="Close navigation menu">&times;</button>
    </div>
    <ul class="drawer-menu">
      <li><a class="drawer-link" href="/#home">Home</a></li>
      <li><a class="drawer-link" href="/#about">About</a></li>
      <li><a class="drawer-link" href="/#services">Services</a></li>
      <li><a class="drawer-link" href="/#portfolio">Projects</a></li>
      <li><a class="drawer-link" href="/#testimonials">Testimonials</a></li>
      <li><a class="drawer-link" href="/#blog">Blog</a></li>
      <li><a class="drawer-link" href="/user/login">Contact</a></li>
      ${drawerRoleHtml}
    </ul>
    <div class="drawer-footer">
      <button id="drawer-theme-toggle" class="btn-theme drawer-theme-btn" aria-label="Toggle visual theme" data-track-event="theme_toggle" data-track-category="ui">Theme</button>
    </div>
  </aside>
  
  <main id="main-scroll-container" data-scroll-container>
    ${content}
  </main>
  
  <div class="transition-curtain"></div>
  
  <div id="cookie-consent-banner" class="cookie-banner" style="display:none; position:fixed; bottom:20px; left:50%; transform:translateX(-50%); width:min(92%, 680px); background:var(--bg-card, rgba(255,255,255,0.95)); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); border:1px solid var(--border-glass, rgba(0,0,0,0.1)); border-radius:16px; padding:18px 24px; box-shadow:0 10px 30px rgba(0,0,0,0.15); z-index:99999; transition:all 0.3s ease;">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px;">
      <div style="flex:1 1 300px;">
        <p style="margin:0 0 4px 0; font-weight:700; font-size:0.95rem; color:var(--text-primary);">Cookie Consent &amp; Privacy Notice</p>
        <p style="margin:0; font-size:0.85rem; color:var(--text-secondary); line-height:1.4;">
          We use essential cookies for security and authentication. Read our <a href="/privacy" style="color:var(--text-primary); text-decoration:underline;">Privacy Policy</a> &amp; <a href="/terms" style="color:var(--text-primary); text-decoration:underline;">Terms &amp; Conditions</a>.
        </p>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
        <button id="cookie-accept-essential" class="btn-outline" style="font-size:0.85rem; padding:8px 14px; min-height:auto;">Essential Only</button>
        <button id="cookie-accept-all" class="btn" style="font-size:0.85rem; padding:8px 16px; min-height:auto;">Accept All</button>
      </div>
    </div>
  </div>
  <script>
    (function() {
      try {
        const consent = localStorage.getItem('cookie_consent');
        if (!consent) {
          const banner = document.getElementById('cookie-consent-banner');
          if (banner) banner.style.display = 'block';
        }
        document.getElementById('cookie-accept-all')?.addEventListener('click', function() {
          localStorage.setItem('cookie_consent', 'all');
          const banner = document.getElementById('cookie-consent-banner');
          if (banner) banner.style.display = 'none';
        });
        document.getElementById('cookie-accept-essential')?.addEventListener('click', function() {
          localStorage.setItem('cookie_consent', 'essential');
          const banner = document.getElementById('cookie-consent-banner');
          if (banner) banner.style.display = 'none';
        });
      } catch(e) {}
    })();
  </script>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/ScrollTrigger.min.js"></script>
  <script src="/assets/js/tracker.js" defer></script>
  <script src="/assets/js/main.js"></script>
</body>
</html>`;
}
