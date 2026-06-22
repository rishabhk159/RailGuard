/**
 * RailGuard - Map Page (Demo Simulation)
 * Uses global SimContext so position/tracks set here affect BookTicket too.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Map, MapPin, RefreshCw, Info, Crosshair, Radio,
  Trash2, ZapOff, Zap, Navigation, FlaskConical,
  CheckCircle, AlertTriangle, Shield, GitBranch,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import SimulationMap from '../components/SimulationMap';
import { useSim } from '../context/SimContext';

// ─── Haversine ───────────────────────────────────────────────────────────────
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

// ─── Teleport presets ─────────────────────────────────────────────────────────
const PRESETS = [
  { id: 'dimapur',       label: 'Dimapur Station',emoji: '🚉', lat: 25.9058, lng: 93.7282, desc: 'Nagaland DMV'  },
  { id: 'dimapur-safe',  label: 'Dimapur Safe',   emoji: '✅', lat: 25.9250, lng: 93.7450, desc: '~2.5 km clear' },
  { id: 'narkatiyaganj', label: 'Narkatiyaganj', emoji: '🚉', lat: 27.1050, lng: 84.4631, desc: 'Near station' },
  { id: 'patna-jn',      label: 'Patna Junction',emoji: '🚆', lat: 25.6027, lng: 85.1376, desc: 'On real track' },
];

// ─── Offset helper ────────────────────────────────────────────────────────────
const METER_PER_DEG_LAT = 111320;
function offset(lat, lng, northM, eastM) {
  return {
    lat: lat + northM / METER_PER_DEG_LAT,
    lng: lng + eastM / (METER_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180)),
  };
}

let simTrackCounter = 1;

export default function MapPage() {
  const mapRef = useRef(null);

  // ── Global sim state ───────────────────────────────────────────────────────
  const {
    simMode, simPosition, simTracks,
    enableSim, disableSim, updateSimPosition, addSimTracks, clearSimTracks,
  } = useSim();

  // ── Local state ────────────────────────────────────────────────────────────
  const [realTracks, setRealTracks]   = useState([]);
  const [loading, setLoading]         = useState(true);
  const [plantMode, setPlantMode]     = useState(false);
  const [realLocation, setRealLocation] = useState(null);
  const [geoLoading, setGeoLoading]   = useState(false);

  // ── Fetch real track data ──────────────────────────────────────────────────
  useEffect(() => {
    api.get('/tracks/')
      .then(({ data }) => setRealTracks(data.tracks))
      .catch(() => toast.error('Failed to load track data'))
      .finally(() => setLoading(false));
  }, []);

  // ── Derived: live distance & status ───────────────────────────────────────
  const activePos   = simMode ? simPosition : realLocation;
  const allTracks   = [...realTracks, ...simTracks];
  const liveDist    = activePos ? nearestDist(activePos.lat, activePos.lng, allTracks) : null;
  const isRestricted = liveDist !== null && liveDist <= 100;

  const distLabel = liveDist === null ? '—'
    : liveDist === Infinity ? '> 10 km'
    : `${liveDist.toFixed(0)} m`;

  // ── Real GPS ───────────────────────────────────────────────────────────────
  const getRealLocation = useCallback(() => {
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setRealLocation(loc);
        // If sim mode is already ON, snap the sim pin to real GPS
        if (simMode) updateSimPosition(loc.lat, loc.lng);
        mapRef.current?.panTo(loc.lat, loc.lng, 16);
        setGeoLoading(false);
        toast.success('📍 Real GPS acquired!');
      },
      (err) => {
        console.warn('GPS error:', err);
        toast.error('GPS access denied — check browser permissions');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [simMode, updateSimPosition]);

  // ── Enable simulation ──────────────────────────────────────────────────────
  const handleEnableSim = useCallback(() => {
    // Default start position: real GPS if available, else Narkatiyaganj
    const start = realLocation ?? { lat: 27.1050, lng: 84.4631 };
    enableSim(start);
    simTrackCounter = 1;
    mapRef.current?.panTo(start.lat, start.lng, 15);
    toast.success('🔬 Simulation ON — drag the pin or use controls. Changes affect booking!');
  }, [realLocation, enableSim]);

  const handleDisableSim = useCallback(() => {
    disableSim();
    setPlantMode(false);
    simTrackCounter = 1;
    toast('Simulation cleared', { icon: '🗑️' });
  }, [disableSim]);

  // ── Drag handler from map ──────────────────────────────────────────────────
  const handleUserMove = useCallback((lat, lng) => {
    updateSimPosition(lat, lng);
  }, [updateSimPosition]);

  // ── Map click → plant track ────────────────────────────────────────────────
  const handleMapClick = useCallback((lat, lng) => {
    if (!plantMode || !simMode) return;
    const name = `Sim Track ${simTrackCounter++}`;
    // 5-point segment ~200m long centred on click
    const pts = [-100, -50, 0, 50, 100].map((o) => {
      const p = offset(lat, lng, 0, o);
      return { latitude: p.lat, longitude: p.lng, track_name: name, id: Math.random() };
    });
    addSimTracks(pts);
    setPlantMode(false);
    toast.success(`🔧 "${name}" planted!`);
  }, [plantMode, simMode, addSimTracks]);

  // ── Quick actions ──────────────────────────────────────────────────────────
  const plantTrackNearMe = useCallback(() => {
    if (!simPosition) return;
    const o = offset(simPosition.lat, simPosition.lng, 0, 60); // 60m east
    const name = `Sim Track ${simTrackCounter++}`;
    const pts = [-80, -40, 0, 40, 80].map((d) => {
      const p = offset(o.lat, o.lng, d, 0);
      return { latitude: p.lat, longitude: p.lng, track_name: name, id: Math.random() };
    });
    addSimTracks(pts);
    toast.success('🚨 Track planted 60m away — RESTRICTED zone active!');
  }, [simPosition, addSimTracks]);

  const moveToSafeZone = useCallback(() => {
    if (!simPosition) return;
    const safe = offset(simPosition.lat, simPosition.lng, 500, 0);
    updateSimPosition(safe.lat, safe.lng);
    mapRef.current?.panTo(safe.lat, safe.lng);
    toast.success('✅ Moved 500m north — SAFE zone!');
  }, [simPosition, updateSimPosition]);

  const teleport = useCallback((preset) => {
    updateSimPosition(preset.lat, preset.lng);
    mapRef.current?.panTo(preset.lat, preset.lng, 15);
    toast(`${preset.emoji} Teleported to ${preset.label}`, {});
  }, [updateSimPosition]);

  return (
    <div className="min-h-screen px-4 py-8 max-w-7xl mx-auto page-enter">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white flex items-center gap-3">
            <Map className="w-8 h-8 text-rail-400" />
            Track Map
            {simMode && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/40 text-purple-300 animate-pulse-slow">
                <Radio className="w-3 h-3" /> SIM MODE — affects booking!
              </span>
            )}
          </h1>
          <p className="text-rail-300 mt-1 text-sm">
            {simMode
              ? 'Drag the blue pin · plant tracks · go to Book Ticket to test the geo-fence'
              : 'Visualize real railway tracks and test the geo-fence system'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button id="get-real-gps-btn" onClick={getRealLocation} disabled={geoLoading} className="btn-secondary text-sm">
            {geoLoading
              ? <><span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Getting GPS...</>
              : <><Navigation className="w-4 h-4" /> My Real GPS</>}
          </button>

          <select
            id="gps-source-select"
            value={localStorage.getItem('gps_location_override_id') || 'browser'}
            onChange={(e) => {
              const val = e.target.value;
              if (val === 'browser') {
                localStorage.removeItem('gps_location_override');
                localStorage.removeItem('gps_location_override_id');
                toast.success('GPS set to Browser Real location');
              } else {
                const preset = PRESETS.find(p => p.id === val);
                if (preset) {
                  localStorage.setItem('gps_location_override', JSON.stringify({ lat: preset.lat, lng: preset.lng }));
                  localStorage.setItem('gps_location_override_id', val);
                  toast.success(`GPS location overridden to ${preset.label}`);
                }
              }
              // Automatically trigger real location reload
              getRealLocation();
            }}
            className="bg-rail-800 text-white border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-rail-400"
          >
            <option value="browser">🌐 Browser GPS</option>
            <option value="narkatiyaganj">🚉 Narkatiaganj Presets</option>
            <option value="patna-jn">🚆 Patna Presets</option>
            <option value="dimapur">🚉 Dimapur Presets</option>
          </select>

          {!simMode ? (
            <button id="enable-sim-btn" onClick={handleEnableSim} className="btn-primary text-sm">
              <FlaskConical className="w-4 h-4" /> Start Simulation
            </button>
          ) : (
            <button id="disable-sim-btn" onClick={handleDisableSim}
              className="text-sm px-4 py-2 rounded-xl border border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20 transition flex items-center gap-2">
              <ZapOff className="w-4 h-4" /> End Simulation
            </button>
          )}
        </div>
      </div>

      {/* ── Live status bar ────────────────────────────────────────────────── */}
      {activePos && (
        <div className="glass-card p-4 mb-4 flex flex-wrap items-center gap-6 animate-fade-in"
          style={{ borderColor: isRestricted ? 'rgba(239,68,68,0.4)' : 'rgba(34,197,94,0.4)' }}>
          <div className="flex items-center gap-2">
            {isRestricted
              ? <AlertTriangle className="w-5 h-5 text-red-400" />
              : <CheckCircle   className="w-5 h-5 text-green-400" />}
            <span className={`font-bold text-sm ${isRestricted ? 'text-red-400' : 'text-green-400'}`}>
              {isRestricted ? 'RESTRICTED' : 'ALLOWED'}
            </span>
          </div>
          <div className="text-sm text-rail-300">
            Nearest track: <span className="font-bold text-white">{distLabel}</span>
          </div>
          <div className="text-sm text-rail-400">
            Coordinates:{' '}
            <span className="font-mono text-white text-xs">
              {activePos.lat.toFixed(5)}, {activePos.lng.toFixed(5)}
            </span>
          </div>
          {simMode && (
            <div className="ml-auto text-xs text-purple-400 font-semibold flex items-center gap-1">
              <Radio className="w-3 h-3 animate-pulse" /> Simulated — booking page will use this position
            </div>
          )}
        </div>
      )}

      {/* ── Simulation controls ─────────────────────────────────────────────── */}
      {simMode && (
        <div className="glass-card p-5 mb-4 animate-fade-in border border-purple-500/20">
          <h3 className="text-sm font-bold text-purple-300 mb-4 flex items-center gap-2">
            <FlaskConical className="w-4 h-4" /> Simulation Controls
            <span className="ml-2 text-xs text-rail-400 font-normal">Changes below apply to the booking page instantly</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* Column 1: Quick Actions */}
            <div>
              <p className="text-xs text-rail-400 font-semibold mb-2 uppercase tracking-wide">Quick Actions</p>
              <div className="flex flex-col gap-2">
                <button id="sim-plant-near-btn" onClick={plantTrackNearMe} disabled={!simPosition} className="sim-btn sim-btn-danger">
                  <Zap className="w-4 h-4" /> Plant Track 60m From Me
                  <span className="text-xs opacity-60 ml-auto">→ RESTRICTED</span>
                </button>
                <button id="sim-safe-zone-btn" onClick={moveToSafeZone} disabled={!simPosition} className="sim-btn sim-btn-success">
                  <Shield className="w-4 h-4" /> Move to Safe Zone
                  <span className="text-xs opacity-60 ml-auto">500m north</span>
                </button>
                <button id="sim-clear-btn" onClick={clearSimTracks} className="sim-btn sim-btn-neutral">
                  <Trash2 className="w-4 h-4" /> Clear Sim Tracks
                </button>
              </div>

              {/* Status summary */}
              <div className={`mt-3 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                isRestricted
                  ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                  : 'bg-green-500/10 border border-green-500/30 text-green-300'
              }`}>
                {isRestricted
                  ? <><AlertTriangle className="w-3 h-3" /> Booking will be BLOCKED — QR required</>
                  : <><CheckCircle className="w-3 h-3" /> Booking will be ALLOWED</>}
              </div>
            </div>

            {/* Column 2: Teleport presets */}
            <div>
              <p className="text-xs text-rail-400 font-semibold mb-2 uppercase tracking-wide">Teleport Presets</p>
              <div className="flex flex-col gap-2">
                {PRESETS.map((p) => (
                  <button key={p.id} id={`preset-${p.id}`} onClick={() => teleport(p)} className="sim-btn sim-btn-neutral justify-start">
                    <span className="text-base">{p.emoji}</span>
                    <span className="font-medium">{p.label}</span>
                    <span className="text-xs opacity-55 ml-auto">{p.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Column 3: Click-to-plant */}
            <div>
              <p className="text-xs text-rail-400 font-semibold mb-2 uppercase tracking-wide">Click Map to Plant Track</p>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center h-full flex flex-col justify-between">
                {plantMode ? (
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-full bg-purple-500/20 border-2 border-purple-400 flex items-center justify-center mx-auto animate-pulse">
                      <Crosshair className="w-5 h-5 text-purple-400" />
                    </div>
                    <p className="text-sm text-purple-300 font-semibold">Now click on the map!</p>
                    <p className="text-xs text-rail-400">A 200m track segment will appear at that point.</p>
                    <button onClick={() => setPlantMode(false)} className="text-xs text-rail-500 hover:text-white transition">Cancel</button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <GitBranch className="w-8 h-8 text-purple-400 mx-auto opacity-50" />
                    <p className="text-xs text-rail-400">Click anywhere on the map to drop a track segment.</p>
                    <button id="sim-plant-click-btn" onClick={() => setPlantMode(true)} className="sim-btn sim-btn-purple w-full justify-center">
                      <Crosshair className="w-4 h-4" /> Aim & Plant
                    </button>
                  </div>
                )}
              </div>
              {simTracks.length > 0 && (
                <p className="text-xs text-purple-400 text-center mt-2">
                  🔧 {Math.ceil(simTracks.length / 5)} sim track(s) active
                </p>
              )}
            </div>
          </div>

          <p className="mt-4 text-xs text-rail-500 border-t border-white/5 pt-3 flex items-center gap-2">
            <MapPin className="w-3 h-3" />
            Drag the <strong className="text-rail-300">blue pin</strong> on the map to move your simulated position.
            Then visit <strong className="text-rail-300">Book Ticket</strong> — it will use this position automatically.
          </p>
        </div>
      )}

      {/* ── Map ──────────────────────────────────────────────────────────────── */}
      <div className="glass-card p-2 overflow-hidden"
        style={plantMode ? { cursor: 'crosshair', outline: '2px dashed rgba(124,58,237,0.7)', outlineOffset: '-2px' } : {}}>
        {loading ? (
          <div className="flex items-center justify-center h-96 text-rail-400">
            <RefreshCw className="w-6 h-6 animate-spin mr-2" /> Loading map data...
          </div>
        ) : (
          <SimulationMap
            ref={mapRef}
            simMode={simMode}
            realTracks={realTracks}
            simTracks={simTracks}
            simUserPos={activePos}
            height="560px"
            onUserMove={handleUserMove}
            onMapClick={handleMapClick}
          />
        )}
      </div>

      {/* ── Legend ───────────────────────────────────────────────────────────── */}
      <div className="mt-4 glass-card p-4">
        <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
          <Info className="w-4 h-4 text-rail-400" /> Map Legend
        </h3>
        <div className="flex flex-wrap gap-5 text-sm text-rail-300">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow" />
            Your Position (draggable in sim)
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-1.5 bg-red-600 rounded" />
            Real Railway Track
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-1.5 bg-purple-600 rounded border-b-2 border-dashed border-purple-400" />
            Simulated Track
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-red-400 opacity-50 border border-red-400" />
            Restricted Zone (100m)
          </div>
        </div>
        <p className="text-xs text-rail-500 mt-2">
          Real tracks: {realTracks.length} pts · Sim tracks: {simTracks.length} pts
        </p>
      </div>
    </div>
  );
}
