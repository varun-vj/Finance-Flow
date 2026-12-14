/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Calendar,
  LogOut,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import {
  Bill,
  BillStatus,
  Contact,
  DateRangeKey,
  Invoice,
  InvoiceTemplateId,
  NavSection,
  StudioIconConfig,
  StudioIconId,
  StudioProfile,
  ToastMessage,
  Transaction,
  TransactionStatus,
} from './types/finance';
import {
  clearAllWorkspaceData,
  deleteBill,
  deleteContact,
  deleteInvoice,
  deleteTransaction,
  ensureUserWorkspace,
  markBillPaid,
  markInvoicePaid,
  recordInvoiceReminder,
  resetSampleData,
  saveBill,
  saveContact,
  saveInvoice,
  saveTransaction,
  updateBillStatus,
  updateStudioProfile,
  updateTransactionStatus,
} from './services/studioService';
import { formatINR } from './utils/formatters';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGateScreen } from './components/AuthGateScreen';
import { BrandMark, StudioProfileIcon } from './components/BrandMark';
import { Polished3DIcon, PolishedIconKind } from './components/Polished3DIcons';
import { ToastHost } from './components/ToastHost';
import { CommandSearchModal } from './components/CommandSearchModal';
import { OverviewView } from './views/OverviewView';
import { TransactionsView } from './views/TransactionsView';
import { InvoicesView } from './views/InvoicesView';
import { BillsView } from './views/BillsView';
import { CashFlowView } from './views/CashFlowView';
import { ReportsView } from './views/ReportsView';
import { ContactsView } from './views/ContactsView';
import { SettingsView } from './views/SettingsView';

const NAV_ITEMS: { id: NavSection; label: string; iconKind: PolishedIconKind }[] = [
  { id: 'overview', label: 'Overview', iconKind: 'overview' },
  { id: 'transactions', label: 'Transactions', iconKind: 'transactions' },
  { id: 'invoices', label: 'Invoices', iconKind: 'invoices' },
  { id: 'bills', label: 'Bills', iconKind: 'bills' },
  { id: 'cashflow', label: 'Cash Flow', iconKind: 'cashflow' },
  { id: 'reports', label: 'Reports', iconKind: 'reports' },
  { id: 'contacts', label: 'Contacts', iconKind: 'contacts' },
];

const VALID_TEMPLATES: InvoiceTemplateId[] = [
  'swiss_mono',
  'swiss_grid',
  'minimal',
  'editorial',
  'emerald',
];

const VALID_ICON_PRESETS: StudioIconId[] = [
  'arch',
  'prism',
  'cube',
  'orb',
  'wave',
  'monogram',
];

function FinanceFlowShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [workspaceReady, setWorkspaceReady] = useState(false);

  const [profile, setProfile] = useState<StudioProfile | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRangeKey>('fy_2026_27');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [createInvoiceRequested, setCreateInvoiceRequested] = useState(false);
  const [createTransactionRequested, setCreateTransactionRequested] = useState(false);
  const [invoiceTemplate, setInvoiceTemplate] = useState<InvoiceTemplateId>(() => {
    try {
      const saved = localStorage.getItem('finance_flow_invoice_template');
      if (saved && VALID_TEMPLATES.includes(saved as InvoiceTemplateId)) {
        return saved as InvoiceTemplateId;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'swiss_mono';
  });
  const [studioIcon, setStudioIcon] = useState<StudioIconConfig>(() => {
    try {
      const raw = localStorage.getItem('finance_flow_studio_icon');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StudioIconConfig>;
        if (parsed.presetId && VALID_ICON_PRESETS.includes(parsed.presetId)) {
          return {
            presetId: parsed.presetId,
            customDataUrl: typeof parsed.customDataUrl === 'string' ? parsed.customDataUrl : '',
          };
        }
      }
    } catch {
      // Ignore storage access errors
    }
    return { presetId: 'arch', customDataUrl: '' };
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const handleChangeTemplate = useCallback((tpl: InvoiceTemplateId) => {
    setInvoiceTemplate(tpl);
    try {
      localStorage.setItem('finance_flow_invoice_template', tpl);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleChangeStudioIcon = useCallback((cfg: StudioIconConfig) => {
    setStudioIcon(cfg);
    try {
      localStorage.setItem('finance_flow_studio_icon', JSON.stringify(cfg));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  // Keyboard shortcut Cmd/Ctrl + K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Auth Gate Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setWorkspaceReady(false);
        setProfile(null);
        setContacts([]);
        setInvoices([]);
        setBills([]);
        setTransactions([]);
      }
    });
    return unsub;
  }, []);

  // Initialize Workspace & Attach Scoped Firestore Listeners
  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid || !user) return;

    let cancelled = false;
    let unsubs: (() => void)[] = [];

    (async () => {
      try {
        const initialProfile = await ensureUserWorkspace(uid, user);
        if (cancelled) return;
        setProfile(initialProfile);
        setWorkspaceReady(true);

        const unsubProfile = onSnapshot(
          doc(db, 'users', uid),
          (snap) => {
            if (snap.exists()) {
              setProfile({ id: snap.id, ...(snap.data() as Omit<StudioProfile, 'id'>) });
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
        );

        const unsubContacts = onSnapshot(
          query(collection(db, 'users', uid, 'contacts'), where('ownerId', '==', uid), limit(150)),
          (snap) => {
            setContacts(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Contact, 'id'>) }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/contacts`)
        );

        const unsubInvoices = onSnapshot(
          query(collection(db, 'users', uid, 'invoices'), where('ownerId', '==', uid), limit(150)),
          (snap) => {
            setInvoices(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invoice, 'id'>) }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/invoices`)
        );

        const unsubBills = onSnapshot(
          query(collection(db, 'users', uid, 'bills'), where('ownerId', '==', uid), limit(150)),
          (snap) => {
            setBills(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Bill, 'id'>) }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/bills`)
        );

        const unsubTx = onSnapshot(
          query(
            collection(db, 'users', uid, 'transactions'),
            where('ownerId', '==', uid),
            limit(200)
          ),
          (snap) => {
            setTransactions(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Transaction, 'id'>) }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/transactions`)
        );

        unsubs = [unsubProfile, unsubContacts, unsubInvoices, unsubBills, unsubTx];
      } catch (err) {
        console.error(err);
        pushToast(
          'Workspace error',
          err instanceof Error ? err.message : 'Unable to sync studio data.',
          'error'
        );
      }
    })();

    return () => {
      cancelled = true;
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, user, pushToast]);

  const handleNavigate = (section: NavSection, selectId?: string) => {
    setActiveNav(section);
    setSelectedRecordId(selectId || null);
    setMobileMenuOpen(false);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <BrandMark size={26} />
          <span>Loading Finance Flow...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGateScreen />;
  }

  if (!workspaceReady || !profile) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex">
        <aside className="hidden lg:block w-[248px] border-r border-gray-200 bg-white p-5 space-y-4">
          <div className="h-7 w-36 bg-gray-100 rounded animate-pulse" />
          <div className="h-11 w-full bg-gray-100 rounded-xl animate-pulse" />
          <div className="space-y-2 pt-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-9 w-full bg-gray-100 rounded-lg animate-pulse" />
            ))}
          </div>
        </aside>
        <main className="flex-1 p-6 space-y-5">
          <div className="h-10 w-64 bg-gray-200/70 rounded-lg animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-28 bg-white border border-gray-200 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-64 bg-white border border-gray-200 rounded-xl animate-pulse" />
        </main>
      </div>
    );
  }

  const uid = user.uid;

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-gray-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-900/35 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[248px] shrink-0 bg-white border-r border-gray-200 flex flex-col justify-between transition-transform duration-200 no-print ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-5 overflow-y-auto">
          {/* Brand */}
          <div className="flex items-center justify-between px-1.5 pt-1">
            <div className="flex items-center gap-2.5">
              <BrandMark size={26} />
              <span className="text-[17px] font-bold tracking-tight text-gray-900 font-display whitespace-nowrap">
                Finance Flow
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-gray-400 hover:text-gray-600 p-1 rounded cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Active Studio Card */}
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            className="group w-full flex items-center gap-2.5 px-3 py-2.5 bg-[#F8F9FA] border border-gray-200 rounded-xl text-left hover:bg-gray-100/70 transition-colors cursor-pointer"
          >
            <StudioProfileIcon
              config={studioIcon}
              studioName={profile.studioName}
              size={34}
              variant="ui"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-gray-900 truncate">
                {profile.studioName}
              </p>
              <p className="text-[11px] text-gray-500 truncate">
                INR · Design Studio
              </p>
            </div>
          </button>

          {/* Nav Links */}
          <nav className="space-y-1" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`group w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-gray-100 text-gray-900 font-semibold'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Polished3DIcon kind={item.iconKind} size={22} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Settings & Sign Out */}
        <div className="p-4 border-t border-gray-200 space-y-1">
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            className={`group w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
              activeNav === 'settings'
                ? 'bg-gray-100 text-gray-900 font-semibold'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <Polished3DIcon kind="settings" size={22} />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={() => signOut(auth)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-gray-500 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-xs border-b border-gray-200 px-4 lg:px-7 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center justify-between gap-4 w-full max-w-sm px-3 py-1.5 text-xs text-gray-500 bg-[#F8F9FA] border border-gray-200 rounded-lg hover:border-gray-300 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span>Search invoices, clients, bills...</span>
              </span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-gray-500 bg-white border border-gray-200 rounded">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 pointer-events-none" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
                aria-label="Date range filter"
                className="pl-8 pr-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:border-gray-300 focus:outline-none cursor-pointer"
              >
                <option value="this_month">This Month</option>
                <option value="last_30_days">Last 30 Days</option>
                <option value="this_quarter">This Quarter</option>
                <option value="fy_2026_27">FY 2026–27</option>
                <option value="all_time">All Time</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              className="group flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              title={user.email || 'Studio profile'}
            >
              <StudioProfileIcon
                config={studioIcon}
                studioName={profile.studioName}
                size={28}
                variant="ui"
              />
              <span className="hidden md:inline text-xs font-medium text-gray-700 max-w-[120px] truncate">
                {profile.ownerName}
              </span>
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 p-4 lg:p-7 max-w-[1380px] w-full mx-auto">
          {activeNav === 'overview' && (
            <OverviewView
              profile={profile}
              transactions={transactions}
              invoices={invoices}
              dateRange={dateRange}
              onNavigate={(sec) => handleNavigate(sec)}
              onQuickNewInvoice={() => {
                setCreateInvoiceRequested(true);
                handleNavigate('invoices');
              }}
              onQuickNewTransaction={() => {
                setCreateTransactionRequested(true);
                handleNavigate('transactions');
              }}
            />
          )}

          {activeNav === 'transactions' && (
            <TransactionsView
              profile={profile}
              transactions={transactions}
              dateRange={dateRange}
              initialSelectedId={selectedRecordId}
              openCreateOnMount={createTransactionRequested}
              onConsumeCreateFlag={() => setCreateTransactionRequested(false)}
              onSaveTransaction={async (data, existingId) => {
                await saveTransaction(uid, data, existingId);
                pushToast(
                  existingId ? 'Transaction updated' : 'Transaction logged',
                  `${data.title} · ${formatINR(data.amount)}`
                );
              }}
              onUpdateStatus={async (txId, status: TransactionStatus) => {
                await updateTransactionStatus(uid, txId, status);
                pushToast('Status updated', `Marked as ${status}.`);
              }}
              onDeleteTransaction={async (txId) => {
                await deleteTransaction(uid, txId);
                pushToast('Transaction deleted', undefined, 'info');
              }}
              onPdfDownloaded={(label) =>
                pushToast('Receipt PDF downloaded', `Saved PDF receipt for ${label}.`)
              }
            />
          )}

          {activeNav === 'invoices' && (
            <InvoicesView
              profile={profile}
              invoices={invoices}
              contacts={contacts}
              template={invoiceTemplate}
              studioIcon={studioIcon}
              onChangeTemplate={handleChangeTemplate}
              initialSelectedId={selectedRecordId}
              openCreateOnMount={createInvoiceRequested}
              onConsumeCreateFlag={() => setCreateInvoiceRequested(false)}
              onSaveInvoice={async (data, existingId) => {
                const id = await saveInvoice(uid, data, existingId);
                setSelectedRecordId(id);
                pushToast(
                  existingId ? 'Invoice updated' : 'Invoice created',
                  `${data.invoiceNumber} · ${formatINR(data.total)}`
                );
              }}
              onMarkPaid={async (inv) => {
                await markInvoicePaid(uid, inv);
                pushToast(
                  'Invoice marked as Paid',
                  `${formatINR(inv.total)} recorded in Transactions.`
                );
              }}
              onSendReminder={async (inv) => {
                const reminderText = `Hi ${inv.contactName}, gentle reminder for ${inv.invoiceNumber} dated ${inv.issueDate} of ${formatINR(inv.total)}. You can settle via UPI (${profile.upiId}) or ${profile.bankDetails}. — ${profile.studioName}`;
                try {
                  await navigator.clipboard.writeText(reminderText);
                } catch {
                  // Clipboard fallback handled silently
                }
                await recordInvoiceReminder(uid, inv.id);
                pushToast(
                  'Reminder copied & logged',
                  `Payment reminder for ${inv.invoiceNumber} copied to clipboard.`
                );
              }}
              onDeleteInvoice={async (invId) => {
                await deleteInvoice(uid, invId);
                pushToast('Invoice deleted', undefined, 'info');
              }}
              onNavigateContacts={() => handleNavigate('contacts')}
              onPdfDownloaded={(invNum) =>
                pushToast('Invoice PDF downloaded', `Saved ${invNum} as A4 PDF.`)
              }
            />
          )}

          {activeNav === 'bills' && (
            <BillsView
              bills={bills}
              contacts={contacts}
              initialSelectedId={selectedRecordId}
              onSaveBill={async (data, existingId) => {
                const id = await saveBill(uid, data, existingId);
                setSelectedRecordId(id);
                pushToast(
                  existingId ? 'Bill updated' : 'Bill added',
                  `${data.billNumber} · ${formatINR(data.amount)}`
                );
              }}
              onUpdateStatus={async (billId, status: Exclude<BillStatus, 'paid'>, note) => {
                await updateBillStatus(uid, billId, status, note);
                pushToast('Bill updated', `Status changed to ${status}.`);
              }}
              onMarkPaid={async (bill) => {
                await markBillPaid(uid, bill);
                pushToast(
                  'Bill marked as Paid',
                  `${formatINR(bill.amount)} logged as an Expense transaction.`
                );
              }}
              onDeleteBill={async (billId) => {
                await deleteBill(uid, billId);
                pushToast('Bill deleted', undefined, 'info');
              }}
            />
          )}

          {activeNav === 'cashflow' && (
            <CashFlowView
              profile={profile}
              transactions={transactions}
              invoices={invoices}
              bills={bills}
              dateRange={dateRange}
              onNavigate={handleNavigate}
            />
          )}

          {activeNav === 'reports' && (
            <ReportsView
              transactions={transactions}
              invoices={invoices}
              bills={bills}
              dateRange={dateRange}
            />
          )}

          {activeNav === 'contacts' && (
            <ContactsView
              contacts={contacts}
              invoices={invoices}
              bills={bills}
              onSaveContact={async (data, existingId) => {
                await saveContact(uid, data, existingId);
                pushToast(
                  existingId ? 'Contact updated' : 'Contact added',
                  `${data.company} (${data.type})`
                );
              }}
              onDeleteContact={async (contactId) => {
                await deleteContact(uid, contactId);
                pushToast('Contact deleted', undefined, 'info');
              }}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              profile={profile}
              template={invoiceTemplate}
              studioIcon={studioIcon}
              onChangeTemplate={(tpl) => {
                handleChangeTemplate(tpl);
                pushToast('Template updated', 'Default invoice template updated.');
              }}
              onChangeStudioIcon={(cfg) => {
                handleChangeStudioIcon(cfg);
                pushToast('Studio icon updated', 'Applied across your workspace & invoices.');
              }}
              onSaveProfile={async (updates) => {
                await updateStudioProfile(uid, updates);
                pushToast('Settings saved', 'Studio & invoice details updated.');
              }}
              onResetSampleData={async () => {
                await resetSampleData(uid, user);
                pushToast(
                  'Sample data restored',
                  'Loaded fresh freelance design studio records.'
                );
              }}
              onClearAllData={async () => {
                await clearAllWorkspaceData(uid);
                pushToast(
                  'Workspace cleared',
                  'All sample records removed. Ready for live studio data.',
                  'info'
                );
              }}
            />
          )}
        </main>
      </div>

      {/* Global Search Modal */}
      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        invoices={invoices}
        transactions={transactions}
        bills={bills}
        contacts={contacts}
        onNavigate={handleNavigate}
      />

      {/* Non-blocking Toasts */}
      <ToastHost
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FinanceFlowShell />
    </ErrorBoundary>
  );
}
