import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  Contact,
  Invoice,
  InvoiceTemplateId,
  StudioIconConfig,
  StudioProfile,
} from '../types/finance';
import {
  computeInvoiceTotals,
  downloadCSV,
  formatDateShort,
  formatINR,
} from '../utils/formatters';
import { downloadInvoicePdf } from '../utils/pdfInvoice';
import { KpiCard } from '../components/KpiCard';
import { EntityAvatar } from '../components/BrandMark';
import { Polished3DIcon } from '../components/Polished3DIcons';
import { InvoiceModal } from '../components/InvoiceModal';
import { InvoicePreviewModal } from '../components/InvoicePreviewModal';
import { InvoiceSheet } from '../components/InvoiceSheet';

interface InvoicesViewProps {
  profile: StudioProfile;
  invoices: Invoice[];
  contacts: Contact[];
  template: InvoiceTemplateId;
  studioIcon?: StudioIconConfig;
  onChangeTemplate: (tpl: InvoiceTemplateId) => void;
  initialSelectedId?: string | null;
  openCreateOnMount?: boolean;
  onConsumeCreateFlag?: () => void;
  onSaveInvoice: (
    data: Omit<Invoice, 'id' | 'ownerId'>,
    existingId?: string
  ) => Promise<void>;
  onMarkPaid: (invoice: Invoice) => Promise<void>;
  onSendReminder: (invoice: Invoice) => Promise<void>;
  onDeleteInvoice: (invoiceId: string) => Promise<void>;
  onNavigateContacts: () => void;
  onPdfDownloaded?: (invoiceNumber: string) => void;
}

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  profile,
  invoices,
  contacts,
  template,
  studioIcon,
  onChangeTemplate,
  initialSelectedId,
  openCreateOnMount,
  onConsumeCreateFlag,
  onSaveInvoice,
  onMarkPaid,
  onSendReminder,
  onDeleteInvoice,
  onNavigateContacts,
  onPdfDownloaded,
}) => {
  const [tab, setTab] = useState<'all' | 'due' | 'paid' | 'overdue' | 'draft'>('all');
  const [searchText, setSearchText] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId || invoices[0]?.id || null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const detailRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialSelectedId) setSelectedId(initialSelectedId);
  }, [initialSelectedId]);

  useEffect(() => {
    setConfirmDeleteId(null);
  }, [selectedId]);

  useEffect(() => {
    if (openCreateOnMount) {
      setEditingInvoice(null);
      setModalOpen(true);
      onConsumeCreateFlag?.();
    }
  }, [openCreateOnMount, onConsumeCreateFlag]);

  const sortedInvoices = useMemo(
    () => [...invoices].sort((a, b) => b.issueDate.localeCompare(a.issueDate)),
    [invoices]
  );

  const selectedInvoice = useMemo(
    () => sortedInvoices.find((i) => i.id === selectedId) || null,
    [sortedInvoices, selectedId]
  );

  const stats = useMemo(() => {
    const totalInvoiced = invoices.reduce((s, i) => s + i.total, 0);
    const totalPaid = invoices
      .filter((i) => i.status === 'paid')
      .reduce((s, i) => s + i.total, 0);
    const totalOverdue = invoices
      .filter((i) => i.status === 'overdue')
      .reduce((s, i) => s + i.total, 0);
    return { totalInvoiced, totalPaid, totalOverdue };
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return sortedInvoices.filter((inv) => {
      if (tab !== 'all' && inv.status !== tab) return false;
      if (
        q &&
        !inv.invoiceNumber.toLowerCase().includes(q) &&
        !inv.contactCompany.toLowerCase().includes(q) &&
        !inv.projectTitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sortedInvoices, tab, searchText]);

  const nextInvoiceNumber = useMemo(() => {
    let maxNum = 0;
    for (const inv of invoices) {
      const m = inv.invoiceNumber.match(/(\d+)$/);
      if (m) {
        const parsed = parseInt(m[1], 10);
        if (!Number.isNaN(parsed) && parsed > maxNum) maxNum = parsed;
      }
    }
    const nextNum = Math.max(maxNum + 1, invoices.length + 1);
    return `INV-${String(nextNum).padStart(4, '0')}`;
  }, [invoices]);

  const handleExportCSV = () => {
    downloadCSV(
      'finance-flow-invoices.csv',
      [
        'Invoice #',
        'Client',
        'Invoice Date',
        'Total (INR)',
        'Status',
      ],
      filtered.map((i) => [
        i.invoiceNumber,
        i.contactCompany,
        i.issueDate,
        i.total,
        i.status.toUpperCase(),
      ])
    );
  };

  const renderStatusLabel = (inv: Invoice) => {
    if (inv.status === 'paid') {
      return <span className="text-xs font-medium text-emerald-700">Paid</span>;
    }
    if (inv.status === 'overdue') {
      return <span className="text-xs font-medium text-red-600">Overdue</span>;
    }
    if (inv.status === 'draft') {
      return <span className="text-xs font-medium text-gray-500">Draft</span>;
    }
    return <span className="text-xs font-medium text-amber-700">Due</span>;
  };

  const selectedTotals = selectedInvoice
    ? computeInvoiceTotals(selectedInvoice.lineItems, 'none')
    : null;

  const selectedContactAddress = useMemo(() => {
    if (!selectedInvoice) return undefined;
    return contacts.find((c) => c.id === selectedInvoice.contactId)?.address;
  }, [contacts, selectedInvoice]);

  return (
    <>
      <div className="space-y-5 no-print">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Invoices</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Create studio invoices, preview templates, and track client payments
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingInvoice(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Invoice
            </button>
          </div>
        </div>

        {/* 3 KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <KpiCard
            title="Total Invoiced"
            value={formatINR(stats.totalInvoiced)}
            subtext={`${invoices.length} total invoices`}
            icon={<Polished3DIcon kind="invoices" size={26} />}
          />
          <KpiCard
            title="Paid"
            value={formatINR(stats.totalPaid)}
            subtext={`${invoices.filter((i) => i.status === 'paid').length} settled`}
            icon={<Polished3DIcon kind="revenue" size={26} />}
          />
          <KpiCard
            title="Overdue"
            value={formatINR(stats.totalOverdue)}
            subtext={`${invoices.filter((i) => i.status === 'overdue').length} requiring follow-up`}
            icon={<Polished3DIcon kind="outstanding" size={26} />}
            invertDelta
          />
        </div>

        {/* Split-Pane Table + Right Drawer */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div
            className={`${
              selectedInvoice ? 'xl:col-span-7' : 'xl:col-span-12'
            } bg-white border border-gray-200 rounded-xl overflow-hidden`}
          >
            {/* Filter Toolbar */}
            <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center p-0.5 bg-gray-100 rounded-lg overflow-x-auto">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'due', label: 'Due' },
                    { id: 'paid', label: 'Paid' },
                    { id: 'overdue', label: 'Overdue' },
                    { id: 'draft', label: 'Draft' },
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

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search invoice or client..."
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

            {/* Invoices Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/60 text-xs font-medium text-gray-500">
                    <th className="py-2.5 px-4">Invoice</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4">Invoice Date</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-[13px]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 px-4 text-center">
                        <p className="text-sm font-medium text-gray-700">
                          {invoices.length === 0 ? 'No invoices created yet' : 'No matching invoices'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {invoices.length === 0
                            ? 'Create your first studio invoice to preview templates and export A4 PDFs.'
                            : 'Try clearing your search or switching status tabs.'}
                        </p>
                        <div className="mt-4 flex items-center justify-center gap-2">
                          {(tab !== 'all' || searchText.trim()) && (
                            <button
                              type="button"
                              onClick={() => {
                                setTab('all');
                                setSearchText('');
                              }}
                              className="px-3.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                            >
                              Clear filters
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingInvoice(null);
                              setModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Create First Invoice
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filtered.map((inv) => {
                      const active = inv.id === selectedInvoice?.id;
                      return (
                        <tr
                          key={inv.id}
                          onClick={() => {
                            setSelectedId(inv.id);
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
                            active ? 'bg-gray-50' : 'hover:bg-gray-50/70'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <p className="font-mono text-xs font-semibold text-gray-900">
                              {inv.invoiceNumber}
                            </p>
                            <p className="text-xs text-gray-500 truncate max-w-[180px]">
                              {inv.lineItems[0]?.description || inv.projectTitle}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <EntityAvatar name={inv.contactCompany} size="sm" />
                              <span className="font-medium text-gray-900 truncate max-w-[140px]">
                                {inv.contactCompany}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-gray-600 whitespace-nowrap">
                            {formatDateShort(inv.issueDate)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-gray-900 whitespace-nowrap">
                            {formatINR(inv.total)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {renderStatusLabel(inv)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Split Detail Drawer */}
          {selectedInvoice && selectedTotals && (
            <div
              ref={detailRef}
              className="xl:col-span-5 bg-white border border-gray-200 rounded-xl p-5 space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-gray-500">Invoice</p>
                  <div className="flex items-center gap-2.5 mt-0.5">
                    <h2 className="text-base font-bold font-mono text-gray-900">
                      {selectedInvoice.invoiceNumber}
                    </h2>
                    <span aria-hidden="true" className="text-gray-300">·</span>
                    {renderStatusLabel(selectedInvoice)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded cursor-pointer"
                  aria-label="Close invoice detail"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Amount Hero & Actions */}
              <div className="pb-4 border-b border-gray-100">
                <p className="text-xs text-gray-500">
                  {selectedInvoice.status === 'paid' ? 'Amount Paid' : 'Amount Due'}
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
                  +{formatINR(selectedTotals.total, { decimals: 2 })}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {selectedInvoice.status === 'paid'
                    ? `Paid on ${formatDateShort(selectedInvoice.paidDate)}`
                    : `Invoice Date: ${formatDateShort(selectedInvoice.issueDate)}`}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {selectedInvoice.status !== 'paid' && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === selectedInvoice.id}
                        onClick={async () => {
                          setBusyId(selectedInvoice.id);
                          try {
                            await onSendReminder(selectedInvoice);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send Reminder
                      </button>
                      <button
                        type="button"
                        disabled={busyId === selectedInvoice.id}
                        onClick={async () => {
                          setBusyId(selectedInvoice.id);
                          try {
                            await onMarkPaid(selectedInvoice);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark as Paid
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadInvoicePdf(
                        selectedInvoice,
                        profile,
                        template,
                        studioIcon,
                        selectedContactAddress
                      );
                      onPdfDownloaded?.(selectedInvoice.invoiceNumber);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                  {selectedInvoice.status !== 'paid' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingInvoice(selectedInvoice);
                        setModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer"
                      aria-label="Edit invoice"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {confirmDeleteId === selectedInvoice.id ? (
                    <div className="inline-flex items-center gap-1.5 ml-auto">
                      <button
                        type="button"
                        disabled={busyId === selectedInvoice.id}
                        onClick={async () => {
                          setBusyId(selectedInvoice.id);
                          try {
                            await onDeleteInvoice(selectedInvoice.id);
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
                      onClick={() => setConfirmDeleteId(selectedInvoice.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer ml-auto"
                      aria-label="Delete invoice"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Customer</span>
                  <span className="font-medium text-gray-900 text-right">
                    {selectedInvoice.contactCompany}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Payment terms</span>
                  <span className="text-gray-900">{selectedInvoice.paymentTerms}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Invoice Date</span>
                  <span className="font-mono text-gray-700">
                    {formatDateShort(selectedInvoice.issueDate)}
                  </span>
                </div>
                {selectedInvoice.lastReminderDate && (
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-500">Last Reminder</span>
                    <span className="font-mono text-gray-700">
                      {formatDateShort(selectedInvoice.lastReminderDate)}
                    </span>
                  </div>
                )}
              </div>

              {/* Line Items Breakdown */}
              <div className="pt-4 border-t border-gray-100 space-y-2.5">
                <p className="text-xs font-medium text-gray-500">Invoice items</p>
                <div className="space-y-2">
                  {selectedInvoice.lineItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {item.description}
                        </p>
                        <p className="text-gray-500 font-mono mt-0.5">
                          {item.qty} × {formatINR(item.rate)}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums font-medium text-gray-900 shrink-0">
                        {formatINR(item.qty * item.rate)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-gray-100 space-y-1.5 text-xs">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(selectedTotals.subtotal, { decimals: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200 text-sm font-bold text-gray-900">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(selectedTotals.subtotal, { decimals: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Print-Only A4 Sheet */}
      {selectedInvoice && (
        <div className="hidden print-only-sheet">
          <InvoiceSheet
            invoice={selectedInvoice}
            profile={profile}
            template={template}
            studioIcon={studioIcon}
            contactAddress={selectedContactAddress}
          />
        </div>
      )}

      {/* Interactive Invoice Preview Modal */}
      <InvoicePreviewModal
        open={previewOpen}
        invoice={selectedInvoice}
        profile={profile}
        template={template}
        studioIcon={studioIcon}
        contactAddress={selectedContactAddress}
        onChangeTemplate={onChangeTemplate}
        onDownloadPdf={(tpl) => {
          if (!selectedInvoice) return;
          downloadInvoicePdf(
            selectedInvoice,
            profile,
            tpl,
            studioIcon,
            selectedContactAddress
          );
          onPdfDownloaded?.(selectedInvoice.invoiceNumber);
        }}
        onClose={() => setPreviewOpen(false)}
      />

      {/* Create / Edit Modal */}
      <InvoiceModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        contacts={contacts}
        profile={profile}
        existingInvoice={editingInvoice}
        nextInvoiceNumber={nextInvoiceNumber}
        template={template}
        onChangeTemplate={onChangeTemplate}
        onSave={onSaveInvoice}
        onNavigateContacts={onNavigateContacts}
      />
    </>
  );
};
