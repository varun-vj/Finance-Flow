export type NavSection =
  | 'overview'
  | 'transactions'
  | 'invoices'
  | 'bills'
  | 'cashflow'
  | 'reports'
  | 'contacts'
  | 'settings';

export type DateRangeKey =
  | 'this_month'
  | 'last_30_days'
  | 'this_quarter'
  | 'fy_2026_27'
  | 'all_time';

export type GstMode = 'cgst_sgst' | 'igst' | 'none';
export type InvoiceTemplateId =
  | 'swiss_mono'
  | 'swiss_grid'
  | 'minimal'
  | 'editorial'
  | 'emerald';
export type StudioIconId = 'arch' | 'prism' | 'orb' | 'monogram' | 'wave' | 'cube';
export type InvoiceStatus = 'draft' | 'due' | 'paid' | 'overdue';
export type BillStatus = 'draft' | 'approval' | 'scheduled' | 'paid' | 'overdue';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type TransactionStatus = 'received' | 'paid' | 'pending';
export type ContactType = 'client' | 'vendor';

export interface StudioIconConfig {
  presetId: StudioIconId;
  customDataUrl: string;
}

export const STUDIO_ICON_PRESETS: {
  id: StudioIconId;
  name: string;
  description: string;
}[] = [
  { id: 'arch', name: 'Studio Arch', description: 'Bold architectural sweep mark' },
  { id: 'prism', name: 'Facet Prism', description: 'Polished geometric studio prism' },
  { id: 'cube', name: 'Isometric Cube', description: '3D layered design block' },
  { id: 'orb', name: 'Aperture Orb', description: 'Precision circular lens mark' },
  { id: 'wave', name: 'Flow Ribbon', description: 'Fluid studio ribbon wave' },
  { id: 'monogram', name: 'Initial Crest', description: 'Studio monogram emblem' },
];

export const INVOICE_TEMPLATES: {
  id: InvoiceTemplateId;
  name: string;
  description: string;
}[] = [
  {
    id: 'swiss_mono',
    name: 'Swiss Mono',
    description: 'Nordic graphic studio layout with bold emblem & monospace ledger',
  },
  {
    id: 'swiss_grid',
    name: 'Nordic Grid',
    description: 'Structured architectural grid with crisp rules & footer columns',
  },
  {
    id: 'minimal',
    name: 'Minimal Studio',
    description: 'Clean Swiss grid with obsidian ink & monospace totals',
  },
  {
    id: 'editorial',
    name: 'Editorial Classic',
    description: 'Framed warm header band with refined neutral hierarchy',
  },
  {
    id: 'emerald',
    name: 'Modern Emerald',
    description: 'Finance Flow mint-emerald header accent and summary card',
  },
];

export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  GSTIN_REGEX: /^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
  NAME_MAX: 120,
  EMAIL_MAX: 160,
  PHONE_MAX: 30,
  GSTIN_MAX: 20,
  STATE_MAX: 60,
  ADDRESS_MAX: 400,
  UPI_MAX: 100,
  BANK_MAX: 300,
  NOTES_MAX: 500,
  INVOICE_NOTES_MAX: 600,
  APPROVER_NOTE_MAX: 300,
  PROJECT_MAX: 160,
  TITLE_MAX: 140,
  SUBTITLE_MAX: 160,
  DESC_MAX: 200,
  LINE_ITEM_DESC_MAX: 160,
  SAC_MAX: 20,
  LINE_ITEMS_MAX: 25,
  CATEGORY_MAX: 60,
  ACCOUNT_MAX: 80,
  METHOD_MAX: 60,
  REF_MAX: 80,
  ATTACHMENT_MAX: 120,
  DOC_NUMBER_MAX: 40,
  DATE_MAX: 30,
} as const;

export interface StudioProfile {
  id: string;
  ownerId: string;
  studioName: string;
  ownerName: string;
  email: string;
  gstin: string;
  pan: string;
  state: string;
  address: string;
  upiId: string;
  bankDetails: string;
  defaultGstRate: number;
  defaultPaymentTermsDays: number;
  openingBalance: number;
  sampleInitialized: boolean;
}

export interface Contact {
  id: string;
  ownerId: string;
  name: string;
  company: string;
  type: ContactType;
  email: string;
  phone: string;
  gstin: string;
  state: string;
  address: string;
  paymentTermsDays: number;
  notes: string;
}

export interface InvoiceLineItem {
  description: string;
  sacCode: string;
  qty: number;
  rate: number;
  gstRate: number;
}

export interface Invoice {
  id: string;
  ownerId: string;
  invoiceNumber: string;
  contactId: string;
  contactName: string;
  contactCompany: string;
  contactGstin: string;
  contactState: string;
  projectTitle: string;
  issueDate: string;
  dueDate: string;
  paymentTerms: string;
  gstMode: GstMode;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  taxTotal: number;
  total: number;
  status: InvoiceStatus;
  notes: string;
  paidDate: string;
  lastReminderDate: string;
  linkedTransactionId: string;
}

export interface Bill {
  id: string;
  ownerId: string;
  billNumber: string;
  contactId: string;
  vendorName: string;
  description: string;
  category: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  inputGstAmount: number;
  status: BillStatus;
  approverNote: string;
  paidDate: string;
  linkedTransactionId: string;
}

export interface Transaction {
  id: string;
  ownerId: string;
  date: string;
  timeLabel: string;
  title: string;
  subtitle: string;
  type: TransactionType;
  category: string;
  account: string;
  paymentMethod: string;
  amount: number;
  gstAmount: number;
  status: TransactionStatus;
  reference: string;
  notes: string;
  attachmentName: string;
  linkedDocId: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'error';
}
