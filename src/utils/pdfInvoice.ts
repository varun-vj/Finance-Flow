import { jsPDF } from 'jspdf';
import {
  Invoice,
  InvoiceTemplateId,
  StudioIconConfig,
  StudioProfile,
  Transaction,
} from '../types/finance';
import { computeInvoiceTotals, formatDateShort } from './formatters';

function formatPdfINR(amount: number, decimals = 2): string {
  const num = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(amount));
  return `${amount < 0 ? '-' : ''}INR ${num}`;
}

function drawStudioIconInPdf(
  doc: jsPDF,
  studioIcon: StudioIconConfig | undefined,
  studioName: string,
  x: number,
  y: number,
  size: number
): void {
  const customUrl = studioIcon?.customDataUrl?.trim() || '';
  if (customUrl.startsWith('data:image/')) {
    try {
      const upper = customUrl.slice(0, 32).toUpperCase();
      const format = upper.includes('PNG')
        ? 'PNG'
        : upper.includes('WEBP')
          ? 'WEBP'
          : 'JPEG';
      doc.addImage(customUrl, format, x, y, size, size);
      return;
    } catch {
      // Fallback to geometric preset if image embedding fails
    }
  }

  const preset = studioIcon?.presetId || 'arch';
  const s = size / 64;

  if (preset === 'arch') {
    doc.setFillColor(17, 24, 39);
    doc.lines(
      [
        [24 * s, 0],
        [0, 56 * s],
        [-14 * s, 0, -24 * s, -10 * s, -24 * s, -24 * s],
        [0, 14 * s, -12 * s, 24 * s, -28 * s, 24 * s],
        [0, -24 * s],
        [16 * s, 0, 28 * s, -14 * s, 28 * s, -32 * s],
      ],
      x + 36 * s,
      y + 4 * s,
      [1, 1],
      'F',
      true
    );
    return;
  }

  if (preset === 'prism') {
    doc.setFillColor(17, 24, 39);
    doc.triangle(x + 32 * s, y + 4 * s, x + 58 * s, y + 24 * s, x + 48 * s, y + 60 * s, 'F');
    doc.triangle(x + 32 * s, y + 4 * s, x + 48 * s, y + 60 * s, x + 16 * s, y + 60 * s, 'F');
    doc.triangle(x + 32 * s, y + 4 * s, x + 16 * s, y + 60 * s, x + 6 * s, y + 24 * s, 'F');
    doc.setFillColor(55, 65, 81);
    doc.triangle(x + 32 * s, y + 4 * s, x + 58 * s, y + 24 * s, x + 32 * s, y + 34 * s, 'F');
    return;
  }

  if (preset === 'cube') {
    doc.setFillColor(17, 24, 39);
    doc.lines(
      [
        [24 * s, 13 * s],
        [-24 * s, 13 * s],
        [-24 * s, -13 * s],
      ],
      x + 32 * s,
      y + 6 * s,
      [1, 1],
      'F',
      true
    );
    doc.setFillColor(75, 85, 99);
    doc.lines(
      [
        [24 * s, 13 * s],
        [0, 26 * s],
        [-24 * s, -13 * s],
      ],
      x + 8 * s,
      y + 19 * s,
      [1, 1],
      'F',
      true
    );
    doc.setFillColor(31, 41, 55);
    doc.lines(
      [
        [0, 26 * s],
        [-24 * s, 13 * s],
        [0, -26 * s],
      ],
      x + 56 * s,
      y + 19 * s,
      [1, 1],
      'F',
      true
    );
    return;
  }

  if (preset === 'orb') {
    doc.setFillColor(17, 24, 39);
    doc.circle(x + 32 * s, y + 32 * s, 27 * s, 'F');
    doc.setFillColor(255, 255, 255);
    doc.circle(x + 39 * s, y + 25 * s, 10 * s, 'F');
    return;
  }

  if (preset === 'wave') {
    doc.setFillColor(17, 24, 39);
    doc.lines(
      [
        [10 * s, -14 * s, 24 * s, -14 * s, 34 * s, 0],
        [6 * s, 8 * s, 12 * s, 8 * s, 18 * s, 0],
        [0, 22 * s],
        [-6 * s, 8 * s, -12 * s, 8 * s, -18 * s, 0],
        [-10 * s, -14 * s, -24 * s, -14 * s, -34 * s, 0],
      ],
      x + 6 * s,
      y + 22 * s,
      [1, 1],
      'F',
      true
    );
    return;
  }

  // monogram fallback
  const initial = (studioName || 'S').trim().charAt(0).toUpperCase() || 'S';
  doc.setFillColor(17, 24, 39);
  doc.roundedRect(x + 4 * s, y + 4 * s, 56 * s, 56 * s, 10 * s, 10 * s, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(11, Math.round(size * 1.45)));
  doc.setTextColor(255, 255, 255);
  doc.text(initial, x + size / 2, y + size * 0.66, { align: 'center' });
}

function downloadSwissMonoPdf(
  doc: jsPDF,
  invoice: Invoice,
  profile: StudioProfile,
  studioIcon?: StudioIconConfig,
  contactAddress?: string
): void {
  const pageW = 210;
  const pageH = 297;
  const margin = 18;
  const contentW = pageW - margin * 2;
  const totals = computeInvoiceTotals(invoice.lineItems, 'none');
  const clientTitle = invoice.contactCompany || invoice.contactName;

  // Top-right bold architectural mark
  drawStudioIconInPdf(doc, studioIcon, profile.studioName, pageW - margin - 28, 18, 28);

  // Sender micro-line + Billed To block on left
  let y = 39;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(107, 114, 128);
  const senderMicro = `${profile.studioName}${profile.address ? `, ${profile.address}` : ''}`;
  const microLines = doc.splitTextToSize(senderMicro, 110);
  doc.text(microLines, margin, y);

  y += microLines.length * 3.8 + 3;
  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text(clientTitle, margin, y);

  if (contactAddress) {
    y += 5;
    doc.setFont('courier', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(55, 65, 81);
    const addrLines = doc.splitTextToSize(contactAddress, 95);
    doc.text(addrLines, margin, y);
  }

  // 3-Column Monospace Metadata Strip
  y = 82;
  const col1 = margin;
  const col2 = margin + 45;
  const col3 = margin + 92;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(107, 114, 128);
  doc.text('Page', col1, y);
  doc.text('Invoice Date', col2, y);
  doc.text('Invoice No.', col3, y);

  y += 4.5;
  doc.setFont('courier', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 24, 39);
  doc.text('1/1', col1, y);
  doc.text(formatDateShort(invoice.issueDate), col2, y);
  doc.text(invoice.invoiceNumber, col3, y);

  // Minimalist Service Table
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(107, 114, 128);
  const cSvc = margin;
  const cQty = margin + 106;
  const cRate = margin + 138;
  const cAmt = pageW - margin;

  doc.text('Service', cSvc, y);
  doc.text('Qty', cQty, y, { align: 'right' });
  doc.text('Rate', cRate, y, { align: 'right' });
  doc.text('Amount', cAmt, y, { align: 'right' });

  y += 2.2;
  doc.setDrawColor(209, 213, 219);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageW - margin, y);

  y += 6.5;
  doc.setFont('courier', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 24, 39);

  invoice.lineItems.forEach((item) => {
    if (y > 228) {
      doc.addPage();
      y = 24;
    }
    const descWrapped = doc.splitTextToSize(item.description, 88);
    doc.text(descWrapped, cSvc, y);
    doc.text(String(item.qty), cQty, y, { align: 'right' });
    doc.setTextColor(75, 85, 99);
    doc.text(formatPdfINR(item.rate, 2), cRate, y, { align: 'right' });
    doc.setTextColor(17, 24, 39);
    doc.text(formatPdfINR(item.qty * item.rate, 2), cAmt, y, { align: 'right' });
    y += Math.max(1, descWrapped.length) * 4.6 + 4.5;
  });

  // Totals block anchored cleanly above footer
  y = Math.max(y + 10, 206);
  const boxW = 78;
  const boxX = pageW - margin - boxW;

  doc.setDrawColor(209, 213, 219);
  doc.line(boxX, y, pageW - margin, y);
  y += 5.5;
  doc.setFont('courier', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 65, 81);
  doc.text('Subtotal', boxX, y);
  doc.text(formatPdfINR(totals.subtotal, 2), pageW - margin, y, { align: 'right' });

  y += 3;
  doc.line(boxX, y, pageW - margin, y);

  if (invoice.notes) {
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    const notesLines = doc.splitTextToSize(invoice.notes, boxW);
    doc.text(notesLines, boxX, y);
    y += notesLines.length * 3.8 + 1.5;
    doc.line(boxX, y, pageW - margin, y);
  }

  y += 6;
  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text('TOTAL', boxX, y);
  doc.text(formatPdfINR(totals.subtotal, 2), pageW - margin, y, { align: 'right' });

  y += 3;
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.6);
  doc.line(boxX, y, pageW - margin, y);
  doc.setLineWidth(0.3);

  // 3-Column Studio Footer
  const footerY = pageH - 28;
  doc.setDrawColor(229, 231, 235);
  doc.line(margin, footerY - 5, pageW - margin, footerY - 5);

  const fColW = contentW / 3 - 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(17, 24, 39);
  doc.text(profile.studioName || 'Design Studio', margin, footerY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(107, 114, 128);
  if (profile.ownerName) doc.text(profile.ownerName, margin, footerY + 4);

  const fCol2 = margin + contentW / 3;
  const fAddr = doc.splitTextToSize(profile.address || '', fColW);
  if (fAddr.length > 0 && fAddr[0]) doc.text(fAddr, fCol2, footerY);
  if (profile.email) {
    doc.text(profile.email, fCol2, footerY + Math.max(1, fAddr.length) * 3.6 + 0.8);
  }

  const fCol3 = margin + (contentW / 3) * 2;
  const fBank = doc.splitTextToSize(profile.bankDetails || '', fColW);
  if (fBank.length > 0 && fBank[0]) doc.text(fBank, fCol3, footerY);
  if (profile.upiId) {
    doc.text(`UPI: ${profile.upiId}`, fCol3, footerY + Math.max(1, fBank.length) * 3.6 + 0.8);
  }
}

export function downloadInvoicePdf(
  invoice: Invoice,
  profile: StudioProfile,
  template: InvoiceTemplateId = 'minimal',
  studioIcon?: StudioIconConfig,
  contactAddress?: string
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  if (template === 'swiss_mono') {
    downloadSwissMonoPdf(doc, invoice, profile, studioIcon, contactAddress);
    const safeCompany = (invoice.contactCompany || 'Client').replace(/[^a-zA-Z0-9_-]+/g, '-');
    doc.save(`${invoice.invoiceNumber}-${safeCompany}.pdf`);
    return;
  }

  const pageW = 210;
  const margin = 16;
  const contentW = pageW - margin * 2;
  const totals = computeInvoiceTotals(invoice.lineItems, 'none');
  const clientTitle = invoice.contactCompany || invoice.contactName;

  const isEmerald = template === 'emerald';
  const isEditorial = template === 'editorial';
  const isSwissGrid = template === 'swiss_grid';

  let y = 18;

  if (isEmerald) {
    doc.setFillColor(5, 150, 105);
    doc.rect(0, 0, pageW, 4, 'F');
    y = 20;
  } else if (isEditorial) {
    doc.setFillColor(17, 24, 39);
    doc.rect(0, 0, pageW, 3, 'F');
    doc.setFillColor(247, 246, 243);
    doc.rect(0, 3, pageW, 44, 'F');
    y = 18;
  } else if (isSwissGrid) {
    doc.setDrawColor(17, 24, 39);
    doc.setLineWidth(0.7);
    doc.line(margin, 14, pageW - margin, 14);
    doc.setLineWidth(0.4);
    y = 22;
  }

  // Studio Profile Icon + Studio Header Left
  const iconSize = 13;
  drawStudioIconInPdf(doc, studioIcon, profile.studioName, margin, y - 4, iconSize);
  const studioTextX = margin + iconSize + 4;

  if (isEmerald) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(4, 120, 87);
    doc.text('DESIGN STUDIO INVOICE', studioTextX, y - 1);
  } else if (isEditorial && profile.ownerName) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text(profile.ownerName.toUpperCase(), studioTextX, y - 1);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(17, 24, 39);
  doc.text(profile.studioName || 'Design Studio', studioTextX, y + 4);

  if (isEmerald) {
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(167, 243, 208);
    doc.roundedRect(pageW - margin - 58, y - 5, 58, 25, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(4, 120, 87);
    doc.text('INVOICE', pageW - margin - 4, y + 0.5, { align: 'right' });

    doc.setFontSize(12);
    doc.setTextColor(17, 24, 39);
    doc.text(invoice.invoiceNumber, pageW - margin - 4, y + 6.5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(75, 85, 99);
    doc.text(`Invoice Date: ${formatDateShort(invoice.issueDate)}`, pageW - margin - 4, y + 12, {
      align: 'right',
    });
    doc.text(`Terms: ${invoice.paymentTerms}`, pageW - margin - 4, y + 16.2, {
      align: 'right',
    });
  } else if (isSwissGrid) {
    const gridX1 = pageW - margin - 62;
    const gridX2 = pageW - margin - 28;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(107, 114, 128);
    doc.text('DOCUMENT', gridX1, y - 1);
    doc.text('INVOICE NO.', gridX2, y - 1);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(17, 24, 39);
    doc.text('INVOICE', gridX1, y + 3.5);
    doc.text(invoice.invoiceNumber, gridX2, y + 3.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(107, 114, 128);
    doc.text('INVOICE DATE', gridX1, y + 10);
    doc.text('STATUS', gridX2, y + 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(17, 24, 39);
    doc.text(formatDateShort(invoice.issueDate), gridX1, y + 14.5);
    doc.text(invoice.status.toUpperCase(), gridX2, y + 14.5);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(107, 114, 128);
    doc.text('INVOICE', pageW - margin, y, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(17, 24, 39);
    doc.text(invoice.invoiceNumber, pageW - margin, y + 6, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(75, 85, 99);
    doc.text(`Invoice Date: ${formatDateShort(invoice.issueDate)}`, pageW - margin, y + 12, {
      align: 'right',
    });
    doc.text(`Terms: ${invoice.paymentTerms}`, pageW - margin, y + 16.5, {
      align: 'right',
    });
  }

  y += 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(75, 85, 99);
  const addrLines = doc.splitTextToSize(profile.address || '', 82);
  doc.text(addrLines, studioTextX, y);

  const leftAfterAddr = y + Math.max(1, addrLines.length) * 4.1;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  if (profile.email) {
    doc.text(profile.email, studioTextX, leftAfterAddr + 0.8);
  }

  y = Math.max(leftAfterAddr + 8, y + 16);
  if (isEditorial) {
    y = Math.max(y, 47);
  }
  doc.setDrawColor(isSwissGrid ? 17 : 229, isSwissGrid ? 24 : 231, isSwissGrid ? 39 : 235);
  doc.setLineWidth(isSwissGrid ? 0.5 : 0.4);
  doc.line(margin, y, pageW - margin, y);

  // Clean Billed To Only (No Attn, No Location, No Project Ref)
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(isEmerald ? 4 : 107, isEmerald ? 120 : 114, isEmerald ? 87 : 128);
  doc.text('BILLED TO', margin, y);
  doc.text(isSwissGrid ? 'PAYMENT TERMS' : 'STATUS', pageW - margin, y, { align: 'right' });

  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text(clientTitle, margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    isSwissGrid ? invoice.paymentTerms || 'Net 14' : invoice.status.toUpperCase(),
    pageW - margin,
    y,
    { align: 'right' }
  );

  let clientOffset = 6;
  if (contactAddress) {
    y += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(75, 85, 99);
    const cAddrWrapped = doc.splitTextToSize(contactAddress, 95);
    doc.text(cAddrWrapped, margin, y);
    clientOffset = cAddrWrapped.length * 4.2 + 5;
  }

  y += Math.max(8, clientOffset);

  // Line Items Table Header
  if (isEmerald) {
    doc.setFillColor(236, 253, 245);
    doc.rect(margin, y, contentW, 8, 'F');
    doc.setDrawColor(167, 243, 208);
    doc.line(margin, y, pageW - margin, y);
    doc.line(margin, y + 8, pageW - margin, y + 8);
  } else if (isEditorial || isSwissGrid) {
    doc.setDrawColor(17, 24, 39);
    doc.setLineWidth(0.6);
    doc.line(margin, y + 8, pageW - margin, y + 8);
    doc.setLineWidth(0.4);
  } else {
    doc.setFillColor(248, 249, 250);
    doc.rect(margin, y, contentW, 8, 'F');
    doc.setDrawColor(229, 231, 235);
    doc.line(margin, y, pageW - margin, y);
    doc.line(margin, y + 8, pageW - margin, y + 8);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(isEmerald ? 6 : 75, isEmerald ? 78 : 85, isEmerald ? 59 : 99);

  const colIdx = margin + 3;
  const colDesc = margin + 11;
  const colQty = margin + 115;
  const colRate = margin + 144;
  const colAmt = pageW - margin - 3;

  doc.text('#', colIdx, y + 5.2);
  doc.text('DESCRIPTION', colDesc, y + 5.2);
  doc.text('QTY', colQty, y + 5.2, { align: 'right' });
  doc.text('RATE', colRate, y + 5.2, { align: 'right' });
  doc.text('AMOUNT', colAmt, y + 5.2, { align: 'right' });

  y += 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(17, 24, 39);

  invoice.lineItems.forEach((item, idx) => {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setTextColor(107, 114, 128);
    doc.text(String(idx + 1), colIdx, y);
    doc.setTextColor(17, 24, 39);

    const descWrapped = doc.splitTextToSize(item.description, 95);
    doc.text(descWrapped, colDesc, y);
    doc.text(String(item.qty), colQty, y, { align: 'right' });
    doc.text(formatPdfINR(item.rate, 0), colRate, y, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatPdfINR(item.qty * item.rate, 2), colAmt, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');

    const rowHeight = Math.max(1, descWrapped.length) * 4.4 + 3.5;
    y += rowHeight;
    doc.setDrawColor(243, 244, 246);
    doc.line(margin, y - 1.5, pageW - margin, y - 1.5);
  });

  // Totals Box
  y += 7;
  const boxW = 68;
  const boxX = pageW - margin - boxW;
  const labelX = boxX + (isEmerald ? 4 : 0);
  const valX = pageW - margin - (isEmerald ? 4 : 0);

  if (isEmerald) {
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(167, 243, 208);
    doc.roundedRect(boxX, y - 5, boxW, 20, 2, 2, 'FD');
  } else if (isEditorial || isSwissGrid) {
    doc.setDrawColor(17, 24, 39);
    doc.setLineWidth(0.5);
    doc.line(boxX, y - 4, pageW - margin, y - 4);
    doc.setLineWidth(0.4);
  }

  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);
  doc.text('Subtotal', labelX, y);
  doc.setTextColor(17, 24, 39);
  doc.text(formatPdfINR(totals.subtotal, 2), valX, y, { align: 'right' });
  y += 5.5;

  doc.setDrawColor(isEmerald ? 167 : 209, isEmerald ? 243 : 213, isEmerald ? 208 : 219);
  doc.line(labelX, y, valX, y);
  y += 5.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  if (isEmerald) {
    doc.setTextColor(6, 78, 59);
  } else {
    doc.setTextColor(17, 24, 39);
  }
  doc.text('Total Value', labelX, y);
  doc.text(formatPdfINR(totals.subtotal, 2), valX, y, { align: 'right' });

  // Payment Details & Notes
  y += 16;
  if (isEditorial) {
    doc.setFillColor(247, 246, 243);
    doc.roundedRect(margin, y, contentW, 26, 2, 2, 'F');
    y += 6;
  } else {
    doc.setDrawColor(229, 231, 235);
    doc.line(margin, y, pageW - margin, y);
    y += 7;
  }

  const instrX = isEditorial ? margin + 4 : margin;
  const instrW = isEditorial ? contentW - 8 : contentW;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(17, 24, 39);
  doc.text('Payment Instructions', instrX, y);

  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(75, 85, 99);
  if (profile.bankDetails) {
    const bankWrapped = doc.splitTextToSize(`Bank Transfer: ${profile.bankDetails}`, instrW);
    doc.text(bankWrapped, instrX, y);
    y += bankWrapped.length * 4.2;
  }
  if (profile.upiId) {
    doc.text(`UPI ID: ${profile.upiId}`, instrX, y);
    y += 4.5;
  }
  if (invoice.notes) {
    y += 2;
    const notesWrapped = doc.splitTextToSize(`Notes: ${invoice.notes}`, instrW);
    doc.setTextColor(107, 114, 128);
    doc.text(notesWrapped, instrX, y);
  }

  const safeCompany = (invoice.contactCompany || 'Client').replace(/[^a-zA-Z0-9_-]+/g, '-');
  doc.save(`${invoice.invoiceNumber}-${safeCompany}.pdf`);
}

export function downloadTransactionPdf(tx: Transaction, profile: StudioProfile): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = 210;
  const margin = 18;
  let y = 22;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(17, 24, 39);
  doc.text(profile.studioName || 'Finance Flow', margin, y);

  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  doc.text('PAYMENT RECEIPT', pageW - margin, y, { align: 'right' });

  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`${profile.state}  |  ${profile.email}`, margin, y);
  doc.text(`Ref: ${tx.reference || tx.id}`, pageW - margin, y, { align: 'right' });

  y += 8;
  doc.setDrawColor(229, 231, 235);
  doc.line(margin, y, pageW - margin, y);

  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(
    tx.type === 'income' ? 5 : 17,
    tx.type === 'income' ? 150 : 24,
    tx.type === 'income' ? 105 : 39
  );
  const signedAmount =
    tx.type === 'income'
      ? `+${formatPdfINR(tx.amount, 2)}`
      : tx.type === 'expense'
        ? `-${formatPdfINR(tx.amount, 2)}`
        : formatPdfINR(tx.amount, 2);
  doc.text(signedAmount, margin, y);

  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(75, 85, 99);
  doc.text(
    `${formatDateShort(tx.date)}  |  ${tx.timeLabel || 'Recorded'}  |  Status: ${tx.status.toUpperCase()}`,
    margin,
    y
  );

  y += 12;
  const rows: [string, string][] = [
    ['Party / Description', tx.title],
    ['Details', tx.subtitle || '-'],
    ['Type', tx.type.toUpperCase()],
    ['Category', tx.category],
    ['Account', tx.account],
    ['Payment Method', tx.paymentMethod],
    ['Reference', tx.reference || '-'],
    ['Notes', tx.notes || '-'],
  ];

  for (const [label, val] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text(label, margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(17, 24, 39);
    const wrapped = doc.splitTextToSize(val, 110);
    doc.text(wrapped, pageW - margin, y, { align: 'right' });

    y += Math.max(1, wrapped.length) * 4.5 + 3.5;
    doc.setDrawColor(243, 244, 246);
    doc.line(margin, y - 1.5, pageW - margin, y - 1.5);
  }

  const safeRef = (tx.reference || tx.id).replace(/[^a-zA-Z0-9_-]+/g, '-');
  doc.save(`Receipt-${safeRef}.pdf`);
}
