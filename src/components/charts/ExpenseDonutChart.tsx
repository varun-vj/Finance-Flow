import React, { useState } from 'react';
import { formatINR } from '../../utils/formatters';

export interface ExpenseSlice {
  category: string;
  amount: number;
  percent: number;
  color: string;
}

const SLICE_COLORS = ['#34D399', '#A78BFA', '#F87171', '#FBBF24', '#93C5FD', '#CBD5E1'];

export function assignCategoryColors(
  items: { category: string; amount: number }[]
): ExpenseSlice[] {
  const total = items.reduce((sum, i) => sum + i.amount, 0);
  if (total <= 0) return [];
  return items.map((item, idx) => ({
    category: item.category,
    amount: item.amount,
    percent: Math.round((item.amount / total) * 100),
    color: SLICE_COLORS[idx % SLICE_COLORS.length],
  }));
}

interface ExpenseDonutChartProps {
  slices: ExpenseSlice[];
  periodLabel: string;
}

export const ExpenseDonutChart: React.FC<ExpenseDonutChartProps> = ({
  slices,
  periodLabel,
}) => {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const total = slices.reduce((sum, s) => sum + s.amount, 0);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const activeSlice = slices.find((s) => s.category === hoveredCat) || null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-base font-semibold text-gray-900">Expense Breakdown</h2>
        <span className="text-xs font-medium text-gray-500 border border-gray-200 rounded-lg px-2.5 py-1 whitespace-nowrap shrink-0">
          {periodLabel}
        </span>
      </div>

      {slices.length === 0 ? (
        <div className="h-[190px] flex items-center justify-center text-sm text-gray-400">
          No expenses recorded in this period.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Donut SVG */}
          <div className="relative w-[156px] h-[156px] shrink-0">
            <svg
              viewBox="0 0 156 156"
              className="w-full h-full -rotate-90"
              role="img"
              aria-label="Expense Breakdown donut chart"
            >
              {slices.map((slice) => {
                const dashLen = (slice.amount / total) * circumference;
                const strokeDasharray = `${Math.max(0, dashLen - 2)} ${circumference}`;
                const strokeDashoffset = -cumulativeOffset;
                cumulativeOffset += dashLen;
                const isHovered = hoveredCat === slice.category;

                return (
                  <circle
                    key={slice.category}
                    cx="78"
                    cy="78"
                    r={radius}
                    fill="transparent"
                    stroke={slice.color}
                    strokeWidth={isHovered ? 24 : 20}
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-150 cursor-pointer"
                    onMouseEnter={() => setHoveredCat(slice.category)}
                    onMouseLeave={() => setHoveredCat(null)}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-[11px] text-gray-500 truncate max-w-[96px]">
                {activeSlice ? activeSlice.category : 'Total Outflow'}
              </span>
              <span className="text-sm font-semibold font-mono tabular-nums text-gray-900 mt-0.5">
                {formatINR(activeSlice ? activeSlice.amount : total, { compact: true })}
              </span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex-1 w-full space-y-2.5">
            {slices.slice(0, 5).map((slice) => {
              const isHovered = hoveredCat === slice.category;
              return (
                <div
                  key={slice.category}
                  onMouseEnter={() => setHoveredCat(slice.category)}
                  onMouseLeave={() => setHoveredCat(null)}
                  className={`flex items-center justify-between gap-3 text-[13px] rounded-md px-1.5 py-0.5 transition-colors cursor-pointer ${
                    isHovered ? 'bg-gray-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                      aria-hidden="true"
                    />
                    <span className="text-gray-700 truncate">{slice.category}</span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
                    <span className="text-gray-400 text-xs w-8 text-right">
                      {slice.percent}%
                    </span>
                    <span className="text-gray-900 font-medium w-20 text-right">
                      {formatINR(slice.amount)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
