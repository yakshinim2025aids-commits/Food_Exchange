import { useEffect, useState } from 'react';
import { Clock, MapPin, Users, Package, ShieldCheck, AlertTriangle, Utensils } from 'lucide-react';
import { KG_PER_MEAL } from '../utils/constants';

export function formatRemainingTime(expiresAt, now = Date.now()) {
  const diffMs = new Date(expiresAt).getTime() - now;
  if (diffMs <= 0) return { label: 'Expired', urgency: 'expired' };
  const totalSec = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const label =
    hours > 0 ? `${hours}h ${mins}m left` : `${mins}m ${String(secs).padStart(2, '0')}s left`;
  const urgency = totalSec <= 5400 ? 'high' : totalSec <= 14400 ? 'medium' : 'low';
  return { label, urgency };
}

const URGENCY_STYLES = {
  high: 'bg-rose-100 text-rose-700 border-rose-200',
  medium: 'bg-amber-100 text-amber-800 border-amber-200',
  low: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  expired: 'bg-slate-200 text-slate-600 border-slate-300',
};

export default function FoodCard({ listing, actions }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { label: timeLabel, urgency } = formatRemainingTime(listing.expiresAt, now);
  const isVeg = listing.foodType !== 'non-veg';
  const estKg = Number((listing.quantity * KG_PER_MEAL).toFixed(1));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="relative h-44 bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center">
        {listing.photoUrl ? (
          <img
            src={listing.photoUrl}
            alt={listing.foodName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-emerald-600/60 flex flex-col items-center gap-1">
            <Utensils className="w-10 h-10" />
            <span className="text-xs font-medium">{listing.packaging || 'Fresh Surplus'}</span>
          </div>
        )}
        <span
          className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${URGENCY_STYLES[urgency]}`}
        >
          <Clock className="w-3.5 h-3.5" />
          {['available', 'requested'].includes(listing.status)
            ? timeLabel
            : listing.status.toUpperCase()}
        </span>
        <span
          className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold border ${
            isVeg
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {isVeg ? 'Veg' : 'Non-Veg'}
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-slate-900 leading-snug">{listing.foodName}</h3>
            {listing.distanceKm !== undefined && (
              <span className="shrink-0 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                {listing.distanceKm} km
              </span>
            )}
          </div>
          <p className="text-xs font-medium text-slate-500">
            {listing.donorId?.organizationName || 'Donor Kitchen'}
            {listing.donorId?.rating ? ` • ★ ${Number(listing.donorId.rating).toFixed(1)}` : ''}
          </p>
          {listing.description && (
            <p className="text-xs text-slate-600 line-clamp-2">{listing.description}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-4 text-xs text-slate-700 font-medium">
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              {listing.quantity} meals (~{estKg} kg)
            </span>
            <span className="inline-flex items-center gap-1">
              <Package className="w-3.5 h-3.5 text-emerald-600" />
              {listing.packaging}
            </span>
          </div>

          <p className="text-xs text-slate-500 flex items-start gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span className="line-clamp-1">{listing.address}</span>
          </p>

          {listing.safetyCheck?.checked && (
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium ${
                listing.safetyCheck.status === 'pass'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {listing.safetyCheck.status === 'pass' ? (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="line-clamp-1">{listing.safetyCheck.summary}</span>
            </div>
          )}
        </div>

        {actions && <div className="pt-2 border-t border-slate-100">{actions}</div>}
      </div>
    </div>
  );
}
