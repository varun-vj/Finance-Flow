import React from 'react';
import {
  Invoice,
  InvoiceTemplateId,
  StudioIconConfig,
  StudioProfile,
} from '../types/finance';
import { computeInvoiceTotals, formatDateShort, formatINR } from '../utils/formatters';
import { StudioProfileIcon } from './BrandMark';

interface InvoiceSheetProps {
  invoice: Invoice;
  profile: StudioProfile;
  template: InvoiceTemplateId;
  studioIcon?: StudioIconConfig;
  contactAddress?: string;
}

export const InvoiceSheet: React.FC<InvoiceSheetProps> = ({
  invoice,
  profile,
  template,
  studioIcon,
  contactAddress,
}) => {
  const totals = computeInvoiceTotals(invoice.lineItems, 'none');
  const clientTitle = invoice.contactCompany || invoice.contactName;

  // 1. SWISS MONO — Directly modeled on attached Swiss graphic studio invoice reference
  if (template === 'swiss_mono') {
    return (
      <div className="bg-white text-gray-900 px-10 py-11 sm:px-12 sm:py-12 w-full max-w-[794px] mx-auto min-h-[1040px] flex flex-col justify-between">
        <div>
          {/* Top Split: Sender micro-line + Billed To Left / Bold Studio Emblem Right */}
          <div className="flex items-start justify-between gap-8">
            <div className="pt-8 max-w-sm">
              <p className="text-[10px] text-gray-500 leading-snug">
                {profile.studioName}
                {profile.address ? `, ${profile.address}` : ''}
              </p>
              <div className="mt-3 font-mono text-xs text-gray-900 space-y-0.5 leading-relaxed">
                <p className="font-medium text-sm">{clientTitle}</p>
                {contactAddress && (
                  <p className="text-gray-700 whitespace-pre-line">{contactAddress}</p>
                )}
              </div>
            </div>

            <div className="shrink-0">
              <StudioProfileIcon
                config={studioIcon}
                studioName={profile.studioName}
                size={96}
                variant="invoice"
              />
            </div>
          </div>

          {/* 3-Column Monospace Metadata Strip */}
          <div className="mt-16 grid grid-cols-3 gap-6 max-w-lg text-xs">
            <div>
              <p className="text-[10px] text-gray-500 mb-1">Page</p>
              <p className="font-mono text-gray-900">1/1</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 mb-1">Invoice Date</p>
              <p className="font-mono text-gray-900">{formatDateShort(invoice.issueDate)}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 mb-1">Invoice No.</p>
              <p className="font-mono text-gray-900">{invoice.invoiceNumber}</p>
            </div>
          </div>

          {/* Minimalist Service Table */}
          <div className="mt-12">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-300 text-[10px] font-medium text-gray-500">
                  <th className="py-2 pr-4">Service</th>
                  <th className="py-2 pr-4 text-right w-20">Qty</th>
                  <th className="py-2 pr-4 text-right w-28">Rate</th>
                  <th className="py-2 text-right w-32">Amount</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs text-gray-900">
                {invoice.lineItems.map((item, idx) => (
                  <tr key={`${item.description}_${idx}`} className="align-top">
                    <td className="py-3.5 pr-4 leading-relaxed">{item.description}</td>
                    <td className="py-3.5 pr-4 text-right tabular-nums">{item.qty}</td>
                    <td className="py-3.5 pr-4 text-right tabular-nums text-gray-600">
                      {formatINR(item.rate, { decimals: 2 })}
                    </td>
                    <td className="py-3.5 text-right tabular-nums">
                      {formatINR(item.qty * item.rate, { decimals: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Totals + 3-Column Studio Footer */}
        <div className="mt-16 space-y-12">
          <div className="flex justify-end">
            <div className="w-80 font-mono text-xs">
              <div className="flex justify-between py-2.5 border-t border-b border-gray-300 text-gray-700">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatINR(totals.subtotal, { decimals: 2 })}
                </span>
              </div>
              {invoice.notes && (
                <div className="py-2.5 border-b border-gray-300 text-[11px] text-gray-600 font-sans leading-relaxed">
                  {invoice.notes}
                </div>
              )}
              <div className="flex justify-between py-2.5 border-b-2 border-gray-900 text-sm font-bold text-gray-900">
                <span>TOTAL</span>
                <span className="tabular-nums">
                  {formatINR(totals.subtotal, { decimals: 2 })}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-gray-200 text-[10px] text-gray-600 leading-relaxed">
            <div className="space-y-0.5 text-gray-900 font-medium">
              <p>{profile.studioName}</p>
              <p className="text-gray-500 font-normal">{profile.ownerName}</p>
            </div>
            <div className="space-y-0.5">
              {profile.address && <p>{profile.address}</p>}
              {profile.email && <p>{profile.email}</p>}
            </div>
            <div className="space-y-0.5">
              {profile.bankDetails && <p>{profile.bankDetails}</p>}
              {profile.upiId && <p>UPI: {profile.upiId}</p>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. NORDIC GRID — Structured Swiss architectural grid inspired by attached reference
  if (template === 'swiss_grid') {
    return (
      <div className="bg-white text-gray-900 p-8 sm:p-10 w-full max-w-[794px] mx-auto">
        {/* Top Architectural Header Grid */}
        <div className="border-t-2 border-b border-gray-900 py-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
          <div className="sm:col-span-7 flex items-start gap-4">
            <StudioProfileIcon
              config={studioIcon}
              studioName={profile.studioName}
              size={54}
              variant="invoice"
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900 font-display">
                {profile.studioName}
              </h1>
              {profile.address && (
                <p className="text-[11px] text-gray-600 mt-1 max-w-xs leading-relaxed">
                  {profile.address}
                </p>
              )}
              <p className="text-[11px] text-gray-500 mt-0.5">{profile.email}</p>
            </div>
          </div>

          <div className="sm:col-span-5 grid grid-cols-2 gap-y-3 gap-x-4 text-xs sm:border-l sm:border-gray-200 sm:pl-6">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-500">Document</p>
              <p className="font-semibold text-gray-900 mt-0.5">INVOICE</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-500">Invoice No.</p>
              <p className="font-mono font-bold text-gray-900 mt-0.5">{invoice.invoiceNumber}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-500">Invoice Date</p>
              <p className="font-mono text-gray-900 mt-0.5">
                {formatDateShort(invoice.issueDate)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-500">Status</p>
              <p className="font-mono capitalize text-gray-900 mt-0.5">{invoice.status}</p>
            </div>
          </div>
        </div>

        {/* Clean Billed To Row */}
        <div className="py-6 border-b border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-gray-500 mb-1.5">Billed To</p>
            <p className="text-sm font-semibold text-gray-900">{clientTitle}</p>
            {contactAddress && (
              <p className="text-gray-600 mt-1 max-w-xs leading-relaxed">{contactAddress}</p>
            )}
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] uppercase tracking-wider text-gray-500 mb-1.5">
              Payment Terms
            </p>
            <p className="font-mono text-gray-900">{invoice.paymentTerms || 'Net 14'}</p>
          </div>
        </div>

        {/* Structured Items Table */}
        <table className="w-full text-left border-collapse mt-4 text-xs">
          <thead>
            <tr className="border-b border-gray-900 text-[10px] uppercase tracking-wider text-gray-600">
              <th className="py-2.5 pr-3 w-10">#</th>
              <th className="py-2.5 pr-3">Service</th>
              <th className="py-2.5 pr-3 text-right w-16">Qty</th>
              <th className="py-2.5 pr-3 text-right w-28">Rate</th>
              <th className="py-2.5 text-right w-32">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {invoice.lineItems.map((item, idx) => (
              <tr key={`${item.description}_${idx}`}>
                <td className="py-3.5 pr-3 font-mono text-gray-400">
                  {String(idx + 1).padStart(2, '0')}
                </td>
                <td className="py-3.5 pr-3 font-medium text-gray-900">{item.description}</td>
                <td className="py-3.5 pr-3 text-right font-mono tabular-nums">{item.qty}</td>
                <td className="py-3.5 pr-3 text-right font-mono tabular-nums text-gray-600">
                  {formatINR(item.rate, { decimals: 2 })}
                </td>
                <td className="py-3.5 text-right font-mono tabular-nums font-semibold text-gray-900">
                  {formatINR(item.qty * item.rate, { decimals: 2 })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary */}
        <div className="mt-8 flex justify-end">
          <div className="w-72 border-t border-gray-300 pt-3 space-y-2 text-xs">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatINR(totals.subtotal, { decimals: 2 })}
              </span>
            </div>
            <div className="flex justify-between pt-2.5 border-t-2 border-gray-900 text-sm font-bold text-gray-900">
              <span>Total</span>
              <span className="font-mono tabular-nums">
                {formatINR(totals.subtotal, { decimals: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 pt-5 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-gray-600">
          <div className="space-y-1">
            <p className="font-semibold text-gray-900">Payment Instructions</p>
            {profile.bankDetails && <p>{profile.bankDetails}</p>}
            {profile.upiId && <p>UPI: {profile.upiId}</p>}
          </div>
          {invoice.notes && (
            <div className="space-y-1">
              <p className="font-semibold text-gray-900">Notes</p>
              <p className="text-gray-500">{invoice.notes}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. MODERN EMERALD
  if (template === 'emerald') {
    return (
      <div className="bg-white text-gray-900 w-full max-w-[794px] mx-auto overflow-hidden">
        <div className="h-2 bg-emerald-600 w-full" />

        <div className="p-8 sm:p-10 space-y-7">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-6 pb-6 border-b border-gray-200">
            <div className="flex items-start gap-4">
              <StudioProfileIcon
                config={studioIcon}
                studioName={profile.studioName}
                size={48}
                variant="ui"
              />
              <div>
                <span className="text-[11px] font-semibold tracking-wider uppercase text-emerald-700">
                  Design Studio Invoice
                </span>
                <h1 className="text-2xl font-bold text-gray-900 mt-0.5 font-display">
                  {profile.studioName}
                </h1>
                {profile.address && (
                  <p className="text-xs text-gray-600 mt-1 max-w-xs leading-relaxed">
                    {profile.address}
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-1">{profile.email}</p>
              </div>
            </div>

            <div className="text-left sm:text-right bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-5 py-4 min-w-[205px]">
              <p className="text-[11px] font-semibold tracking-wider uppercase text-emerald-700">
                INVOICE
              </p>
              <p className="text-xl font-bold font-mono text-gray-900 mt-0.5">
                {invoice.invoiceNumber}
              </p>
              <div className="mt-2.5 space-y-0.5 text-xs text-gray-600">
                <p>
                  Invoice Date:{' '}
                  <span className="font-mono text-gray-900">
                    {formatDateShort(invoice.issueDate)}
                  </span>
                </p>
                <p>Terms: {invoice.paymentTerms}</p>
              </div>
            </div>
          </div>

          {/* Billed To (No Attn, No Location, No Project Ref) */}
          <div className="bg-gray-50/80 border border-gray-200/70 rounded-xl p-4 text-xs flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 mb-1">
                Billed To
              </p>
              <p className="text-sm font-semibold text-gray-900">{clientTitle}</p>
              {contactAddress && (
                <p className="text-gray-600 mt-0.5 max-w-md">{contactAddress}</p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 mb-1">
                Status
              </p>
              <p className="text-gray-900 font-medium capitalize">{invoice.status}</p>
            </div>
          </div>

          {/* Line Items */}
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-emerald-50/80 border-y border-emerald-200/70 text-emerald-900 font-semibold">
                <th className="py-2.5 pl-3 pr-2 w-8">#</th>
                <th className="py-2.5 pr-3">Description of Design Services</th>
                <th className="py-2.5 pr-3 text-right w-16">Qty</th>
                <th className="py-2.5 pr-3 text-right w-28">Rate</th>
                <th className="py-2.5 pr-3 text-right w-32">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {invoice.lineItems.map((item, idx) => (
                <tr key={`${item.description}_${idx}`}>
                  <td className="py-3 pl-3 pr-2 font-mono text-gray-400">{idx + 1}</td>
                  <td className="py-3 pr-3 font-medium text-gray-900">{item.description}</td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums text-gray-700">
                    {item.qty}
                  </td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums text-gray-700">
                    {formatINR(item.rate, { decimals: 2 })}
                  </td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums font-semibold text-gray-900">
                    {formatINR(item.qty * item.rate, { decimals: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-72 bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatINR(totals.subtotal, { decimals: 2 })}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-emerald-200 text-sm font-bold text-emerald-950">
                <span>Total Amount</span>
                <span className="font-mono tabular-nums">
                  {formatINR(totals.subtotal, { decimals: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Instructions */}
          <div className="pt-5 border-t border-gray-200 text-xs text-gray-600 space-y-1.5">
            <p className="font-semibold text-gray-800">Payment Instructions</p>
            {profile.bankDetails && <p>Bank Transfer: {profile.bankDetails}</p>}
            {profile.upiId && <p>UPI ID: {profile.upiId}</p>}
            {invoice.notes && <p className="pt-1.5 text-gray-500">Notes: {invoice.notes}</p>}
          </div>
        </div>
      </div>
    );
  }

  // 4. EDITORIAL CLASSIC
  if (template === 'editorial') {
    return (
      <div className="bg-white text-gray-900 w-full max-w-[794px] mx-auto border-t-4 border-gray-900">
        <div className="bg-[#F7F6F3] px-8 sm:px-10 py-7 border-b border-gray-200 flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <StudioProfileIcon
              config={studioIcon}
              studioName={profile.studioName}
              size={50}
              variant="invoice"
            />
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-gray-500">
                {profile.ownerName}
              </p>
              <h1 className="text-2xl font-bold text-gray-900 mt-0.5 font-display tracking-tight">
                {profile.studioName}
              </h1>
              {profile.address && (
                <p className="text-xs text-gray-600 mt-1 max-w-xs leading-relaxed">
                  {profile.address}
                </p>
              )}
              <p className="text-xs text-gray-600 mt-0.5">{profile.email}</p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs font-mono tracking-widest uppercase text-gray-500">INVOICE</p>
            <p className="text-2xl font-bold font-mono text-gray-900 mt-1">
              {invoice.invoiceNumber}
            </p>
            <div className="mt-3 space-y-0.5 text-xs text-gray-600">
              <p>
                Invoice Date:{' '}
                <span className="font-mono text-gray-900">
                  {formatDateShort(invoice.issueDate)}
                </span>
              </p>
              <p>Payment Terms: {invoice.paymentTerms}</p>
            </div>
          </div>
        </div>

        <div className="p-8 sm:p-10 space-y-7">
          {/* Billed To Only */}
          <div className="pb-6 border-b border-gray-200 flex flex-wrap items-start justify-between gap-4 text-xs">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-gray-500 mb-1.5">
                Billed To
              </p>
              <p className="text-sm font-semibold text-gray-900">{clientTitle}</p>
              {contactAddress && (
                <p className="text-gray-600 mt-1 max-w-md">{contactAddress}</p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] font-mono uppercase tracking-wider text-gray-500 mb-1.5">
                Status
              </p>
              <p className="text-gray-900 capitalize font-medium">{invoice.status}</p>
            </div>
          </div>

          {/* Line Items */}
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b-2 border-gray-900 text-gray-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-2.5 pr-3 w-8">#</th>
                <th className="py-2.5 pr-3">Service Deliverable</th>
                <th className="py-2.5 pr-3 text-right w-16">Qty</th>
                <th className="py-2.5 pr-3 text-right w-28">Rate</th>
                <th className="py-2.5 text-right w-32">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {invoice.lineItems.map((item, idx) => (
                <tr key={`${item.description}_${idx}`}>
                  <td className="py-3 pr-3 font-mono text-gray-500">{idx + 1}</td>
                  <td className="py-3 pr-3 font-medium text-gray-900">{item.description}</td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums">{item.qty}</td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums">
                    {formatINR(item.rate, { decimals: 2 })}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums font-semibold">
                    {formatINR(item.qty * item.rate, { decimals: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-72 border-t-2 border-gray-900 pt-3 space-y-2 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatINR(totals.subtotal, { decimals: 2 })}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-300 text-base font-bold text-gray-900">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  {formatINR(totals.subtotal, { decimals: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Instructions */}
          <div className="bg-[#F7F6F3] rounded-xl p-4 text-xs text-gray-600 space-y-1.5">
            <p className="font-semibold text-gray-900">Payment Details</p>
            {profile.bankDetails && <p>Bank Transfer: {profile.bankDetails}</p>}
            {profile.upiId && <p>UPI ID: {profile.upiId}</p>}
            {invoice.notes && <p className="pt-1 text-gray-500">Notes: {invoice.notes}</p>}
          </div>
        </div>
      </div>
    );
  }

  // 5. MINIMAL STUDIO
  return (
    <div className="bg-white text-gray-900 p-8 sm:p-10 w-full max-w-[794px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-6 pb-6 border-b border-gray-300">
        <div className="flex items-start gap-4">
          <StudioProfileIcon
            config={studioIcon}
            studioName={profile.studioName}
            size={48}
            variant="invoice"
          />
          <div>
            <h1 className="text-2xl font-bold text-gray-900 font-display">{profile.studioName}</h1>
            {profile.address && (
              <p className="text-xs text-gray-600 mt-1 max-w-sm whitespace-pre-line">
                {profile.address}
              </p>
            )}
            <p className="text-xs text-gray-600 mt-0.5">{profile.email}</p>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase">INVOICE</p>
          <p className="text-xl font-bold font-mono text-gray-900 mt-1">
            {invoice.invoiceNumber}
          </p>
          <p className="text-xs text-gray-600 mt-2">
            Invoice Date:{' '}
            <span className="font-mono">{formatDateShort(invoice.issueDate)}</span>
          </p>
          <p className="text-xs text-gray-600 mt-0.5">Terms: {invoice.paymentTerms}</p>
        </div>
      </div>

      {/* Billed To (No Attn, No Location, No Project Ref) */}
      <div className="py-5 border-b border-gray-200 flex flex-wrap items-start justify-between gap-4 text-xs">
        <div>
          <p className="font-semibold text-gray-500 mb-1 uppercase tracking-wide">BILLED TO</p>
          <p className="text-sm font-semibold text-gray-900">{clientTitle}</p>
          {contactAddress && (
            <p className="text-gray-600 mt-0.5 max-w-md">{contactAddress}</p>
          )}
        </div>
        <div className="sm:text-right">
          <p className="font-semibold text-gray-500 mb-1 uppercase tracking-wide">STATUS</p>
          <p className="text-gray-900 capitalize font-medium">{invoice.status}</p>
        </div>
      </div>

      {/* Line Items Table */}
      <table className="w-full text-left border-collapse mt-5 text-xs">
        <thead>
          <tr className="border-b border-gray-300 text-gray-600 font-semibold">
            <th className="py-2.5 pr-3 w-8">#</th>
            <th className="py-2.5 pr-3">Description of Design Services</th>
            <th className="py-2.5 pr-3 text-right w-16">Qty</th>
            <th className="py-2.5 pr-3 text-right w-28">Rate</th>
            <th className="py-2.5 text-right w-32">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {invoice.lineItems.map((item, idx) => (
            <tr key={`${item.description}_${idx}`}>
              <td className="py-3 pr-3 font-mono text-gray-500">{idx + 1}</td>
              <td className="py-3 pr-3 font-medium text-gray-900">{item.description}</td>
              <td className="py-3 pr-3 text-right font-mono tabular-nums">{item.qty}</td>
              <td className="py-3 pr-3 text-right font-mono tabular-nums">
                {formatINR(item.rate, { decimals: 2 })}
              </td>
              <td className="py-3 text-right font-mono tabular-nums font-medium">
                {formatINR(item.qty * item.rate, { decimals: 2 })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="mt-6 flex justify-end">
        <div className="w-72 space-y-1.5 text-xs">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">
              {formatINR(totals.subtotal, { decimals: 2 })}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-gray-300 text-sm font-bold text-gray-900">
            <span>Total Invoice Value</span>
            <span className="font-mono tabular-nums">
              {formatINR(totals.subtotal, { decimals: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* Payment Instructions */}
      <div className="mt-8 pt-5 border-t border-gray-200 text-xs text-gray-600 space-y-1.5">
        <p className="font-semibold text-gray-800">Payment Instructions</p>
        {profile.bankDetails && <p>Bank Transfer: {profile.bankDetails}</p>}
        {profile.upiId && <p>UPI ID: {profile.upiId}</p>}
        {invoice.notes && <p className="pt-2 text-gray-500">Notes: {invoice.notes}</p>}
      </div>
    </div>
  );
};
