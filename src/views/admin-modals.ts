export function renderAdminModalsAndScript(projectsOptionsHtml: string): string {
  return `
    <!-- MODAL DIALOGS -->

    <!-- Modal 1: Add Milestone -->
    <div id="modal-add-milestone" class="admin-modal-overlay" role="dialog" aria-modal="true" aria-hidden="true">
      <div class="admin-modal-box glass">
        <div class="admin-modal-header">
          <h3 class="admin-modal-title">Add Milestone to Client</h3>
          <button class="admin-modal-close" aria-label="Close modal" onclick="closeAdminModal('modal-add-milestone')">&times;</button>
        </div>
        <form action="/admin/milestone/create" method="POST">
          <div class="admin-form-group">
            <label>Select Client Project</label>
            <select name="project_id" required class="form-input" style="background:var(--bg-secondary); color:var(--text-primary); border: 1px solid var(--border-glass);">
              <option value="" disabled selected>Select Project...</option>
              ${projectsOptionsHtml}
            </select>
          </div>
          <div class="admin-form-group">
            <label>Milestone Title</label>
            <input type="text" name="title" placeholder="e.g. Complete Wireframes" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Description</label>
            <textarea name="description" placeholder="Details about this milestone..." class="form-textarea" style="height:60px;"></textarea>
          </div>
          <div class="admin-form-group">
            <label>Due Date</label>
            <input type="date" name="due_date" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Status</label>
            <select name="status" class="form-input" style="background:var(--bg-secondary); color:var(--text-primary); border: 1px solid var(--border-glass);">
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <button type="submit" class="btn" style="width:100%; margin-top:8px;">Add Milestone</button>
        </form>
      </div>
    </div>

    <!-- Modal 2: Add Invoice -->
    <div id="modal-add-invoice" class="admin-modal-overlay" role="dialog" aria-modal="true" aria-hidden="true">
      <div class="admin-modal-box glass">
        <div class="admin-modal-header">
          <h3 class="admin-modal-title">Create Client Invoice</h3>
          <button class="admin-modal-close" aria-label="Close modal" onclick="closeAdminModal('modal-add-invoice')">&times;</button>
        </div>
        <form action="/admin/invoice/create" method="POST">
          <div class="admin-form-group">
            <label>Select Client Project</label>
            <select name="project_id" required class="form-input" style="background:var(--bg-secondary); color:var(--text-primary); border: 1px solid var(--border-glass);">
              <option value="" disabled selected>Select Project...</option>
              ${projectsOptionsHtml}
            </select>
          </div>
          <div class="admin-form-group">
            <label>Invoice Number</label>
            <input type="text" name="invoice_number" placeholder="e.g. INV-2026-01" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Amount ($)</label>
            <input type="number" step="0.01" name="amount" placeholder="e.g. 1250.00" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Due Date</label>
            <input type="date" name="due_date" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Payment URL (Stripe / Razorpay)</label>
            <input type="url" name="payment_url" placeholder="https://buy.stripe.com/..." class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Status</label>
            <select name="status" class="form-input" style="background:var(--bg-secondary); color:var(--text-primary); border: 1px solid var(--border-glass);">
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          <button type="submit" class="btn" style="width:100%; margin-top:8px;">Create Invoice</button>
        </form>
      </div>
    </div>

    <!-- Modal 3: Create Blog Article -->
    <div id="modal-create-blog" class="admin-modal-overlay" role="dialog" aria-modal="true" aria-hidden="true">
      <div class="admin-modal-box glass">
        <div class="admin-modal-header">
          <h3 class="admin-modal-title">Publish New Blog Article</h3>
          <button class="admin-modal-close" aria-label="Close modal" onclick="closeAdminModal('modal-create-blog')">&times;</button>
        </div>
        <form action="/admin/content/create" method="POST">
          <input type="hidden" name="type" value="blog">
          <div class="admin-form-group">
            <label>Article Title</label>
            <input type="text" name="title" placeholder="e.g. Optimizing Web Core Vitals" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Slug (URL identifier)</label>
            <input type="text" name="slug" placeholder="e.g. web-core-vitals" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Body Content (HTML / Markdown)</label>
            <textarea name="content" placeholder="Article content body..." class="form-textarea" style="height:120px;" required></textarea>
          </div>
          <button type="submit" class="btn" style="width:100%; margin-top:8px;">Publish Article</button>
        </form>
      </div>
    </div>

    <!-- Modal 4: Create Portfolio Project -->
    <div id="modal-create-project" class="admin-modal-overlay" role="dialog" aria-modal="true" aria-hidden="true">
      <div class="admin-modal-box glass">
        <div class="admin-modal-header">
          <h3 class="admin-modal-title">Add Portfolio Project Entry</h3>
          <button class="admin-modal-close" aria-label="Close modal" onclick="closeAdminModal('modal-create-project')">&times;</button>
        </div>
        <form action="/admin/content/create" method="POST">
          <input type="hidden" name="type" value="project">
          <div class="admin-form-group">
            <label>Project Title</label>
            <input type="text" name="title" placeholder="e.g. SaaS Analytics Portal" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Category</label>
            <input type="text" name="category" placeholder="e.g. Web Development" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Gallery Filter Class</label>
            <select name="class_name" required class="form-input" style="background:var(--bg-secondary); color:var(--text-primary); border: 1px solid var(--border-glass);">
              <option value="gal_a">Web Development (gal_a)</option>
              <option value="gal_b">Creative Design (gal_b)</option>
              <option value="gal_c">Graphic Design (gal_c)</option>
            </select>
          </div>
          <div class="admin-form-group">
            <label>Image File Path</label>
            <input type="text" name="image_url" placeholder="/assets/images/uploads/gallery_img-01.jpg" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Project Description</label>
            <textarea name="content" placeholder="Short description..." class="form-textarea" style="height:70px;" required></textarea>
          </div>
          <button type="submit" class="btn" style="width:100%; margin-top:8px;">Add Portfolio Entry</button>
        </form>
      </div>
    </div>

    <!-- Modal 5: Create Service -->
    <div id="modal-create-service" class="admin-modal-overlay" role="dialog" aria-modal="true" aria-hidden="true">
      <div class="admin-modal-box glass">
        <div class="admin-modal-header">
          <h3 class="admin-modal-title">Add Service Offered</h3>
          <button class="admin-modal-close" aria-label="Close modal" onclick="closeAdminModal('modal-create-service')">&times;</button>
        </div>
        <form action="/admin/service/create" method="POST">
          <div class="admin-form-group">
            <label>Service Title</label>
            <input type="text" name="title" placeholder="e.g. Edge Analytics" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Service Description</label>
            <textarea name="description" placeholder="Detailed service description..." class="form-textarea" style="height:70px;" required></textarea>
          </div>
          <div class="admin-form-group">
            <label>Icon SVG Code</label>
            <textarea name="icon" placeholder='<svg class="icon-svg" viewBox="0 0 24 24">...</svg>' class="form-textarea" style="height:70px;" required></textarea>
          </div>
          <button type="submit" class="btn" style="width:100%; margin-top:8px;">Add Service</button>
        </form>
      </div>
    </div>

    <!-- Modal 6: Create Testimonial -->
    <div id="modal-create-testimonial" class="admin-modal-overlay" role="dialog" aria-modal="true" aria-hidden="true">
      <div class="admin-modal-box glass">
        <div class="admin-modal-header">
          <h3 class="admin-modal-title">Add Client Testimonial</h3>
          <button class="admin-modal-close" aria-label="Close modal" onclick="closeAdminModal('modal-create-testimonial')">&times;</button>
        </div>
        <form action="/admin/testimonial/create" method="POST">
          <div class="admin-form-group">
            <label>Client Name</label>
            <input type="text" name="name" placeholder="e.g. James Fernando" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Role / Company / Location</label>
            <input type="text" name="role" placeholder="e.g. Manager at Racer" required class="form-input">
          </div>
          <div class="admin-form-group">
            <label>Testimonial Text</label>
            <textarea name="text" placeholder="Client feedback text..." class="form-textarea" style="height:80px;" required></textarea>
          </div>
          <div class="admin-form-group">
            <label>Avatar Image Path (Optional)</label>
            <input type="text" name="img" placeholder="/assets/images/uploads/testi_01.png" class="form-input">
          </div>
          <button type="submit" class="btn" style="width:100%; margin-top:8px;">Add Testimonial</button>
        </form>
      </div>
    </div>

    <!-- Client-Side Admin JS Scripting -->
    <script>
      function previewImage(inputId, previewId) {
        const input = document.getElementById(inputId);
        const img = document.getElementById(previewId);
        if (!input || !img) return;
        const val = (input.value || '').trim();
        if (val.startsWith('/') || val.startsWith('https://') || val.startsWith('http://')) {
          img.src = val;
        }
      }

      function switchAdminTab(tabId) {
        document.querySelectorAll('.admin-nav-link').forEach(btn => {
          btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
        });
        document.querySelectorAll('.admin-tab-pane').forEach(pane => {
          pane.classList.toggle('active', pane.id === tabId);
        });
      }

      function switchMetadataMode(mode) {
        const formDiv = document.getElementById('metadata-mode-form');
        const jsonDiv = document.getElementById('metadata-mode-json');
        const btnForm = document.getElementById('btn-mode-form');
        const btnJson = document.getElementById('btn-mode-json');
        if (mode === 'json') {
          if (formDiv) formDiv.style.display = 'none';
          if (jsonDiv) jsonDiv.style.display = 'block';
          if (btnForm) btnForm.className = 'btn-outline';
          if (btnJson) btnJson.className = 'btn';
        } else {
          if (formDiv) formDiv.style.display = 'block';
          if (jsonDiv) jsonDiv.style.display = 'none';
          if (btnForm) btnForm.className = 'btn';
          if (btnJson) btnJson.className = 'btn-outline';
        }
      }

      function formatJsonTextarea() {
        const textarea = document.getElementById('json-config-textarea');
        if (!textarea) return;
        try {
          const parsed = JSON.parse(textarea.value);
          textarea.value = JSON.stringify(parsed, null, 2);
        } catch (e) {
          alert('Invalid JSON syntax: ' + e.message);
        }
      }

      function validateJsonSubmit() {
        const textarea = document.getElementById('json-config-textarea');
        if (!textarea) return false;
        try {
          JSON.parse(textarea.value);
          return true;
        } catch (e) {
          alert('Cannot submit. JSON syntax error: ' + e.message);
          return false;
        }
      }

      document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.admin-nav-link').forEach(btn => {
          btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            if (targetTab) switchAdminTab(targetTab);
          });
        });

        document.querySelectorAll('.admin-modal-overlay').forEach(overlay => {
          overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
              overlay.classList.remove('active');
              overlay.setAttribute('aria-hidden', 'true');
            }
          });
        });

        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            document.querySelectorAll('.admin-modal-overlay.active').forEach(overlay => {
              overlay.classList.remove('active');
              overlay.setAttribute('aria-hidden', 'true');
            });
          }
        });
      });

      function openAdminModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
          modal.classList.add('active');
          modal.setAttribute('aria-hidden', 'false');
        }
      }

      function closeAdminModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
          modal.classList.remove('active');
          modal.setAttribute('aria-hidden', 'true');
        }
      }
    </script>
  `;
}
