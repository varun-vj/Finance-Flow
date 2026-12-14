import React, { useState } from 'react';
import { formatINR } from '../../utils/formatters';

export interface ForecastPoint {
  label: string;
  amount: number;
  isProjected: boolean;
}

export const CashFlowForecastChart: React.FC<{ data: ForecastPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(100000, ...data.map((d) => d.amount));
  const step = Math.ceil(maxVal / 4 / 25000) * 25000;
  const yMax = step * 4;
  const yTicks = [0, step, step * 2, step * 3, yMax];

  const chartHeight = 230;
  const chartTop = 16;
  const chartBottom = 26;
  const plotHeight = chartHeight - chartTop - chartBottom;

  const firstProjectedIdx = data.findIndex((d) => d.isProjected);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-base font-semibold text-gray-900">Cash Flow Forecast</h2>
        <span className="text-xs font-medium text-gray-500 border border-gray-200 rounded-lg px-2.5 py-1 whitespace-nowrap shrink-0">
          6 months
        </span>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 320 ${chartHeight}`}
          className="w-full h-[230px] overflow-visible"
          role="img"
          aria-label="6-month Cash Flow Forecast bar chart"
        >
          {yTicks.map((tick) => {
            const y = chartTop + plotHeight - (tick / yMax) * plotHeight;
            return (
              <g key={tick}>
                <line
                  x1={46}
                  y1={y}
                  x2={312}
                  y2={y}
                  stroke="#F1F5F9"
                  strokeWidth={1}
                />
                <text
                  x={40}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-gray-400 text-[10px] font-mono tabular-nums"
                >
                  {tick === 0 ? '₹0' : formatINR(tick, { compact: true })}
                </text>
              </g>
            );
          })}

          {firstProjectedIdx > 0 && (
            <line
              x1={50 + ((312 - 50) / data.length) * firstProjectedIdx}
              y1={chartTop}
              x2={50 + ((312 - 50) / data.length) * firstProjectedIdx}
              y2={chartTop + plotHeight}
              stroke="#94A3B8"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}

          {data.map((point, idx) => {
            const slotW = (312 - 50) / Math.max(1, data.length);
            const centerX = 50 + slotW * idx + slotW / 2;
            const barW = Math.min(22, Math.max(12, slotW * 0.56));
            const h = Math.max(4, (point.amount / yMax) * plotHeight);
            const y = chartTop + plotHeight - h;
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={point.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={centerX - barW / 2}
                  y={y}
                  width={barW}
                  height={h}
                  rx={4}
                  fill={
                    point.isProjected
                      ? isHovered
                        ? '#94A3B8'
                        : '#CBD5E1'
                      : isHovered
                        ? '#10B981'
                        : '#34D399'
                  }
                />
                <text
                  x={centerX}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  className={`text-[10px] ${
                    isHovered ? 'fill-gray-900 font-semibold' : 'fill-gray-500'
                  }`}
                >
                  {point.label}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="pointer-events-none absolute top-2 right-2 z-20 bg-white border border-gray-200 rounded-lg shadow-md px-3 py-1.5 text-xs">
            <span className="text-gray-500 mr-1.5">
              {data[hoveredIdx].label} ({data[hoveredIdx].isProjected ? 'Est.' : 'Actual'}):
            </span>
            <span className="font-mono tabular-nums font-semibold text-gray-900">
              {formatINR(data[hoveredIdx].amount)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
