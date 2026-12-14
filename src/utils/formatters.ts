import { DateRangeKey, GstMode, InvoiceLineItem } from '../types/finance';

export function formatINR(
  value: number,
  options?: { decimals?: number; signed?: boolean; compact?: boolean }
): string {
  const decimals = options?.decimals ?? 0;
  const absVal = Math.abs(value);

  if (options?.compact) {
    let text = '';
    if (absVal >= 10000000) {
      text = `₹${(absVal / 10000000).toFixed(2).replace(/\.00$/, '')}Cr`;
    } else if (absVal >= 100000) {
      text = `₹${(absVal / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    } else if (absVal >= 1000) {
      text = `₹${(absVal / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    } else {
      text = `₹${Math.round(absVal)}`;
    }
    if (options?.signed) {
      return `${value < 0 ? '-' : '+'}${text}`;
    }
    return value < 0 ? `-${text}` : text;
  }

  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  const formattedAbs = formatter.format(absVal);
  if (options?.signed) {
    return `${value < 0 ? '-' : '+'}${formattedAbs}`;
  }
  return value < 0 ? `-${formattedAbs}` : formattedAbs;
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short' });
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function getDateRangeBounds(range: DateRangeKey): { start: string; end: string; label: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const pad = (n: number) => String(n).padStart(2, '0');
  const toISO = (dt: Date) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;

  if (range === 'this_month') {
    const start = new Date(y, m, 1);
    const end = new Date(y, m + 1, 0);
    return {
      start: toISO(start),
      end: toISO(end),
      label: start.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    };
  }
  if (range === 'last_30_days') {
    const end = new Date(y, m, now.getDate());
    const start = new Date(end);
    start.setDate(start.getDate() - 30);
    return {
      start: toISO(start),
      end: toISO(end),
      label: 'Last 30 Days',
    };
  }
  if (range === 'this_quarter') {
    const qStart = Math.floor(m / 3) * 3;
    const start = new Date(y, qStart, 1);
    const end = new Date(y, qStart + 3, 0);
    return {
      start: toISO(start),
      end: toISO(end),
      label: `Q${Math.floor(m / 3) + 1} ${y}`,
    };
  }
  if (range === 'fy_2026_27') {
    return {
      start: '2026-04-01',
      end: '2027-03-31',
      label: 'FY 2026–27',
    };
  }
  return {
    start: '2000-01-01',
    end: '2099-12-31',
    label: 'All Time',
  };
}

export function isDateInRange(isoDate: string, range: DateRangeKey): boolean {
  if (!isoDate || range === 'all_time') return true;
  const { start, end } = getDateRangeBounds(range);
  return isoDate >= start && isoDate <= end;
}

export function computeInvoiceTotals(
  lineItems: InvoiceLineItem[],
  gstMode: GstMode
): { subtotal: number; taxTotal: number; cgst: number; sgst: number; igst: number; total: number } {
  let subtotal = 0;
  let taxTotal = 0;

  for (const item of lineItems) {
    const lineAmount = Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
    subtotal += lineAmount;
    if (gstMode !== 'none') {
      const rate = Math.max(0, Math.min(28, Number(item.gstRate) || 0));
      taxTotal += (lineAmount * rate) / 100;
    }
  }

  subtotal = Math.round(subtotal * 100) / 100;
  taxTotal = Math.round(taxTotal * 100) / 100;
  const total = Math.round((subtotal + taxTotal) * 100) / 100;

  if (gstMode === 'cgst_sgst') {
    const half = Math.round((taxTotal / 2) * 100) / 100;
    return { subtotal, taxTotal, cgst: half, sgst: taxTotal - half, igst: 0, total };
  }
  if (gstMode === 'igst') {
    return { subtotal, taxTotal, cgst: 0, sgst: 0, igst: taxTotal, total };
  }
  return { subtotal, taxTotal: 0, cgst: 0, sgst: 0, igst: 0, total: subtotal };
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const escapeCell = (val: string | number | boolean | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function daysUntil(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getTrailingMonthKeys(count = 9, referenceDate = new Date()): string[] {
  const keys: string[] = [];
  const baseYear = referenceDate.getFullYear();
  const baseMonth = referenceDate.getMonth();
  for (let i = count - 1; i >= 0; i--) {
    const dt = new Date(baseYear, baseMonth - i, 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    keys.push(`${y}-${m}`);
  }
  return keys;
}

export function getNextMonthLabels(lastMonthKey: string, count = 3): string[] {
  const [y, m] = lastMonthKey.split('-').map(Number);
  const anchor = y && m ? new Date(y, m - 1, 1) : new Date();
  const labels: string[] = [];
  for (let i = 1; i <= count; i++) {
    const dt = new Date(anchor.getFullYear(), anchor.getMonth() + i, 1);
    labels.push(dt.toLocaleDateString('en-US', { month: 'short' }));
  }
  return labels;
}
