import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';
import { formatRemainingTime } from './FoodCard';

const userIcon = L.divIcon({
  className: 'user-pin',
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 4px rgba(37,99,235,0.25);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const foodMarkerIcon = (urgency) => {
  const color = urgency === 'high' ? '#e11d48' : urgency === 'medium' ? '#d97706' : '#059669';
  return L.divIcon({
    className: 'food-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;">🍽</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center[1], center[0]]);
  }, [center, map]);
  return null;
}

export default function LiveFoodMap({
  center,
  radiusKm,
  listings,
  onSelectListing,
  canRequest,
}) {
  return (
    <div className="h-[440px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
      <MapContainer center={[center[1], center[0]]} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter center={center} />
        <Circle
          center={[center[1], center[0]]}
          radius={radiusKm * 1000}
          pathOptions={{ color: '#059669', fillColor: '#10b981', fillOpacity: 0.08, weight: 1.5 }}
        />
        <Marker position={[center[1], center[0]]} icon={userIcon}>
          <Popup>
            <div className="text-xs font-semibold">Search Center ({radiusKm} km radius)</div>
          </Popup>
        </Marker>

        {listings.map((item) => {
          const coords = item.location?.coordinates;
          if (!coords || coords.length !== 2) return null;
          const { label, urgency } = formatRemainingTime(item.expiresAt);
          return (
            <Marker key={item._id} position={[coords[1], coords[0]]} icon={foodMarkerIcon(urgency)}>
              <Popup>
                <div className="space-y-1.5 min-w-[190px]">
                  <p className="font-bold text-slate-900 text-sm">{item.foodName}</p>
                  <p className="text-xs text-slate-600">{item.donorId?.organizationName}</p>
                  <p className="text-xs font-medium text-slate-700">
                    {item.quantity} meals • <span className="text-emerald-700">{label}</span>
                  </p>
                  {item.distanceKm !== undefined && (
                    <p className="text-xs text-slate-500">{item.distanceKm} km away</p>
                  )}
                  {canRequest && (
                    <button
                      onClick={() => onSelectListing(item)}
                      className="mt-1 w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      Request Pickup
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
