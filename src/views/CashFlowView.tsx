import React, { useMemo, useState } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import {
  Bill,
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
  getNextMonthLabels,
  getTrailingMonthKeys,
  isDateInRange,
} from '../utils/formatters';
import { KpiCard } from '../components/KpiCard';
import {
  CashFlowComboChart,
  CashFlowComboPoint,
} from '../components/charts/CashFlowComboChart';
import {
  CashFlowForecastChart,
  ForecastPoint,
} from '../components/charts/CashFlowForecastChart';
import { EntityAvatar } from '../components/BrandMark';
import { Polished3DIcon } from '../components/Polished3DIcons';

interface CashFlowViewProps {
  profile: StudioProfile;
  transactions: Transaction[];
  invoices: Invoice[];
  bills: Bill[];
  dateRange: DateRangeKey;
  onNavigate: (section: NavSection, selectId?: string) => void;
}

export const CashFlowView: React.FC<CashFlowViewProps> = ({
  profile,
  transactions,
  invoices,
  bills,
  dateRange,
  onNavigate,
}) => {
  const [flowFilter, setFlowFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [searchText, setSearchText] = useState('');

  const { start: rangeStart, label: rangeLabel } = getDateRangeBounds(dateRange);

  const computed = useMemo(() => {
    const sortedAsc = [...transactions].sort((a, b) => a.date.localeCompare(b.date));

    // Compute opening balance at start of selected date range
    let priorNet = 0;
    for (const tx of sortedAsc) {
      if (tx.date < rangeStart && dateRange !== 'all_time') {
        if (tx.type === 'income') priorNet += tx.amount;
        if (tx.type === 'expense') priorNet -= tx.amount;
      }
    }
    const openingBalance = profile.openingBalance + priorNet;

    const rangedAsc = sortedAsc.filter((tx) => isDateInRange(tx.date, dateRange));
    const totalInflow = rangedAsc
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const totalOutflow = rangedAsc
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const endingBalance = openingBalance + totalInflow - totalOutflow;

    // Running balance rows (newest first for display)
    let running = openingBalance;
    const rowsWithBalance = rangedAsc
      .filter((t) => t.type !== 'transfer')
      .map((tx) => {
        if (tx.type === 'income') running += tx.amount;
        if (tx.type === 'expense') running -= tx.amount;
        return { ...tx, runningBalance: running };
      })
      .reverse();

    // Dynamic trailing 9-month combo points + any extra transaction months
    const monthBuckets = new Map<string, { inflow: number; outflow: number }>();
    const trailingKeys = getTrailingMonthKeys(9);
    for (const m of trailingKeys) monthBuckets.set(m, { inflow: 0, outflow: 0 });
    for (const tx of sortedAsc) {
      const mKey = tx.date.slice(0, 7);
      if (!mKey) continue;
      const cur = monthBuckets.get(mKey) || { inflow: 0, outflow: 0 };
      if (tx.type === 'income') cur.inflow += tx.amount;
      if (tx.type === 'expense') cur.outflow += tx.amount;
      monthBuckets.set(mKey, cur);
    }

    let balCursor = profile.openingBalance;
    const comboSeries: CashFlowComboPoint[] = Array.from(monthBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, val]) => {
        balCursor += val.inflow - val.outflow;
        return {
          monthKey,
          inflow: val.inflow,
          outflow: val.outflow,
          endingBalance: balCursor,
        };
      })
      .slice(-9);

    // 6-month forecast: last 3 actual months + next 3 projected months
    const recent3 = comboSeries.slice(-3);
    const activeRecent = recent3.filter((p) => p.inflow > 0 || p.outflow > 0);
    const avgMonthlyInflow =
      activeRecent.length > 0
        ? activeRecent.reduce((s, p) => s + p.inflow, 0) / activeRecent.length
        : 0;
    const avgMonthlyOutflow =
      activeRecent.length > 0
        ? activeRecent.reduce((s, p) => s + p.outflow, 0) / activeRecent.length
        : 0;
    const pendingInflow = invoices
      .filter((i) => i.status === 'due' || i.status === 'overdue')
      .reduce((s, i) => s + i.total, 0);
    const pendingBills = bills
      .filter((b) => b.status === 'scheduled' || b.status === 'approval' || b.status === 'overdue')
      .reduce((s, b) => s + b.amount, 0);

    const lastMonthKey =
      recent3[recent3.length - 1]?.monthKey || trailingKeys[trailingKeys.length - 1];
    const [nextM1, nextM2, nextM3] = getNextMonthLabels(lastMonthKey, 3);

    const forecastData: ForecastPoint[] = [
      ...recent3.map((p) => ({
        label: new Date(
          Number(p.monthKey.slice(0, 4)),
          Number(p.monthKey.slice(5, 7)) - 1,
          1
        ).toLocaleDateString('en-US', { month: 'short' }),
        amount: p.inflow,
        isProjected: false,
      })),
      {
        label: nextM1,
        amount: Math.max(0, Math.round(avgMonthlyInflow * 0.7 + pendingInflow - pendingBills * 0.5)),
        isProjected: true,
      },
      {
        label: nextM2,
        amount: Math.max(0, Math.round(avgMonthlyInflow - avgMonthlyOutflow * 0.4)),
        isProjected: true,
      },
      {
        label: nextM3,
        amount: Math.max(0, Math.round(avgMonthlyInflow * 1.15 - avgMonthlyOutflow * 0.3)),
        isProjected: true,
      },
    ];

    // Top Inflow & Outflow Sources
    const inSources = new Map<string, number>();
    const outSources = new Map<string, number>();
    for (const tx of rangedAsc) {
      if (tx.type === 'income') {
        inSources.set(tx.category, (inSources.get(tx.category) || 0) + tx.amount);
      } else if (tx.type === 'expense') {
        outSources.set(tx.category, (outSources.get(tx.category) || 0) + tx.amount);
      }
    }

    const topInflows = Array.from(inSources.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        percent: totalInflow > 0 ? Math.round((amount / totalInflow) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);

    const topOutflows = Array.from(outSources.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        percent: totalOutflow > 0 ? Math.round((amount / totalOutflow) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);

    return {
      openingBalance,
      totalInflow,
      totalOutflow,
      endingBalance,
      rowsWithBalance,
      comboSeries,
      forecastData,
      topInflows,
      topOutflows,
    };
  }, [transactions, invoices, bills, dateRange, rangeStart, profile.openingBalance]);

  const visibleRows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return computed.rowsWithBalance.filter((r) => {
      if (flowFilter !== 'all' && r.type !== flowFilter) return false;
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !r.category.toLowerCase().includes(q) &&
        !r.subtitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [computed.rowsWithBalance, flowFilter, searchText]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Cash Flow</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Clear view of studio money in, money out, and projected runway · {rangeLabel}
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          title="Opening Balance"
          value={formatINR(computed.openingBalance)}
          subtext={`Start of ${rangeLabel}`}
          icon={<Polished3DIcon kind="vault" size={26} />}
        />
        <KpiCard
          title="Total Inflow"
          value={formatINR(computed.totalInflow)}
          subtext="Client payments & retainers"
          icon={<Polished3DIcon kind="revenue" size={26} ambient />}
        />
        <KpiCard
          title="Total Outflow"
          value={formatINR(computed.totalOutflow)}
          subtext="Tools, rent & subcontractors"
          icon={<Polished3DIcon kind="expense" size={26} />}
          invertDelta
        />
        <KpiCard
          title="Ending Balance"
          value={formatINR(computed.endingBalance)}
          subtext="Available studio cash"
          icon={<Polished3DIcon kind="cashflow" size={26} />}
        />
      </div>

      {/* Combo Chart + 6-month Forecast */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <CashFlowComboChart data={computed.comboSeries} />
        </div>
        <div>
          <CashFlowForecastChart data={computed.forecastData} />
        </div>
      </div>

      {/* Cash Flow Breakdown Table + Top Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Breakdown Table */}
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900">Cash Flow Breakdown</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center p-0.5 bg-gray-100 rounded-lg">
                {(['all', 'income', 'expense'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFlowFilter(tab)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      flowFilter === tab
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {tab === 'all' ? 'All' : tab === 'income' ? 'Inflow' : 'Outflow'}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search..."
                  className="pl-8 pr-7 py-1.5 text-xs bg-white border border-gray-200 rounded-lg w-40 focus:outline-none focus:border-gray-400"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={() => setSearchText('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/60 text-xs font-medium text-gray-500">
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Party</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-4 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[13px]">
                {visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sm text-gray-500">
                      No cash flow entries match the active filter.
                    </td>
                  </tr>
                ) : (
                  visibleRows.slice(0, 10).map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => onNavigate('transactions', row.id)}
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap font-mono text-xs">
                        {formatDateShort(row.date)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <EntityAvatar name={row.title} size="sm" />
                          <span className="font-medium text-gray-900 truncate max-w-[160px]">
                            {row.title}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                        {row.category}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          row.type === 'income' ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {row.type === 'income' ? '+' : '-'}
                        {formatINR(row.amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-gray-700 whitespace-nowrap">
                        {formatINR(row.runningBalance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {visibleRows.length > 10 && (
            <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between text-xs text-gray-500">
              <span>Showing latest 10 of {visibleRows.length} entries</span>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="font-medium text-gray-700 hover:text-gray-900 cursor-pointer"
              >
                View full ledger →
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Top Inflow & Top Outflow Sources */}
        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h3 className="text-sm font-semibold text-gray-900">Top Inflow Sources</h3>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                View all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {computed.topInflows.length === 0 ? (
              <p className="text-xs text-gray-400 py-4">No inflows in this period.</p>
            ) : (
              <div className="space-y-3">
                <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden flex gap-0.5">
                  {computed.topInflows.map((src, i) => (
                    <div
                      key={src.name}
                      style={{
                        width: `${Math.max(4, src.percent)}%`,
                        backgroundColor: ['#34D399', '#6EE7B7', '#A7F3D0', '#D1FAE5'][i % 4],
                      }}
                    />
                  ))}
                </div>
                <div className="space-y-2">
                  {computed.topInflows.map((src, i) => (
                    <div
                      key={src.name}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-2 text-gray-700 truncate">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: ['#34D399', '#6EE7B7', '#A7F3D0', '#D1FAE5'][i % 4],
                          }}
                        />
                        <span className="truncate">{src.name}</span>
                      </span>
                      <span className="font-mono tabular-nums text-gray-900 font-medium shrink-0">
                        <span className="text-gray-400 mr-2">{src.percent}%</span>
                        {formatINR(src.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h3 className="text-sm font-semibold text-gray-900">Top Outflow Sources</h3>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                View all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {computed.topOutflows.length === 0 ? (
              <p className="text-xs text-gray-400 py-4">No outflows in this period.</p>
            ) : (
              <div className="space-y-3">
                <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden flex gap-0.5">
                  {computed.topOutflows.map((src, i) => (
                    <div
                      key={src.name}
                      style={{
                        width: `${Math.max(4, src.percent)}%`,
                        backgroundColor: ['#F87171', '#FCA5A5', '#FECACA', '#FEE2E2'][i % 4],
                      }}
                    />
                  ))}
                </div>
                <div className="space-y-2">
                  {computed.topOutflows.map((src, i) => (
                    <div
                      key={src.name}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-2 text-gray-700 truncate">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: ['#F87171', '#FCA5A5', '#FECACA', '#FEE2E2'][i % 4],
                          }}
                        />
                        <span className="truncate">{src.name}</span>
                      </span>
                      <span className="font-mono tabular-nums text-gray-900 font-medium shrink-0">
                        <span className="text-gray-400 mr-2">{src.percent}%</span>
                        {formatINR(src.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
