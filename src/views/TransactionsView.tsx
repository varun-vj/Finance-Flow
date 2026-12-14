import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  DateRangeKey,
  StudioProfile,
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../types/finance';
import {
  downloadCSV,
  formatDateShort,
  formatINR,
  getDateRangeBounds,
  isDateInRange,
  todayISO,
} from '../utils/formatters';
import { downloadTransactionPdf } from '../utils/pdfInvoice';
import { KpiCard } from '../components/KpiCard';
import { EntityAvatar } from '../components/BrandMark';
import { Polished3DIcon } from '../components/Polished3DIcons';

interface TransactionsViewProps {
  profile: StudioProfile;
  transactions: Transaction[];
  dateRange: DateRangeKey;
  initialSelectedId?: string | null;
  openCreateOnMount?: boolean;
  onConsumeCreateFlag?: () => void;
  onSaveTransaction: (
    data: Omit<Transaction, 'id' | 'ownerId' | 'linkedDocId'>,
    existingId?: string
  ) => Promise<void>;
  onUpdateStatus: (txId: string, status: TransactionStatus) => Promise<void>;
  onDeleteTransaction: (txId: string) => Promise<void>;
  onPdfDownloaded?: (label: string) => void;
}

const TX_CATEGORIES = [
  'Client Retainer & UI',
  'Web & Product Design',
  'Brand & Visual Systems',
  'Software',
  'Subcontractors',
  'Office & Rent',
  'Marketing',
  'Travel & Misc',
  'Tax Reserve',
];

const PAYMENT_METHODS = ['UPI', 'NEFT', 'RTGS', 'IMPS', 'Card', 'Razorpay', 'Internal Transfer'];

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  profile,
  transactions,
  dateRange,
  initialSelectedId,
  openCreateOnMount,
  onConsumeCreateFlag,
  onSaveTransaction,
  onUpdateStatus,
  onDeleteTransaction,
  onPdfDownloaded,
}) => {
  const [typeTab, setTypeTab] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TransactionStatus>('all');
  const [searchText, setSearchText] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId || transactions[0]?.id || null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const detailRef = useRef<HTMLDivElement | null>(null);

  // Modal Fields
  const [date, setDate] = useState(todayISO());
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [txType, setTxType] = useState<TransactionType>('income');
  const [category, setCategory] = useState('Client Retainer & UI');
  const [account, setAccount] = useState('HDFC Business Current');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [amount, setAmount] = useState<number>(25000);
  const [status, setStatus] = useState<TransactionStatus>('received');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (initialSelectedId) setSelectedId(initialSelectedId);
  }, [initialSelectedId]);

  useEffect(() => {
    setConfirmDeleteId(null);
  }, [selectedId]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  useEffect(() => {
    if (openCreateOnMount) {
      openModal();
      onConsumeCreateFlag?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateOnMount]);

  const { label: rangeLabel } = getDateRangeBounds(dateRange);

  const openModal = (existing?: Transaction) => {
    setErrorMsg('');
    if (existing) {
      setEditingTx(existing);
      setDate(existing.date);
      setTitle(existing.title);
      setSubtitle(existing.subtitle);
      setTxType(existing.type);
      setCategory(existing.category);
      setAccount(existing.account);
      setPaymentMethod(existing.paymentMethod);
      setAmount(existing.amount);
      setStatus(existing.status);
      setReference(existing.reference);
      setNotes(existing.notes);
    } else {
      setEditingTx(null);
      setDate(todayISO());
      setTitle('');
      setSubtitle('');
      setTxType('income');
      setCategory('Client Retainer & UI');
      setAccount('HDFC Business Current');
      setPaymentMethod('UPI');
      setAmount(25000);
      setStatus('received');
      setReference('');
      setNotes('');
    }
    setModalOpen(true);
  };

  const rangedTransactions = useMemo(
    () =>
      [...transactions]
        .filter((t) => isDateInRange(t.date, dateRange))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, dateRange]
  );

  const kpis = useMemo(() => {
    const inflow = rangedTransactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const outflow = rangedTransactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return { inflow, outflow, net: inflow - outflow };
  }, [rangedTransactions]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return rangedTransactions.filter((t) => {
      if (typeTab !== 'all' && t.type !== typeTab) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.subtitle.toLowerCase().includes(q) &&
        !t.reference.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rangedTransactions, typeTab, categoryFilter, statusFilter, searchText]);

  const selectedTx = useMemo(
    () => transactions.find((t) => t.id === selectedId) || null,
    [transactions, selectedId]
  );

  const handleExportCSV = () => {
    downloadCSV(
      'finance-flow-transactions.csv',
      [
        'Date',
        'Title',
        'Subtitle',
        'Type',
        'Category',
        'Account',
        'Method',
        'Amount (INR)',
        'Status',
        'Reference',
      ],
      filtered.map((t) => [
        t.date,
        t.title,
        t.subtitle,
        t.type,
        t.category,
        t.account,
        t.paymentMethod,
        t.type === 'expense' ? -t.amount : t.amount,
        t.status,
        t.reference,
      ])
    );
  };

  const handleDownloadSingleReceipt = (tx: Transaction) => {
    downloadTransactionPdf(tx, profile);
    onPdfDownloaded?.(tx.reference || tx.title);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amount <= 0) {
      setErrorMsg('Please enter a party/description and a positive amount.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      await onSaveTransaction(
        {
          date,
          timeLabel:
            editingTx?.timeLabel ||
            new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          title: title.trim(),
          subtitle: subtitle.trim() || category,
          type: txType,
          category,
          account: account.trim() || 'HDFC Business Current',
          paymentMethod,
          amount: Number(amount),
          gstAmount: 0,
          status,
          reference: reference.trim(),
          notes: notes.trim(),
          attachmentName: editingTx?.attachmentName || '',
        },
        editingTx?.id
      );
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Transactions</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            View and manage all incoming and outgoing studio payments · {rangeLabel}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Entry
          </button>
        </div>
      </div>

      {/* 3 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard
          title="Total Inflow"
          value={formatINR(kpis.inflow)}
          subtext={`${rangedTransactions.filter((t) => t.type === 'income').length} incoming`}
          icon={<Polished3DIcon kind="revenue" size={26} />}
        />
        <KpiCard
          title="Total Outflow"
          value={formatINR(kpis.outflow)}
          subtext={`${rangedTransactions.filter((t) => t.type === 'expense').length} outgoing`}
          icon={<Polished3DIcon kind="expense" size={26} />}
          invertDelta
        />
        <KpiCard
          title="Net Cash Flow"
          value={formatINR(kpis.net)}
          subtext={`${rangeLabel} net balance`}
          icon={<Polished3DIcon kind="transactions" size={26} />}
        />
      </div>

      {/* Split Ledger Table + Detail Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div
          className={`${
            selectedTx ? 'xl:col-span-8' : 'xl:col-span-12'
          } bg-white border border-gray-200 rounded-xl overflow-hidden`}
        >
          <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-0.5 bg-gray-100 rounded-lg">
              {(['all', 'income', 'expense', 'transfer'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeTab(t)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    typeTab === t
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white text-gray-700"
              >
                <option value="all">Category: All</option>
                {TX_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white text-gray-700"
              >
                <option value="all">Status: All</option>
                <option value="received">Received</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
              </select>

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
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[13px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 px-4 text-center">
                      <p className="text-sm font-medium text-gray-700">
                        {transactions.length === 0
                          ? 'No transactions logged yet'
                          : 'No matching transactions'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {transactions.length === 0
                          ? 'Log client payments, software tools, or contractor payouts.'
                          : 'Clear your filters or widen your date range.'}
                      </p>
                      <div className="mt-4 flex items-center justify-center gap-2">
                        {(typeTab !== 'all' ||
                          categoryFilter !== 'all' ||
                          statusFilter !== 'all' ||
                          searchText.trim()) && (
                          <button
                            type="button"
                            onClick={() => {
                              setTypeTab('all');
                              setCategoryFilter('all');
                              setStatusFilter('all');
                              setSearchText('');
                            }}
                            className="px-3.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                          >
                            Clear filters
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openModal()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Log Money In/Out
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => {
                        setSelectedId(tx.id);
                        if (window.innerWidth < 1280) {
                          setTimeout(() => {
                            detailRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'nearest',
                            });
                          }, 60);
                        }
                      }}
                      className={`transition-colors cursor-pointer ${
                        tx.id === selectedTx?.id ? 'bg-gray-50' : 'hover:bg-gray-50/70'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-xs text-gray-600 whitespace-nowrap">
                        {formatDateShort(tx.date)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <EntityAvatar name={tx.title} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 truncate max-w-[180px]">
                              {tx.title}
                            </p>
                            <p className="text-xs text-gray-500 truncate max-w-[200px]">
                              {tx.subtitle}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          tx.type === 'income'
                            ? 'text-emerald-600'
                            : tx.type === 'expense'
                              ? 'text-red-600'
                              : 'text-gray-700'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                        {formatINR(tx.amount)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`text-xs font-medium capitalize ${
                            tx.status === 'pending'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Detail Drawer */}
        {selectedTx && (
          <div
            ref={detailRef}
            className="xl:col-span-4 bg-white border border-gray-200 rounded-xl p-5 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <EntityAvatar name={selectedTx.title} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {selectedTx.title}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{selectedTx.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded cursor-pointer"
                aria-label="Close transaction detail"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p
                className={`text-2xl font-bold font-mono tabular-nums ${
                  selectedTx.type === 'income'
                    ? 'text-emerald-600'
                    : selectedTx.type === 'expense'
                      ? 'text-red-600'
                      : 'text-gray-900'
                }`}
              >
                {selectedTx.type === 'income' ? '+' : selectedTx.type === 'expense' ? '-' : ''}
                {formatINR(selectedTx.amount, { decimals: 2 })}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {formatDateShort(selectedTx.date)} · {selectedTx.timeLabel || 'Recorded'} ·{' '}
                <span className="capitalize font-medium text-emerald-700">
                  {selectedTx.status}
                </span>
              </p>

              {/* Circular Quick Actions matching ref */}
              <div className="mt-4 flex items-center gap-4 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => handleDownloadSingleReceipt(selectedTx)}
                  className="flex flex-col items-center gap-1 text-[11px] text-gray-600 hover:text-gray-900 cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50">
                    <Download className="w-4 h-4" />
                  </span>
                  Download
                </button>

                {selectedTx.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateStatus(
                        selectedTx.id,
                        selectedTx.type === 'income' ? 'received' : 'paid'
                      )
                    }
                    className="flex flex-col items-center gap-1 text-[11px] text-gray-600 hover:text-gray-900 cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                    Mark Paid
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openModal(selectedTx)}
                  className="flex flex-col items-center gap-1 text-[11px] text-gray-600 hover:text-gray-900 cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50">
                    <Edit3 className="w-4 h-4" />
                  </span>
                  Edit
                </button>

                {confirmDeleteId === selectedTx.id ? (
                  <div className="inline-flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteTransaction(selectedTx.id);
                        setSelectedId(null);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedTx.id)}
                    className="flex flex-col items-center gap-1 text-[11px] text-gray-400 hover:text-red-600 cursor-pointer ml-auto"
                  >
                    <span className="w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center hover:bg-red-50 hover:border-red-200">
                      <Trash2 className="w-4 h-4" />
                    </span>
                    Delete
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2.5 text-xs pt-2 border-t border-gray-100">
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Category</span>
                <span className="font-medium text-gray-900">{selectedTx.category}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Account</span>
                <span className="font-medium text-gray-900">{selectedTx.account}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Payment Method</span>
                <span className="font-medium text-gray-900">{selectedTx.paymentMethod}</span>
              </div>
              {selectedTx.reference && (
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Reference</span>
                  <span className="font-mono font-medium text-gray-900">
                    {selectedTx.reference}
                  </span>
                </div>
              )}

              {selectedTx.notes && (
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-gray-500 mb-1">Notes</p>
                  <p className="text-gray-900 leading-relaxed">{selectedTx.notes}</p>
                </div>
              )}

              {selectedTx.attachmentName && (
                <div className="pt-2">
                  <p className="text-gray-500 mb-1.5">Attachment</p>
                  <div className="flex items-center gap-2.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg">
                    <FileText className="w-4 h-4 text-violet-600 shrink-0" />
                    <span className="text-xs font-medium text-gray-800 truncate">
                      {selectedTx.attachmentName}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Transaction Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-gray-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">
                {editingTx ? 'Edit Transaction' : 'Log Money In / Out'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 p-1 bg-gray-100 rounded-lg">
                {(['income', 'expense', 'transfer'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTxType(t);
                      setStatus(t === 'income' ? 'received' : 'paid');
                    }}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                      txType === t
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {t === 'income' ? 'Money In' : t === 'expense' ? 'Money Out' : 'Transfer'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Client / Vendor / Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
                    required
                    placeholder="e.g. Kiteworks Labs or Software Tool"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Subtitle / Purpose
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.SUBTITLE_MAX}
                    placeholder="e.g. Monthly retainer or software"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg bg-white"
                  >
                    {TX_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg bg-white"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Reference / UTR
                  </label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.REF_MAX}
                    placeholder="e.g. UTR892014"
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TransactionStatus)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg bg-white"
                  >
                    <option value="received">Received</option>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.NOTES_MAX}
                  placeholder="Project milestone or expense purpose..."
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
