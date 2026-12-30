/* Family finance: monthly income, expenses and savings, budget, savings goals and charts. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html } = M;
  const ic = (n, s) => M.ui.icon(n, s);
  const st = { type: 'all', q: '', table: false, breakdown: 'expense' };
  const money = (n) => M.fmtMoney(n);
  const TYPES = {
    expense: { label: 'Expense', cats: () => M.C.expenseCats },
    income: { label: 'Income', cats: () => M.C.incomeCats },
    saving: { label: 'Saving', cats: () => M.C.savingCats }
  };
  const txns = () => M.store.db.finance.txns;
  const inMonth = (key) => txns().filter((t) => M.monthKey(t.date) === key);
  function totals(list) {
    const o = { income: 0, expense: 0, saving: 0 };
    list.forEach((t) => { if (o[t.type] != null) o[t.type] += t.amount; });
    return o;
  }
  const curMonth = () => M.monthKey(M.todayISO());

  function delta(cur, prev, upIsGood, prevLabel) {
    if (!prev) return '';
    const pct = Math.round(((cur - prev) / prev) * 100);
    if (pct === 0) return html`<span class="delta">No change vs ${prevLabel}</span>`;
    const good = (pct > 0) === upIsGood;
    return html`<span class="delta ${good ? 'is-good' : 'is-bad'}">${pct > 0 ? '▲' : '▼'} ${Math.abs(pct)}% vs ${prevLabel}</span>`;
  }

  function breakdownList(list, type) {
    const by = {};
    list.filter((t) => t.type === type).forEach((t) => { by[t.category] = (by[t.category] || 0) + t.amount; });
    const total = Object.values(by).reduce((s, v) => s + v, 0);
    let rows = Object.entries(by).map(([k, v]) => ({ label: k, value: v, icon: M.catIcon(TYPES[type].cats(), k), share: total ? Math.round((v / total) * 100) : 0 })).sort(M.by((r) => r.value, -1));
    if (rows.length > 8) {
      const rest = rows.slice(7);
      rows = [...rows.slice(0, 7), { label: `Other (${rest.length} categories)`, value: rest.reduce((s, r) => s + r.value, 0), icon: '•', share: Math.round((rest.reduce((s, r) => s + r.value, 0) / total) * 100) }];
    }
    return rows.length ? M.charts.barList(rows, money) : html`<p class="muted">Nothing recorded this month.</p>`;
  }

  function trend(key) {
    const keys = [-5, -4, -3, -2, -1, 0].map((d) => M.shiftMonth(key, d));
    const per = keys.map((k) => totals(inMonth(k)));
    return M.charts.groupedColumns({
      title: 'Income, expenses and savings for the last six months',
      labels: keys.map((k) => M.monthLabel(k, true)),
      series: [
        { key: 'income', label: 'Income', values: per.map((x) => x.income) },
        { key: 'expense', label: 'Expenses', values: per.map((x) => x.expense) },
        { key: 'saving', label: 'Savings', values: per.map((x) => x.saving) }
      ],
      fmt: money
    });
  }

  function goalCard(g) {
    const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
    let need = '';
    if (g.deadline && g.saved < g.target) {
      const d = M.parseISO(g.deadline), now = new Date();
      const months = Math.max(1, (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth());
      need = d > now ? html`<small class="muted">Save about <strong>${money((g.target - g.saved) / months)}</strong>/month to reach it by ${M.fmtDate(g.deadline)}</small>` : html`<small class="warn-text">Target date has passed</small>`;
    }
    return html`<article class="goal-card"><header><span class="goal-ic">${g.icon || '🎯'}</span><div><h4>${g.name}</h4><small class="muted">${money(g.saved)} of ${money(g.target)}</small></div><strong class="goal-pct">${pct}%</strong></header>
      ${M.charts.meter(pct, 'goal')}${pct >= 100 ? html`<small class="ok-text">${ic('check', 14)} Goal reached 🎉</small>` : need}
      <footer class="no-print"><button class="btn btn-ghost btn-sm" data-action="goal.add-money" data-id="${g.id}">${ic('plus', 14)} Add money</button><span class="row-actions"><button class="icon-btn" data-action="goal.edit" data-id="${g.id}" aria-label="Edit goal">${ic('edit', 16)}</button><button class="icon-btn" data-action="goal.del" data-id="${g.id}" aria-label="Delete goal">${ic('trash', 16)}</button></span></footer></article>`;
  }

  function txnRows(list) {
    if (!list.length) return html`<p class="muted pad">No matching entries.</p>`;
    return html`<ul class="txn-list">${list.map((t) => {
      const who = t.who && M.store.person(t.who);
      const sign = t.type === 'income' ? '+' : t.type === 'expense' ? '−' : '';
      const catList = TYPES[t.type] ? TYPES[t.type].cats() : [];
      return html`<li class="txn"><span class="txn-ic">${M.catIcon(catList, t.category)}</span><div class="txn-main"><strong>${t.category}</strong><small>${t.note || ''}${who ? html`${t.note ? ' · ' : ''}${who.name}` : ''}</small></div>
        <span class="txn-date">${M.fmtDate(t.date, 'short')}</span><span class="txn-type type-${t.type}">${TYPES[t.type] ? TYPES[t.type].label : t.type}</span>
        <strong class="txn-amt amt-${t.type}">${sign}${money(t.amount)}</strong>
        <span class="row-actions no-print"><button class="icon-btn" data-action="txn.edit" data-id="${t.id}" aria-label="Edit entry">${ic('edit', 16)}</button><button class="icon-btn" data-action="txn.del" data-id="${t.id}" aria-label="Delete entry">${ic('trash', 16)}</button></span></li>`;
    })}</ul>`;
  }
  function filteredTxns(key) {
    const q = st.q.trim().toLowerCase();
    return inMonth(key).filter((t) => (st.type === 'all' || t.type === st.type) && (!q || `${t.category} ${t.note || ''}`.toLowerCase().includes(q))).sort(M.by((t) => t.date + (t.createdAt || ''), -1));
  }

  const FinanceView = {
    title: 'Money & savings',
    render(params) {
      const key = /^\d{4}-\d{2}$/.test(params[0] || '') ? params[0] : curMonth();
      FinanceView._key = key;
      const list = inMonth(key);
      const t = totals(list);
      const prevKey = M.shiftMonth(key, -1), pt = totals(inMonth(prevKey)), pl = M.monthLabel(prevKey, true);
      const left = t.income - t.expense - t.saving;
      const rate = t.income > 0 ? Math.round((t.saving / t.income) * 100) : null;
      const budget = M.store.db.finance.budget;
      const bpct = budget > 0 ? Math.round((t.expense / budget) * 100) : 0;
      const tr = trend(key);
      const goals = M.store.db.finance.goals;
      return html`<section class="page">
        <div class="page-head"><div><h1>Money &amp; savings</h1><p class="muted">Track what comes in, what goes out, and what you save.</p></div>
          <div class="inline-actions no-print"><button class="btn btn-primary" data-action="txn.add" data-type="expense">${ic('plus', 18)} Expense</button><button class="btn btn-ghost" data-action="txn.add" data-type="income">${ic('plus', 18)} Income</button><button class="btn btn-ghost" data-action="txn.add" data-type="saving">${ic('plus', 18)} Savings</button></div></div>
        <div class="month-nav no-print"><a class="icon-btn" href="#/finance/${prevKey}" aria-label="Previous month">${ic('left', 20)}</a><h2>${M.monthLabel(key)}</h2><a class="icon-btn" href="#/finance/${M.shiftMonth(key, 1)}" aria-label="Next month">${ic('chevron', 20)}</a>${key !== curMonth() ? html`<a class="btn btn-ghost btn-sm" href="#/finance">This month</a>` : ''}</div>
        <div class="stat-tiles">
          <div class="stat-tile"><span class="st-label">Income</span><strong class="st-value">${money(t.income)}</strong>${delta(t.income, pt.income, true, pl)}</div>
          <div class="stat-tile"><span class="st-label">Spent</span><strong class="st-value">${money(t.expense)}</strong>${delta(t.expense, pt.expense, false, pl)}</div>
          <div class="stat-tile"><span class="st-label">Saved</span><strong class="st-value">${money(t.saving)}</strong>${rate != null ? html`<span class="delta">${rate}% of income</span>` : ''}${delta(t.saving, pt.saving, true, pl)}</div>
          <div class="stat-tile"><span class="st-label">Left over</span><strong class="st-value ${left < 0 ? 'neg' : ''}">${money(left)}</strong><span class="delta">${left < 0 ? 'Spent more than earned' : 'Income − spent − saved'}</span></div>
        </div>
        <div class="card budget-card"><div class="card-head"><h3>Monthly budget</h3><button class="btn btn-ghost btn-sm no-print" data-action="budget.edit">${ic('edit', 16)} ${budget ? 'Change' : 'Set budget'}</button></div>
          ${budget > 0 ? html`${M.charts.meter(bpct, 'spend')}<p class="budget-line"><strong>${money(t.expense)}</strong> spent of ${money(budget)} · ${bpct >= 100 ? html`<span class="bad-text">${ic('alert', 14)} Over budget by ${money(t.expense - budget)}</span>` : bpct >= 80 ? html`<span class="warn-text">${ic('alert', 14)} ${money(budget - t.expense)} left - nearly there</span>` : html`<span class="ok-text">${money(budget - t.expense)} left</span>`}</p>` : html`<p class="muted">Set a monthly spending limit to see how you are doing.</p>`}</div>
        <div class="grid-2">
          <div class="card"><div class="card-head"><h3>Where the money went</h3></div>
            <div class="seg no-print" role="tablist">${['expense', 'income', 'saving'].map((k) => html`<button class="seg-btn ${st.breakdown === k ? 'is-on' : ''}" data-action="fin.break" data-k="${k}" role="tab" aria-selected="${st.breakdown === k}">${{ expense: 'Expenses', income: 'Income', saving: 'Savings' }[k]}</button>`)}</div>
            ${breakdownList(list, st.breakdown)}</div>
          <div class="card"><div class="card-head"><h3>Last 6 months</h3><button class="btn btn-ghost btn-sm no-print" data-action="fin.table">${st.table ? 'Show chart' : 'Show table'}</button></div>
            ${st.table ? tr.table : html`${tr.legend}${tr.svg}`}</div>
        </div>
        <div class="section-head"><h2>Savings goals</h2><button class="btn btn-ghost btn-sm no-print" data-action="goal.add">${ic('plus', 16)} New goal</button></div>
        ${goals.length ? html`<div class="goal-grid">${goals.map(goalCard)}</div>` : M.ui.empty({ emoji: '🎯', title: 'Set a savings goal', text: 'Emergency fund, education, a family trip - watch progress grow.', action: 'goal.add', label: 'Create a goal' })}
        <div class="section-head"><h2>Entries in ${M.monthLabel(key)}</h2><button class="btn btn-ghost btn-sm no-print" data-action="fin.csv">${ic('download', 16)} Export CSV</button></div>
        <div class="toolbar no-print"><label class="search">${ic('search', 18)}<input id="fin-q" type="search" placeholder="Search entries…" value="${st.q}" aria-label="Search entries"></label>
          <div class="chips filter-chips">${['all', 'expense', 'income', 'saving'].map((k) => html`<button class="chip chip-btn ${st.type === k ? 'is-on' : ''}" data-action="fin.type" data-k="${k}">${{ all: 'All', expense: 'Expenses', income: 'Income', saving: 'Savings' }[k]}</button>`)}</div></div>
        <div class="card flush" id="fin-list">${txnRows(filteredTxns(key))}</div>
      </section>`;
    },
    mount(root) {
      const q = root.querySelector('#fin-q');
      if (q) q.addEventListener('input', M.debounce(() => { st.q = q.value; root.querySelector('#fin-list').innerHTML = txnRows(filteredTxns(FinanceView._key)); }, 150));
    }
  };

  /* ---------- forms ---------- */
  function txnForm(opts) {
    const existing = opts.id ? M.store.get('finance.txns', opts.id) : null;
    const type = existing ? existing.type : opts.type;
    const today = M.todayISO();
    const key = FinanceView._key || curMonth();
    const defDate = key === curMonth() ? today : `${key}-01`;
    const who = [{ value: '', label: 'Whole family' }, ...M.store.members().map((p) => ({ value: p.id, label: p.name }))];
    M.ui.form({
      title: `${existing ? 'Edit' : 'Add'} ${TYPES[type].label.toLowerCase()}`, size: 'sm',
      values: existing ? { ...existing } : { date: defDate, category: TYPES[type].cats()[0].id },
      submitLabel: existing ? 'Save changes' : `Add ${TYPES[type].label.toLowerCase()}`,
      fields: [
        { name: 'amount', label: `Amount (${M.settings.get('currency', 'INR')})`, type: 'number', step: '0.01', min: 0.01, max: 1000000000, required: true, autofocus: true },
        { name: 'date', label: 'Date', type: 'date', required: true, half: true },
        { name: 'category', label: 'Category', type: 'select', half: true, options: TYPES[type].cats().map((c) => ({ value: c.id, label: `${c.icon} ${c.id}` })) },
        { name: 'note', label: 'Note (optional)', maxlength: 160, placeholder: 'e.g. Big Bazaar, school fees term 2' },
        { name: 'who', label: type === 'income' ? 'Earned by' : type === 'saving' ? 'Saved for / by' : 'Spent on / by', type: 'select', options: who }
      ],
      onSubmit(val) {
        if (!(val.amount > 0)) throw new Error('Enter an amount greater than zero.');
        const data = { type, date: val.date, amount: Math.round(val.amount * 100) / 100, category: val.category, note: val.note, who: val.who };
        if (existing) M.store.update('finance.txns', existing.id, data); else M.store.add('finance.txns', data);
      }
    });
  }
  function goalForm(id) {
    const g = id ? M.store.get('finance.goals', id) : null;
    M.ui.form({
      title: g ? 'Edit goal' : 'New savings goal', size: 'sm', values: g || { icon: '🎯', saved: 0 },
      fields: [
        { name: 'name', label: 'Goal name', required: true, maxlength: 80, autofocus: true, placeholder: 'e.g. Emergency fund' },
        { name: 'icon', label: 'Icon', type: 'select', half: true, options: M.C.goalIcons },
        { name: 'target', label: 'Target amount', type: 'number', min: 1, step: '0.01', required: true, half: true },
        { name: 'saved', label: 'Saved so far', type: 'number', min: 0, step: '0.01', half: true },
        { name: 'deadline', label: 'Target date (optional)', type: 'date', half: true }
      ],
      onSubmit(val) {
        if (!(val.target > 0)) throw new Error('Enter a target amount.');
        const data = { name: val.name, icon: val.icon, target: val.target, saved: val.saved || 0, deadline: val.deadline };
        if (g) M.store.update('finance.goals', g.id, data); else M.store.add('finance.goals', data);
      }
    });
  }
  function addMoney(id) {
    const g = M.store.get('finance.goals', id);
    M.ui.form({
      title: `Add to "${g.name}"`, size: 'sm', values: { record: true },
      fields: [
        { name: 'amount', label: 'Amount', type: 'number', min: 0.01, step: '0.01', required: true, autofocus: true },
        { name: 'record', label: 'Also record it as a savings entry today', type: 'checkbox' }
      ],
      onSubmit(val) {
        if (!(val.amount > 0)) throw new Error('Enter an amount greater than zero.');
        g.saved = Math.round(((g.saved || 0) + val.amount) * 100) / 100;
        if (val.record) txns().push({ id: M.uid(), type: 'saving', date: M.todayISO(), amount: val.amount, category: 'Other', note: `Goal: ${g.name}`, who: '', createdAt: new Date().toISOString() });
        M.store.commit();
        M.ui.toast('Nice! Added to your goal 🎯', { type: 'ok' });
      }
    });
  }
  function budgetForm() {
    M.ui.form({
      title: 'Monthly spending budget', size: 'sm', values: { budget: M.store.db.finance.budget || '' },
      fields: [{ name: 'budget', label: 'Budget per month (0 to remove)', type: 'number', min: 0, step: '1', required: true, autofocus: true }],
      onSubmit(val) { M.store.db.finance.budget = Math.max(0, val.budget || 0); M.store.commit(); }
    });
  }
  function exportCsv() {
    const rows = [['Date', 'Type', 'Category', 'Amount', 'Note', 'Person']];
    txns().slice().sort(M.by((t) => t.date)).forEach((t) => { const p = t.who && M.store.person(t.who); rows.push([t.date, t.type, t.category, t.amount, t.note || '', p ? p.name : '']); });
    M.saveBlob(new Blob(['\uFEFF' + M.toCSV(rows)], { type: 'text/csv' }), `family-finance-${M.todayISO()}.csv`);
  }

  Object.assign(M.actions, {
    'txn.add': (el) => txnForm({ type: el.dataset.type }),
    'txn.edit': (el) => txnForm({ id: el.dataset.id }),
    'txn.del': async (el) => { if (await M.ui.confirm({ title: 'Delete this entry?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) M.store.remove('finance.txns', el.dataset.id); },
    'goal.add': () => goalForm(),
    'goal.edit': (el) => goalForm(el.dataset.id),
    'goal.add-money': (el) => addMoney(el.dataset.id),
    'goal.del': async (el) => { if (await M.ui.confirm({ title: 'Delete this goal?', message: 'Your savings entries are kept.', confirmLabel: 'Delete', danger: true })) M.store.remove('finance.goals', el.dataset.id); },
    'budget.edit': budgetForm,
    'fin.type': (el) => { st.type = el.dataset.k; M.app.refresh(); },
    'fin.break': (el) => { st.breakdown = el.dataset.k; M.app.refresh(); },
    'fin.table': () => { st.table = !st.table; M.app.refresh(); },
    'fin.csv': exportCsv
  });

  M.finance = { totals, inMonth, curMonth };
  M.views = M.views || {};
  M.views.finance = FinanceView;
})();
