import React, { useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  ImagePlus,
  Landmark,
  Plus,
  Repeat,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { saveMediaFile } from '../../services/mediaService';
import { formatINR, todayISO, uid } from '../../utils/formatters';
import { Card, MediaViewer } from '../../components/ui/Primitives';
import { FinanceModule } from './FinanceModule';
import type { AssetRegisterItem, SubscriptionItem, WishlistItem } from '../../types/lifeos';

type FinTab = 'overview' | 'subscriptions' | 'bills' | 'debts' | 'wishlist' | 'assets';

export const FinanceHub: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const [tab, setTab] = useState<FinTab>('overview');
  const today = todayISO();

  // 18. Subscriptions
  const [subName, setSubName] = useState('');
  const [subAmt, setSubAmt] = useState('');
  const [subCycle, setSubCycle] = useState<SubscriptionItem['cycle']>('Monthly');
  const [subDate, setSubDate] = useState(today);
  const [subCat, setSubCat] = useState('Software');

  // 19. Bills
  const [billTitle, setBillTitle] = useState('');
  const [billAmt, setBillAmt] = useState('');
  const [billDue, setBillDue] = useState(today);
  const [billCat, setBillCat] = useState('Utilities');

  // 20. Debts
  const [debtLender, setDebtLender] = useState('');
  const [debtTotal, setDebtTotal] = useState('');
  const [debtPaid, setDebtPaid] = useState('0');
  const [debtMonthly, setDebtMonthly] = useState('');
  const [debtRate, setDebtRate] = useState('8.5');
  const [repayInputs, setRepayInputs] = useState<Record<string, string>>({});

  // 21. Wishlist
  const [wlName, setWlName] = useState('');
  const [wlPrice, setWlPrice] = useState('');
  const [wlPriority, setWlPriority] = useState<WishlistItem['priority']>('Medium');
  const [wlDate, setWlDate] = useState('2027-09-01');
  const [wlMediaId, setWlMediaId] = useState<string | undefined>();
  const wlFileRef = useRef<HTMLInputElement | null>(null);

  // 22. Asset Register
  const [astName, setAstName] = useState('');
  const [astCat, setAstCat] = useState<AssetRegisterItem['category']>('Electronics');
  const [astValue, setAstValue] = useState('');
  const [astNotes, setAstNotes] = useState('');
  const [valUpdates, setValUpdates] = useState<Record<string, string>>({});

  const monthlySubTotal = useMemo(() => {
    return data.subscriptions
      .filter((s) => s.active)
      .reduce((sum, s) => {
        if (s.cycle === 'Yearly') return sum + s.amount / 12;
        if (s.cycle === 'Quarterly') return sum + s.amount / 3;
        return sum + s.amount;
      }, 0);
  }, [data.subscriptions]);

  const totalAssetsVal = useMemo(
    () => data.assetsRegister.reduce((s, a) => s + a.currentValue, 0),
    [data.assetsRegister]
  );

  const handleWishlistImg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const id = await saveMediaFile(f, f.name, f.type, user?.id);
    setWlMediaId(id);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Emerald Colour Identity Banner */}
      <div className="os-card border-emerald-500/30 bg-gradient-to-r from-emerald-500/20 via-teal-500/10 to-sky-500/10 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-emerald-300">
              FINANCIAL MANAGEMENT · EMERALD SYSTEM
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              INR Wealth, Subscriptions, Bills, Debts, Wishlist &amp; Assets
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: 'overview' as const, label: 'Ledger & Analytics', icon: <Wallet className="h-3.5 w-3.5" /> },
              { id: 'subscriptions' as const, label: '18 Subscriptions', icon: <Repeat className="h-3.5 w-3.5" /> },
              { id: 'bills' as const, label: '19 Bills Calendar', icon: <CalendarCheck className="h-3.5 w-3.5" /> },
              { id: 'debts' as const, label: '20 Debt Planner', icon: <CreditCard className="h-3.5 w-3.5" /> },
              { id: 'wishlist' as const, label: '21 Wishlist', icon: <ShoppingBag className="h-3.5 w-3.5" /> },
              { id: 'assets' as const, label: '22 Asset Register', icon: <Landmark className="h-3.5 w-3.5" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium transition ${
                  tab === item.id
                    ? 'bg-emerald-500 text-slate-950 font-semibold shadow-lg shadow-emerald-500/25'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'overview' && <FinanceModule />}

      {/* 18. SUBSCRIPTION MANAGER */}
      {tab === 'subscriptions' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-3 border-emerald-500/25">
            <h2 className="font-display text-lg font-semibold text-emerald-200">Add Subscription</h2>
            <input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Service name (e.g., iCloud, Gym)" className="os-input w-full px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={subAmt} onChange={(e) => setSubAmt(e.target.value)} placeholder="₹ Amount" className="os-input px-3 py-2 font-mono text-xs" />
              <select value={subCycle} onChange={(e) => setSubCycle(e.target.value as SubscriptionItem['cycle'])} className="os-input px-3 py-2 text-xs">
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={subDate} onChange={(e) => setSubDate(e.target.value)} className="os-input px-3 py-2 text-xs" />
              <input value={subCat} onChange={(e) => setSubCat(e.target.value)} placeholder="Category" className="os-input px-3 py-2 text-xs" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!subName.trim() || !Number(subAmt)) return;
                updateData((p) => ({
                  ...p,
                  subscriptions: [{ id: uid('subsc'), name: subName.trim(), amount: Number(subAmt), cycle: subCycle, nextRenewalDate: subDate, category: subCat, active: true }, ...p.subscriptions],
                }));
                setSubName(''); setSubAmt('');
              }}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
            >
              Add Subscription
            </button>
          </Card>

          <Card className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">Active Subscriptions</h3>
              <span className="rounded-lg bg-emerald-500/15 px-3 py-1 font-mono text-xs text-emerald-300">
                Monthly Burn: {formatINR(Math.round(monthlySubTotal))}
              </span>
            </div>
            <div className="space-y-2.5">
              {data.subscriptions.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-sm">{s.name}</p>
                    <p className="text-slate-400">{s.category} · {s.cycle} · Renews {s.nextRenewalDate}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-emerald-300">{formatINR(s.amount)}</span>
                    <button
                      type="button"
                      onClick={() => updateData((p) => ({ ...p, subscriptions: p.subscriptions.map((x) => x.id === s.id ? { ...x, active: !x.active } : x) }))}
                      className={`rounded-lg px-2.5 py-1 text-[10px] ${s.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-400'}`}
                    >
                      {s.active ? 'Active' : 'Paused'}
                    </button>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, subscriptions: p.subscriptions.filter((x) => x.id !== s.id) }))} className="text-slate-500 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 19. BILLS & PAYMENT CALENDAR */}
      {tab === 'bills' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-3">
            <h2 className="font-display text-lg font-semibold text-emerald-200">Schedule Upcoming Bill</h2>
            <input value={billTitle} onChange={(e) => setBillTitle(e.target.value)} placeholder="Bill title..." className="os-input w-full px-3 py-2 text-xs" />
            <input type="number" value={billAmt} onChange={(e) => setBillAmt(e.target.value)} placeholder="₹ Amount" className="os-input w-full px-3 py-2 font-mono text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={billDue} onChange={(e) => setBillDue(e.target.value)} className="os-input px-3 py-2 text-xs" />
              <input value={billCat} onChange={(e) => setBillCat(e.target.value)} placeholder="Category" className="os-input px-3 py-2 text-xs" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!billTitle.trim() || !Number(billAmt)) return;
                updateData((p) => ({
                  ...p,
                  bills: [{ id: uid('bill'), title: billTitle.trim(), amount: Number(billAmt), dueDate: billDue, category: billCat, paid: false }, ...p.bills],
                }));
                setBillTitle(''); setBillAmt('');
              }}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
            >
              Add Bill
            </button>
          </Card>

          <Card className="lg:col-span-8 space-y-3">
            <h3 className="font-display text-base font-semibold">Bills &amp; Payment History</h3>
            {data.bills
              .slice()
              .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
              .map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs">
                  <div>
                    <p className={`font-bold text-sm ${b.paid ? 'line-through text-slate-500' : ''}`}>{b.title}</p>
                    <p className="font-mono text-[10px] text-slate-400">Due {b.dueDate} · {b.category} {b.paidAt ? `· Paid ${b.paidAt}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-emerald-300">{formatINR(b.amount)}</span>
                    <button
                      type="button"
                      onClick={() => updateData((p) => ({ ...p, bills: p.bills.map((x) => x.id === b.id ? { ...x, paid: !x.paid, paidAt: !x.paid ? today : undefined } : x) }))}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] ${b.paid ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> {b.paid ? 'Paid' : 'Mark Paid'}
                    </button>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, bills: p.bills.filter((x) => x.id !== b.id) }))} className="text-slate-500 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </Card>
        </div>
      )}

      {/* 20. DEBT REPAYMENT PLANNER */}
      {tab === 'debts' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-3">
            <h2 className="font-display text-lg font-semibold text-emerald-200">Add Debt / Loan</h2>
            <input value={debtLender} onChange={(e) => setDebtLender(e.target.value)} placeholder="Lender / Loan title..." className="os-input w-full px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={debtTotal} onChange={(e) => setDebtTotal(e.target.value)} placeholder="Total ₹" className="os-input px-3 py-2 font-mono text-xs" />
              <input type="number" value={debtPaid} onChange={(e) => setDebtPaid(e.target.value)} placeholder="Already Paid ₹" className="os-input px-3 py-2 font-mono text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={debtMonthly} onChange={(e) => setDebtMonthly(e.target.value)} placeholder="Monthly EMI ₹" className="os-input px-3 py-2 font-mono text-xs" />
              <input type="number" step="0.1" value={debtRate} onChange={(e) => setDebtRate(e.target.value)} placeholder="APR %" className="os-input px-3 py-2 font-mono text-xs" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!debtLender.trim() || !Number(debtTotal)) return;
                updateData((p) => ({
                  ...p,
                  debts: [{ id: uid('dbt'), lender: debtLender.trim(), totalAmount: Number(debtTotal), paidAmount: Number(debtPaid) || 0, monthlyPayment: Number(debtMonthly) || 0, interestRate: Number(debtRate) || 0, targetDate: '2028-01-01' }, ...p.debts],
                }));
                setDebtLender(''); setDebtTotal('');
              }}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
            >
              Add Debt Plan
            </button>
          </Card>

          <Card className="lg:col-span-8 space-y-3">
            <h3 className="font-display text-base font-semibold">Debt Repayment Progress</h3>
            {data.debts.map((d) => {
              const remaining = Math.max(0, d.totalAmount - d.paidAmount);
              const pct = d.totalAmount > 0 ? Math.min(100, Math.round((d.paidAmount / d.totalAmount) * 100)) : 0;
              return (
                <div key={d.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs space-y-2.5">
                  <div className="flex justify-between">
                    <div>
                      <p className="font-bold text-sm">{d.lender}</p>
                      <p className="text-slate-400">APR {d.interestRate}% · Monthly EMI {formatINR(d.monthlyPayment)}</p>
                    </div>
                    <div className="text-right font-mono">
                      <p className="text-rose-300 font-bold">Remaining: {formatINR(remaining)}</p>
                      <p className="text-[10px] text-emerald-300">Paid {pct}%</p>
                    </div>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-emerald-400" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      value={repayInputs[d.id] || ''}
                      onChange={(e) => setRepayInputs((r) => ({ ...r, [d.id]: e.target.value }))}
                      placeholder="Log repayment ₹..."
                      className="os-input flex-1 px-3 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const amt = Number(repayInputs[d.id]);
                        if (!amt) return;
                        updateData((p) => ({ ...p, debts: p.debts.map((x) => x.id === d.id ? { ...x, paidAmount: Math.min(x.totalAmount, x.paidAmount + amt) } : x) }));
                        setRepayInputs((r) => ({ ...r, [d.id]: '' }));
                      }}
                      className="rounded-lg bg-emerald-500/20 px-3 py-1.5 font-semibold text-emerald-300"
                    >
                      Record Repayment
                    </button>
                  </div>
                </div>
              );
            })}
          </Card>
        </div>
      )}

      {/* 21. PURCHASE WISHLIST */}
      {tab === 'wishlist' && (
        <div className="space-y-4">
          <Card className="grid grid-cols-1 gap-2 sm:grid-cols-6">
            <input value={wlName} onChange={(e) => setWlName(e.target.value)} placeholder="Product name..." className="os-input sm:col-span-2 px-3 py-2 text-xs" />
            <input type="number" value={wlPrice} onChange={(e) => setWlPrice(e.target.value)} placeholder="Price ₹" className="os-input px-3 py-2 font-mono text-xs" />
            <select value={wlPriority} onChange={(e) => setWlPriority(e.target.value as WishlistItem['priority'])} className="os-input px-3 py-2 text-xs">
              <option value="High">High Priority</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <input type="date" value={wlDate} onChange={(e) => setWlDate(e.target.value)} className="os-input px-3 py-2 text-xs" />
            <div className="flex gap-1.5">
              <button type="button" onClick={() => wlFileRef.current?.click()} className="rounded-xl border border-white/10 px-3 py-2 text-xs" title="Product photo">
                <ImagePlus className="h-4 w-4 text-emerald-400" />
              </button>
              <input ref={wlFileRef} type="file" accept="image/*" onChange={handleWishlistImg} className="hidden" />
              <button
                type="button"
                onClick={() => {
                  if (!wlName.trim() || !Number(wlPrice)) return;
                  updateData((p) => ({
                    ...p,
                    wishlist: [{ id: uid('wl'), name: wlName.trim(), price: Number(wlPrice), priority: wlPriority, plannedDate: wlDate, purchased: false, imageMediaId: wlMediaId }, ...p.wishlist],
                  }));
                  setWlName(''); setWlPrice(''); setWlMediaId(undefined);
                }}
                className="flex-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950"
              >
                <Plus className="inline h-3.5 w-3.5" /> Add
              </button>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.wishlist.map((w) => (
              <Card key={w.id} className="space-y-3 border-emerald-500/20 text-xs">
                {w.imageMediaId && <MediaViewer mediaId={w.imageMediaId} kind="image" className="h-36 w-full rounded-xl object-cover" />}
                <div className="flex justify-between">
                  <div>
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">{w.priority}</span>
                    <h3 className={`mt-1 font-display text-base font-bold ${w.purchased ? 'line-through text-slate-500' : ''}`}>{w.name}</h3>
                    <p className="font-mono text-sm font-semibold text-emerald-300">{formatINR(w.price)}</p>
                    <p className="text-[11px] text-slate-400">Planned: {w.plannedDate}</p>
                  </div>
                  <button type="button" onClick={() => updateData((p) => ({ ...p, wishlist: p.wishlist.filter((x) => x.id !== w.id) }))} className="text-slate-500 hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => updateData((p) => ({ ...p, wishlist: p.wishlist.map((x) => x.id === w.id ? { ...x, purchased: !x.purchased } : x) }))}
                  className={`w-full rounded-xl py-2 font-semibold ${w.purchased ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-200'}`}
                >
                  {w.purchased ? 'Purchased ✓' : 'Mark Purchased'}
                </button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 22. ASSET REGISTER */}
      {tab === 'assets' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-3">
            <h2 className="font-display text-lg font-semibold text-emerald-200">Register Personal Asset</h2>
            <input value={astName} onChange={(e) => setAstName(e.target.value)} placeholder="Asset name..." className="os-input w-full px-3 py-2 text-xs" />
            <select value={astCat} onChange={(e) => setAstCat(e.target.value as AssetRegisterItem['category'])} className="os-input w-full px-3 py-2 text-xs">
              <option value="Vehicles">Vehicles</option>
              <option value="Electronics">Electronics</option>
              <option value="Property">Property</option>
              <option value="Equipment">Equipment</option>
              <option value="Valuables">Valuables</option>
            </select>
            <input type="number" value={astValue} onChange={(e) => setAstValue(e.target.value)} placeholder="Current Value ₹" className="os-input w-full px-3 py-2 font-mono text-xs" />
            <textarea rows={2} value={astNotes} onChange={(e) => setAstNotes(e.target.value)} placeholder="Serial, model, or notes..." className="os-input w-full p-2.5 text-xs" />
            <button
              type="button"
              onClick={() => {
                const v = Number(astValue);
                if (!astName.trim() || !v) return;
                updateData((p) => ({
                  ...p,
                  assetsRegister: [{ id: uid('ast'), name: astName.trim(), category: astCat, currentValue: v, purchaseDate: today, notes: astNotes, history: [{ date: today, value: v }] }, ...p.assetsRegister],
                }));
                setAstName(''); setAstValue(''); setAstNotes('');
              }}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
            >
              Add to Asset Register
            </button>
          </Card>

          <Card className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-semibold">
                <Briefcase className="h-4 w-4 text-emerald-400" /> Registered Assets
              </h3>
              <span className="rounded-lg bg-emerald-500/15 px-3 py-1 font-mono text-xs text-emerald-300">
                Total Valuation: {formatINR(totalAssetsVal)}
              </span>
            </div>
            <div className="space-y-3">
              {data.assetsRegister.map((a) => (
                <div key={a.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs space-y-2">
                  <div className="flex justify-between">
                    <div>
                      <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">{a.category}</span>
                      <h4 className="mt-1 font-bold text-sm">{a.name}</h4>
                      <p className="text-slate-400">{a.notes}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-base font-bold text-emerald-300">{formatINR(a.currentValue)}</p>
                      <button type="button" onClick={() => updateData((p) => ({ ...p, assetsRegister: p.assetsRegister.filter((x) => x.id !== a.id) }))} className="text-rose-400 text-[10px] hover:underline">
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] text-slate-400">
                    {a.history.map((h, i) => (
                      <span key={i} className="rounded bg-white/5 px-2 py-0.5 font-mono">{h.date}: {formatINR(h.value, true)}</span>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <input
                      type="number"
                      value={valUpdates[a.id] || ''}
                      onChange={(e) => setValUpdates((v) => ({ ...v, [a.id]: e.target.value }))}
                      placeholder="Update valuation ₹..."
                      className="os-input flex-1 px-3 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextVal = Number(valUpdates[a.id]);
                        if (!nextVal) return;
                        updateData((p) => ({
                          ...p,
                          assetsRegister: p.assetsRegister.map((x) => x.id === a.id ? { ...x, currentValue: nextVal, history: [...x.history, { date: today, value: nextVal }] } : x),
                        }));
                        setValUpdates((v) => ({ ...v, [a.id]: '' }));
                      }}
                      className="rounded-lg bg-emerald-500/20 px-3 py-1.5 font-semibold text-emerald-300"
                    >
                      Log Valuation
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
