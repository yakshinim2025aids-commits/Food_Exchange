import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';

const pinIcon = L.divIcon({
  className: 'custom-pin',
  html: `<div style="width:26px;height:26px;border-radius:9999px;background:#059669;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);"></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

function ClickHandler({ onChange }) {
  useMapEvents({
    click(e) {
      onChange([Number(e.latlng.lng.toFixed(6)), Number(e.latlng.lat.toFixed(6))]);
    },
  });
  return null;
}

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng]);
  }, [lat, lng, map]);
  return null;
}

export default function LocationPickerMap({ coordinates, onChange, height = '220px' }) {
  const lng = coordinates?.[0] ?? 77.5946;
  const lat = coordinates?.[1] ?? 12.9716;

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200" style={{ height }}>
      <MapContainer center={[lat, lng]} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter lat={lat} lng={lng} />
        <ClickHandler onChange={onChange} />
        <Marker position={[lat, lng]} icon={pinIcon} />
      </MapContainer>
    </div>
  );
}
