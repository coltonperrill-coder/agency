/* ── GreenBooks Data Layer ──────────────────────────────────── */

const DB = {
  _key: k => `greenbooks_${k}`,

  get(collection) {
    try {
      return JSON.parse(localStorage.getItem(this._key(collection))) || [];
    } catch { return []; }
  },

  set(collection, data) {
    localStorage.setItem(this._key(collection), JSON.stringify(data));
  },

  nextId(collection) {
    const items = this.get(collection);
    return items.length ? Math.max(...items.map(i => i.id)) + 1 : 1;
  },

  /* ── Customers ── */
  getCustomers()          { return this.get('customers'); },
  getCustomer(id)         { return this.get('customers').find(c => c.id === id); },
  saveCustomer(customer) {
    const list = this.get('customers');
    if (customer.id) {
      const idx = list.findIndex(c => c.id === customer.id);
      if (idx >= 0) list[idx] = customer; else list.push(customer);
    } else {
      customer.id = this.nextId('customers');
      customer.createdAt = new Date().toISOString();
      list.push(customer);
    }
    this.set('customers', list);
    return customer;
  },
  deleteCustomer(id) {
    this.set('customers', this.get('customers').filter(c => c.id !== id));
  },

  /* ── Invoices ── */
  getInvoices()       { return this.get('invoices'); },
  getInvoice(id)      { return this.get('invoices').find(i => i.id === id); },
  saveInvoice(inv) {
    const list = this.get('invoices');
    if (inv.id) {
      const idx = list.findIndex(i => i.id === inv.id);
      if (idx >= 0) list[idx] = inv; else list.push(inv);
    } else {
      inv.id = this.nextId('invoices');
      inv.number = this.nextInvoiceNumber();
      inv.createdAt = new Date().toISOString();
      list.push(inv);
    }
    this.set('invoices', list);
    return inv;
  },
  deleteInvoice(id) {
    this.set('invoices', this.get('invoices').filter(i => i.id !== id));
  },
  nextInvoiceNumber() {
    const invs = this.get('invoices');
    if (!invs.length) return 'INV-0001';
    const nums = invs.map(i => parseInt((i.number || '0').replace(/\D/g, ''), 10)).filter(Boolean);
    const next = nums.length ? Math.max(...nums) + 1 : 1;
    return `INV-${String(next).padStart(4, '0')}`;
  },

  /* ── Expenses ── */
  getExpenses()      { return this.get('expenses'); },
  saveExpense(exp) {
    const list = this.get('expenses');
    if (exp.id) {
      const idx = list.findIndex(e => e.id === exp.id);
      if (idx >= 0) list[idx] = exp; else list.push(exp);
    } else {
      exp.id = this.nextId('expenses');
      exp.createdAt = new Date().toISOString();
      list.push(exp);
    }
    this.set('expenses', list);
    return exp;
  },
  deleteExpense(id) {
    this.set('expenses', this.get('expenses').filter(e => e.id !== id));
  },

  /* ── Settings ── */
  getSettings() {
    try {
      return JSON.parse(localStorage.getItem(this._key('settings'))) || {};
    } catch { return {}; }
  },
  saveSettings(s) {
    localStorage.setItem(this._key('settings'), JSON.stringify(s));
  },
};

/* ── Helpers ── */
function fmt$(n) {
  return '$' + Number(n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function today() {
  return new Date().toISOString().slice(0, 10);
}
function invoiceTotal(inv) {
  return (inv.lineItems || []).reduce((s, li) => s + (parseFloat(li.qty) || 0) * (parseFloat(li.rate) || 0), 0);
}

const EXPENSE_CATEGORIES = [
  'Fuel', 'Equipment', 'Equipment Repair', 'Supplies', 'Fertilizer / Chemicals',
  'Vehicle', 'Insurance', 'Marketing', 'Subcontractors', 'Office', 'Other',
];
