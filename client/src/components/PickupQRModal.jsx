import { X, Copy, Check } from 'lucide-react';
import { useState } from 'react';

export default function PickupQRModal({ pickup, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!pickup) return null;

  const copyToken = () => {
    navigator.clipboard?.writeText(pickup.pickupPin || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Collection QR & PIN</h2>
            <p className="text-xs text-slate-500 mt-0.5">{pickup.listing?.foodName}</p>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-50 rounded-2xl p-5 flex flex-col items-center space-y-3 border border-slate-200">
          {pickup.qrDataUrl ? (
            <img
              src={pickup.qrDataUrl}
              alt="Pickup QR Code"
              className="w-52 h-52 rounded-xl bg-white p-2 border border-slate-200"
            />
          ) : (
            <div className="text-xs text-slate-500 py-10">QR Code unavailable</div>
          )}

          <div className="text-center">
            <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
              Backup 6-Digit PIN
            </p>
            <p className="text-3xl font-extrabold tracking-[0.25em] text-emerald-700 mt-1">
              {pickup.pickupPin}
            </p>
          </div>
        </div>

        <div className="text-xs text-slate-600 space-y-1 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
          <p className="font-semibold text-emerald-900">Pickup Location</p>
          <p>{pickup.listing?.address}</p>
          {pickup.listing?.pickupInstructions && (
            <p className="text-emerald-800">Note: {pickup.listing.pickupInstructions}</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">Share this PIN with the donor at handoff.</span>
          <button
            onClick={copyToken}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy PIN'}
          </button>
        </div>
      </div>
    </div>
  );
}
