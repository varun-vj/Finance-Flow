import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { BrandMark } from './BrandMark';
import { Polished3DIcon } from './Polished3DIcons';

export const AuthGateScreen: React.FC = () => {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-white border border-gray-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left studio sign-in panel */}
        <div className="p-8 md:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <BrandMark size={30} />
              <span className="text-lg font-bold tracking-tight text-gray-900 font-display">
                Finance Flow
              </span>
            </div>

            <h1 className="mt-8 text-2xl font-bold tracking-tight text-gray-900 leading-snug">
              Freelance design studio ledger and client invoicing.
            </h1>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              Track client retainers, send styled INR invoices from studio templates, approve vendor bills, and monitor net cash flow across all your devices.
            </p>
          </div>

          <div className="mt-8 space-y-4">
            {errorMsg && (
              <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 text-sm font-medium text-white bg-gray-900 rounded-xl hover:bg-gray-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              {signingIn ? 'Connecting your workspace...' : 'Continue with Google'}
              <ArrowRight className="w-4 h-4 ml-auto opacity-75" />
            </button>

            <p className="text-xs text-gray-500">
              Private studio workspace · Synced to your Google account · Sample studio records ready on first login
            </p>
          </div>
        </div>

        {/* Right summary preview panel */}
        <div className="bg-[#F8F9FA] border-t md:border-t-0 md:border-l border-gray-200 p-8 md:p-10 flex flex-col justify-between">
          <div className="space-y-5">
            <p className="text-xs font-medium text-gray-500">
              Built for Indian design studios
            </p>

            <div className="space-y-4">
              <div className="group flex items-start gap-3.5">
                <Polished3DIcon kind="templates" size={34} ambient />
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    Swiss & Studio Invoice Templates in INR
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Preview invoices live with Swiss Mono, Nordic Grid, Minimal, Editorial, or Emerald templates and download crisp A4 PDFs.
                  </p>
                </div>
              </div>

              <div className="group flex items-start gap-3.5">
                <Polished3DIcon kind="transactions" size={34} />
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    One-Click Payment Reconciliation
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Marking an invoice or vendor bill as paid automatically logs the ledger transaction.
                  </p>
                </div>
              </div>

              <div className="group flex items-start gap-3.5">
                <Polished3DIcon kind="cashflow" size={34} ambient />
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    Real-Time Cash Flow & Forecasts
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Track money in, tool subscriptions, subcontractor payouts, and 6-month studio runway.
                  </p>
                </div>
              </div>

              <div className="group flex items-start gap-3.5">
                <Polished3DIcon kind="reports" size={34} />
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    Monthly P&L & Client Analytics
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Instantly review studio revenue, operating expenses, profit margins, and top client retainers.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
            <span>Overview · Invoices · Bills · Cash Flow</span>
            <span className="font-mono text-gray-700">₹ INR</span>
          </div>
        </div>
      </div>
    </div>
  );
};
