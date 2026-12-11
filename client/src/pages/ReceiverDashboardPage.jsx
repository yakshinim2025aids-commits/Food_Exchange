import { useEffect, useState, useCallback } from 'react';
import { Navigation, Search, RefreshCw, AlertCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import LiveFoodMap from '../components/LiveFoodMap';
import FoodCard from '../components/FoodCard';
import { DEFAULT_CENTER } from '../utils/constants';

export default function ReceiverDashboardPage() {
  const { user } = useAuth();
  const initialCenter =
    user?.location?.coordinates?.length === 2 ? user.location.coordinates : DEFAULT_CENTER;

  const [center, setCenter] = useState(initialCenter);
  const [radiusKm, setRadiusKm] = useState(15);
  const [foodType, setFoodType] = useState('all');
  const [q, setQ] = useState('');
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const canRequest = user?.role === 'receiver' && user?.isVerified;

  const fetchNearby = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/listings/nearby', {
        params: {
          lng: center[0],
          lat: center[1],
          radius: radiusKm,
          foodType,
          q: q.trim() || undefined,
        },
      });
      setListings(data.listings || []);
    } finally {
      setLoading(false);
    }
  }, [center, radiusKm, foodType, q]);

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby]);

  const useGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setCenter([Number(pos.coords.longitude.toFixed(6)), Number(pos.coords.latitude.toFixed(6))]);
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Receiver Live Map</h1>
          <p className="text-sm text-slate-500">
            Discover nearby surplus food within {radiusKm} km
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
            Refresh
          </button>
        </div>
      </div>

      {user && !user.isVerified && user.role === 'receiver' && (
        <div className={`p-3.5 rounded-xl border text-sm flex items-center gap-2 ${
          user.verificationStatus === 'rejected'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}>
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            {user.verificationStatus === 'rejected'
              ? `Your receiver account was rejected. Reason: ${user.rejectionReason || 'Please contact FoodBridge support.'}`
              : 'Your receiver account is awaiting admin verification before you can claim food.'}
          </span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search meals or location..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={foodType}
          onChange={(e) => setFoodType(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="all">All Food Types</option>
          <option value="veg">Veg Only</option>
          <option value="non-veg">Non-Veg</option>
        </select>
        <div className="flex items-center gap-3 px-2">
          <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            Radius: {radiusKm} km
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
        onSelectListing={() => {}}
        canRequest={canRequest}
      />

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          Available Nearby ({loading ? '...' : listings.length})
        </h2>
        {listings.length === 0 && !loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
            No active surplus food within {radiusKm} km.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {listings.map((item) => (
              <FoodCard key={item._id} listing={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
