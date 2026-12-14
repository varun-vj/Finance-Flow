import React, { useState } from 'react';
import { formatINR, formatMonthShort } from '../../utils/formatters';

export interface MonthlyRevExpPoint {
  monthKey: string;
  revenue: number;
  expense: number;
}

interface RevenueExpenseChartProps {
  data: MonthlyRevExpPoint[];
}

export const RevenueExpenseChart: React.FC<RevenueExpenseChartProps> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(
    100000,
    ...data.map((d) => Math.max(d.revenue, d.expense))
  );
  const step = Math.ceil(maxVal / 4 / 25000) * 25000;
  const yMax = step * 4;
  const yTicks = [0, step, step * 2, step * 3, yMax];

  const chartHeight = 220;
  const chartTop = 16;
  const chartBottom = 28;
  const plotHeight = chartHeight - chartTop - chartBottom;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-gray-900">Revenue & Expense</h2>
        <div className="flex items-center gap-5 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
            Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-400" aria-hidden="true" />
            Expense
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[220px] flex items-center justify-center text-sm text-gray-400">
          No revenue or expense data in this range.
        </div>
      ) : (
        <div className="relative w-full overflow-x-auto">
          <div className="min-w-[640px] relative">
            <svg
              viewBox={`0 0 840 ${chartHeight}`}
              className="w-full h-[220px] overflow-visible"
              role="img"
              aria-label="Monthly Revenue and Expense bar chart"
            >
              {/* Y-axis gridlines & labels */}
              {yTicks.map((tick) => {
                const y = chartTop + plotHeight - (tick / yMax) * plotHeight;
                return (
                  <g key={tick}>
                    <line
                      x1={56}
                      y1={y}
                      x2={826}
                      y2={y}
                      stroke="#F1F5F9"
                      strokeWidth={1}
                    />
                    <text
                      x={48}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-gray-400 text-[11px] font-mono tabular-nums"
                    >
                      {tick === 0 ? '₹0' : formatINR(tick, { compact: true })}
                    </text>
                  </g>
                );
              })}

              {/* Grouped bars */}
              {data.map((point, idx) => {
                const slotWidth = (826 - 64) / data.length;
                const centerX = 64 + slotWidth * idx + slotWidth / 2;
                const barWidth = Math.min(20, Math.max(10, slotWidth * 0.28));
                const gap = 4;

                const revHeight = Math.max(2, (point.revenue / yMax) * plotHeight);
                const expHeight = Math.max(2, (point.expense / yMax) * plotHeight);
                const revY = chartTop + plotHeight - revHeight;
                const expY = chartTop + plotHeight - expHeight;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={point.monthKey}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    {isHovered && (
                      <rect
                        x={centerX - slotWidth / 2 + 4}
                        y={chartTop}
                        width={slotWidth - 8}
                        height={plotHeight}
                        rx={8}
                        fill="#F8FAFC"
                      />
                    )}
                    <rect
                      x={centerX - barWidth - gap / 2}
                      y={point.revenue > 0 ? revY : chartTop + plotHeight - 2}
                      width={barWidth}
                      height={point.revenue > 0 ? revHeight : 2}
                      rx={5}
                      fill={isHovered ? '#10B981' : '#34D399'}
                      className="transition-colors duration-150"
                    />
                    <rect
                      x={centerX + gap / 2}
                      y={point.expense > 0 ? expY : chartTop + plotHeight - 2}
                      width={barWidth}
                      height={point.expense > 0 ? expHeight : 2}
                      rx={5}
                      fill={isHovered ? '#8B5CF6' : '#A78BFA'}
                      className="transition-colors duration-150"
                    />
                    <text
                      x={centerX}
                      y={chartHeight - 6}
                      textAnchor="middle"
                      className={`text-[11px] ${
                        isHovered ? 'fill-gray-900 font-semibold' : 'fill-gray-500'
                      }`}
                    >
                      {formatMonthShort(point.monthKey)}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Floating Hover Tooltip */}
            {hoveredIdx !== null && data[hoveredIdx] && (
              <div
                className="pointer-events-none absolute top-2 z-20 bg-white border border-gray-200 rounded-xl shadow-lg px-3.5 py-2.5 text-xs min-w-[168px]"
                style={{
                  left: `${Math.min(
                    78,
                    Math.max(10, ((hoveredIdx + 0.5) / data.length) * 100)
                  )}%`,
                  transform: 'translateX(-50%)',
                }}
              >
                <p className="font-semibold text-gray-900 mb-1.5">
                  {formatMonthShort(data[hoveredIdx].monthKey)} {data[hoveredIdx].monthKey.slice(0, 4)}
                </p>
                <div className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 text-gray-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Revenue
                  </span>
                  <span className="font-mono tabular-nums font-medium text-gray-900">
                    {formatINR(data[hoveredIdx].revenue)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 mt-1">
                  <span className="inline-flex items-center gap-1.5 text-gray-600">
                    <span className="w-2 h-2 rounded-full bg-violet-400" />
                    Expenses
                  </span>
                  <span className="font-mono tabular-nums font-medium text-gray-900">
                    {formatINR(data[hoveredIdx].expense)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
