import {
  Bill,
  Contact,
  Invoice,
  StudioProfile,
  Transaction,
} from '../types/finance';

export const DUMMY_SAMPLE_INVOICE_IDS = [
  'inv_2026_014',
  'inv_2026_013',
  'inv_2026_012',
  'inv_2026_011',
  'inv_2026_010',
  'inv_2026_009',
  'inv_2026_008',
];

export const DUMMY_SAMPLE_TRANSACTION_IDS = [
  'tx_inv_013',
  'tx_bill_1046',
  'tx_dec_ads',
  'tx_inv_011',
  'tx_nov_sub',
  'tx_nov_soft',
  'tx_inv_010',
  'tx_oct_travel',
  'tx_inv_009',
  'tx_sep_rent',
  'tx_aug_income',
  'tx_aug_equip',
  'tx_jul_income',
  'tx_jun_income',
  'tx_jun_expense',
];

export function buildDefaultStudioProfile(
  uid: string,
  displayName?: string | null,
  email?: string | null
): Omit<StudioProfile, 'id'> {
  return {
    ownerId: uid,
    studioName: 'Narima Design Studio',
    ownerName: displayName || 'Studio Founder',
    email: email || 'studio@financeflow.in',
    gstin: '',
    pan: '',
    state: 'Karnataka',
    address: '42, 12th Main Road, Indiranagar, Bengaluru, Karnataka 560038',
    upiId: 'narimastudio@okaxis',
    bankDetails: 'HDFC Bank · Indiranagar Branch · A/C 50200048192014 · IFSC HDFC0000184',
    defaultGstRate: 0,
    defaultPaymentTermsDays: 14,
    openingBalance: 0,
    sampleInitialized: false,
  };
}

export function buildSampleStudioDataset(_uid: string): {
  contacts: Contact[];
  invoices: Invoice[];
  bills: Bill[];
  transactions: Transaction[];
} {
  return {
    contacts: [],
    invoices: [],
    bills: [],
    transactions: [],
  };
}
