import React, { useEffect, useMemo, useState } from 'react';
import { Search, FileText, ArrowLeftRight, Receipt, Users, X } from 'lucide-react';
import { Bill, Contact, Invoice, NavSection, Transaction } from '../types/finance';
import { formatINR } from '../utils/formatters';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  invoices: Invoice[];
  transactions: Transaction[];
  bills: Bill[];
  contacts: Contact[];
  onNavigate: (section: NavSection, selectId?: string) => void;
}

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  open,
  onClose,
  invoices,
  transactions,
  bills,
  contacts,
  onNavigate,
}) => {
  const [queryText, setQueryText] = useState('');

  useEffect(() => {
    if (open) setQueryText('');
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const match = (s: string) => (q ? s.toLowerCase().includes(q) : true);

    return {
      invoices: invoices
        .filter(
          (i) =>
            match(i.invoiceNumber) ||
            match(i.contactCompany) ||
            match(i.projectTitle)
        )
        .slice(0, 4),
      transactions: transactions
        .filter(
          (t) =>
            match(t.title) ||
            match(t.subtitle) ||
            match(t.category) ||
            match(t.reference)
        )
        .slice(0, 4),
      bills: bills
        .filter(
          (b) =>
            match(b.billNumber) ||
            match(b.vendorName) ||
            match(b.description)
        )
        .slice(0, 3),
      contacts: contacts
        .filter(
          (c) =>
            match(c.name) ||
            match(c.company) ||
            match(c.state)
        )
        .slice(0, 3),
    };
  }, [queryText, invoices, transactions, bills, contacts]);

  if (!open) return null;

  const hasAny =
    results.invoices.length +
      results.transactions.length +
      results.bills.length +
      results.contacts.length >
    0;

  return (
    <div
      className="fixed inset-0 z-50 bg-gray-900/35 backdrop-blur-[1px] flex items-start justify-center pt-20 px-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search invoices, clients, bills, or transactions..."
            className="w-full text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 rounded cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-100">
          {!hasAny && (
            <div className="py-10 text-center text-sm text-gray-500">
              No matching records found for “{queryText}”.
            </div>
          )}

          {results.invoices.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 py-1 text-xs font-medium text-gray-400">Invoices</p>
              {results.invoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => {
                    onNavigate('invoices', inv.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-gray-50 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {inv.invoiceNumber} · {inv.contactCompany}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{inv.projectTitle}</p>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-medium text-gray-900 shrink-0">
                    {formatINR(inv.total)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.transactions.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 py-1 text-xs font-medium text-gray-400">Transactions</p>
              {results.transactions.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => {
                    onNavigate('transactions', tx.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-gray-50 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ArrowLeftRight className="w-4 h-4 text-gray-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{tx.title}</p>
                      <p className="text-xs text-gray-500 truncate">
                        {tx.category} · {tx.date}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono tabular-nums font-medium shrink-0 ${
                      tx.type === 'income' ? 'text-emerald-600' : 'text-gray-900'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatINR(tx.amount)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.bills.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 py-1 text-xs font-medium text-gray-400">Bills</p>
              {results.bills.map((bill) => (
                <button
                  key={bill.id}
                  type="button"
                  onClick={() => {
                    onNavigate('bills', bill.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-gray-50 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Receipt className="w-4 h-4 text-gray-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {bill.billNumber} · {bill.vendorName}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{bill.description}</p>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-medium text-gray-900 shrink-0">
                    {formatINR(bill.amount)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.contacts.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 py-1 text-xs font-medium text-gray-400">Contacts</p>
              {results.contacts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onNavigate('contacts', c.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-gray-50 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Users className="w-4 h-4 text-gray-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{c.company}</p>
                      <p className="text-xs text-gray-500 truncate">
                        {c.name} · {c.type === 'client' ? 'Client' : 'Vendor'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-500 shrink-0">
                    {c.state || '—'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
