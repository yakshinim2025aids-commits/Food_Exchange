import { useState } from 'react';
import { X, QrCode } from 'lucide-react';
import api from '../api/axios';

export default function VerifyPickupModal({ pickup, onClose, onConfirmed }) {
  const [pickupPin, setPickupPin] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!pickup) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post(`/pickups/${pickup._id}/confirm`, {
        pickupPin: pickupPin.trim() || undefined,
        verificationToken: verificationToken.trim() || undefined,
      });
      onConfirmed(data.pickup);
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Confirm Handoff</h2>
              <p className="text-xs text-slate-500">
                Verify {pickup.receiver?.organizationName} at pickup
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Enter 6-Digit Pickup PIN
            </label>
            <input
              value={pickupPin}
              onChange={(e) => setPickupPin(e.target.value)}
              maxLength={6}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-center text-xl font-bold tracking-[0.3em]"
              placeholder="000000"
            />
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-xs text-slate-400 uppercase">or</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Scanned QR Payload / Token
            </label>
            <input
              value={verificationToken}
              onChange={(e) => setVerificationToken(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono"
              placeholder='Paste QR JSON or token string'
            />
          </div>

          <button
            type="submit"
            disabled={submitting || (!pickupPin.trim() && !verificationToken.trim())}
            className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50 text-sm transition"
          >
            {submitting ? 'Confirming...' : 'Verify & Complete Collection'}
          </button>
        </form>
      </div>
    </div>
  );
}
