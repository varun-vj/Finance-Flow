import React, { useState } from 'react';
import { formatINR, formatMonthShort } from '../../utils/formatters';

export interface CashFlowComboPoint {
  monthKey: string;
  inflow: number;
  outflow: number;
  endingBalance: number;
}

export const CashFlowComboChart: React.FC<{ data: CashFlowComboPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxPos = Math.max(
    100000,
    ...data.map((d) => Math.max(d.inflow, d.endingBalance))
  );
  const maxNeg = Math.max(40000, ...data.map((d) => d.outflow));
  const topBound = Math.ceil(maxPos / 50000) * 50000;
  const bottomBound = Math.ceil(maxNeg / 50000) * 50000;
  const totalSpan = topBound + bottomBound;

  const chartHeight = 230;
  const chartTop = 16;
  const chartBottom = 26;
  const plotHeight = chartHeight - chartTop - chartBottom;
  const zeroY = chartTop + (topBound / totalSpan) * plotHeight;

  const yTicks = [topBound, Math.round(topBound / 2), 0, -bottomBound];

  const getSlotCenter = (idx: number) => {
    const slotW = (600 - 62) / Math.max(1, data.length);
    return 62 + slotW * idx + slotW / 2;
  };

  const linePoints = data
    .map((d, idx) => {
      const x = getSlotCenter(idx);
      const y = zeroY - (d.endingBalance / totalSpan) * plotHeight;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-gray-900">Cash Flow Overview</h2>
        <div className="flex items-center gap-4 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
            Inflow
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" aria-hidden="true" />
            Outflow
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-gray-600" aria-hidden="true" />
            Ending balance
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[230px] flex items-center justify-center text-sm text-gray-400">
          No cash flow data in this date range.
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 600 ${chartHeight}`}
            className="w-full h-[230px] overflow-visible"
            role="img"
            aria-label="Cash flow inflow, outflow, and ending balance chart"
          >
            {yTicks.map((tick) => {
              const y = zeroY - (tick / totalSpan) * plotHeight;
              return (
                <g key={tick}>
                  <line
                    x1={56}
                    y1={y}
                    x2={590}
                    y2={y}
                    stroke={tick === 0 ? '#CBD5E1' : '#F1F5F9'}
                    strokeWidth={1}
                  />
                  <text
                    x={50}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-gray-400 text-[10px] font-mono tabular-nums"
                  >
                    {tick === 0 ? '₹0' : formatINR(tick, { compact: true })}
                  </text>
                </g>
              );
            })}

            {data.map((d, idx) => {
              const slotW = (600 - 62) / data.length;
              const centerX = getSlotCenter(idx);
              const barW = Math.min(20, Math.max(10, slotW * 0.42));
              const inH = Math.max(2, (d.inflow / totalSpan) * plotHeight);
              const outH = Math.max(2, (d.outflow / totalSpan) * plotHeight);
              const isHovered = hoveredIdx === idx;

              return (
                <g
                  key={d.monthKey}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  {isHovered && (
                    <rect
                      x={centerX - slotW / 2 + 2}
                      y={chartTop}
                      width={slotW - 4}
                      height={plotHeight}
                      rx={6}
                      fill="#F8FAFC"
                    />
                  )}
                  <rect
                    x={centerX - barW / 2}
                    y={d.inflow > 0 ? zeroY - inH : zeroY - 2}
                    width={barW}
                    height={d.inflow > 0 ? inH : 2}
                    rx={4}
                    fill={isHovered ? '#10B981' : '#A7F3D0'}
                  />
                  <rect
                    x={centerX - barW / 2}
                    y={zeroY}
                    width={barW}
                    height={d.outflow > 0 ? outH : 2}
                    rx={4}
                    fill={isHovered ? '#EF4444' : '#FECACA'}
                  />
                  <text
                    x={centerX}
                    y={chartHeight - 6}
                    textAnchor="middle"
                    className={`text-[10px] ${
                      isHovered ? 'fill-gray-900 font-semibold' : 'fill-gray-500'
                    }`}
                  >
                    {formatMonthShort(d.monthKey)}
                  </text>
                </g>
              );
            })}

            {data.length > 1 && (
              <polyline
                fill="none"
                stroke="#475569"
                strokeWidth={1.75}
                points={linePoints}
              />
            )}

            {data.map((d, idx) => {
              const cx = getSlotCenter(idx);
              const cy = zeroY - (d.endingBalance / totalSpan) * plotHeight;
              return (
                <circle
                  key={`dot_${d.monthKey}`}
                  cx={cx}
                  cy={cy}
                  r={hoveredIdx === idx ? 4.5 : 3}
                  fill={hoveredIdx === idx ? '#111827' : '#64748B'}
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
              );
            })}
          </svg>

          {hoveredIdx !== null && data[hoveredIdx] && (
            <div
              className="pointer-events-none absolute top-2 z-20 bg-white border border-gray-200 rounded-xl shadow-lg px-3.5 py-2.5 text-xs min-w-[180px]"
              style={{
                left: `${Math.min(78, Math.max(18, ((hoveredIdx + 0.5) / data.length) * 100))}%`,
                transform: 'translateX(-50%)',
              }}
            >
              <p className="font-semibold text-gray-900 mb-1.5">
                {formatMonthShort(data[hoveredIdx].monthKey)} {data[hoveredIdx].monthKey.slice(0, 4)}
              </p>
              <div className="flex items-center justify-between gap-4">
                <span className="text-gray-600">Inflow</span>
                <span className="font-mono tabular-nums font-medium text-emerald-700">
                  {formatINR(data[hoveredIdx].inflow)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 mt-1">
                <span className="text-gray-600">Outflow</span>
                <span className="font-mono tabular-nums font-medium text-red-600">
                  {formatINR(data[hoveredIdx].outflow)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 mt-1 pt-1 border-t border-gray-100">
                <span className="text-gray-600">Ending balance</span>
                <span className="font-mono tabular-nums font-semibold text-gray-900">
                  {formatINR(data[hoveredIdx].endingBalance)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
