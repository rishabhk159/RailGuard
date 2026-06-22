/**
 * RailGuard - MapView Component
 * Leaflet map showing user location, railway track polylines, 
 * restricted zones (100m circles), and station markers.
 */

import { useEffect, useRef } from 'react';
import L from 'leaflet';

// Fix Leaflet default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const STATIONS = [
  { name: 'Patna Junction', lat: 25.6027, lng: 85.1376 },
  { name: 'Patna Sahib', lat: 25.6136, lng: 85.2238 },
  { name: 'Rajendra Nagar', lat: 25.5997, lng: 85.1706 },
];

export default function MapView({ userLocation, tracks, height = '450px' }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    if (mapInstanceRef.current) return; // Already initialized

    const defaultCenter = userLocation
      ? [userLocation.lat, userLocation.lng]
      : [25.6027, 85.1376]; // Patna Junction

    const map = L.map(mapRef.current, {
      center: defaultCenter,
      zoom: 14,
      zoomControl: true,
    });

    // OpenStreetMap tile layer (dark style)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap contributors © CARTO',
      maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update user location marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !userLocation) return;

    // Custom user icon
    const userIcon = L.divIcon({
      html: `<div style="width:16px;height:16px;background:#38bdf8;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 4px rgba(56,189,248,0.3)"></div>`,
      className: '',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    const marker = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
      .addTo(map)
      .bindPopup(`<b>Your Location</b><br/>${userLocation.lat.toFixed(6)}, ${userLocation.lng.toFixed(6)}`);

    // Restricted zone circle
    L.circle([userLocation.lat, userLocation.lng], {
      radius: 100,
      color: '#ef4444',
      fillColor: '#ef4444',
      fillOpacity: 0.1,
      weight: 2,
      dashArray: '5, 5',
    }).addTo(map).bindPopup('Restricted Zone (100m radius)');

    map.setView([userLocation.lat, userLocation.lng], 15);

    return () => {
      map.removeLayer(marker);
    };
  }, [userLocation]);

  // Draw track polylines
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !tracks) return;

    const layers = [];

    // Group by track_name
    const grouped = {};
    tracks.forEach((t) => {
      if (!grouped[t.track_name]) grouped[t.track_name] = [];
      grouped[t.track_name].push([t.latitude, t.longitude]);
    });

    Object.entries(grouped).forEach(([name, points]) => {
      const poly = L.polyline(points, {
        color: '#f97316',
        weight: 4,
        opacity: 0.9,
      }).addTo(map).bindPopup(`<b>Railway Track</b><br/>${name}`);
      layers.push(poly);
    });

    // Station markers
    STATIONS.forEach((s) => {
      const stationIcon = L.divIcon({
        html: `<div style="background:#0ea5e9;color:#fff;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.4)">${s.name}</div>`,
        className: '',
        iconAnchor: [0, 10],
      });
      const sm = L.marker([s.lat, s.lng], { icon: stationIcon })
        .addTo(map)
        .bindPopup(`<b>${s.name}</b><br/>Railway Station`);
      layers.push(sm);
    });

    return () => layers.forEach((l) => map.removeLayer(l));
  }, [tracks]);

  return (
    <div ref={mapRef} style={{ height, width: '100%', borderRadius: '12px' }} />
  );
}
