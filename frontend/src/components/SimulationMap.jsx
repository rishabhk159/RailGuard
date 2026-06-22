/**
 * RailGuard - SimulationMap Component
 * Interactive Leaflet map: draggable user pin, simulated tracks, real tracks.
 * Uses refs everywhere during drag to avoid stale-closure / re-render conflicts.
 * Tile theme: CartoDB Voyager (bright / normal look).
 */

import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import L from 'leaflet';

// ─── Haversine (mirrors backend logic) ──────────────────────────────────────
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const φ = (d) => (d * Math.PI) / 180;
  const dφ = φ(lat2 - lat1), dλ = φ(lon2 - lon1);
  const a = Math.sin(dφ / 2) ** 2 + Math.cos(φ(lat1)) * Math.cos(φ(lat2)) * Math.sin(dλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function distanceToSegment(latP, lonP, latA, lonA, latB, lonB) {
  const latMid = ((latA + latB) / 2.0) * Math.PI / 180;
  const cosLat = Math.cos(latMid);
  
  const mPerDegLat = 111139.0;
  const mPerDegLon = 111139.0 * cosLat;
  
  const ax = lonA * mPerDegLon;
  const ay = latA * mPerDegLat;
  const bx = lonB * mPerDegLon;
  const by = latB * mPerDegLat;
  const px = lonP * mPerDegLon;
  const py = latP * mPerDegLat;
  
  const abx = bx - ax;
  const aby = by - ay;
  const apx = px - ax;
  const apy = py - ay;
  
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq === 0) {
    return haversine(latP, lonP, latA, lonA);
  }
  
  let t = (apx * abx + apy * aby) / abLenSq;
  t = Math.max(0.0, Math.min(1.0, t));
  
  const closestLat = latA + t * (latB - latA);
  const closestLon = lonA + t * (lonB - lonA);
  
  return haversine(latP, lonP, closestLat, closestLon);
}

function nearestDist(lat, lng, tracks) {
  if (!tracks.length) return Infinity;
  
  // Group by track_name
  const grouped = {};
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    const name = t.track_name || 'Sim Track';
    if (!grouped[name]) grouped[name] = [];
    grouped[name].push([t.latitude, t.longitude]);
  }
  
  let min = Infinity;
  const trackGroups = Object.values(grouped);
  for (let g = 0; g < trackGroups.length; g++) {
    const points = trackGroups[g];
    for (let i = 0; i < points.length - 1; i++) {
      const [latA, lonA] = points[i];
      const [latB, lonB] = points[i+1];
      const dist = distanceToSegment(lat, lng, latA, lonA, latB, lonB);
      if (dist < min) min = dist;
    }
  }
  
  return min;
}

// ─── Icon factories ──────────────────────────────────────────────────────────
function makeUserIcon(restricted) {
  const color = restricted ? '#ef4444' : '#2563eb';
  const glow  = restricted ? 'rgba(239,68,68,0.35)' : 'rgba(37,99,235,0.3)';
  return L.divIcon({
    html: `<div style="
      width:22px;height:22px;
      background:${color};
      border:3px solid #fff;
      border-radius:50%;
      box-shadow:0 0 0 5px ${glow},0 2px 8px rgba(0,0,0,0.35);
      cursor:grab;
    "></div>`,
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

// ─── Component ───────────────────────────────────────────────────────────────
const SimulationMap = forwardRef(function SimulationMap(
  { simMode = false, realTracks, simTracks, simUserPos, height = '520px', onUserMove, onMapClick },
  ref
) {
  const containerRef    = useRef(null);
  const mapRef          = useRef(null);
  const userMarkerRef   = useRef(null);
  const userCircleRef   = useRef(null);
  const trackLayersRef  = useRef([]);
  const simLayersRef    = useRef([]);
  const isDraggingRef   = useRef(false);

  // Keep latest tracks in a ref so drag callbacks stay fresh without re-subscribing
  const allTracksRef = useRef([]);
  useEffect(() => {
    allTracksRef.current = [...realTracks, ...simTracks];
  }, [realTracks, simTracks]);

  // Expose panTo to parent
  useImperativeHandle(ref, () => ({
    panTo(lat, lng, zoom = 15) {
      mapRef.current?.setView([lat, lng], zoom, { animate: true });
    },
  }));

  // ── Init map ONCE ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (mapRef.current) return;

    const initCenter = simUserPos
      ? [simUserPos.lat, simUserPos.lng]
      : [27.1050, 84.4631]; // Narkatiyaganj / centre-ish of Bihar

    const map = L.map(containerRef.current, {
      center: initCenter,
      zoom: 15,
      zoomControl: true,
    });

    // ── LIGHT tile: CartoDB Voyager ─────────────────────────────────────────
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/">CARTO</a>',
      maxZoom: 19,
    }).addTo(map);

    // Click on map → pass to parent (plant track mode)
    map.on('click', (e) => {
      if (!isDraggingRef.current) {
        onMapClick?.(e.latlng.lat, e.latlng.lng);
      }
    });

    mapRef.current = map;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Create/update user position marker ────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !simUserPos) return;

    const { lat, lng } = simUserPos;
    const restricted = nearestDist(lat, lng, allTracksRef.current) <= 100;

    if (!userMarkerRef.current) {
      // ── First time: create marker + circle ──────────────────────────────
      const marker = L.marker([lat, lng], {
        icon: makeUserIcon(restricted),
        draggable: simMode,
        autoPan: true,
        zIndexOffset: 1000,
      });

      marker.on('dragstart', () => { isDraggingRef.current = true; });

      marker.on('drag', (e) => {
        const { lat: la, lng: lo } = e.latlng;
        userCircleRef.current?.setLatLng([la, lo]);
        // Update marker style in-place directly on the DOM element during drag
        // calling setIcon here breaks the Leaflet drag handler
        const r = nearestDist(la, lo, allTracksRef.current) <= 100;
        const el = marker.getElement();
        if (el) {
          const innerDiv = el.querySelector('div');
          if (innerDiv) {
            const color = r ? '#ef4444' : '#2563eb';
            const glow  = r ? 'rgba(239,68,68,0.35)' : 'rgba(37,99,235,0.3)';
            innerDiv.style.background = color;
            innerDiv.style.boxShadow = `0 0 0 5px ${glow},0 2px 8px rgba(0,0,0,0.35)`;
          }
        }
      });

      marker.on('dragend', (e) => {
        isDraggingRef.current = false;
        const { lat: la, lng: lo } = e.target.getLatLng();
        onUserMove?.(la, lo);
      });

      marker.bindPopup('<b>📍 Simulated Position</b><br/>Drag me anywhere!');
      marker.addTo(map);
      userMarkerRef.current = marker;

      const circle = L.circle([lat, lng], {
        radius: 100,
        color: '#2563eb',
        fillColor: '#3b82f6',
        fillOpacity: 0.08,
        weight: 1.5,
        dashArray: '6 4',
      }).addTo(map);
      userCircleRef.current = circle;

    } else if (!isDraggingRef.current) {
      // ── Subsequent updates (programmatic move, NOT mid-drag) ─────────────
      userMarkerRef.current.setLatLng([lat, lng]);
      userMarkerRef.current.setIcon(makeUserIcon(restricted));
      userCircleRef.current?.setLatLng([lat, lng]);

      // Dynamically enable/disable dragging based on simMode
      if (simMode) {
        userMarkerRef.current.dragging?.enable();
      } else {
        userMarkerRef.current.dragging?.disable();
      }
    }
  }, [simUserPos, simMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update icon color when tracks change (e.g., after planting a sim track)
  useEffect(() => {
    if (!userMarkerRef.current || !simUserPos || isDraggingRef.current) return;
    const { lat, lng } = simUserPos;
    const restricted = nearestDist(lat, lng, [...realTracks, ...simTracks]) <= 100;
    userMarkerRef.current.setIcon(makeUserIcon(restricted));
  }, [realTracks, simTracks, simUserPos]);

  // ── Draw real tracks ───────────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    trackLayersRef.current.forEach((l) => map.removeLayer(l));
    trackLayersRef.current = [];

    const grouped = {};
    realTracks.forEach((t) => {
      if (!grouped[t.track_name]) grouped[t.track_name] = [];
      grouped[t.track_name].push([t.latitude, t.longitude]);
    });

    Object.entries(grouped).forEach(([name, pts]) => {
      const poly = L.polyline(pts, { color: '#dc2626', weight: 5, opacity: 0.85 })
        .addTo(map).bindPopup(`<b>🚂 ${name}</b>`);
      trackLayersRef.current.push(poly);
    });
  }, [realTracks]);

  // ── Draw simulated track points ────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    simLayersRef.current.forEach((l) => map.removeLayer(l));
    simLayersRef.current = [];

    const grouped = {};
    simTracks.forEach((t) => {
      const key = t.track_name || 'Sim Track';
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push([t.latitude, t.longitude]);
    });

    Object.entries(grouped).forEach(([name, pts]) => {
      if (pts.length > 1) {
        const poly = L.polyline(pts, {
          color: '#7c3aed',
          weight: 5,
          opacity: 0.9,
          dashArray: '8 5',
        }).addTo(map).bindPopup(`<b>🔧 ${name}</b> <i>(simulated)</i>`);
        simLayersRef.current.push(poly);
      }
    });
  }, [simTracks]);

  return (
    <div ref={containerRef} style={{ height, width: '100%', borderRadius: '12px' }} />
  );
});

export default SimulationMap;
