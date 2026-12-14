import React, { useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import {
  Bill,
  BLUEPRINT_LIMITS,
  Contact,
  ContactType,
  Invoice,
} from '../types/finance';
import { formatINR } from '../utils/formatters';
import { EntityAvatar } from '../components/BrandMark';

interface ContactsViewProps {
  contacts: Contact[];
  invoices: Invoice[];
  bills: Bill[];
  onSaveContact: (
    data: Omit<Contact, 'id' | 'ownerId'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteContact: (contactId: string) => Promise<void>;
}

export const ContactsView: React.FC<ContactsViewProps> = ({
  contacts,
  invoices,
  bills,
  onSaveContact,
  onDeleteContact,
}) => {
  const [tab, setTab] = useState<'all' | ContactType>('all');
  const [searchText, setSearchText] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [type, setType] = useState<ContactType>('client');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('Karnataka');
  const [address, setAddress] = useState('');
  const [paymentTermsDays, setPaymentTermsDays] = useState(14);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const openModal = (existing?: Contact) => {
    setErrorMsg('');
    if (existing) {
      setEditing(existing);
      setName(existing.name);
      setCompany(existing.company);
      setType(existing.type);
      setEmail(existing.email);
      setPhone(existing.phone);
      setState(existing.state || 'Karnataka');
      setAddress(existing.address);
      setPaymentTermsDays(existing.paymentTermsDays);
      setNotes(existing.notes);
    } else {
      setEditing(null);
      setName('');
      setCompany('');
      setType('client');
      setEmail('');
      setPhone('');
      setState('Karnataka');
      setAddress('');
      setPaymentTermsDays(14);
      setNotes('');
    }
    setModalOpen(true);
  };

  const volumeByContact = useMemo(() => {
    const map = new Map<string, number>();
    for (const inv of invoices) {
      map.set(inv.contactId, (map.get(inv.contactId) || 0) + inv.total);
    }
    for (const bill of bills) {
      if (bill.contactId) {
        map.set(bill.contactId, (map.get(bill.contactId) || 0) + bill.amount);
      }
    }
    return map;
  }, [invoices, bills]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return contacts.filter((c) => {
      if (tab !== 'all' && c.type !== tab) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.company.toLowerCase().includes(q) &&
        !c.state.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [contacts, tab, searchText]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !company.trim()) {
      setErrorMsg('Contact name and company/studio name are required.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      await onSaveContact(
        {
          name: name.trim(),
          company: company.trim(),
          type,
          email: email.trim(),
          phone: phone.trim(),
          gstin: '',
          state: state.trim() || 'Karnataka',
          address: address.trim(),
          paymentTermsDays: Number(paymentTermsDays) || 14,
          notes: notes.trim(),
        },
        editing?.id
      );
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save contact.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Contacts</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Design studio clients, subcontractors, and software vendors
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Contact
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-0.5 bg-gray-100 rounded-lg">
            {(
              [
                { id: 'all', label: `All (${contacts.length})` },
                {
                  id: 'client',
                  label: `Clients (${contacts.filter((c) => c.type === 'client').length})`,
                },
                {
                  id: 'vendor',
                  label: `Vendors (${contacts.filter((c) => c.type === 'vendor').length})`,
                },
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
              placeholder="Search name, company, location..."
              className="pl-8 pr-7 py-1.5 text-xs bg-white border border-gray-200 rounded-lg w-56 focus:outline-none focus:border-gray-400"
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

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/60 text-xs font-medium text-gray-500">
                <th className="py-2.5 px-4">Company / Contact</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Location</th>
                <th className="py-2.5 px-4">Terms</th>
                <th className="py-2.5 px-4 text-right">Volume</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center">
                    <p className="text-sm font-medium text-gray-700">
                      {contacts.length === 0 ? 'No contacts added yet' : 'No matching contacts'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {contacts.length === 0
                        ? 'Add a design client or contractor vendor to start invoicing.'
                        : 'Clear your search or switch role tabs.'}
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
                        onClick={() => openModal()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add First Contact
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <EntityAvatar name={c.company} size="sm" />
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">{c.company}</p>
                          <p className="text-xs text-gray-500 truncate">
                            {c.name} · {c.email || c.phone || 'No email'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 capitalize text-gray-600">{c.type}</td>
                    <td className="py-3 px-4 text-xs text-gray-600">
                      {c.state || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-gray-600">
                      Net {c.paymentTermsDays}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-gray-900">
                      {formatINR(volumeByContact.get(c.id) || 0)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === c.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteContact(c.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 text-[11px] font-medium text-white bg-red-600 rounded hover:bg-red-700 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-[11px] font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openModal(c)}
                            className="p-1.5 text-gray-500 hover:text-gray-900 rounded hover:bg-gray-100 cursor-pointer"
                            aria-label={`Edit ${c.company}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(c.id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50 ml-1 cursor-pointer"
                            aria-label={`Delete ${c.company}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Contact Modal */}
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
                {editing ? `Edit ${editing.company}` : 'Add Client or Vendor'}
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

              <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-lg">
                {(['client', 'vendor'] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setType(role)}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                      type === role
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Company / Studio Name
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.PHONE_MAX}
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  State / Location
                </label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.STATE_MAX}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Billing Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.ADDRESS_MAX}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Terms (Days)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={paymentTermsDays}
                    onChange={(e) => setPaymentTermsDays(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
                  />
                </div>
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
                  {saving ? 'Saving...' : 'Save Contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
