import React from 'react';
import { Download, X } from 'lucide-react';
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
        <div className="px-5 py-3.5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-gray-900 truncate">
              Preview · {invoice.invoiceNumber} — {invoice.contactCompany}
            </h2>
            <p className="text-xs text-gray-500">
              Switch template styles and download as A4 PDF
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center p-0.5 bg-gray-100 rounded-lg overflow-x-auto max-w-full">
              {INVOICE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onChangeTemplate(tpl.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    template === tpl.id
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tpl.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onDownloadPdf(template)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 cursor-pointer"
              aria-label="Close invoice preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable A4 Sheet Canvas */}
        <div className="flex-1 overflow-y-auto bg-gray-100/90 p-4 sm:p-7">
          <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm bg-white max-w-[794px] mx-auto">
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
