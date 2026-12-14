import React, { useMemo } from 'react';
import { ChevronRight, FileText, Plus, Users } from 'lucide-react';
import {
  DateRangeKey,
  Invoice,
  NavSection,
  StudioProfile,
  Transaction,
} from '../types/finance';
import {
  formatDateShort,
  formatINR,
  getDateRangeBounds,
  getGreeting,
  getTrailingMonthKeys,
  isDateInRange,
} from '../utils/formatters';
import { KpiCard } from '../components/KpiCard';
import { EntityAvatar } from '../components/BrandMark';
import { Polished3DIcon } from '../components/Polished3DIcons';
import {
  MonthlyRevExpPoint,
  RevenueExpenseChart,
} from '../components/charts/RevenueExpenseChart';
import {
  assignCategoryColors,
  ExpenseDonutChart,
} from '../components/charts/ExpenseDonutChart';
import { CashFlowTrendChart } from '../components/charts/CashFlowTrendChart';

interface OverviewViewProps {
  profile: StudioProfile;
  transactions: Transaction[];
  invoices: Invoice[];
  contactCount: number;
  dateRange: DateRangeKey;
  onNavigate: (section: NavSection, selectId?: string) => void;
  onQuickNewInvoice: () => void;
  onQuickNewTransaction: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  profile,
  transactions,
  invoices,
  contactCount,
  dateRange,
  onNavigate,
  onQuickNewInvoice,
  onQuickNewTransaction,
}) => {
  const { label: rangeLabel } = getDateRangeBounds(dateRange);

  const metrics = useMemo(() => {
    const rangedTx = transactions.filter((t) => isDateInRange(t.date, dateRange));
    const totalRevenue = rangedTx
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = rangedTx
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const netProfit = totalRevenue - totalExpenses;

    const openInvoices = invoices
      .filter((i) => i.status === 'due' || i.status === 'overdue')
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
    const outstandingIncome = openInvoices.reduce((sum, i) => sum + i.total, 0);

    const allIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const allExpense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const cashBalance = profile.openingBalance + allIncome - allExpense;

    // Dynamic 9-month trailing window + any extra transaction months
    const monthMap = new Map<string, { revenue: number; expense: number }>();
    for (const m of getTrailingMonthKeys(9)) {
      monthMap.set(m, { revenue: 0, expense: 0 });
    }
    for (const tx of transactions) {
      const mKey = tx.date.slice(0, 7);
      if (!mKey) continue;
      const cur = monthMap.get(mKey) || { revenue: 0, expense: 0 };
      if (tx.type === 'income') cur.revenue += tx.amount;
      if (tx.type === 'expense') cur.expense += tx.amount;
      monthMap.set(mKey, cur);
    }

    const monthlySeries: MonthlyRevExpPoint[] = Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-9)
      .map(([monthKey, val]) => ({
        monthKey,
        revenue: val.revenue,
        expense: val.expense,
      }));

    // Expense breakdown by category for the active date range
    const catTotals = new Map<string, number>();
    for (const tx of rangedTx) {
      if (tx.type !== 'expense') continue;
      catTotals.set(tx.category, (catTotals.get(tx.category) || 0) + tx.amount);
    }
    const sortedCats = Array.from(catTotals.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const trendPoints = monthlySeries.slice(-6).map((p) => ({
      monthKey: p.monthKey,
      net: p.revenue - p.expense,
    }));

    const recentTransactions = [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5);

    return {
      totalRevenue,
      totalExpenses,
      netProfit,
      outstandingIncome,
      openInvoices: openInvoices.slice(0, 5),
      openInvoiceCount: openInvoices.length,
      cashBalance,
      monthlySeries,
      expenseSlices: assignCategoryColors(sortedCats),
      trendPoints,
      recentTransactions,
    };
  }, [transactions, invoices, dateRange, profile.openingBalance]);

  const isBlankWorkspace = invoices.length === 0 && transactions.length === 0;

  return (
    <div className="space-y-5">
      {/* Greeting & Quick Studio Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {getGreeting()}, {profile.ownerName.split(' ')[0]}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {profile.studioName} · {rangeLabel}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onQuickNewTransaction}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Money In/Out
          </button>
          <button
            type="button"
            onClick={onQuickNewInvoice}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            New Invoice
          </button>
        </div>
      </div>

      {/* First-Run Empty Guidance Strip */}
      {isBlankWorkspace && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-gray-900">
              Your studio ledger is ready
            </h2>
            <p className="text-xs text-gray-500">
              {contactCount === 0
                ? 'Start by adding a client contact, then create your first invoice or log a payment.'
                : 'You have contacts set up. Create your first invoice or record studio income and expenses.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('contacts')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 whitespace-nowrap cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              {contactCount === 0 ? 'Add First Client' : 'Manage Contacts'}
            </button>
            <button
              type="button"
              onClick={onQuickNewInvoice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              Create Invoice
            </button>
          </div>
        </div>
      )}

      {/* 5-card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiCard
          title="Total Revenue"
          value={formatINR(metrics.totalRevenue)}
          subtext={`${rangeLabel} inflows`}
          tooltip="Total incoming client payments recorded in the selected date range."
          icon={<Polished3DIcon kind="revenue" size={26} ambient />}
        />
        <KpiCard
          title="Total Expenses"
          value={formatINR(metrics.totalExpenses)}
          subtext={`${rangeLabel} outflows`}
          tooltip="Software tools, subcontractor payouts, rent, and studio operating costs."
          icon={<Polished3DIcon kind="expense" size={26} />}
          invertDelta
        />
        <KpiCard
          title="Net Profit"
          value={formatINR(metrics.netProfit)}
          subtext={
            metrics.totalRevenue > 0
              ? `${Math.round((metrics.netProfit / metrics.totalRevenue) * 100)}% margin`
              : 'No revenue yet'
          }
          tooltip="Total Revenue minus Total Expenses for the selected period."
          icon={<Polished3DIcon kind="profit" size={26} />}
        />
        <KpiCard
          title="Outstanding Income"
          value={formatINR(metrics.outstandingIncome)}
          subtext={`${metrics.openInvoiceCount} open ${
            metrics.openInvoiceCount === 1 ? 'invoice' : 'invoices'
          }`}
          tooltip="Sum of all Due and Overdue client invoices awaiting payment."
          icon={<Polished3DIcon kind="outstanding" size={26} />}
          onClick={() => onNavigate('invoices')}
        />
        <KpiCard
          title="Cash Balance"
          value={formatINR(metrics.cashBalance)}
          subtext="Opening + cumulative net"
          tooltip="Studio bank balance including opening balance and all recorded inflows/outflows."
          icon={<Polished3DIcon kind="vault" size={26} ambient />}
          onClick={() => onNavigate('cashflow')}
        />
      </div>

      {/* Revenue & Expense Grouped Bar Chart */}
      <RevenueExpenseChart data={metrics.monthlySeries} />

      {/* Middle 2-column charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ExpenseDonutChart slices={metrics.expenseSlices} periodLabel={rangeLabel} />
        <CashFlowTrendChart data={metrics.trendPoints} />
      </div>

      {/* Bottom Actionable Activity Strip */}
      {!isBlankWorkspace && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Open Client Invoices */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900">
                Invoices Awaiting Payment
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('invoices')}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                View all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {metrics.openInvoices.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-500">
                All issued invoices are settled.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {metrics.openInvoices.map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => onNavigate('invoices', inv.id)}
                    className="w-full px-5 py-3 flex items-center justify-between gap-3 hover:bg-gray-50 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EntityAvatar name={inv.contactCompany} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-900 truncate">
                          {inv.contactCompany}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">
                          {inv.invoiceNumber} · {formatDateShort(inv.issueDate)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-mono tabular-nums font-semibold text-gray-900">
                        {formatINR(inv.total)}
                      </p>
                      <p
                        className={`text-[11px] font-medium ${
                          inv.status === 'overdue' ? 'text-red-600' : 'text-amber-700'
                        }`}
                      >
                        {inv.status === 'overdue' ? 'Overdue' : 'Due'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent Transactions */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900">Recent Ledger Activity</h2>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                View all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {metrics.recentTransactions.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-500">
                No transactions logged yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {metrics.recentTransactions.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onNavigate('transactions', tx.id)}
                    className="w-full px-5 py-3 flex items-center justify-between gap-3 hover:bg-gray-50 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EntityAvatar name={tx.title} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-900 truncate">
                          {tx.title}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">
                          {tx.category} · {formatDateShort(tx.date)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${
                        tx.type === 'income'
                          ? 'text-emerald-600'
                          : tx.type === 'expense'
                            ? 'text-red-600'
                            : 'text-gray-700'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                      {formatINR(tx.amount)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
