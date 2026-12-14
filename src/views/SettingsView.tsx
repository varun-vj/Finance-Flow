import React, { useEffect, useRef, useState } from 'react';
import { Save, Trash2, Upload, X } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  StudioIconConfig,
  StudioProfile,
} from '../types/finance';
import { StudioProfileIcon } from '../components/BrandMark';

interface SettingsViewProps {
  profile: StudioProfile;
  studioIcon: StudioIconConfig;
  onChangeStudioIcon: (cfg: StudioIconConfig) => void;
  onSaveProfile: (
    updates: Partial<Omit<StudioProfile, 'id' | 'ownerId'>>
  ) => Promise<void>;
  onClearAllData: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  studioIcon,
  onChangeStudioIcon,
  onSaveProfile,
  onClearAllData,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [iconUploadError, setIconUploadError] = useState('');
  const [studioName, setStudioName] = useState(profile.studioName);
  const [ownerName, setOwnerName] = useState(profile.ownerName);
  const [email, setEmail] = useState(profile.email);
  const [state, setState] = useState(profile.state);
  const [address, setAddress] = useState(profile.address);
  const [upiId, setUpiId] = useState(profile.upiId);
  const [bankDetails, setBankDetails] = useState(profile.bankDetails);
  const [defaultPaymentTermsDays, setDefaultPaymentTermsDays] = useState(
    profile.defaultPaymentTermsDays
  );
  const [openingBalance, setOpeningBalance] = useState(profile.openingBalance);

  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [busyDataAction, setBusyDataAction] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setStudioName(profile.studioName);
    setOwnerName(profile.ownerName);
    setEmail(profile.email);
    setState(profile.state);
    setAddress(profile.address);
    setUpiId(profile.upiId);
    setBankDetails(profile.bankDetails);
    setDefaultPaymentTermsDays(profile.defaultPaymentTermsDays);
    setOpeningBalance(profile.openingBalance);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      await onSaveProfile({
        studioName,
        ownerName,
        email,
        gstin: '',
        pan: '',
        state,
        address,
        upiId,
        bankDetails,
        defaultGstRate: 0,
        defaultPaymentTermsDays,
        openingBalance,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleIconFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) {
      setIconUploadError('Please choose an image smaller than 500 KB.');
      return;
    }
    setIconUploadError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeStudioIcon({
          ...studioIcon,
          customDataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Studio profile logo, payment instructions, and workspace data
        </p>
      </div>

      {/* Studio Profile Logo Upload Only */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <StudioProfileIcon
              config={studioIcon}
              studioName={studioName || profile.studioName}
              size={52}
              variant="ui"
            />
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Studio Profile Logo
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Upload a PNG, JPG, or WebP logo shown in your sidebar, header, and invoices.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleIconFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Logo
            </button>
            {studioIcon.customDataUrl && (
              <button
                type="button"
                onClick={() =>
                  onChangeStudioIcon({
                    presetId: studioIcon.presetId,
                    customDataUrl: '',
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Remove Logo
              </button>
            )}
          </div>
        </div>

        {iconUploadError && (
          <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
            {iconUploadError}
          </div>
        )}
      </div>

      {/* Studio & Invoice Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-gray-200 rounded-xl p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-semibold text-gray-900">
            Studio & Invoice Profile
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Displayed on your invoice previews, A4 PDF downloads, and payment reminders.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Studio / Business Name
            </label>
            <input
              type="text"
              value={studioName}
              onChange={(e) => setStudioName(e.target.value)}
              maxLength={BLUEPRINT_LIMITS.NAME_MAX}
              required
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Owner Name
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              maxLength={BLUEPRINT_LIMITS.NAME_MAX}
              required
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Studio Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
              required
              className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Location / State
            </label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              maxLength={BLUEPRINT_LIMITS.STATE_MAX}
              required
              className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              UPI ID for Invoices
            </label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              maxLength={BLUEPRINT_LIMITS.UPI_MAX}
              className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Studio Address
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
            Bank Transfer Details (NEFT / RTGS / IMPS)
          </label>
          <input
            type="text"
            value={bankDetails}
            onChange={(e) => setBankDetails(e.target.value)}
            maxLength={BLUEPRINT_LIMITS.BANK_MAX}
            className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Default Terms (Days)
            </label>
            <input
              type="number"
              min={0}
              max={180}
              value={defaultPaymentTermsDays}
              onChange={(e) => setDefaultPaymentTermsDays(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Opening Cash Balance (₹)
            </label>
            <input
              type="number"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-lg"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-gray-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Studio Settings'}
          </button>
        </div>
      </form>

      {/* Workspace Data Management */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-gray-900">
            Workspace Data
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Clear all contacts, invoices, bills, and transactions to start with a blank ledger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!confirmClear ? (
            <button
              type="button"
              disabled={busyDataAction}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-700 font-medium">
                Delete all contacts, invoices, bills, and transactions?
              </span>
              <button
                type="button"
                disabled={busyDataAction}
                onClick={async () => {
                  setBusyDataAction(true);
                  setErrorMsg('');
                  try {
                    await onClearAllData();
                    setConfirmClear(false);
                  } catch (err) {
                    setErrorMsg(
                      err instanceof Error ? err.message : 'Could not clear workspace data.'
                    );
                  } finally {
                    setBusyDataAction(false);
                  }
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
