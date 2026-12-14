import React, { useMemo } from 'react';
import { Plus, FileText } from 'lucide-react';
import {
  DateRangeKey,
  Invoice,
  NavSection,
  StudioProfile,
  Transaction,
} from '../types/finance';
import {
  formatINR,
  getDateRangeBounds,
  getGreeting,
  isDateInRange,
} from '../utils/formatters';
import { KpiCard } from '../components/KpiCard';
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
  dateRange: DateRangeKey;
  onNavigate: (section: NavSection) => void;
  onQuickNewInvoice: () => void;
  onQuickNewTransaction: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  profile,
  transactions,
  invoices,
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

    const openInvoices = invoices.filter(
      (i) => i.status === 'due' || i.status === 'overdue'
    );
    const outstandingIncome = openInvoices.reduce((sum, i) => sum + i.total, 0);

    const allIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const allExpense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const cashBalance = profile.openingBalance + allIncome - allExpense;

    // Build monthly buckets across all active months in transactions (or Apr–Dec 2026 baseline)
    const monthMap = new Map<string, { revenue: number; expense: number }>();
    const baselineMonths = [
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ];
    for (const m of baselineMonths) {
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

    return {
      totalRevenue,
      totalExpenses,
      netProfit,
      outstandingIncome,
      openInvoiceCount: openInvoices.length,
      cashBalance,
      monthlySeries,
      expenseSlices: assignCategoryColors(sortedCats),
      trendPoints,
    };
  }, [transactions, invoices, dateRange, profile.openingBalance]);

  return (
    <div className="space-y-5">
      {/* Greeting & Quick Studio Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {getGreeting()}, {profile.ownerName.split(' ')[0]}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Here&apos;s what&apos;s happening with {profile.studioName} · {rangeLabel}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onQuickNewTransaction}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Money In/Out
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
        <div
          onClick={() => onNavigate('invoices')}
          className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
        >
          <KpiCard
            title="Outstanding Income"
            value={formatINR(metrics.outstandingIncome)}
            subtext={`${metrics.openInvoiceCount} open ${
              metrics.openInvoiceCount === 1 ? 'invoice' : 'invoices'
            }`}
            tooltip="Sum of all Due and Overdue client invoices awaiting payment."
            icon={<Polished3DIcon kind="outstanding" size={26} />}
          />
        </div>
        <div
          onClick={() => onNavigate('cashflow')}
          className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
        >
          <KpiCard
            title="Cash Balance"
            value={formatINR(metrics.cashBalance)}
            subtext="Opening + cumulative net"
            tooltip="Studio bank balance including opening balance and all recorded inflows/outflows."
            icon={<Polished3DIcon kind="vault" size={26} ambient />}
          />
        </div>
      </div>

      {/* Revenue & Expense Grouped Bar Chart */}
      <RevenueExpenseChart data={metrics.monthlySeries} />

      {/* Bottom 2-column charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ExpenseDonutChart slices={metrics.expenseSlices} periodLabel={rangeLabel} />
        <CashFlowTrendChart data={metrics.trendPoints} />
      </div>
    </div>
  );
};
