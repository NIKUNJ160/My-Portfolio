import { layout } from './layout';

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
              <li><strong>Cloudflare, Inc.:</strong> Edge Workers compute, D1 SQLite database, R2 object storage, and KV caching/rate-limiting infrastructure.</li>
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
