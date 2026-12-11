import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Trash2, CheckCircle2, XCircle, Download } from 'lucide-react';
import api from '../api/axios';
import FoodCard from '../components/FoodCard';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

const downloadCertificate = (listing, donorName) => {
  const meals = Number(listing.quantity || 0);
  const kgRescued = (meals * 0.4).toFixed(1);
  const co2Saved = (kgRescued * 2.5).toFixed(1);
  const date = new Date(listing.createdAt).toLocaleDateString();
  const certificate = `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>FoodBridge contribution certificate</title>
<style>
body{font-family:Georgia,serif;background:#f0fdf4;color:#123b2b;padding:48px}
main{max-width:760px;margin:auto;background:white;border:8px double #059669;padding:64px 48px;text-align:center}
h1{font-size:38px;color:#047857}h2{font-size:28px;margin:32px 0}
.metric{font:18px Arial,sans-serif;line-height:1.9}.small{color:#64748b;font:14px Arial,sans-serif}
button{margin-top:24px;padding:12px 20px;background:#047857;color:white;border:0;border-radius:8px}
@media print{body{background:white;padding:0}button{display:none}main{border:8px double #059669}}
</style><main><p>FOODBRIDGE • COMMUNITY FOOD RESCUE</p><h1>Contribution Certificate</h1>
<p>This certifies that <strong>${escapeHtml(donorName || 'Food donor')}</strong>
rescued surplus food through a verified community pickup.</p>
<h2>${escapeHtml(listing.foodName)}</h2>
<p class="metric">${meals.toLocaleString()} meals rescued<br>${kgRescued} kg food saved<br>${co2Saved} kg CO₂ avoided</p>
<p class="small">Listing posted ${escapeHtml(date)} • Listing reference ${escapeHtml(listing._id)}</p>
<p class="small">Thank you for helping turn surplus food into community nourishment.</p>
<button onclick="window.print()">Print / Save as PDF</button></main></html>`;
  const blob = new Blob([certificate], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `foodbridge-certificate-${listing._id}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default function DonorDashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { socket, pushToast } = useSocket();
  const [listings, setListings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState(null);
  const [matchesByListing, setMatchesByListing] = useState({});
  const [matchingListingId, setMatchingListingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      const [listingResponse, requestResponse] = await Promise.all([
        api.get('/listings/mine'),
        api.get('/requests/mine'),
      ]);
      setListings(listingResponse.data.listings || []);
      setRequests((requestResponse.data.requests || []).filter((request) => request.status === 'pending'));
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load your donor dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on('request:new', loadDashboard);
    socket.on('request:accepted', loadDashboard);
    return () => {
      socket.off('request:new', loadDashboard);
      socket.off('request:accepted', loadDashboard);
    };
  }, [socket, loadDashboard]);

  const handleRequest = async (request, action) => {
    setActionId(request._id);
    setError('');
    try {
      await api.patch(`/requests/${request._id}/${action}`);
      pushToast(action === 'accept' ? 'Request accepted' : 'Request declined', request.listingId?.foodName || 'Pickup request');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update this request');
    } finally {
      setActionId(null);
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.delete(`/listings/${id}`);
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete listing');
    }
  };

  const loadMatches = async (listingId) => {
    if (matchesByListing[listingId]) {
      setMatchesByListing((matches) => {
        const next = { ...matches };
        delete next[listingId];
        return next;
      });
      return;
    }
    setMatchingListingId(listingId);
    setError('');
    try {
      const { data } = await api.get(`/listings/${listingId}/matches`);
      setMatchesByListing((matches) => ({ ...matches, [listingId]: data.matches || [] }));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load receiver matches');
    } finally {
      setMatchingListingId(null);
    }
  };

  const filtered = filter === 'all' ? listings : listings.filter((listing) => listing.status === filter);
  const verificationStatus = user?.verificationStatus || (user?.isVerified ? 'verified' : 'pending');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('donorDashboard')}</h1>
          <p className="text-sm text-slate-500">Manage food posts, incoming requests, nearby receiver matches, and verified contributions.</p>
        </div>
        {user?.isVerified && verificationStatus === 'verified' && (
          <Link to="/post-food" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 shadow-sm">
            <PlusCircle className="w-4 h-4" /> Post Surplus Food
          </Link>
        )}
      </div>

      {verificationStatus !== 'verified' && (
        <div className={`p-4 rounded-xl border text-sm ${
          verificationStatus === 'rejected'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}>
          <p className="font-semibold">
            {verificationStatus === 'rejected'
              ? 'Your donor account was not approved.'
              : 'Your donor account is awaiting admin verification.'}
          </p>
          <p className="mt-1">
            {verificationStatus === 'rejected'
              ? `Reason: ${user?.rejectionReason || 'Please contact FoodBridge support for details.'}`
              : 'Food posting and other verified donor features will be available after approval.'}
          </p>
        </div>
      )}

      {error && <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('pickupRequests')}</h2>
            <p className="text-xs text-slate-500">Accepting one request locks the listing and generates the receiver’s pickup OTP.</p>
          </div>
          <Link to="/pickups" className="text-sm font-semibold text-emerald-700 hover:underline">Pickup coordination</Link>
        </div>
        {loading ? <p className="text-sm text-slate-500">Loading requests…</p> : requests.length === 0 ? (
          <p className="text-sm text-slate-500">{t('noRequests')}</p>
        ) : (
          <div className="space-y-3">
            {requests.map((request) => (
              <article key={request._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4">
                <div>
                  <p className="font-semibold text-slate-900">{request.listingId?.foodName || 'Food listing'}</p>
                  <p className="text-xs text-slate-500">
                    {request.receiverId?.organizationName || request.receiverId?.name || 'Receiver'}
                    {request.message ? ` • ${request.message}` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button disabled={actionId === request._id} onClick={() => handleRequest(request, 'accept')} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold disabled:opacity-50">
                    <CheckCircle2 className="w-4 h-4" /> {t('accept')}
                  </button>
                  <button disabled={actionId === request._id} onClick={() => handleRequest(request, 'reject')} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold disabled:opacity-50">
                    <XCircle className="w-4 h-4" /> {t('reject')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        {['all', 'available', 'requested', 'accepted', 'picked', 'expired'].map((status) => (
          <button key={status} onClick={() => setFilter(status)} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition ${filter === status ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {status}
          </button>
        ))}
      </div>

      {loading ? <div className="text-center py-12 text-slate-500">Loading your donations...</div> : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-slate-600 font-medium">No surplus listings in this status yet.</p>
          {user?.isVerified && verificationStatus === 'verified' && (
            <Link to="/post-food" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:underline"><PlusCircle className="w-4 h-4" /> Post your first batch</Link>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <FoodCard key={item._id} listing={item} actions={
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Status: {item.status}</span>
                {item.status === 'picked' ? (
                  <button onClick={() => downloadCertificate(item, user?.organizationName || user?.name)} className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline">
                    <Download className="w-3.5 h-3.5" /> Certificate
                  </button>
                ) : ['available', 'requested'].includes(item.status) ? (
                  <>
                  <button disabled={matchingListingId === item._id} onClick={() => loadMatches(item._id)} className="text-xs font-semibold text-sky-700 hover:underline disabled:opacity-50">
                    {matchingListingId === item._id ? t('loading') : 'Match NGOs'}
                  </button>
                  <button onClick={() => handleCancel(item._id)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline">
                    <Trash2 className="w-3.5 h-3.5" /> Cancel
                  </button>
                  </>
                ) : null}
                {matchesByListing[item._id] && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-slate-700">Verified nearby NGO matches</p>
                    {matchesByListing[item._id].length ? matchesByListing[item._id].map((match) => (
                      <div key={match._id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-700">{match.organizationName || match.name}</span>
                        <span className="shrink-0 text-slate-500">{match.distanceKm} km · {match.ratingCount ? `★ ${match.rating}` : 'New'} · {match.matchScore}% match</span>
                      </div>
                    )) : <p className="text-xs text-slate-500">No verified receivers found within 15 km.</p>}
                  </div>
                )}
              </div>
            } />
          ))}
        </div>
      )}
      <p className="sr-only">Contribution certificates for {user?.organizationName || user?.name} are downloadable for picked listings.</p>
    </div>
  );
}
