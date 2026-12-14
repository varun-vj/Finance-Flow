import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  Bill,
  BillStatus,
  BLUEPRINT_LIMITS,
  Contact,
  Invoice,
  StudioProfile,
  Transaction,
  TransactionStatus,
} from '../types/finance';
import {
  buildDefaultStudioProfile,
  buildSampleStudioDataset,
} from '../data/sampleStudioData';
import { todayISO } from '../utils/formatters';

function clip(val: string, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function ensureUserWorkspace(
  uid: string,
  user: User
): Promise<StudioProfile> {
  const userPath = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const data = snap.data() as Omit<StudioProfile, 'id'>;
      return { id: snap.id, ...data };
    }

    const profileData = buildDefaultStudioProfile(uid, user.displayName, user.email);
    const dataset = buildSampleStudioDataset(uid);

    const baseBatch = writeBatch(db);
    baseBatch.set(userRef, {
      ...profileData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const c of dataset.contacts) {
      const { id: contactDocId, ...contactData } = c;
      baseBatch.set(doc(db, 'users', uid, 'contacts', contactDocId), {
        ...contactData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await baseBatch.commit();

    const ledgerBatch = writeBatch(db);
    for (const inv of dataset.invoices) {
      const { id: invDocId, ...invData } = inv;
      ledgerBatch.set(doc(db, 'users', uid, 'invoices', invDocId), {
        ...invData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const b of dataset.bills) {
      const { id: billDocId, ...billData } = b;
      ledgerBatch.set(doc(db, 'users', uid, 'bills', billDocId), {
        ...billData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const tx of dataset.transactions) {
      const { id: txDocId, ...txData } = tx;
      ledgerBatch.set(doc(db, 'users', uid, 'transactions', txDocId), {
        ...txData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await ledgerBatch.commit();

    return { id: uid, ...profileData };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

async function deleteSubcollectionDocs(uid: string, sub: string): Promise<void> {
  const colPath = `users/${uid}/${sub}`;
  const q = query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(250));
  const snap = await getDocs(q);
  if (snap.empty) return;
  const batch = writeBatch(db);
  snap.docs.forEach((d) => batch.delete(d.ref));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, colPath);
  }
}

export async function resetSampleData(uid: string, _user: User): Promise<void> {
  try {
    await deleteSubcollectionDocs(uid, 'invoices');
    await deleteSubcollectionDocs(uid, 'bills');
    await deleteSubcollectionDocs(uid, 'transactions');
    await deleteSubcollectionDocs(uid, 'contacts');

    const dataset = buildSampleStudioDataset(uid);
    const contactBatch = writeBatch(db);

    for (const c of dataset.contacts) {
      const { id: contactDocId, ...contactData } = c;
      contactBatch.set(doc(db, 'users', uid, 'contacts', contactDocId), {
        ...contactData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    contactBatch.update(doc(db, 'users', uid), {
      sampleInitialized: true,
      openingBalance: 425000,
      updatedAt: serverTimestamp(),
    });
    await contactBatch.commit();

    const ledgerBatch = writeBatch(db);
    for (const inv of dataset.invoices) {
      const { id: invDocId, ...invData } = inv;
      ledgerBatch.set(doc(db, 'users', uid, 'invoices', invDocId), {
        ...invData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const b of dataset.bills) {
      const { id: billDocId, ...billData } = b;
      ledgerBatch.set(doc(db, 'users', uid, 'bills', billDocId), {
        ...billData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const tx of dataset.transactions) {
      const { id: txDocId, ...txData } = tx;
      ledgerBatch.set(doc(db, 'users', uid, 'transactions', txDocId), {
        ...txData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await ledgerBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function clearAllWorkspaceData(uid: string): Promise<void> {
  try {
    await deleteSubcollectionDocs(uid, 'invoices');
    await deleteSubcollectionDocs(uid, 'bills');
    await deleteSubcollectionDocs(uid, 'transactions');
    await deleteSubcollectionDocs(uid, 'contacts');
    await updateDoc(doc(db, 'users', uid), {
      sampleInitialized: true,
      openingBalance: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function updateStudioProfile(
  uid: string,
  updates: Partial<Omit<StudioProfile, 'id' | 'ownerId'>>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...(updates.studioName !== undefined && {
        studioName: clip(updates.studioName, BLUEPRINT_LIMITS.NAME_MAX) || 'My Design Studio',
      }),
      ...(updates.ownerName !== undefined && {
        ownerName: clip(updates.ownerName, BLUEPRINT_LIMITS.NAME_MAX) || 'Studio Owner',
      }),
      ...(updates.email !== undefined && {
        email: clip(updates.email, BLUEPRINT_LIMITS.EMAIL_MAX),
      }),
      gstin: '',
      pan: '',
      ...(updates.state !== undefined && {
        state: clip(updates.state, BLUEPRINT_LIMITS.STATE_MAX) || 'Karnataka',
      }),
      ...(updates.address !== undefined && {
        address: clip(updates.address, BLUEPRINT_LIMITS.ADDRESS_MAX),
      }),
      ...(updates.upiId !== undefined && { upiId: clip(updates.upiId, BLUEPRINT_LIMITS.UPI_MAX) }),
      ...(updates.bankDetails !== undefined && {
        bankDetails: clip(updates.bankDetails, BLUEPRINT_LIMITS.BANK_MAX),
      }),
      defaultGstRate: 0,
      ...(updates.defaultPaymentTermsDays !== undefined && {
        defaultPaymentTermsDays: Math.max(
          0,
          Math.min(180, Math.round(Number(updates.defaultPaymentTermsDays) || 14))
        ),
      }),
      ...(updates.openingBalance !== undefined && {
        openingBalance: Number(updates.openingBalance) || 0,
      }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------
export async function saveContact(
  uid: string,
  input: Omit<Contact, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const contactId = existingId || makeDocId('cnt');
  const path = `users/${uid}/contacts/${contactId}`;
  const payload = {
    name: clip(input.name, BLUEPRINT_LIMITS.NAME_MAX),
    company: clip(input.company, BLUEPRINT_LIMITS.NAME_MAX),
    type: input.type,
    email: clip(input.email, BLUEPRINT_LIMITS.EMAIL_MAX),
    phone: clip(input.phone, BLUEPRINT_LIMITS.PHONE_MAX),
    gstin: '',
    state: clip(input.state, BLUEPRINT_LIMITS.STATE_MAX),
    address: clip(input.address, BLUEPRINT_LIMITS.ADDRESS_MAX),
    paymentTermsDays: Math.max(0, Math.min(180, Math.round(Number(input.paymentTermsDays) || 14))),
    notes: clip(input.notes, BLUEPRINT_LIMITS.NOTES_MAX),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'users', uid, 'contacts', contactId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid, 'contacts', contactId), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return contactId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteContact(uid: string, contactId: string): Promise<void> {
  const path = `users/${uid}/contacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'contacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Invoices
// ---------------------------------------------------------------------------
export async function saveInvoice(
  uid: string,
  input: Omit<Invoice, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const invoiceId = existingId || makeDocId('inv');
  const path = `users/${uid}/invoices/${invoiceId}`;
  const cleanLineItems = input.lineItems.slice(0, BLUEPRINT_LIMITS.LINE_ITEMS_MAX).map((item) => ({
    description: clip(item.description, BLUEPRINT_LIMITS.LINE_ITEM_DESC_MAX) || 'Design Service',
    sacCode: '',
    qty: Math.max(0.01, Math.min(10000, Number(item.qty) || 1)),
    rate: Math.max(0, Math.min(100000000, Number(item.rate) || 0)),
    gstRate: 0,
  }));

  const computedSubtotal = cleanLineItems.reduce(
    (sum, item) => sum + item.qty * item.rate,
    0
  );
  const cleanSubtotal = Math.round(computedSubtotal * 100) / 100;

  const payload = {
    invoiceNumber: clip(input.invoiceNumber, BLUEPRINT_LIMITS.DOC_NUMBER_MAX),
    contactId: clip(input.contactId, BLUEPRINT_LIMITS.ID_MAX),
    contactName: clip(input.contactName, BLUEPRINT_LIMITS.NAME_MAX),
    contactCompany: clip(input.contactCompany, BLUEPRINT_LIMITS.NAME_MAX),
    contactGstin: '',
    contactState: clip(input.contactState, BLUEPRINT_LIMITS.STATE_MAX),
    projectTitle: clip(input.projectTitle, BLUEPRINT_LIMITS.PROJECT_MAX),
    issueDate: clip(input.issueDate, BLUEPRINT_LIMITS.DATE_MAX),
    dueDate: clip(input.dueDate, BLUEPRINT_LIMITS.DATE_MAX),
    paymentTerms: clip(input.paymentTerms, 40),
    gstMode: 'none' as const,
    lineItems: cleanLineItems,
    subtotal: cleanSubtotal,
    taxTotal: 0,
    total: cleanSubtotal,
    status: input.status,
    notes: clip(input.notes, BLUEPRINT_LIMITS.INVOICE_NOTES_MAX),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'users', uid, 'invoices', invoiceId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid, 'invoices', invoiceId), {
        ownerId: uid,
        ...payload,
        paidDate: input.status === 'paid' ? input.paidDate || todayISO() : '',
        lastReminderDate: '',
        linkedTransactionId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return invoiceId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function markInvoicePaid(
  uid: string,
  invoice: Invoice,
  paymentMethod = 'NEFT'
): Promise<string> {
  const txId = makeDocId('tx_inv');
  const paidDate = todayISO();
  const invPath = `users/${uid}/invoices/${invoice.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid, 'invoices', invoice.id), {
      status: 'paid',
      paidDate,
      linkedTransactionId: txId,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'transactions', txId), {
      ownerId: uid,
      date: paidDate,
      timeLabel: new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      title: clip(invoice.contactCompany || invoice.contactName, BLUEPRINT_LIMITS.TITLE_MAX),
      subtitle: clip(`Payment · ${invoice.invoiceNumber}`, BLUEPRINT_LIMITS.SUBTITLE_MAX),
      type: 'income',
      category: 'Client Retainer & UI',
      account: 'HDFC Business Current',
      paymentMethod: clip(paymentMethod, BLUEPRINT_LIMITS.METHOD_MAX),
      amount: invoice.total,
      gstAmount: invoice.taxTotal,
      status: 'received',
      reference: clip(invoice.invoiceNumber, BLUEPRINT_LIMITS.REF_MAX),
      notes: clip(invoice.projectTitle, BLUEPRINT_LIMITS.NOTES_MAX),
      attachmentName: `${invoice.invoiceNumber}.pdf`,
      linkedDocId: invoice.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return txId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, invPath);
  }
}

export async function recordInvoiceReminder(uid: string, invoiceId: string): Promise<void> {
  const path = `users/${uid}/invoices/${invoiceId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'invoices', invoiceId), {
      lastReminderDate: todayISO(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInvoice(uid: string, invoiceId: string): Promise<void> {
  const path = `users/${uid}/invoices/${invoiceId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'invoices', invoiceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Bills
// ---------------------------------------------------------------------------
export async function saveBill(
  uid: string,
  input: Omit<Bill, 'id' | 'ownerId' | 'paidDate' | 'linkedTransactionId'>,
  existingId?: string
): Promise<string> {
  const billId = existingId || makeDocId('bill');
  const path = `users/${uid}/bills/${billId}`;
  const payload = {
    billNumber: clip(input.billNumber, BLUEPRINT_LIMITS.DOC_NUMBER_MAX),
    contactId: clip(input.contactId, BLUEPRINT_LIMITS.ID_MAX),
    vendorName: clip(input.vendorName, BLUEPRINT_LIMITS.NAME_MAX),
    description: clip(input.description, BLUEPRINT_LIMITS.DESC_MAX),
    category: clip(input.category, BLUEPRINT_LIMITS.CATEGORY_MAX),
    issueDate: clip(input.issueDate, BLUEPRINT_LIMITS.DATE_MAX),
    dueDate: clip(input.dueDate, BLUEPRINT_LIMITS.DATE_MAX),
    amount: Math.max(0, Number(input.amount) || 0),
    inputGstAmount: 0,
    status: input.status,
    approverNote: clip(input.approverNote, BLUEPRINT_LIMITS.APPROVER_NOTE_MAX),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'users', uid, 'bills', billId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid, 'bills', billId), {
        ownerId: uid,
        ...payload,
        paidDate: '',
        linkedTransactionId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return billId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateBillStatus(
  uid: string,
  billId: string,
  status: Exclude<BillStatus, 'paid'>,
  approverNote?: string
): Promise<void> {
  const path = `users/${uid}/bills/${billId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'bills', billId), {
      status,
      ...(approverNote !== undefined && {
        approverNote: clip(approverNote, BLUEPRINT_LIMITS.APPROVER_NOTE_MAX),
      }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markBillPaid(
  uid: string,
  bill: Bill,
  paymentMethod = 'UPI'
): Promise<string> {
  const txId = makeDocId('tx_bill');
  const paidDate = todayISO();
  const path = `users/${uid}/bills/${bill.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid, 'bills', bill.id), {
      status: 'paid',
      paidDate,
      linkedTransactionId: txId,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'transactions', txId), {
      ownerId: uid,
      date: paidDate,
      timeLabel: new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      title: clip(bill.vendorName, BLUEPRINT_LIMITS.TITLE_MAX),
      subtitle: clip(`Bill Payment · ${bill.billNumber}`, BLUEPRINT_LIMITS.SUBTITLE_MAX),
      type: 'expense',
      category: clip(bill.category, BLUEPRINT_LIMITS.CATEGORY_MAX),
      account: 'HDFC Business Current',
      paymentMethod: clip(paymentMethod, BLUEPRINT_LIMITS.METHOD_MAX),
      amount: bill.amount,
      gstAmount: bill.inputGstAmount,
      status: 'paid',
      reference: clip(bill.billNumber, BLUEPRINT_LIMITS.REF_MAX),
      notes: clip(bill.description, BLUEPRINT_LIMITS.NOTES_MAX),
      attachmentName: `${bill.billNumber}.pdf`,
      linkedDocId: bill.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return txId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBill(uid: string, billId: string): Promise<void> {
  const path = `users/${uid}/bills/${billId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bills', billId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------
export async function saveTransaction(
  uid: string,
  input: Omit<Transaction, 'id' | 'ownerId' | 'linkedDocId'>,
  existingId?: string
): Promise<string> {
  const txId = existingId || makeDocId('tx');
  const path = `users/${uid}/transactions/${txId}`;
  const payload = {
    date: clip(input.date, BLUEPRINT_LIMITS.DATE_MAX),
    timeLabel: clip(input.timeLabel, BLUEPRINT_LIMITS.DATE_MAX),
    title: clip(input.title, BLUEPRINT_LIMITS.TITLE_MAX),
    subtitle: clip(input.subtitle, BLUEPRINT_LIMITS.SUBTITLE_MAX),
    type: input.type,
    category: clip(input.category, BLUEPRINT_LIMITS.CATEGORY_MAX),
    account: clip(input.account, BLUEPRINT_LIMITS.ACCOUNT_MAX),
    paymentMethod: clip(input.paymentMethod, BLUEPRINT_LIMITS.METHOD_MAX),
    amount: Math.max(1, Number(input.amount) || 1),
    gstAmount: 0,
    status: input.status,
    reference: clip(input.reference, BLUEPRINT_LIMITS.REF_MAX),
    notes: clip(input.notes, BLUEPRINT_LIMITS.NOTES_MAX),
    attachmentName: clip(input.attachmentName, BLUEPRINT_LIMITS.ATTACHMENT_MAX),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'users', uid, 'transactions', txId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid, 'transactions', txId), {
        ownerId: uid,
        ...payload,
        linkedDocId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return txId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateTransactionStatus(
  uid: string,
  txId: string,
  status: TransactionStatus
): Promise<void> {
  const path = `users/${uid}/transactions/${txId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'transactions', txId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(uid: string, txId: string): Promise<void> {
  const path = `users/${uid}/transactions/${txId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', txId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
