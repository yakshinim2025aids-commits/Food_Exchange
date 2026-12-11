import { useEffect, useState, useCallback } from 'react';
import { QrCode, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import PickupQRModal from '../components/PickupQRModal';
import VerifyPickupModal from '../components/VerifyPickupModal';
import { Star } from 'lucide-react';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-sky-100 text-sky-800',
  collected: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-rose-100 text-rose-800',
  cancelled: 'bg-slate-200 text-slate-700',
};

export default function PickupsPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qrModalPickup, setQrModalPickup] = useState(null);
  const [verifyModalPickup, setVerifyModalPickup] = useState(null);
  const [ratedListings, setRatedListings] = useState(new Set());
  const [ratingDrafts, setRatingDrafts] = useState({});

  const loadPickups = useCallback(async () => {
    try {
      const [pickupResponse, requestResponse, ratingResponse] = await Promise.all([
        api.get('/pickups/my'),
        api.get('/requests/mine'),
        api.get('/ratings/mine'),
      ]);
      const savedPickups = pickupResponse.data.pickups || [];
      const requestHistory = (requestResponse.data.requests || [])
        .filter((request) => request.status !== 'accepted')
        .map((request) => {
          const listing = request.listingId || {};
          return {
            ...request,
            isRequest: true,
            donor: user?.role === 'donor' ? user : listing.donorId,
            receiver: request.receiverId,
            listing,
            servingsRequested: listing.quantity,
            note: request.message,
          };
        });
      setPickups([...requestHistory, ...savedPickups]);
      setRatedListings(new Set((ratingResponse.data.ratings || []).map((rating) => String(rating.listingId))));
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load pickup requests');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadPickups();
  }, [loadPickups]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadPickups();
    ['request:new', 'request:accepted', 'pickup:approved', 'pickup:collected', 'listing:locked'].forEach((event) =>
      socket.on(event, refresh)
    );
    return () => {
      ['request:new', 'request:accepted', 'pickup:approved', 'pickup:collected', 'listing:locked'].forEach((event) =>
        socket.off(event, refresh)
      );
    };
  }, [socket, loadPickups]);

  const handleAction = async (item, action) => {
    try {
      if (item.isRequest) {
        await api.patch(`/requests/${item._id}/${action === 'approve' ? 'accept' : 'reject'}`);
      } else {
        await api.patch(`/pickups/${item._id}/${action}`);
      }
      await loadPickups();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update this pickup');
    }
  };

  const submitRating = async (pickup) => {
    const listingId = pickup.listing?._id;
    const receiverId = pickup.receiver?._id || pickup.receiver;
    const donorId = pickup.donor?._id || pickup.donor;
    const toUser = user?._id === donorId ? receiverId : donorId;
    const draft = ratingDrafts[listingId] || { score: 5, comment: '' };
    try {
      await api.post('/ratings', {
        listingId,
        toUser,
        score: Number(draft.score),
        comment: draft.comment,
      });
      setRatedListings((current) => new Set([...current, String(listingId)]));
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit rating');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pickup Requests & QR Handoffs</h1>
        <p className="text-sm text-slate-500">
          Review requests, share the pickup PIN, and confirm completed handoffs.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading pickups...</div>
      ) : pickups.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          No pickup requests yet.
        </div>
      ) : (
        <div className="space-y-4">
          {pickups.map((pickup) => {
            const donorId = pickup.donor?._id || pickup.donor;
            const isDonor = donorId === user?._id || user?.role === 'admin';
            const isReceiver = pickup.receiver?._id === user?._id;
            const status = pickup.status;
            return (
              <div
                key={`${pickup.isRequest ? 'request' : 'pickup'}-${pickup._id}`}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-bold text-slate-900 text-lg">
                        {pickup.listing?.foodName || 'Food listing'}
                      </h2>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${STATUS_BADGE[status] || 'bg-slate-100 text-slate-700'}`}>
                        {status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Donor: <strong>{pickup.donor?.organizationName || 'Donor'}</strong> ({pickup.donor?.phone || 'N/A'}) •
                      Receiver: <strong>{pickup.receiver?.organizationName || 'Receiver'}</strong> ({pickup.receiver?.phone || 'N/A'})
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {pickup.servingsRequested || pickup.listing?.quantity} meals • {pickup.listing?.address}
                    </p>
                    {pickup.note && <p className="text-xs text-slate-500 mt-1 italic">Note: “{pickup.note}”</p>}
                        {status === 'collected' && pickup.listing?._id && !ratedListings.has(String(pickup.listing._id)) && (
                          <form
                            className="mt-3 flex flex-wrap items-center gap-2"
                            onSubmit={(event) => {
                              event.preventDefault();
                              submitRating(pickup);
                            }}
                          >
                            <label className="inline-flex items-center gap-1 text-xs text-slate-600">
                              <Star className="w-4 h-4 text-amber-500" />
                              Rate handoff
                            </label>
                            <select
                              aria-label="Rating score"
                              value={ratingDrafts[pickup.listing._id]?.score || 5}
                              onChange={(event) => setRatingDrafts((drafts) => ({
                                ...drafts,
                                [pickup.listing._id]: { ...drafts[pickup.listing._id], score: event.target.value },
                              }))}
                              className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                            >
                              {[5, 4, 3, 2, 1].map((score) => <option key={score} value={score}>{score} / 5</option>)}
                            </select>
                            <input
                              maxLength={500}
                              value={ratingDrafts[pickup.listing._id]?.comment || ''}
                              onChange={(event) => setRatingDrafts((drafts) => ({
                                ...drafts,
                                [pickup.listing._id]: { ...drafts[pickup.listing._id], comment: event.target.value },
                              }))}
                              placeholder="Optional comment"
                              className="min-w-36 flex-1 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                            />
                            <button type="submit" className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">
                              Submit rating
                            </button>
                          </form>
                        )}
                        {status === 'collected' && pickup.listing?._id && ratedListings.has(String(pickup.listing._id)) && (
                          <p className="mt-2 text-xs font-medium text-emerald-700">Thank you for rating this handoff.</p>
                        )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {isDonor && status === 'pending' && (
                      <>
                        <button onClick={() => handleAction(pickup, 'approve')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
                          <CheckCircle2 className="w-4 h-4" /> Accept & Generate QR
                        </button>
                        <button onClick={() => handleAction(pickup, 'reject')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100">
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      </>
                    )}
                    {isReceiver && status === 'approved' && (
                      <button onClick={() => setQrModalPickup(pickup)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
                        <QrCode className="w-4 h-4" /> Show Pickup QR & PIN
                      </button>
                    )}
                    {isDonor && status === 'approved' && (
                      <button onClick={() => setVerifyModalPickup(pickup)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700">
                        <ShieldCheck className="w-4 h-4" /> Verify QR / PIN & Complete
                      </button>
                    )}
                    {isReceiver && status === 'approved' && (
                      <button onClick={() => handleAction(pickup, 'cancel')} className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PickupQRModal pickup={qrModalPickup} onClose={() => setQrModalPickup(null)} />
      <VerifyPickupModal
        pickup={verifyModalPickup}
        onClose={() => setVerifyModalPickup(null)}
        onConfirmed={() => {
          setVerifyModalPickup(null);
          loadPickups();
        }}
      />
    </div>
  );
}
