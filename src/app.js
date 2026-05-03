/* ── GreenBooks App ─────────────────────────────────────────── */

/* ── Router ── */
let currentPage = 'dashboard';

function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.remove('hidden');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  currentPage = page;
  renderPage(page);
}

function renderPage(page) {
  const pages = {
    dashboard: renderDashboard,
    customers:  renderCustomers,
    invoices:   renderInvoices,
    expenses:   renderExpenses,
    reports:    renderReports,
  };
  if (pages[page]) pages[page]();
}

/* ── Modal ── */
function openModal(title, html, onOpen) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal-overlay').classList.remove('hidden');
  if (onOpen) onOpen();
}
function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

/* ══════════════════════════════════════════════════════════════
   DASHBOARD
══════════════════════════════════════════════════════════════ */
function renderDashboard() {
  const invoices = DB.getInvoices();
  const expenses = DB.getExpenses();
  const customers = DB.getCustomers();

  const totalRevenue   = invoices.filter(i => i.status === 'paid').reduce((s,i) => s + invoiceTotal(i), 0);
  const totalOutstanding = invoices.filter(i => i.status !== 'paid').reduce((s,i) => s + invoiceTotal(i), 0);
  const totalExpenses  = expenses.reduce((s,e) => s + (parseFloat(e.amount) || 0), 0);
  const netProfit      = totalRevenue - totalExpenses;

  // Recent unpaid invoices
  const unpaid = invoices
    .filter(i => i.status !== 'paid')
    .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  // Recent expenses
  const recentExp = [...expenses]
    .sort((a,b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  document.getElementById('page-dashboard').innerHTML = `
    <div class="page-header">
      <h1>Dashboard</h1>
      <span style="color:var(--text-muted);font-size:13px;">${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</span>
    </div>

    <div class="stat-grid">
      <div class="stat-card green">
        <div class="label">Total Revenue</div>
        <div class="value">${fmt$(totalRevenue)}</div>
        <div class="sub">From paid invoices</div>
      </div>
      <div class="stat-card yellow">
        <div class="label">Outstanding</div>
        <div class="value">${fmt$(totalOutstanding)}</div>
        <div class="sub">${invoices.filter(i=>i.status!=='paid').length} unpaid invoice(s)</div>
      </div>
      <div class="stat-card red">
        <div class="label">Total Expenses</div>
        <div class="value">${fmt$(totalExpenses)}</div>
        <div class="sub">All time</div>
      </div>
      <div class="stat-card blue">
        <div class="label">Net Profit</div>
        <div class="value" style="color:${netProfit>=0?'var(--green)':'var(--danger)'}">${fmt$(netProfit)}</div>
        <div class="sub">Revenue − Expenses</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">
      <div class="card">
        <div class="card-header">
          Unpaid Invoices
          <button class="btn btn-sm btn-primary" onclick="navigate('invoices')">View All</button>
        </div>
        ${unpaid.length ? `
        <table>
          <thead><tr><th>Invoice</th><th>Customer</th><th>Amount</th><th>Due</th></tr></thead>
          <tbody>
            ${unpaid.map(i => {
              const cust = DB.getCustomer(i.customerId);
              const overdue = i.dueDate && new Date(i.dueDate) < new Date();
              return `<tr>
                <td>${i.number}</td>
                <td>${cust ? cust.name : '—'}</td>
                <td>${fmt$(invoiceTotal(i))}</td>
                <td>${i.dueDate ? `<span class="${overdue?'badge badge-red':'badge badge-yellow'}">${fmtDate(i.dueDate)}</span>` : '—'}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>` : `<div class="empty-state"><div class="icon">✅</div><p>All invoices are paid!</p></div>`}
      </div>

      <div class="card">
        <div class="card-header">
          Recent Expenses
          <button class="btn btn-sm btn-primary" onclick="navigate('expenses')">View All</button>
        </div>
        ${recentExp.length ? `
        <table>
          <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th></tr></thead>
          <tbody>
            ${recentExp.map(e => `<tr>
              <td>${fmtDate(e.date)}</td>
              <td>${e.description}</td>
              <td><span class="badge badge-gray">${e.category}</span></td>
              <td>${fmt$(e.amount)}</td>
            </tr>`).join('')}
          </tbody>
        </table>` : `<div class="empty-state"><div class="icon">📋</div><p>No expenses yet.</p></div>`}
      </div>
    </div>

    <div class="card" style="margin-top:20px;">
      <div class="card-header">Quick Links</div>
      <div style="display:flex;gap:12px;padding:16px;flex-wrap:wrap;">
        <button class="btn btn-primary" onclick="navigate('invoices');setTimeout(openNewInvoiceModal,50)">+ New Invoice</button>
        <button class="btn btn-ghost"   onclick="navigate('customers');setTimeout(openNewCustomerModal,50)">+ Add Customer</button>
        <button class="btn btn-ghost"   onclick="navigate('expenses');setTimeout(openNewExpenseModal,50)">+ Log Expense</button>
        <button class="btn btn-ghost"   onclick="navigate('reports')">View Reports</button>
      </div>
    </div>
  `;
}

/* ══════════════════════════════════════════════════════════════
   CUSTOMERS
══════════════════════════════════════════════════════════════ */
function renderCustomers(filter = '') {
  let customers = DB.getCustomers();
  if (filter) customers = customers.filter(c =>
    c.name.toLowerCase().includes(filter.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(filter.toLowerCase()) ||
    (c.phone || '').includes(filter)
  );

  document.getElementById('page-customers').innerHTML = `
    <div class="page-header">
      <h1>Customers</h1>
      <button class="btn btn-primary" onclick="openNewCustomerModal()">+ Add Customer</button>
    </div>
    <div class="toolbar">
      <input class="search-input" type="text" placeholder="Search customers…" value="${filter}"
             oninput="renderCustomers(this.value)" />
      <span style="color:var(--text-muted);font-size:13px;">${DB.getCustomers().length} customer(s)</span>
    </div>
    <div class="card">
      ${customers.length ? `
      <table>
        <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Address</th><th>Invoices</th><th>Actions</th></tr></thead>
        <tbody>
          ${customers.map(c => {
            const invCount = DB.getInvoices().filter(i => i.customerId === c.id).length;
            return `<tr>
              <td><strong>${c.name}</strong></td>
              <td>${c.phone || '—'}</td>
              <td>${c.email || '—'}</td>
              <td>${c.address || '—'}</td>
              <td><span class="badge badge-gray">${invCount}</span></td>
              <td class="actions">
                <button class="btn btn-sm btn-ghost" onclick="openEditCustomerModal(${c.id})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteCustomer(${c.id})">Delete</button>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>` : `<div class="empty-state"><div class="icon">👥</div><p>No customers found.</p></div>`}
    </div>
  `;
}

function customerForm(c = {}) {
  return `
    <div class="form-grid">
      <div class="form-group span-2">
        <label>Full Name *</label>
        <input id="f-name" type="text" value="${c.name || ''}" placeholder="Jane Smith" required />
      </div>
      <div class="form-group">
        <label>Phone</label>
        <input id="f-phone" type="tel" value="${c.phone || ''}" placeholder="(555) 555-5555" />
      </div>
      <div class="form-group">
        <label>Email</label>
        <input id="f-email" type="email" value="${c.email || ''}" placeholder="jane@example.com" />
      </div>
      <div class="form-group span-2">
        <label>Address</label>
        <input id="f-address" type="text" value="${c.address || ''}" placeholder="123 Main St, City, State 12345" />
      </div>
      <div class="form-group span-2">
        <label>Notes</label>
        <textarea id="f-notes">${c.notes || ''}</textarea>
      </div>
    </div>
    <div class="form-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="saveCustomerFromForm(${c.id || ''})">Save Customer</button>
    </div>
  `;
}

function openNewCustomerModal()       { openModal('New Customer', customerForm()); }
function openEditCustomerModal(id)    { openModal('Edit Customer', customerForm(DB.getCustomer(id))); }

function saveCustomerFromForm(id) {
  const name = document.getElementById('f-name').value.trim();
  if (!name) { alert('Name is required.'); return; }
  DB.saveCustomer({
    id: id || undefined,
    name,
    phone:   document.getElementById('f-phone').value.trim(),
    email:   document.getElementById('f-email').value.trim(),
    address: document.getElementById('f-address').value.trim(),
    notes:   document.getElementById('f-notes').value.trim(),
  });
  closeModal();
  renderCustomers();
}

function deleteCustomer(id) {
  const c = DB.getCustomer(id);
  if (!confirm(`Delete customer "${c.name}"? This will not delete their invoices.`)) return;
  DB.deleteCustomer(id);
  renderCustomers();
}

/* ══════════════════════════════════════════════════════════════
   INVOICES
══════════════════════════════════════════════════════════════ */
function renderInvoices(filter = '', statusFilter = 'all') {
  let invoices = DB.getInvoices().sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (statusFilter !== 'all') invoices = invoices.filter(i => i.status === statusFilter);
  if (filter) invoices = invoices.filter(i => {
    const c = DB.getCustomer(i.customerId);
    return i.number.toLowerCase().includes(filter.toLowerCase()) ||
           (c && c.name.toLowerCase().includes(filter.toLowerCase()));
  });

  document.getElementById('page-invoices').innerHTML = `
    <div class="page-header">
      <h1>Invoices</h1>
      <button class="btn btn-primary" onclick="openNewInvoiceModal()">+ New Invoice</button>
    </div>
    <div class="toolbar">
      <input class="search-input" type="text" placeholder="Search invoices…" value="${filter}"
             oninput="renderInvoices(this.value, '${statusFilter}')" />
      <select class="filter-select" onchange="renderInvoices('${filter}', this.value)">
        <option value="all"     ${statusFilter==='all'    ?'selected':''}>All Statuses</option>
        <option value="draft"   ${statusFilter==='draft'  ?'selected':''}>Draft</option>
        <option value="sent"    ${statusFilter==='sent'   ?'selected':''}>Sent</option>
        <option value="paid"    ${statusFilter==='paid'   ?'selected':''}>Paid</option>
        <option value="overdue" ${statusFilter==='overdue'?'selected':''}>Overdue</option>
      </select>
    </div>
    <div class="card">
      ${invoices.length ? `
      <table>
        <thead><tr><th>Invoice #</th><th>Customer</th><th>Date</th><th>Due</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${invoices.map(inv => {
            const cust = DB.getCustomer(inv.customerId);
            const total = invoiceTotal(inv);
            const overdue = inv.status !== 'paid' && inv.dueDate && new Date(inv.dueDate) < new Date();
            const status = overdue && inv.status !== 'paid' ? 'overdue' : inv.status;
            const badge = { draft:'badge-gray', sent:'badge-yellow', paid:'badge-green', overdue:'badge-red' }[status] || 'badge-gray';
            return `<tr>
              <td><strong>${inv.number}</strong></td>
              <td>${cust ? cust.name : '—'}</td>
              <td>${fmtDate(inv.date)}</td>
              <td>${inv.dueDate ? fmtDate(inv.dueDate) : '—'}</td>
              <td>${fmt$(total)}</td>
              <td><span class="badge ${badge}">${status.charAt(0).toUpperCase()+status.slice(1)}</span></td>
              <td class="actions">
                <button class="btn btn-sm btn-ghost" onclick="openViewInvoiceModal(${inv.id})">View</button>
                <button class="btn btn-sm btn-ghost" onclick="openEditInvoiceModal(${inv.id})">Edit</button>
                ${inv.status !== 'paid' ? `<button class="btn btn-sm btn-primary" onclick="markInvoicePaid(${inv.id})">Mark Paid</button>` : ''}
                <button class="btn btn-sm btn-danger" onclick="deleteInvoice(${inv.id})">Delete</button>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>` : `<div class="empty-state"><div class="icon">📄</div><p>No invoices found.</p></div>`}
    </div>
  `;
}

function buildInvoiceForm(inv = {}) {
  const customers = DB.getCustomers();
  const lines = inv.lineItems && inv.lineItems.length ? inv.lineItems : [{ desc: '', qty: 1, rate: '' }];
  const linesHTML = lines.map((li, i) => `
    <tr data-idx="${i}">
      <td class="col-desc"><input type="text" class="li-desc" value="${li.desc || ''}" placeholder="Service description" /></td>
      <td class="col-qty"><input type="number" class="li-qty" value="${li.qty || 1}" min="0" step="any" /></td>
      <td class="col-rate"><input type="number" class="li-rate" value="${li.rate || ''}" min="0" step="0.01" placeholder="0.00" /></td>
      <td class="col-amt li-amt">${li.qty && li.rate ? fmt$(li.qty * li.rate) : '—'}</td>
      <td class="col-del"><button class="btn-icon" onclick="removeLineItem(this)" title="Remove">✕</button></td>
    </tr>
  `).join('');

  return `
    <div class="form-grid cols-3">
      <div class="form-group">
        <label>Customer *</label>
        <select id="f-customer">
          <option value="">— Select —</option>
          ${customers.map(c => `<option value="${c.id}" ${inv.customerId===c.id?'selected':''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Invoice Date</label>
        <input id="f-date" type="date" value="${inv.date || today()}" />
      </div>
      <div class="form-group">
        <label>Due Date</label>
        <input id="f-due" type="date" value="${inv.dueDate || ''}" />
      </div>
      <div class="form-group">
        <label>Status</label>
        <select id="f-status">
          <option value="draft" ${inv.status==='draft'||!inv.status?'selected':''}>Draft</option>
          <option value="sent"  ${inv.status==='sent' ?'selected':''}>Sent</option>
          <option value="paid"  ${inv.status==='paid' ?'selected':''}>Paid</option>
        </select>
      </div>
      <div class="form-group span-2">
        <label>Notes / Service Address</label>
        <input id="f-notes" type="text" value="${inv.notes || ''}" placeholder="e.g. 123 Oak Lane — mow, edge, blow" />
      </div>
    </div>

    <div style="margin-top:16px;">
      <strong style="font-size:14px;">Line Items</strong>
      <table class="line-items" id="line-items-table">
        <thead><tr>
          <th class="col-desc">Description</th>
          <th class="col-qty">Qty</th>
          <th class="col-rate">Rate ($)</th>
          <th class="col-amt">Amount</th>
          <th class="col-del"></th>
        </tr></thead>
        <tbody id="line-items-body">${linesHTML}</tbody>
      </table>
      <button class="btn btn-ghost btn-sm" style="margin-top:8px;" onclick="addLineItem()">+ Add Line</button>
    </div>

    <div class="totals-row" style="margin-top:12px;">
      <table class="totals-table">
        <tr><td>Subtotal</td><td id="inv-subtotal" style="text-align:right;">$0.00</td></tr>
        <tr class="total-row"><td>Total</td><td id="inv-total" style="text-align:right;">$0.00</td></tr>
      </table>
    </div>

    <div class="form-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="saveInvoiceFromForm(${inv.id || ''})">Save Invoice</button>
    </div>
  `;
}

function openNewInvoiceModal() {
  openModal('New Invoice', buildInvoiceForm(), () => {
    attachLineItemListeners();
    recalcInvoice();
  });
}
function openEditInvoiceModal(id) {
  openModal('Edit Invoice', buildInvoiceForm(DB.getInvoice(id)), () => {
    attachLineItemListeners();
    recalcInvoice();
  });
}

function attachLineItemListeners() {
  document.getElementById('line-items-body').addEventListener('input', recalcInvoice);
}

function recalcInvoice() {
  const rows = document.querySelectorAll('#line-items-body tr');
  let subtotal = 0;
  rows.forEach(row => {
    const qty  = parseFloat(row.querySelector('.li-qty')?.value) || 0;
    const rate = parseFloat(row.querySelector('.li-rate')?.value) || 0;
    const amt  = qty * rate;
    subtotal += amt;
    if (row.querySelector('.li-amt')) row.querySelector('.li-amt').textContent = amt ? fmt$(amt) : '—';
  });
  if (document.getElementById('inv-subtotal')) document.getElementById('inv-subtotal').textContent = fmt$(subtotal);
  if (document.getElementById('inv-total'))    document.getElementById('inv-total').textContent    = fmt$(subtotal);
}

function addLineItem() {
  const tbody = document.getElementById('line-items-body');
  const idx = tbody.children.length;
  const tr = document.createElement('tr');
  tr.setAttribute('data-idx', idx);
  tr.innerHTML = `
    <td class="col-desc"><input type="text" class="li-desc" placeholder="Service description" /></td>
    <td class="col-qty"><input type="number" class="li-qty" value="1" min="0" step="any" /></td>
    <td class="col-rate"><input type="number" class="li-rate" min="0" step="0.01" placeholder="0.00" /></td>
    <td class="col-amt li-amt">—</td>
    <td class="col-del"><button class="btn-icon" onclick="removeLineItem(this)" title="Remove">✕</button></td>
  `;
  tbody.appendChild(tr);
  attachLineItemListeners();
}

function removeLineItem(btn) {
  btn.closest('tr').remove();
  recalcInvoice();
}

function getLineItemsFromForm() {
  return Array.from(document.querySelectorAll('#line-items-body tr')).map(row => ({
    desc: row.querySelector('.li-desc')?.value.trim() || '',
    qty:  parseFloat(row.querySelector('.li-qty')?.value) || 0,
    rate: parseFloat(row.querySelector('.li-rate')?.value) || 0,
  })).filter(li => li.desc || li.qty || li.rate);
}

function saveInvoiceFromForm(id) {
  const customerId = parseInt(document.getElementById('f-customer').value);
  if (!customerId) { alert('Please select a customer.'); return; }
  const lineItems = getLineItemsFromForm();
  if (!lineItems.length) { alert('Add at least one line item.'); return; }

  DB.saveInvoice({
    id: id || undefined,
    customerId,
    date:      document.getElementById('f-date').value,
    dueDate:   document.getElementById('f-due').value,
    status:    document.getElementById('f-status').value,
    notes:     document.getElementById('f-notes').value.trim(),
    lineItems,
  });
  closeModal();
  renderInvoices();
}

function markInvoicePaid(id) {
  const inv = DB.getInvoice(id);
  inv.status = 'paid';
  inv.paidDate = today();
  DB.saveInvoice(inv);
  renderInvoices();
}

function deleteInvoice(id) {
  const inv = DB.getInvoice(id);
  if (!confirm(`Delete invoice ${inv.number}?`)) return;
  DB.deleteInvoice(id);
  renderInvoices();
}

/* ── View / Print Invoice ── */
function openViewInvoiceModal(id) {
  const inv  = DB.getInvoice(id);
  const cust = DB.getCustomer(inv.customerId) || {};
  const settings = DB.getSettings();
  const total = invoiceTotal(inv);

  openModal(`Invoice ${inv.number}`, `
    <div id="invoice-preview">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;">
        <div>
          <h2 style="font-size:20px;color:var(--green-dark);">${settings.companyName || 'Your Lawn Care Co.'}</h2>
          ${settings.companyAddress ? `<div style="font-size:13px;color:var(--text-muted);">${settings.companyAddress}</div>` : ''}
          ${settings.companyPhone   ? `<div style="font-size:13px;color:var(--text-muted);">${settings.companyPhone}</div>`   : ''}
          ${settings.companyEmail   ? `<div style="font-size:13px;color:var(--text-muted);">${settings.companyEmail}</div>`   : ''}
        </div>
        <div style="text-align:right;">
          <div style="font-size:22px;font-weight:700;color:var(--green-dark);">INVOICE</div>
          <div style="font-size:14px;color:var(--text-muted);">${inv.number}</div>
          <div style="font-size:13px;margin-top:8px;">Date: <strong>${fmtDate(inv.date)}</strong></div>
          ${inv.dueDate ? `<div style="font-size:13px;">Due: <strong>${fmtDate(inv.dueDate)}</strong></div>` : ''}
          <div style="margin-top:6px;"><span class="badge ${{draft:'badge-gray',sent:'badge-yellow',paid:'badge-green'}[inv.status]||'badge-gray'}">${inv.status}</span></div>
        </div>
      </div>

      <div style="margin-bottom:20px;">
        <div style="font-size:12px;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Bill To</div>
        <strong>${cust.name || '—'}</strong>
        ${cust.address ? `<div style="font-size:13px;">${cust.address}</div>` : ''}
        ${cust.phone   ? `<div style="font-size:13px;">${cust.phone}</div>`   : ''}
        ${cust.email   ? `<div style="font-size:13px;">${cust.email}</div>`   : ''}
      </div>

      ${inv.notes ? `<div style="font-size:13px;color:var(--text-muted);margin-bottom:16px;">${inv.notes}</div>` : ''}

      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
        <thead>
          <tr style="background:var(--bg);">
            <th style="text-align:left;padding:8px;font-size:13px;border-bottom:2px solid var(--border);">Description</th>
            <th style="text-align:right;padding:8px;font-size:13px;border-bottom:2px solid var(--border);">Qty</th>
            <th style="text-align:right;padding:8px;font-size:13px;border-bottom:2px solid var(--border);">Rate</th>
            <th style="text-align:right;padding:8px;font-size:13px;border-bottom:2px solid var(--border);">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${(inv.lineItems || []).map(li => `
            <tr>
              <td style="padding:8px;border-bottom:1px solid var(--border);">${li.desc}</td>
              <td style="padding:8px;border-bottom:1px solid var(--border);text-align:right;">${li.qty}</td>
              <td style="padding:8px;border-bottom:1px solid var(--border);text-align:right;">${fmt$(li.rate)}</td>
              <td style="padding:8px;border-bottom:1px solid var(--border);text-align:right;">${fmt$(li.qty*li.rate)}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="padding:10px 8px;text-align:right;font-weight:700;font-size:16px;border-top:2px solid var(--border);">Total</td>
            <td style="padding:10px 8px;text-align:right;font-weight:700;font-size:16px;border-top:2px solid var(--border);">${fmt$(total)}</td>
          </tr>
        </tfoot>
      </table>

      ${settings.paymentNotes ? `<div style="font-size:13px;color:var(--text-muted);border-top:1px solid var(--border);padding-top:12px;">${settings.paymentNotes}</div>` : ''}
    </div>
    <div class="form-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Close</button>
      ${inv.status !== 'paid' ? `<button class="btn btn-primary" onclick="markInvoicePaid(${inv.id});closeModal();renderInvoices()">Mark Paid</button>` : ''}
      <button class="btn btn-primary" onclick="printInvoice(${inv.id})">🖨 Print</button>
    </div>
  `);
}

function printInvoice(id) {
  const preview = document.getElementById('invoice-preview').innerHTML;
  const settings = DB.getSettings();
  const w = window.open('', '_blank', 'width=800,height=900');
  w.document.write(`<!DOCTYPE html><html><head><title>Invoice</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #212121; }
      table { width: 100%; border-collapse: collapse; }
      th, td { padding: 8px; }
      .badge { display: inline-block; padding: 2px 9px; border-radius: 20px; font-size: 12px; font-weight: 500; }
      .badge-green  { background: #e8f5e9; color: #2d7a4f; }
      .badge-yellow { background: #fff8e1; color: #f57f17; }
      .badge-gray   { background: #f5f5f5; color: #757575; }
    </style>
  </head><body>${preview}</body></html>`);
  w.document.close();
  w.focus();
  w.print();
}

/* ══════════════════════════════════════════════════════════════
   EXPENSES
══════════════════════════════════════════════════════════════ */
function renderExpenses(filter = '', catFilter = 'all') {
  let expenses = DB.getExpenses().sort((a,b) => new Date(b.date) - new Date(a.date));
  if (catFilter !== 'all') expenses = expenses.filter(e => e.category === catFilter);
  if (filter) expenses = expenses.filter(e =>
    e.description.toLowerCase().includes(filter.toLowerCase()) ||
    e.category.toLowerCase().includes(filter.toLowerCase())
  );
  const totalShown = expenses.reduce((s,e) => s + (parseFloat(e.amount)||0), 0);

  document.getElementById('page-expenses').innerHTML = `
    <div class="page-header">
      <h1>Expenses</h1>
      <button class="btn btn-primary" onclick="openNewExpenseModal()">+ Log Expense</button>
    </div>
    <div class="toolbar">
      <input class="search-input" type="text" placeholder="Search expenses…" value="${filter}"
             oninput="renderExpenses(this.value,'${catFilter}')" />
      <select class="filter-select" onchange="renderExpenses('${filter}',this.value)">
        <option value="all">All Categories</option>
        ${EXPENSE_CATEGORIES.map(c => `<option value="${c}" ${catFilter===c?'selected':''}>${c}</option>`).join('')}
      </select>
      <span style="color:var(--text-muted);font-size:13px;">Total: <strong>${fmt$(totalShown)}</strong></span>
    </div>
    <div class="card">
      ${expenses.length ? `
      <table>
        <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Vendor</th><th>Amount</th><th>Actions</th></tr></thead>
        <tbody>
          ${expenses.map(e => `<tr>
            <td>${fmtDate(e.date)}</td>
            <td>${e.description}</td>
            <td><span class="badge badge-gray">${e.category}</span></td>
            <td>${e.vendor || '—'}</td>
            <td><strong>${fmt$(e.amount)}</strong></td>
            <td class="actions">
              <button class="btn btn-sm btn-ghost" onclick="openEditExpenseModal(${e.id})">Edit</button>
              <button class="btn btn-sm btn-danger" onclick="deleteExpense(${e.id})">Delete</button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>` : `<div class="empty-state"><div class="icon">💸</div><p>No expenses found.</p></div>`}
    </div>
  `;
}

function expenseForm(e = {}) {
  return `
    <div class="form-grid">
      <div class="form-group">
        <label>Date *</label>
        <input id="f-date" type="date" value="${e.date || today()}" required />
      </div>
      <div class="form-group">
        <label>Amount ($) *</label>
        <input id="f-amount" type="number" min="0" step="0.01" value="${e.amount || ''}" placeholder="0.00" required />
      </div>
      <div class="form-group span-2">
        <label>Description *</label>
        <input id="f-desc" type="text" value="${e.description || ''}" placeholder="What was purchased?" required />
      </div>
      <div class="form-group">
        <label>Category *</label>
        <select id="f-cat">
          ${EXPENSE_CATEGORIES.map(c => `<option value="${c}" ${e.category===c?'selected':''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Vendor / Store</label>
        <input id="f-vendor" type="text" value="${e.vendor || ''}" placeholder="Home Depot, etc." />
      </div>
      <div class="form-group span-2">
        <label>Notes</label>
        <textarea id="f-notes">${e.notes || ''}</textarea>
      </div>
    </div>
    <div class="form-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="saveExpenseFromForm(${e.id || ''})">Save Expense</button>
    </div>
  `;
}

function openNewExpenseModal()     { openModal('Log Expense', expenseForm()); }
function openEditExpenseModal(id)  {
  const e = DB.getExpenses().find(x => x.id === id);
  openModal('Edit Expense', expenseForm(e));
}

function saveExpenseFromForm(id) {
  const date   = document.getElementById('f-date').value;
  const amount = parseFloat(document.getElementById('f-amount').value);
  const desc   = document.getElementById('f-desc').value.trim();
  if (!date || !amount || !desc) { alert('Date, amount, and description are required.'); return; }
  DB.saveExpense({
    id: id || undefined,
    date, amount, description: desc,
    category: document.getElementById('f-cat').value,
    vendor:   document.getElementById('f-vendor').value.trim(),
    notes:    document.getElementById('f-notes').value.trim(),
  });
  closeModal();
  renderExpenses();
}

function deleteExpense(id) {
  if (!confirm('Delete this expense?')) return;
  DB.deleteExpense(id);
  renderExpenses();
}

/* ══════════════════════════════════════════════════════════════
   REPORTS
══════════════════════════════════════════════════════════════ */
function renderReports() {
  const now = new Date();
  const yearParam = document.getElementById('page-reports').dataset.year || now.getFullYear();
  const monthParam = document.getElementById('page-reports').dataset.month || 'all';

  const invoices = DB.getInvoices();
  const expenses = DB.getExpenses();

  // Filter by year
  const filteredInvoices = invoices.filter(i => {
    const d = new Date(i.date);
    return d.getFullYear() === parseInt(yearParam) && i.status === 'paid';
  });
  const filteredExpenses = expenses.filter(e => {
    const d = new Date(e.date);
    return d.getFullYear() === parseInt(yearParam);
  });

  // Filter by month if selected
  const mInv = monthParam === 'all' ? filteredInvoices : filteredInvoices.filter(i => new Date(i.date).getMonth() === parseInt(monthParam));
  const mExp = monthParam === 'all' ? filteredExpenses : filteredExpenses.filter(e => new Date(e.date).getMonth() === parseInt(monthParam));

  const totalRevenue  = mInv.reduce((s,i) => s + invoiceTotal(i), 0);
  const totalExpenses = mExp.reduce((s,e) => s + (parseFloat(e.amount)||0), 0);
  const netProfit     = totalRevenue - totalExpenses;

  // Expense breakdown by category
  const expByCat = {};
  mExp.forEach(e => { expByCat[e.category] = (expByCat[e.category] || 0) + parseFloat(e.amount); });

  // Revenue by customer
  const revByCust = {};
  mInv.forEach(i => {
    const c = DB.getCustomer(i.customerId);
    const name = c ? c.name : 'Unknown';
    revByCust[name] = (revByCust[name] || 0) + invoiceTotal(i);
  });

  // Monthly summary (for the year)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const monthlySummary = months.map((m, mi) => {
    const rev = filteredInvoices.filter(i => new Date(i.date).getMonth() === mi).reduce((s,i) => s+invoiceTotal(i), 0);
    const exp = filteredExpenses.filter(e => new Date(e.date).getMonth() === mi).reduce((s,e) => s+(parseFloat(e.amount)||0), 0);
    return { m, rev, exp, profit: rev - exp };
  });

  const years = [];
  const allDates = [...invoices.map(i=>i.date), ...expenses.map(e=>e.date)].filter(Boolean).map(d=>new Date(d).getFullYear());
  const uniqueYears = [...new Set([...allDates, now.getFullYear()])].sort().reverse();

  document.getElementById('page-reports').innerHTML = `
    <div class="page-header">
      <h1>Reports</h1>
      <div style="display:flex;gap:10px;align-items:center;">
        <select class="filter-select" onchange="setReportYear(this.value)">
          ${uniqueYears.map(y => `<option value="${y}" ${y==yearParam?'selected':''}>${y}</option>`).join('')}
        </select>
        <select class="filter-select" onchange="setReportMonth(this.value)">
          <option value="all" ${monthParam==='all'?'selected':''}>Full Year</option>
          ${months.map((m,i) => `<option value="${i}" ${parseInt(monthParam)===i?'selected':''}>${m}</option>`).join('')}
        </select>
        <button class="btn btn-ghost" onclick="window.print()">🖨 Print</button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card green">
        <div class="label">Revenue</div>
        <div class="value">${fmt$(totalRevenue)}</div>
        <div class="sub">Paid invoices</div>
      </div>
      <div class="stat-card red">
        <div class="label">Expenses</div>
        <div class="value">${fmt$(totalExpenses)}</div>
      </div>
      <div class="stat-card blue">
        <div class="label">Net Profit</div>
        <div class="value" style="color:${netProfit>=0?'var(--green)':'var(--danger)'}">${fmt$(netProfit)}</div>
        <div class="sub">Margin: ${totalRevenue ? Math.round(netProfit/totalRevenue*100) : 0}%</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">

      <!-- Profit & Loss -->
      <div class="card">
        <div class="card-header">Profit & Loss Summary</div>
        <div style="padding:16px;">
          <div class="report-section">
            <h3>Income</h3>
            ${Object.entries(revByCust).sort((a,b)=>b[1]-a[1]).map(([name, amt]) =>
              `<div class="report-row"><span>${name}</span><span>${fmt$(amt)}</span></div>`
            ).join('') || '<div class="report-row"><span style="color:var(--text-muted)">No income recorded</span><span>$0.00</span></div>'}
            <div class="report-total"><span>Total Income</span><span>${fmt$(totalRevenue)}</span></div>
          </div>
          <div class="report-section" style="margin-top:20px;">
            <h3>Expenses</h3>
            ${Object.entries(expByCat).sort((a,b)=>b[1]-a[1]).map(([cat, amt]) =>
              `<div class="report-row"><span>${cat}</span><span>${fmt$(amt)}</span></div>`
            ).join('') || '<div class="report-row"><span style="color:var(--text-muted)">No expenses recorded</span><span>$0.00</span></div>'}
            <div class="report-total"><span>Total Expenses</span><span>${fmt$(totalExpenses)}</span></div>
          </div>
          <div style="margin-top:16px;padding-top:12px;border-top:2px solid var(--green);display:flex;justify-content:space-between;font-size:17px;font-weight:700;">
            <span>Net Profit</span>
            <span style="color:${netProfit>=0?'var(--green)':'var(--danger)'};">${fmt$(netProfit)}</span>
          </div>
        </div>
      </div>

      <!-- Monthly breakdown -->
      <div class="card">
        <div class="card-header">Monthly Breakdown (${yearParam})</div>
        <table>
          <thead><tr><th>Month</th><th>Revenue</th><th>Expenses</th><th>Profit</th></tr></thead>
          <tbody>
            ${monthlySummary.map(row => `<tr>
              <td>${row.m}</td>
              <td>${row.rev ? fmt$(row.rev) : '—'}</td>
              <td>${row.exp ? fmt$(row.exp) : '—'}</td>
              <td style="color:${row.profit>=0?'var(--green)':'var(--danger)'};">${(row.rev||row.exp) ? fmt$(row.profit) : '—'}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>

    </div>
  `;
}

function setReportYear(y) {
  document.getElementById('page-reports').dataset.year = y;
  renderReports();
}
function setReportMonth(m) {
  document.getElementById('page-reports').dataset.month = m;
  renderReports();
}

/* ══════════════════════════════════════════════════════════════
   SETTINGS (modal)
══════════════════════════════════════════════════════════════ */
function openSettingsModal() {
  const s = DB.getSettings();
  openModal('Company Settings', `
    <div class="form-grid cols-1">
      <div class="form-group"><label>Company Name</label><input id="s-name" value="${s.companyName||''}" placeholder="My Lawn Care LLC" /></div>
      <div class="form-group"><label>Address</label><input id="s-addr" value="${s.companyAddress||''}" placeholder="123 Main St, City, State" /></div>
      <div class="form-group"><label>Phone</label><input id="s-phone" value="${s.companyPhone||''}" placeholder="(555) 555-5555" /></div>
      <div class="form-group"><label>Email</label><input id="s-email" value="${s.companyEmail||''}" placeholder="you@example.com" /></div>
      <div class="form-group"><label>Payment Notes (shown on invoices)</label><textarea id="s-pay">${s.paymentNotes||'Thank you for your business! Please pay within 30 days.'}</textarea></div>
    </div>
    <div class="form-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="saveSettings()">Save</button>
    </div>
  `);
}

function saveSettings() {
  DB.saveSettings({
    companyName:    document.getElementById('s-name').value.trim(),
    companyAddress: document.getElementById('s-addr').value.trim(),
    companyPhone:   document.getElementById('s-phone').value.trim(),
    companyEmail:   document.getElementById('s-email').value.trim(),
    paymentNotes:   document.getElementById('s-pay').value.trim(),
  });
  closeModal();
}

/* ══════════════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  // Nav click handler
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      navigate(link.dataset.page);
    });
  });

  // Modal close
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });

  // Settings link in sidebar brand area
  document.querySelector('.brand').addEventListener('click', openSettingsModal);
  document.querySelector('.brand').style.cursor = 'pointer';
  document.querySelector('.brand').title = 'Click to edit company settings';

  // Render initial page
  renderPage('dashboard');
});
