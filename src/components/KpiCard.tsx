import React, { useState } from 'react';
import { HelpCircle, TrendingUp, TrendingDown } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string;
  subtext?: string;
  deltaPercent?: number;
  deltaLabel?: string;
  tooltip?: string;
  invertDelta?: boolean;
  icon?: React.ReactNode;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtext,
  deltaPercent,
  deltaLabel = 'vs prior period',
  tooltip,
  invertDelta = false,
  icon,
}) => {
  const [showTip, setShowTip] = useState(false);

  const hasDelta = typeof deltaPercent === 'number' && !Number.isNaN(deltaPercent);
  const isPositive = (deltaPercent ?? 0) >= 0;
  const isGood = invertDelta ? !isPositive : isPositive;

  return (
    <div className="group relative bg-white border border-gray-200 rounded-xl p-4 flex flex-col justify-between min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <span className="text-[13px] font-medium text-gray-500 truncate">{title}</span>
        </div>
        {tooltip && (
          <div className="relative">
            <button
              type="button"
              onMouseEnter={() => setShowTip(true)}
              onMouseLeave={() => setShowTip(false)}
              onClick={() => setShowTip((v) => !v)}
              className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              aria-label={`Info about ${title}`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
            {showTip && (
              <div className="absolute right-0 top-5 z-30 w-52 bg-gray-900 text-white text-xs rounded-lg p-2.5 shadow-lg leading-relaxed pointer-events-none">
                {tooltip}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-2.5">
        <p className="text-[22px] font-semibold tracking-tight text-gray-900 font-mono tabular-nums truncate">
          {value}
        </p>
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-xs min-h-[18px]">
        {hasDelta ? (
          <>
            <span
              className={`inline-flex items-center gap-1 font-medium font-mono tabular-nums ${
                isGood ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {isPositive ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              {isPositive ? '+' : ''}
              {deltaPercent}%
            </span>
            <span className="text-gray-500 truncate">{deltaLabel}</span>
          </>
        ) : (
          <span className="text-gray-500 truncate">{subtext || '—'}</span>
        )}
      </div>
    </div>
  );
};
