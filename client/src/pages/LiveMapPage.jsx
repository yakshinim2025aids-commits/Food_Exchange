import { useEffect, useState, useCallback } from 'react';
import { Navigation, Search, RefreshCw, AlertCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import LiveFoodMap from '../components/LiveFoodMap';
import FoodCard from '../components/FoodCard';
import { useLanguage } from '../context/LanguageContext';

export default function LiveMapPage() {
  const { user } = useAuth();
  const { socket, pushToast } = useSocket();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const initialCenter =
    user?.location?.coordinates?.length === 2 ? user.location.coordinates : [77.61, 12.97];

  const [center, setCenter] = useState(initialCenter);
  const [radiusKm, setRadiusKm] = useState(15);
  const [dietaryType, setDietaryType] = useState('all');
  const [q, setQ] = useState('');
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listingError, setListingError] = useState('');

  const [requestTarget, setRequestTarget] = useState(null);
  const [note, setNote] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [requestError, setRequestError] = useState('');

  const canRequest = user?.role === 'receiver' && user?.isVerified;

  const fetchNearby = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/listings/nearby', {
        params: {
          lng: center[0],
          lat: center[1],
          radius: radiusKm,
          foodType: dietaryType === 'non_veg' ? 'non-veg' : dietaryType === 'all' ? 'all' : 'veg',
          q: q.trim() || undefined,
        },
      });
      setListings(data.listings || []);
      setListingError('');
    } catch (err) {
      setListingError(err.response?.data?.message || 'Could not load nearby listings');
    } finally {
      setLoading(false);
    }
  }, [center, radiusKm, dietaryType, q]);

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby]);

  useEffect(() => {
    if (!socket || user?.role !== 'receiver') return;
    socket.emit('receiver:search', {
      lng: center[0],
      lat: center[1],
      radiusKm,
    });
  }, [socket, user?.role, center, radiusKm]);

  useEffect(() => {
    if (!socket) return;
    const onRefresh = () => fetchNearby();
    socket.on('food:created', onRefresh);
    socket.on('listing:new', onRefresh);
    socket.on('food:expired', onRefresh);
    socket.on('listing:expired', onRefresh);
    socket.on('listing:locked', onRefresh);
    return () => {
      socket.off('food:created', onRefresh);
      socket.off('listing:new', onRefresh);
      socket.off('food:expired', onRefresh);
      socket.off('listing:expired', onRefresh);
      socket.off('listing:locked', onRefresh);
    };
  }, [socket, fetchNearby]);

  const useGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setCenter([Number(pos.coords.longitude.toFixed(6)), Number(pos.coords.latitude.toFixed(6))]);
    });
  };

  const openRequestModal = (item) => {
    setRequestTarget(item);
    setNote('');
    setRequestError('');
  };

  const submitPickupRequest = async (e) => {
    e.preventDefault();
    if (!requestTarget) return;
    setRequesting(true);
    setRequestError('');
    try {
      await api.post(`/requests/${requestTarget._id}`, { message: note });
      pushToast('Pickup Requested', `Sent request for ${requestTarget.foodName}`, 'emerald');
      setRequestTarget(null);
      fetchNearby();
      navigate('/pickups');
    } catch (err) {
      setRequestError(err.response?.data?.message || 'Could not request pickup');
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('mapTitle')}</h1>
          <p className="text-sm text-slate-500">
            Real-time hyperlocal listings within {radiusKm} km • Auto-refreshes via Socket.IO
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={useGps}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Navigation className="w-3.5 h-3.5 text-emerald-600" />
            My GPS
          </button>
          <button
            onClick={fetchNearby}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t('refresh')}
          </button>
        </div>
      </div>

      {user?.role === 'receiver' && !user?.isVerified && (
        <div className={`p-3.5 rounded-xl border text-sm flex items-center gap-2 ${
          user?.verificationStatus === 'rejected'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}>
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            {user?.verificationStatus === 'rejected'
              ? `Your receiver account was rejected. Reason: ${user.rejectionReason || 'Please contact FoodBridge support.'}`
              : 'Your receiver account is awaiting admin verification. An admin must verify your organization before you can request pickups.'}
          </span>
        </div>
      )}
      {listingError && <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{listingError}</div>}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={dietaryType}
          onChange={(e) => setDietaryType(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="all">All Dietary Types</option>
          <option value="veg">Veg</option>
          <option value="vegan">Vegan</option>
          <option value="jain">Jain</option>
          <option value="non_veg">Non-Veg</option>
        </select>
        <div className="flex items-center gap-3 px-2">
          <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            {t('radius')}: {radiusKm} km
          </span>
          <input
            type="range"
            min="2"
            max="30"
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="w-full accent-emerald-600"
          />
        </div>
      </div>

      <LiveFoodMap
        center={center}
        radiusKm={radiusKm}
        listings={listings}
        onSelectListing={openRequestModal}
        canRequest={canRequest}
      />

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          Available Nearby ({loading ? '...' : listings.length})
        </h2>
        {listings.length === 0 && !loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
            {t('noNearbyFood')} ({radiusKm} km)
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {listings.map((item) => (
              <FoodCard
                key={item._id}
                listing={item}
                actions={
                  canRequest ? (
                    <button
                      onClick={() => openRequestModal(item)}
                      className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition"
                    >
                      {t('requestPickup')}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500">
                      {user ? 'Verified receivers can request pickup' : 'Sign in as verified NGO to request'}
                    </span>
                  )
                }
              />
            ))}
          </div>
        )}
      </div>

      {requestTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Request Pickup</h3>
                <p className="text-xs text-slate-500">{requestTarget.foodName}</p>
              </div>
              <button onClick={() => setRequestTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            {requestError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {requestError}
              </div>
            )}
            <form onSubmit={submitPickupRequest} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Pickup Note
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  placeholder="Arriving in 20 mins with insulated food boxes..."
                />
              </div>
              <button
                type="submit"
                disabled={requesting}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 disabled:opacity-60"
              >
                {requesting ? 'Submitting...' : 'Confirm Pickup Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
