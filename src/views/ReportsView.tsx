import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import {
  Bill,
  DateRangeKey,
  Invoice,
  Transaction,
} from '../types/finance';
import {
  downloadCSV,
  formatINR,
  formatMonthShort,
  getDateRangeBounds,
  isDateInRange,
} from '../utils/formatters';
import { KpiCard } from '../components/KpiCard';
import { Polished3DIcon } from '../components/Polished3DIcons';

interface ReportsViewProps {
  transactions: Transaction[];
  invoices: Invoice[];
  bills: Bill[];
  dateRange: DateRangeKey;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  transactions,
  invoices,
  bills,
  dateRange,
}) => {
  const { label: rangeLabel } = getDateRangeBounds(dateRange);

  const report = useMemo(() => {
    const rangedTx = transactions.filter((t) => isDateInRange(t.date, dateRange));
    const revenue = rangedTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = rangedTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const netProfit = revenue - expenses;
    const margin = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;

    const rangedInvoices = invoices.filter(
      (i) => i.status !== 'draft' && isDateInRange(i.issueDate, dateRange)
    );
    const openReceivables = invoices
      .filter((i) => i.status === 'due' || i.status === 'overdue')
      .reduce((s, i) => s + i.total, 0);
    const openInvoiceCount = invoices.filter(
      (i) => i.status === 'due' || i.status === 'overdue'
    ).length;

    const unpaidBillsTotal = bills
      .filter((b) => b.status !== 'paid' && b.status !== 'draft')
      .reduce((s, b) => s + b.amount, 0);

    // Client Revenue Leaderboard
    const clientTotals = new Map<
      string,
      { company: string; billed: number; paid: number; count: number }
    >();
    for (const inv of rangedInvoices) {
      const cur = clientTotals.get(inv.contactCompany) || {
        company: inv.contactCompany,
        billed: 0,
        paid: 0,
        count: 0,
      };
      cur.billed += inv.total;
      if (inv.status === 'paid') cur.paid += inv.total;
      cur.count += 1;
      clientTotals.set(inv.contactCompany, cur);
    }
    const clientLeaderboard = Array.from(clientTotals.values()).sort(
      (a, b) => b.billed - a.billed
    );

    // Monthly P&L
    const monthlyMap = new Map<string, { income: number; expense: number }>();
    for (const tx of rangedTx) {
      const mKey = tx.date.slice(0, 7);
      const cur = monthlyMap.get(mKey) || { income: 0, expense: 0 };
      if (tx.type === 'income') cur.income += tx.amount;
      if (tx.type === 'expense') cur.expense += tx.amount;
      monthlyMap.set(mKey, cur);
    }
    const monthlyPnL = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([monthKey, val]) => ({
        monthKey,
        income: val.income,
        expense: val.expense,
        net: val.income - val.expense,
      }));

    return {
      revenue,
      expenses,
      netProfit,
      margin,
      openReceivables,
      openInvoiceCount,
      unpaidBillsTotal,
      clientLeaderboard,
      monthlyPnL,
    };
  }, [transactions, invoices, bills, dateRange]);

  const handleExportReport = () => {
    downloadCSV(
      'finance-flow-pnl-report.csv',
      ['Month', 'Gross Inflow (INR)', 'Operating Expenses (INR)', 'Net Profit (INR)'],
      report.monthlyPnL.map((m) => [m.monthKey, m.income, m.expense, m.net])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Reports</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Studio Profit & Loss, cash margin, and client revenue analytics · {rangeLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportReport}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export P&L CSV
        </button>
      </div>

      {/* P&L KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          title="Gross Revenue"
          value={formatINR(report.revenue)}
          subtext={`${rangeLabel} receipts`}
          icon={<Polished3DIcon kind="revenue" size={26} />}
        />
        <KpiCard
          title="Total Expenses"
          value={formatINR(report.expenses)}
          subtext={`${formatINR(report.unpaidBillsTotal)} upcoming bills`}
          icon={<Polished3DIcon kind="expense" size={26} />}
          invertDelta
        />
        <KpiCard
          title="Net Profit"
          value={formatINR(report.netProfit)}
          subtext={`${report.margin}% net studio margin`}
          icon={<Polished3DIcon kind="profit" size={26} />}
        />
        <KpiCard
          title="Outstanding Receivables"
          value={formatINR(report.openReceivables)}
          subtext={`${report.openInvoiceCount} open client invoices`}
          icon={<Polished3DIcon kind="outstanding" size={26} />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Monthly Profit & Loss Table */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200">
            <h2 className="text-base font-semibold text-gray-900">Monthly Profit & Loss</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/60 text-xs font-medium text-gray-500">
                  <th className="py-2.5 px-4">Month</th>
                  <th className="py-2.5 px-4 text-right">Revenue</th>
                  <th className="py-2.5 px-4 text-right">Expenses</th>
                  <th className="py-2.5 px-4 text-right">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[13px]">
                {report.monthlyPnL.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-sm text-gray-500">
                      No monthly activity in this range.
                    </td>
                  </tr>
                ) : (
                  report.monthlyPnL.map((row) => (
                    <tr key={row.monthKey} className="hover:bg-gray-50/60">
                      <td className="py-3 px-4 font-medium text-gray-900">
                        {formatMonthShort(row.monthKey)} {row.monthKey.slice(0, 4)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                        {formatINR(row.income)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-gray-700">
                        {formatINR(row.expense)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                          row.net >= 0 ? 'text-gray-900' : 'text-red-600'
                        }`}
                      >
                        {formatINR(row.net, { signed: true })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Client Revenue Breakdown */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200">
            <h2 className="text-base font-semibold text-gray-900">Client Revenue Summary</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/60 text-xs font-medium text-gray-500">
                  <th className="py-2.5 px-4">Client</th>
                  <th className="py-2.5 px-4 text-right">Invoices</th>
                  <th className="py-2.5 px-4 text-right">Billed</th>
                  <th className="py-2.5 px-4 text-right">Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[13px]">
                {report.clientLeaderboard.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-sm text-gray-500">
                      No client invoices in this date range.
                    </td>
                  </tr>
                ) : (
                  report.clientLeaderboard.map((c) => (
                    <tr key={c.company} className="hover:bg-gray-50/60">
                      <td className="py-3 px-4 font-medium text-gray-900">{c.company}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-gray-600">
                        {c.count}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-gray-900">
                        {formatINR(c.billed)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-emerald-700">
                        {formatINR(c.paid)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
