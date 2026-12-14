import React, { useEffect } from 'react';
import { Download, LayoutTemplate, X } from 'lucide-react';
import {
  Invoice,
  INVOICE_TEMPLATES,
  InvoiceTemplateId,
  StudioIconConfig,
  StudioProfile,
} from '../types/finance';
import { InvoiceSheet } from './InvoiceSheet';

interface InvoicePreviewModalProps {
  open: boolean;
  invoice: Invoice | null;
  profile: StudioProfile;
  template: InvoiceTemplateId;
  studioIcon?: StudioIconConfig;
  contactAddress?: string;
  onChangeTemplate: (tpl: InvoiceTemplateId) => void;
  onDownloadPdf: (tpl: InvoiceTemplateId) => void;
  onClose: () => void;
}

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  open,
  invoice,
  profile,
  template,
  studioIcon,
  contactAddress,
  onChangeTemplate,
  onDownloadPdf,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !invoice) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white border border-gray-200 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Toolbar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-gray-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white">
          <div className="flex items-start justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-gray-900 truncate">
                Preview · {invoice.invoiceNumber} — {invoice.contactCompany}
              </h2>
              <p className="text-xs text-gray-500">
                Switch template styles and download as A4 PDF
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 -mr-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 cursor-pointer shrink-0"
              aria-label="Close invoice preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-end sm:items-center gap-2 w-full lg:w-auto min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 flex-1 lg:flex-initial min-w-0">
              <label
                htmlFor="preview-invoice-template"
                className="text-[11px] font-medium text-gray-500 whitespace-nowrap"
              >
                Invoice Template
              </label>
              <div className="relative flex items-center flex-1 lg:flex-initial min-w-0">
                <LayoutTemplate className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 pointer-events-none" />
                <select
                  id="preview-invoice-template"
                  value={template}
                  onChange={(e) => onChangeTemplate(e.target.value as InvoiceTemplateId)}
                  aria-label="Invoice Template"
                  className="w-full lg:w-auto pl-8 pr-6 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:border-gray-300 focus:outline-none cursor-pointer truncate"
                >
                  {INVOICE_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDownloadPdf(template)}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              className="hidden lg:inline-flex p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 cursor-pointer shrink-0"
              aria-label="Close invoice preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable A4 Sheet Canvas */}
        <div className="flex-1 overflow-y-auto bg-gray-100/90 p-3 sm:p-7">
          <div className="border border-gray-200 rounded-lg overflow-x-auto shadow-sm bg-white max-w-[794px] mx-auto">
            <InvoiceSheet
              invoice={invoice}
              profile={profile}
              template={template}
              studioIcon={studioIcon}
              contactAddress={contactAddress}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
