import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bill,
  BillStatus,
  BLUEPRINT_LIMITS,
  Contact,
} from '../types/finance';
import {
  addDaysISO,
  formatDateShort,
  formatINR,
  todayISO,
} from '../utils/formatters';
import { EntityAvatar } from '../components/BrandMark';

interface BillsViewProps {
  bills: Bill[];
  contacts: Contact[];
  initialSelectedId?: string | null;
  onSaveBill: (
    data: Omit<Bill, 'id' | 'ownerId' | 'paidDate' | 'linkedTransactionId'>,
    existingId?: string
  ) => Promise<void>;
  onUpdateStatus: (
    billId: string,
    status: Exclude<BillStatus, 'paid'>,
    note?: string
  ) => Promise<void>;
  onMarkPaid: (bill: Bill) => Promise<void>;
  onDeleteBill: (billId: string) => Promise<void>;
}

const BILL_CATEGORIES = [
  'Software',
  'Subcontractors',
  'Office & Rent',
  'Marketing',
  'Travel & Misc',
];

export const BillsView: React.FC<BillsViewProps> = ({
  bills,
  contacts,
  initialSelectedId,
  onSaveBill,
  onUpdateStatus,
  onMarkPaid,
  onDeleteBill,
}) => {
  const [tab, setTab] = useState<'all' | BillStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId || bills[0]?.id || null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<Bill | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const detailRef = useRef<HTMLDivElement | null>(null);

  // Modal Form State
  const [billNumber, setBillNumber] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [contactId, setContactId] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Software');
  const [issueDate, setIssueDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState(addDaysISO(todayISO(), 14));
  const [amount, setAmount] = useState<number>(5000);
  const [status, setStatus] = useState<Exclude<BillStatus, 'paid'>>('approval');
  const [approverNote, setApproverNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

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

  const vendors = useMemo(
    () => contacts.filter((c) => c.type === 'vendor'),
    [contacts]
  );

  const openModal = (existing?: Bill) => {
    setErrorMsg('');
    if (existing) {
      setEditingBill(existing);
      setBillNumber(existing.billNumber);
      setVendorName(existing.vendorName);
      setContactId(existing.contactId);
      setDescription(existing.description);
      setCategory(existing.category);
      setIssueDate(existing.issueDate);
      setDueDate(existing.dueDate);
      setAmount(existing.amount);
      setStatus(existing.status === 'paid' ? 'scheduled' : existing.status);
      setApproverNote(existing.approverNote);
    } else {
      setEditingBill(null);
      setBillNumber(`BILL-${1049 + bills.length}`);
      setVendorName(vendors[0]?.company || '');
      setContactId(vendors[0]?.id || '');
      setDescription('');
      setCategory('Software');
      const today = todayISO();
      setIssueDate(today);
      setDueDate(addDaysISO(today, 14));
      setAmount(10000);
      setStatus('approval');
      setApproverNote('');
    }
    setModalOpen(true);
  };

  const counts = useMemo(() => {
    return {
      all: bills.length,
      draft: bills.filter((b) => b.status === 'draft').length,
      approval: bills.filter((b) => b.status === 'approval').length,
      scheduled: bills.filter((b) => b.status === 'scheduled').length,
      paid: bills.filter((b) => b.status === 'paid').length,
      overdue: bills.filter((b) => b.status === 'overdue').length,
    };
  }, [bills]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return [...bills]
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate))
      .filter((b) => {
        if (tab !== 'all' && b.status !== tab) return false;
        if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
        if (
          q &&
          !b.billNumber.toLowerCase().includes(q) &&
          !b.vendorName.toLowerCase().includes(q) &&
          !b.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [bills, tab, categoryFilter, searchText]);

  const selectedBill = useMemo(
    () => bills.find((b) => b.id === selectedId) || null,
    [bills, selectedId]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billNumber.trim() || !vendorName.trim() || !description.trim()) {
      setErrorMsg('Bill number, vendor name, and description are required.');
      return;
    }
    setBusyId('saving');
    setErrorMsg('');
    try {
      await onSaveBill(
        {
          billNumber: billNumber.trim(),
          contactId,
          vendorName: vendorName.trim(),
          description: description.trim(),
          category,
          issueDate,
          dueDate,
          amount: Number(amount) || 0,
          inputGstAmount: 0,
          status,
          approverNote: approverNote.trim(),
        },
        editingBill?.id
      );
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save bill.');
    } finally {
      setBusyId(null);
    }
  };

  const renderStatus = (s: BillStatus) => {
    if (s === 'paid') return <span className="text-xs font-medium text-emerald-700">Paid</span>;
    if (s === 'scheduled')
      return <span className="text-xs font-medium text-sky-700">Scheduled</span>;
    if (s === 'approval')
      return <span className="text-xs font-medium text-amber-700">For Approval</span>;
    if (s === 'overdue') return <span className="text-xs font-medium text-red-600">Overdue</span>;
    return <span className="text-xs font-medium text-gray-500">Draft</span>;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Bills</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Track, approve, schedule, and pay vendor and subcontractor bills
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          New Bill
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div
          className={`${
            selectedBill ? 'xl:col-span-8' : 'xl:col-span-12'
          } bg-white border border-gray-200 rounded-xl overflow-hidden`}
        >
          {/* Status tabs + Category + Search */}
          <div className="p-4 border-b border-gray-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center p-0.5 bg-gray-100 rounded-lg overflow-x-auto">
                {(
                  [
                    { id: 'all', label: `All (${counts.all})` },
                    { id: 'draft', label: `Draft (${counts.draft})` },
                    { id: 'approval', label: `For Approval (${counts.approval})` },
                    { id: 'scheduled', label: `Scheduled (${counts.scheduled})` },
                    { id: 'paid', label: `Paid (${counts.paid})` },
                    { id: 'overdue', label: `Overdue (${counts.overdue})` },
                  ] as { id: typeof tab; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tab === item.id
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 focus:outline-none"
              >
                <option value="all">All categories</option>
                {BILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search bill or vendor..."
                  className="pl-8 pr-7 py-1.5 text-xs bg-white border border-gray-200 rounded-lg w-48 focus:outline-none focus:border-gray-400"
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
                  <th className="py-2.5 px-4">Bill #</th>
                  <th className="py-2.5 px-4">Vendor</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Due Date</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[13px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-4 text-center">
                      <p className="text-sm font-medium text-gray-700">
                        {bills.length === 0 ? 'No vendor bills added yet' : 'No matching bills'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {bills.length === 0
                          ? 'Log a software subscription or contractor invoice to track outgoing bills.'
                          : 'Try clearing your filters or switching bill status tabs.'}
                      </p>
                      <div className="mt-4 flex items-center justify-center gap-2">
                        {(tab !== 'all' || categoryFilter !== 'all' || searchText.trim()) && (
                          <button
                            type="button"
                            onClick={() => {
                              setTab('all');
                              setCategoryFilter('all');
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
                          Add First Bill
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((bill) => (
                    <tr
                      key={bill.id}
                      onClick={() => {
                        setSelectedId(bill.id);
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
                        bill.id === selectedBill?.id ? 'bg-gray-50' : 'hover:bg-gray-50/70'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-gray-900 whitespace-nowrap">
                        {bill.billNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <EntityAvatar name={bill.vendorName} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 truncate max-w-[160px]">
                              {bill.vendorName}
                            </p>
                            <p className="text-xs text-gray-500 truncate max-w-[180px]">
                              {bill.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                        {bill.category}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-gray-600 whitespace-nowrap">
                        {formatDateShort(bill.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-gray-900 whitespace-nowrap">
                        {formatINR(bill.amount)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {renderStatus(bill.status)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Drawer */}
        {selectedBill && (
          <div
            ref={detailRef}
            className="xl:col-span-4 bg-white border border-gray-200 rounded-xl p-5 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-gray-500">Vendor Bill</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <h2 className="text-base font-bold font-mono text-gray-900">
                    {selectedBill.billNumber}
                  </h2>
                  <span className="text-gray-300">·</span>
                  {renderStatus(selectedBill.status)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded cursor-pointer"
                aria-label="Close bill detail"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="pb-4 border-b border-gray-100">
              <p className="text-xs text-gray-500">Bill Amount</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
                {formatINR(selectedBill.amount, { decimals: 2 })}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Due {formatDateShort(selectedBill.dueDate)}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {selectedBill.status !== 'paid' && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === selectedBill.id}
                      onClick={async () => {
                        setBusyId(selectedBill.id);
                        try {
                          await onMarkPaid(selectedBill);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark as Paid
                    </button>
                    {selectedBill.status !== 'scheduled' && (
                      <button
                        type="button"
                        disabled={busyId === selectedBill.id}
                        onClick={async () => {
                          setBusyId(selectedBill.id);
                          try {
                            await onUpdateStatus(selectedBill.id, 'scheduled');
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        Schedule
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openModal(selectedBill)}
                      className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer"
                      aria-label="Edit bill"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                {confirmDeleteId === selectedBill.id ? (
                  <div className="inline-flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      disabled={busyId === selectedBill.id}
                      onClick={async () => {
                        setBusyId(selectedBill.id);
                        try {
                          await onDeleteBill(selectedBill.id);
                          setSelectedId(null);
                          setConfirmDeleteId(null);
                        } finally {
                          setBusyId(null);
                        }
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
                    onClick={() => setConfirmDeleteId(selectedBill.id)}
                    className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer ml-auto"
                    aria-label="Delete bill"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Vendor</span>
                <span className="font-medium text-gray-900 text-right">
                  {selectedBill.vendorName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Category</span>
                <span className="text-gray-900">{selectedBill.category}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Issue Date</span>
                <span className="font-mono text-gray-700">
                  {formatDateShort(selectedBill.issueDate)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Due Date</span>
                <span className="font-mono text-gray-700">
                  {formatDateShort(selectedBill.dueDate)}
                </span>
              </div>
              {selectedBill.paidDate && (
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Paid Date</span>
                  <span className="font-mono text-emerald-700">
                    {formatDateShort(selectedBill.paidDate)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-gray-100">
                <p className="text-gray-500 mb-1">Description</p>
                <p className="text-gray-900 leading-relaxed">{selectedBill.description}</p>
              </div>
              {selectedBill.approverNote && (
                <div>
                  <p className="text-gray-500 mb-1">Approval Notes</p>
                  <p className="text-gray-700 leading-relaxed">{selectedBill.approverNote}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* New / Edit Bill Modal */}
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
                {editingBill ? `Edit ${editingBill.billNumber}` : 'Add Vendor Bill'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Bill Number
                  </label>
                  <input
                    type="text"
                    value={billNumber}
                    onChange={(e) => setBillNumber(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.DOC_NUMBER_MAX}
                    required
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as Exclude<BillStatus, 'paid'>)
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none"
                  >
                    <option value="draft">Draft</option>
                    <option value="approval">For Approval</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="overdue">Overdue</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Vendor Name
                </label>
                <input
                  type="text"
                  list="vendor-suggestions"
                  value={vendorName}
                  onChange={(e) => {
                    setVendorName(e.target.value);
                    const matched = vendors.find(
                      (v) => v.company.toLowerCase() === e.target.value.toLowerCase()
                    );
                    setContactId(matched?.id || '');
                  }}
                  maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                  required
                  placeholder="e.g. Vectra Design Cloud"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                />
                <datalist id="vendor-suggestions">
                  {vendors.map((v) => (
                    <option key={v.id} value={v.company} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.DESC_MAX}
                  required
                  placeholder="e.g. Design cloud seats or contractor payout"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                />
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
                    {BILL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={approverNote}
                  onChange={(e) => setApproverNote(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.APPROVER_NOTE_MAX}
                  placeholder="Approval or payment schedule note..."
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
                  disabled={busyId === 'saving'}
                  className="px-5 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 disabled:opacity-50 cursor-pointer"
                >
                  {busyId === 'saving' ? 'Saving...' : 'Save Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
