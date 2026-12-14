import React, { useState } from 'react';
import { formatINR, formatMonthShort } from '../../utils/formatters';

export interface NetCashFlowPoint {
  monthKey: string;
  net: number;
}

export const CashFlowTrendChart: React.FC<{ data: NetCashFlowPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxAbs = Math.max(
    50000,
    ...data.map((d) => Math.abs(d.net))
  );
  const step = Math.ceil(maxAbs / 2 / 25000) * 25000;
  const bound = step * 2;
  const yTicks = [bound, step, 0, -step];

  const chartHeight = 190;
  const chartTop = 14;
  const chartBottom = 26;
  const plotHeight = chartHeight - chartTop - chartBottom;
  const zeroY = chartTop + (bound / (bound + step)) * plotHeight;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-base font-semibold text-gray-900">Cash Flow Trend</h2>
        <span className="text-xs font-medium text-gray-500 border border-gray-200 rounded-lg px-2.5 py-1 whitespace-nowrap shrink-0">
          {data.length} months
        </span>
      </div>

      {data.length === 0 ? (
        <div className="h-[190px] flex items-center justify-center text-sm text-gray-400">
          No cash flow trend data available.
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 460 ${chartHeight}`}
            className="w-full h-[190px] overflow-visible"
            role="img"
            aria-label="Net cash flow diverging bar chart"
          >
            {yTicks.map((tick) => {
              const y = zeroY - (tick / (bound + step)) * plotHeight;
              return (
                <g key={tick}>
                  <line
                    x1={48}
                    y1={y}
                    x2={450}
                    y2={y}
                    stroke={tick === 0 ? '#E2E8F0' : '#F1F5F9'}
                    strokeWidth={1}
                  />
                  <text
                    x={42}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-gray-400 text-[10px] font-mono tabular-nums"
                  >
                    {tick === 0 ? '₹0' : formatINR(tick, { compact: true })}
                  </text>
                </g>
              );
            })}

            {data.map((point, idx) => {
              const slotWidth = (450 - 54) / data.length;
              const centerX = 54 + slotWidth * idx + slotWidth / 2;
              const barWidth = Math.min(26, Math.max(12, slotWidth * 0.58));
              const scale = plotHeight / (bound + step);
              const barH = Math.max(4, Math.abs(point.net) * scale);
              const isPos = point.net >= 0;
              const y = isPos ? zeroY - barH : zeroY;
              const isHovered = hoveredIdx === idx;

              return (
                <g
                  key={point.monthKey}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={centerX - barWidth / 2}
                    y={y}
                    width={barWidth}
                    height={barH}
                    rx={4}
                    fill={
                      isPos
                        ? isHovered
                          ? '#10B981'
                          : '#34D399'
                        : isHovered
                          ? '#EF4444'
                          : '#F87171'
                    }
                    className="transition-colors duration-150"
                  />
                  <text
                    x={centerX}
                    y={chartHeight - 4}
                    textAnchor="middle"
                    className={`text-[10px] ${
                      isHovered ? 'fill-gray-900 font-semibold' : 'fill-gray-500'
                    }`}
                  >
                    {formatMonthShort(point.monthKey)}
                  </text>
                </g>
              );
            })}
          </svg>

          {hoveredIdx !== null && data[hoveredIdx] && (
            <div
              className="pointer-events-none absolute top-1 z-20 bg-white border border-gray-200 rounded-lg shadow-md px-3 py-1.5 text-xs"
              style={{
                left: `${Math.min(82, Math.max(18, ((hoveredIdx + 0.5) / data.length) * 100))}%`,
                transform: 'translateX(-50%)',
              }}
            >
              <span className="text-gray-500 mr-2">
                {formatMonthShort(data[hoveredIdx].monthKey)}:
              </span>
              <span
                className={`font-mono tabular-nums font-semibold ${
                  data[hoveredIdx].net >= 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {formatINR(data[hoveredIdx].net, { signed: true })}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
