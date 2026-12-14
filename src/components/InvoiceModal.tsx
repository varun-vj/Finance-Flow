import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  Contact,
  Invoice,
  INVOICE_TEMPLATES,
  InvoiceLineItem,
  InvoiceStatus,
  InvoiceTemplateId,
  StudioProfile,
} from '../types/finance';
import {
  computeInvoiceTotals,
  formatINR,
  todayISO,
} from '../utils/formatters';

interface InvoiceModalProps {
  open: boolean;
  onClose: () => void;
  contacts: Contact[];
  profile: StudioProfile;
  existingInvoice?: Invoice | null;
  nextInvoiceNumber: string;
  template?: InvoiceTemplateId;
  onChangeTemplate?: (tpl: InvoiceTemplateId) => void;
  onSave: (
    data: Omit<Invoice, 'id' | 'ownerId'>,
    existingId?: string
  ) => Promise<void>;
  onNavigateContacts: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  open,
  onClose,
  contacts,
  profile,
  existingInvoice,
  nextInvoiceNumber,
  template = 'swiss_mono',
  onChangeTemplate,
  onSave,
  onNavigateContacts,
}) => {
  const clients = useMemo(
    () => contacts.filter((c) => c.type === 'client'),
    [contacts]
  );

  const [invoiceNumber, setInvoiceNumber] = useState(nextInvoiceNumber);
  const [contactId, setContactId] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(todayISO());
  const [paymentTerms, setPaymentTerms] = useState('Net 14');
  const [status, setStatus] = useState<InvoiceStatus>('due');
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([
    {
      description: 'UI/UX Design & Prototyping',
      sacCode: '',
      qty: 1,
      rate: 50000,
      gstRate: 0,
    },
  ]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (existingInvoice) {
      setInvoiceNumber(existingInvoice.invoiceNumber);
      setContactId(existingInvoice.contactId);
      setProjectTitle(existingInvoice.projectTitle);
      setInvoiceDate(existingInvoice.issueDate);
      setPaymentTerms(existingInvoice.paymentTerms);
      setStatus(existingInvoice.status);
      setNotes(existingInvoice.notes);
      setLineItems(
        existingInvoice.lineItems.length > 0
          ? existingInvoice.lineItems.map((l) => ({ ...l, sacCode: '', gstRate: 0 }))
          : [{ description: '', sacCode: '', qty: 1, rate: 0, gstRate: 0 }]
      );
    } else {
      const firstClient = clients[0];
      const today = todayISO();
      const termsDays = firstClient?.paymentTermsDays ?? profile.defaultPaymentTermsDays ?? 14;
      setInvoiceNumber(nextInvoiceNumber);
      setContactId(firstClient?.id || '');
      setProjectTitle('');
      setInvoiceDate(today);
      setPaymentTerms(`Net ${termsDays}`);
      setStatus('due');
      setNotes('');
      setLineItems([
        {
          description: 'UI/UX Design & Consultation',
          sacCode: '',
          qty: 1,
          rate: 50000,
          gstRate: 0,
        },
      ]);
    }
  }, [open, existingInvoice, nextInvoiceNumber, clients, profile]);

  const selectedClient = useMemo(
    () => contacts.find((c) => c.id === contactId) || null,
    [contacts, contactId]
  );

  const handleClientChange = (newId: string) => {
    setContactId(newId);
    const client = contacts.find((c) => c.id === newId);
    if (client) {
      setPaymentTerms(`Net ${client.paymentTermsDays}`);
    }
  };

  const totals = useMemo(
    () => computeInvoiceTotals(lineItems, 'none'),
    [lineItems]
  );

  if (!open) return null;

  const handleAddLine = () => {
    if (lineItems.length >= BLUEPRINT_LIMITS.LINE_ITEMS_MAX) return;
    setLineItems((prev) => [
      ...prev,
      {
        description: '',
        sacCode: '',
        qty: 1,
        rate: 0,
        gstRate: 0,
      },
    ]);
  };

  const handleUpdateLine = (
    idx: number,
    patch: Partial<InvoiceLineItem>
  ) => {
    setLineItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveLine = (idx: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedClient) {
      setErrorMsg('Please select a client contact first.');
      return;
    }
    if (!invoiceNumber.trim()) {
      setErrorMsg('Invoice number is required.');
      return;
    }
    const cleanItems = lineItems
      .filter((l) => l.description.trim().length > 0)
      .map((l) => ({ ...l, sacCode: '', gstRate: 0 }));
    if (cleanItems.length === 0) {
      setErrorMsg('Add at least one line item with a description.');
      return;
    }

    const listTitle = projectTitle.trim() || cleanItems[0].description;

    setSaving(true);
    try {
      await onSave(
        {
          invoiceNumber: invoiceNumber.trim(),
          contactId: selectedClient.id,
          contactName: selectedClient.name,
          contactCompany: selectedClient.company,
          contactGstin: '',
          contactState: selectedClient.state,
          projectTitle: listTitle,
          issueDate: invoiceDate,
          dueDate: invoiceDate,
          paymentTerms: paymentTerms.trim() || 'Net 14',
          gstMode: 'none',
          lineItems: cleanItems,
          subtotal: totals.subtotal,
          taxTotal: 0,
          total: totals.subtotal,
          status,
          notes: notes.trim(),
          paidDate: status === 'paid' ? todayISO() : existingInvoice?.paidDate || '',
          lastReminderDate: existingInvoice?.lastReminderDate || '',
          linkedTransactionId: existingInvoice?.linkedTransactionId || '',
        },
        existingInvoice?.id
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save invoice.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-[1px] flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white border border-gray-200 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              {existingInvoice ? `Edit ${existingInvoice.invoiceNumber}` : 'Create Invoice'}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Freelance design invoice in INR ({profile.studioName})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 rounded cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {errorMsg}
            </div>
          )}

          {clients.length === 0 ? (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between gap-4">
              <p className="text-sm text-gray-700">
                Add at least one client in Contacts before creating an invoice.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateContacts();
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Go to Contacts
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Client
                  </label>
                  <select
                    value={contactId}
                    onChange={(e) => handleClientChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-gray-400"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.company} ({c.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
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
                    onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-gray-400"
                  >
                    <option value="draft">Draft</option>
                    <option value="due">Due</option>
                    <option value="overdue">Overdue</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Invoice Date
                  </label>
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Payment Terms
                  </label>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    maxLength={40}
                    placeholder="e.g. Net 14 or 50% Advance"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Invoice Template
                  </label>
                  <select
                    value={template}
                    onChange={(e) =>
                      onChangeTemplate?.(e.target.value as InvoiceTemplateId)
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-gray-400 cursor-pointer"
                  >
                    {INVOICE_TEMPLATES.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    List Label (Optional)
                  </label>
                  <input
                    type="text"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    placeholder="e.g. Brand Retainer"
                    maxLength={BLUEPRINT_LIMITS.PROJECT_MAX}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-gray-700">
                    Invoice Line Items
                  </label>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-700 hover:text-gray-900 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add item
                  </button>
                </div>

                <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-200">
                  <div className="hidden sm:grid grid-cols-12 gap-2.5 px-3 py-2 bg-gray-50 text-[11px] font-medium text-gray-500">
                    <span className="col-span-6">Service Description</span>
                    <span className="col-span-2 text-right">Qty</span>
                    <span className="col-span-2 text-right">Rate (₹)</span>
                    <span className="col-span-1 text-right">Total</span>
                    <span className="col-span-1" />
                  </div>
                  {lineItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 grid grid-cols-12 gap-2.5 items-center bg-white"
                    >
                      <div className="col-span-12 sm:col-span-6">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            handleUpdateLine(idx, { description: e.target.value })
                          }
                          placeholder="Service description"
                          maxLength={BLUEPRINT_LIMITS.LINE_ITEM_DESC_MAX}
                          required
                          className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          min={0.5}
                          step="any"
                          value={item.qty}
                          onChange={(e) =>
                            handleUpdateLine(idx, { qty: Number(e.target.value) })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono text-right border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-2">
                        <input
                          type="number"
                          min={0}
                          value={item.rate}
                          onChange={(e) =>
                            handleUpdateLine(idx, { rate: Number(e.target.value) })
                          }
                          placeholder="Rate ₹"
                          className="w-full px-2.5 py-1.5 text-xs font-mono text-right border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 text-right font-mono tabular-nums text-xs font-medium text-gray-800 truncate">
                        {formatINR((Number(item.qty) || 0) * (Number(item.rate) || 0))}
                      </div>
                      <div className="col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          disabled={lineItems.length <= 1}
                          className="p-1.5 text-gray-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Notes / Payment Instructions
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.INVOICE_NOTES_MAX}
                    placeholder="Milestone scope, delivery link, or payment instructions..."
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                  />
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums font-medium">
                      {formatINR(totals.subtotal, { decimals: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200 text-sm font-bold text-gray-900">
                    <span>Total Invoice</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(totals.subtotal, { decimals: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="pt-3 border-t border-gray-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || clients.length === 0}
              className="px-5 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : existingInvoice ? 'Save Changes' : 'Create Invoice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
