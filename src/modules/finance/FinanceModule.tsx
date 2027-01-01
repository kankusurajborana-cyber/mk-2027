import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Edit3,
  FileSpreadsheet,
  Lock,
  Plus,
  Trash2,
  Unlock,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLifeOS } from '../../hooks/useLifeOS';
import { formatINR, todayISO, uid } from '../../utils/formatters';
import { exportFinanceExcel, exportTransactionsCSV } from '../../services/exportService';
import { AnimatedNumber, Card, Modal } from '../../components/ui/Primitives';
import type { PaymentMethod, Transaction, TransactionType } from '../../types/lifeos';

const PIE_COLORS = ['#38BDF8', '#E2B76E', '#34D399', '#818CF8', '#FB7185', '#94A3B8'];

export const FinanceModule: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const [selectedMonth, setSelectedMonth] = useState(todayISO().slice(0, 7));
  const [privacyLocked, setPrivacyLocked] = useState(false);

  // Transaction Modal
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txForm, setTxForm] = useState({
    type: 'expense' as TransactionType,
    title: '',
    amount: '',
    category: 'Food & Dining',
    paymentMethod: 'UPI' as PaymentMethod,
    date: todayISO(),
    notes: '',
  });

  // Budget & Net Worth forms
  const [budgetCategory, setBudgetCategory] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');
  const [nwName, setNwName] = useState('');
  const [nwKind, setNwKind] = useState<'asset' | 'liability'>('asset');
  const [nwAmount, setNwAmount] = useState('');
  const [nwCategory, setNwCategory] = useState('Investments');

  // Filter transactions
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [search, setSearch] = useState('');

  const analytics = useMemo(() => {
    const monthly = data.transactions.filter((t) => t.date.startsWith(selectedMonth));
    const income = monthly.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = monthly.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balance = income - expense;

    const totalAssets = data.netWorthItems
      .filter((i) => i.kind === 'asset')
      .reduce((s, i) => s + i.amount, 0);
    const totalLiabilities = data.netWorthItems
      .filter((i) => i.kind === 'liability')
      .reduce((s, i) => s + i.amount, 0);
    const netWorth = totalAssets - totalLiabilities;

    // Category-wise spending
    const catMap = new Map<string, number>();
    monthly
      .filter((t) => t.type === 'expense')
      .forEach((t) => catMap.set(t.category, (catMap.get(t.category) || 0) + t.amount));
    const categoryPie = Array.from(catMap.entries()).map(([name, value]) => ({ name, value }));

    // Monthly comparison across last 6 months / available months
    const monthBuckets = new Map<string, { month: string; Income: number; Expenses: number; Savings: number }>();
    data.transactions.forEach((t) => {
      const m = t.date.slice(0, 7);
      const cur = monthBuckets.get(m) || { month: m, Income: 0, Expenses: 0, Savings: 0 };
      if (t.type === 'income') cur.Income += t.amount;
      else cur.Expenses += t.amount;
      cur.Savings = Math.max(0, cur.Income - cur.Expenses);
      monthBuckets.set(m, cur);
    });
    const monthlySeries = Array.from(monthBuckets.values()).sort((a, b) => a.month.localeCompare(b.month));

    // Yearly summary
    const selectedYear = selectedMonth.slice(0, 4);
    const yearlyTx = data.transactions.filter((t) => t.date.startsWith(selectedYear));
    const yearlyIncome = yearlyTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const yearlyExpense = yearlyTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    return {
      monthly,
      income,
      expense,
      balance,
      totalAssets,
      totalLiabilities,
      netWorth,
      categoryPie,
      monthlySeries,
      yearlyIncome,
      yearlyExpense,
      catMap,
    };
  }, [data.transactions, data.netWorthItems, selectedMonth]);

  const filteredTx = useMemo(() => {
    return data.transactions
      .filter((t) => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.category.toLowerCase().includes(search.toLowerCase())) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.transactions, typeFilter, search]);

  const openCreateModal = (defaultType: TransactionType) => {
    setEditingTx(null);
    setTxForm({
      type: defaultType,
      title: '',
      amount: '',
      category: defaultType === 'income' ? 'Salary & Consulting' : 'Food & Dining',
      paymentMethod: 'UPI',
      date: todayISO(),
      notes: '',
    });
    setTxModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setTxForm({
      type: tx.type,
      title: tx.title,
      amount: String(tx.amount),
      category: tx.category,
      paymentMethod: tx.paymentMethod,
      date: tx.date,
      notes: tx.notes || '',
    });
    setTxModalOpen(true);
  };

  const saveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(txForm.amount);
    if (!txForm.title.trim() || !Number.isFinite(amount) || amount <= 0) return;
    const now = new Date().toISOString();

    if (editingTx) {
      updateData((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === editingTx.id
            ? {
                ...t,
                ...txForm,
                amount,
                title: txForm.title.trim(),
                updatedAt: now,
              }
            : t
        ),
      }));
    } else {
      updateData((prev) => ({
        ...prev,
        transactions: [
          {
            id: uid('tx'),
            ...txForm,
            amount,
            title: txForm.title.trim(),
            createdAt: now,
            updatedAt: now,
          },
          ...prev.transactions,
        ],
      }));
    }
    setTxModalOpen(false);
  };

  const deleteTransaction = (id: string) => {
    updateData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  };

  const addBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const limit = Number(budgetLimit);
    if (!budgetCategory.trim() || !limit) return;
    updateData((prev) => ({
      ...prev,
      budgets: [
        ...prev.budgets.filter((b) => b.category.toLowerCase() !== budgetCategory.trim().toLowerCase()),
        { id: uid('bd'), category: budgetCategory.trim(), monthlyLimit: limit },
      ],
    }));
    setBudgetCategory('');
    setBudgetLimit('');
  };

  const addNetWorthItem = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(nwAmount);
    if (!nwName.trim() || !amt) return;
    updateData((prev) => ({
      ...prev,
      netWorthItems: [
        ...prev.netWorthItems,
        {
          id: uid('nw'),
          name: nwName.trim(),
          kind: nwKind,
          amount: amt,
          category: nwCategory,
          updatedAt: new Date().toISOString(),
        },
      ],
    }));
    setNwName('');
    setNwAmount('');
  };

  if (privacyLocked) {
    return (
      <Card className="mx-auto max-w-md py-12 text-center">
        <Lock className="mx-auto h-10 w-10 text-[#E2B76E]" />
        <h2 className="mt-4 font-display text-xl font-bold">Financial Vault Privacy Shield</h2>
        <p className="mt-2 text-xs text-slate-400">
          All INR records are hidden while away from your desk.
        </p>
        <button
          type="button"
          onClick={() => setPrivacyLocked(false)}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-semibold text-slate-950"
        >
          <Unlock className="h-4 w-4" /> Unlock Finance Dashboard
        </button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Personal Finance (INR ₹)</h1>
          <p className="text-xs text-slate-400">
            Private wealth, cash flow, monthly budgets, net worth, and exportable reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="os-input px-3 py-1.5 font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => openCreateModal('income')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
          >
            <Plus className="h-3.5 w-3.5" /> Add Income
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('expense')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Plus className="h-3.5 w-3.5" /> Add Expense
          </button>
          <button
            type="button"
            onClick={() => exportTransactionsCSV(data.transactions)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs hover:bg-white/[0.08]"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => exportFinanceExcel(data)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs hover:bg-white/[0.08]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" /> Excel
          </button>
          <button
            type="button"
            onClick={() => setPrivacyLocked(true)}
            className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-400 hover:text-white"
            title="Hide Financial Figures"
          >
            <Lock className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="flex items-center gap-1.5 text-xs text-emerald-400">
            <ArrowDownLeft className="h-3.5 w-3.5" /> Monthly Income
          </p>
          <p className="mt-2 font-mono text-2xl font-bold">
            <AnimatedNumber value={analytics.income} formatter={(v) => formatINR(v)} />
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Yearly: {formatINR(analytics.yearlyIncome, true)}</p>
        </Card>

        <Card>
          <p className="flex items-center gap-1.5 text-xs text-rose-400">
            <ArrowUpRight className="h-3.5 w-3.5" /> Monthly Expenses
          </p>
          <p className="mt-2 font-mono text-2xl font-bold">
            <AnimatedNumber value={analytics.expense} formatter={(v) => formatINR(v)} />
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Yearly: {formatINR(analytics.yearlyExpense, true)}</p>
        </Card>

        <Card>
          <p className="flex items-center gap-1.5 text-xs text-sky-400">
            <Wallet className="h-3.5 w-3.5" /> Monthly Balance
          </p>
          <p className={`mt-2 font-mono text-2xl font-bold ${analytics.balance >= 0 ? 'text-sky-300' : 'text-rose-400'}`}>
            <AnimatedNumber value={analytics.balance} formatter={(v) => formatINR(v)} />
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Savings rate: {analytics.income > 0 ? Math.round((Math.max(0, analytics.balance) / analytics.income) * 100) : 0}%
          </p>
        </Card>

        <Card>
          <p className="text-xs text-[#E2B76E]">Net Worth Tracker</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#E2B76E]">
            <AnimatedNumber value={analytics.netWorth} formatter={(v) => formatINR(v, true)} />
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Assets {formatINR(analytics.totalAssets, true)} · Debt {formatINR(analytics.totalLiabilities, true)}
          </p>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <h3 className="mb-4 font-display text-base font-semibold">Income vs Expenses &amp; Cash Flow</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.monthlySeries}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  formatter={(v) => formatINR(Number(v))}
                  contentStyle={{ background: '#10141D', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '12px' }}
                />
                <Bar dataKey="Income" fill="#34D399" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Expenses" fill="#FB7185" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <h3 className="mb-4 font-display text-base font-semibold">Category-Wise Spending ({selectedMonth})</h3>
          <div className="h-64 w-full">
            {analytics.categoryPie.length === 0 ? (
              <p className="py-20 text-center text-xs text-slate-400">No expenses logged for {selectedMonth}.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.categoryPie}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={3}
                  >
                    {analytics.categoryPie.map((_entry, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) => formatINR(Number(v))}
                    contentStyle={{ background: '#10141D', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Savings Growth + Budgets + Net Worth */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 space-y-4">
          <h3 className="font-display text-base font-semibold">Savings Growth</h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthlySeries}>
                <defs>
                  <linearGradient id="savGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E2B76E" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#E2B76E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                <Tooltip
                  formatter={(v) => formatINR(Number(v))}
                  contentStyle={{ background: '#10141D', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '11px' }}
                />
                <Area type="monotone" dataKey="Savings" stroke="#E2B76E" strokeWidth={2.5} fill="url(#savGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4 space-y-4">
          <h3 className="font-display text-base font-semibold">Monthly Budgets</h3>
          <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
            {data.budgets.map((b) => {
              const spent = analytics.catMap.get(b.category) || 0;
              const pct = b.monthlyLimit > 0 ? Math.min(100, Math.round((spent / b.monthlyLimit) * 100)) : 0;
              const over = spent > b.monthlyLimit;
              return (
                <div key={b.id} className="text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium">{b.category}</span>
                    <span className={`font-mono ${over ? 'text-rose-400' : 'text-slate-400'}`}>
                      {formatINR(spent, true)} / {formatINR(b.monthlyLimit, true)}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${over ? 'bg-rose-400' : 'bg-sky-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <form onSubmit={addBudget} className="flex gap-2 border-t border-white/10 pt-3">
            <input
              value={budgetCategory}
              onChange={(e) => setBudgetCategory(e.target.value)}
              placeholder="Category"
              className="os-input flex-1 px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(e.target.value)}
              placeholder="Limit ₹"
              className="os-input w-24 px-2.5 py-1.5 text-xs font-mono"
            />
            <button type="submit" className="rounded-xl bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20">
              Set
            </button>
          </form>
        </Card>

        <Card className="lg:col-span-4 space-y-4">
          <h3 className="font-display text-base font-semibold">Assets &amp; Liabilities</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {data.netWorthItems.map((n) => (
              <div key={n.id} className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium">{n.name}</p>
                  <p className="text-[10px] text-slate-400">{n.kind.toUpperCase()} · {n.category}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`font-mono font-semibold ${n.kind === 'asset' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatINR(n.amount, true)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        netWorthItems: prev.netWorthItems.filter((item) => item.id !== n.id),
                      }))
                    }
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={addNetWorthItem} className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
            <input
              value={nwName}
              onChange={(e) => setNwName(e.target.value)}
              placeholder="Asset / Debt"
              className="os-input col-span-2 px-2.5 py-1.5 text-xs"
            />
            <select
              value={nwKind}
              onChange={(e) => setNwKind(e.target.value as 'asset' | 'liability')}
              className="os-input px-2 py-1.5 text-xs"
            >
              <option value="asset">Asset</option>
              <option value="liability">Debt</option>
            </select>
            <input
              value={nwCategory}
              onChange={(e) => setNwCategory(e.target.value)}
              placeholder="Type"
              className="os-input px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              value={nwAmount}
              onChange={(e) => setNwAmount(e.target.value)}
              placeholder="₹ Amount"
              className="os-input px-2.5 py-1.5 text-xs font-mono"
            />
            <button type="submit" className="rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950">
              Add
            </button>
          </form>
        </Card>
      </div>

      {/* Transaction Ledger */}
      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-base font-semibold">Transaction Ledger ({filteredTx.length})</h3>
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter transactions..."
              className="os-input px-3 py-1.5 text-xs"
            />
            {(['all', 'income', 'expense'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-xl px-3 py-1.5 text-xs capitalize ${
                  typeFilter === t ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-white/5 text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Title</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Method</th>
                <th className="py-2.5 pr-4 text-right">Amount</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredTx.map((tx) => (
                <tr key={tx.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-4 font-mono text-slate-400">{tx.date}</td>
                  <td className="py-3 pr-4 font-medium">{tx.title}</td>
                  <td className="py-3 pr-4">
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
                      {tx.category}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-slate-400">{tx.paymentMethod}</td>
                  <td
                    className={`py-3 pr-4 text-right font-mono font-semibold ${
                      tx.type === 'income' ? 'text-emerald-400' : 'text-rose-300'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatINR(tx.amount)}
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(tx)}
                        className="text-slate-400 hover:text-sky-400"
                        aria-label="Edit transaction"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        className="text-slate-400 hover:text-rose-400"
                        aria-label="Delete transaction"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add / Edit Transaction Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title={editingTx ? 'Edit Transaction' : 'Log Financial Transaction'}
      >
        <form onSubmit={saveTransaction} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['income', 'expense'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTxForm((f) => ({ ...f, type: t }))}
                className={`rounded-xl py-2 text-xs font-semibold capitalize ${
                  txForm.type === t
                    ? t === 'income'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-rose-500 text-white'
                    : 'bg-white/5 text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <input
            required
            value={txForm.title}
            onChange={(e) => setTxForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Transaction description"
            className="os-input w-full px-3.5 py-2.5 text-sm"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="number"
              min="1"
              value={txForm.amount}
              onChange={(e) => setTxForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="Amount in ₹ INR"
              className="os-input px-3.5 py-2.5 text-sm font-mono"
            />
            <input
              type="date"
              value={txForm.date}
              onChange={(e) => setTxForm((f) => ({ ...f, date: e.target.value }))}
              className="os-input px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              value={txForm.category}
              onChange={(e) => setTxForm((f) => ({ ...f, category: e.target.value }))}
              placeholder="Category"
              className="os-input px-3 py-2 text-xs"
            />
            <select
              value={txForm.paymentMethod}
              onChange={(e) => setTxForm((f) => ({ ...f, paymentMethod: e.target.value as PaymentMethod }))}
              className="os-input px-3 py-2 text-xs"
            >
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Debit Card">Debit Card</option>
              <option value="Cash">Cash</option>
              <option value="Investment">Investment</option>
            </select>
          </div>

          <textarea
            rows={2}
            value={txForm.notes}
            onChange={(e) => setTxForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Optional notes..."
            className="os-input w-full px-3.5 py-2 text-xs"
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTxModalOpen(false)} className="px-4 py-2 text-xs text-slate-400">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950">
              {editingTx ? 'Save Changes' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
