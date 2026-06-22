/**
 * RailGuard - Dashboard Page
 * Shows user profile, live location check, booking history, and QR status.
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  User, MapPin, Ticket, QrCode, Clock, CheckCircle,
  AlertTriangle, ChevronRight, RefreshCw, Train
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

function StatCard({ icon: Icon, label, value, color = 'text-rail-400', bg = 'bg-rail-400/10' }) {
  return (
    <div className="stat-card">
      <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <div className="text-2xl font-display font-bold text-white">{value}</div>
      <div className="text-sm text-rail-300">{label}</div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [geoStatus, setGeoStatus] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const { data } = await api.get('/bookings/');
      setBookings(data.bookings);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setBookingsLoading(false);
    }
  };

  const checkLocation = () => {
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { data } = await api.post('/geo/check-location', {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
          setGeoStatus(data);
          if (data.restricted) {
            toast.error('⚠️ You are near a railway track!', { duration: 4000 });
          } else {
            toast.success('✅ Location clear. Booking allowed!');
          }
        } catch {
          toast.error('Location check failed');
        } finally {
          setGeoLoading(false);
        }
      },
      () => {
        toast.error('GPS access denied. Please allow location access.');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const confirmedCount = bookings.filter(b => b.booking_status === 'confirmed').length;
  const qrVerifiedCount = bookings.filter(b => b.qr_verified).length;

  return (
    <div className="min-h-screen px-4 py-8 max-w-7xl mx-auto page-enter">
      {/* Welcome Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Welcome back, <span className="text-rail-400">{user?.full_name?.split(' ')[0]}</span>
          </h1>
          <p className="text-rail-300 mt-1">Here's your travel overview</p>
        </div>
        <Link to="/book" id="dashboard-book-btn" className="btn-primary">
          <Ticket className="w-4 h-4" />
          Book New Ticket
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Ticket} label="Total Bookings" value={bookings.length} />
        <StatCard icon={CheckCircle} label="Confirmed" value={confirmedCount} color="text-success-400" bg="bg-success-400/10" />
        <StatCard icon={QrCode} label="QR Verified" value={qrVerifiedCount} color="text-accent-400" bg="bg-accent-400/10" />
        <StatCard icon={Train} label="Member Since" value={user?.created_at ? new Date(user.created_at).getFullYear() : '—'} color="text-purple-400" bg="bg-purple-400/10" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="glass-card p-6">
          <h2 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-rail-400" />
            Profile
          </h2>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-full bg-rail-500 flex items-center justify-center flex-shrink-0">
              <span className="text-2xl font-bold text-white">{user?.full_name?.[0]}</span>
            </div>
            <div>
              <div className="font-semibold text-white">{user?.full_name}</div>
              <div className="text-sm text-rail-300">{user?.email}</div>
              <div className="text-sm text-rail-300">{user?.phone}</div>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-rail-400">Role</span>
            <span className={`font-medium ${user?.role === 'admin' ? 'text-accent-400' : 'text-rail-200'}`}>
              {user?.role === 'admin' ? '🛡️ Admin' : '👤 User'}
            </span>
          </div>
        </div>

        {/* Location Status Card */}
        <div className="glass-card p-6">
          <h2 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-rail-400" />
            Location Status
          </h2>

          {geoStatus ? (
            <div className="space-y-3">
              <StatusBadge status={geoStatus.status} />
              <div className="text-sm text-rail-300 space-y-1">
                <div className="flex justify-between">
                  <span>Distance to track</span>
                  <span className="text-white font-medium">
                    {geoStatus.distance_meters != null
                      ? `${geoStatus.distance_meters.toFixed(0)}m`
                      : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Booking allowed</span>
                  <span className={geoStatus.restricted ? 'text-danger-400' : 'text-success-400'}>
                    {geoStatus.restricted ? 'QR Required' : 'Yes'}
                  </span>
                </div>
              </div>
              {geoStatus.restricted && (
                <Link to="/qr-verify" id="dashboard-qr-btn" className="btn-danger w-full text-sm py-2">
                  <QrCode className="w-4 h-4" />
                  Complete QR Verification
                </Link>
              )}
            </div>
          ) : (
            <div className="text-center py-4">
              <MapPin className="w-10 h-10 text-rail-500 mx-auto mb-3" />
              <p className="text-rail-300 text-sm mb-4">Check your current GPS location to see if you can book tickets</p>
            </div>
          )}

          <button
            id="check-location-btn"
            onClick={checkLocation}
            disabled={geoLoading}
            className="btn-secondary w-full text-sm mt-3"
          >
            {geoLoading ? (
              <span className="flex items-center gap-2 justify-center">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Checking...
              </span>
            ) : (
              <><RefreshCw className="w-4 h-4" /> Check My Location</>
            )}
          </button>

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5 text-xs text-rail-400">
            <span>GPS Source:</span>
            <select
              id="dashboard-gps-source"
              value={localStorage.getItem('gps_location_override_id') || 'browser'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'browser') {
                  localStorage.removeItem('gps_location_override');
                  localStorage.removeItem('gps_location_override_id');
                  toast.success('GPS set to Browser Real location');
                } else {
                  const presets = {
                    'narkatiyaganj': { lat: 27.1050, lng: 84.4631, label: 'Narkatiyaganj' },
                    'patna-jn': { lat: 25.6027, lng: 85.1376, label: 'Patna Junction' },
                    'dimapur': { lat: 25.9058, lng: 93.7282, label: 'Dimapur' },
                  };
                  const p = presets[val];
                  if (p) {
                    localStorage.setItem('gps_location_override', JSON.stringify({ lat: p.lat, lng: p.lng }));
                    localStorage.setItem('gps_location_override_id', val);
                    toast.success(`GPS mocked to ${p.label}`);
                  }
                }
                // Automatically re-run check location
                setTimeout(() => checkLocation(), 100);
              }}
              className="bg-transparent text-rail-200 border-none outline-none cursor-pointer focus:ring-0 text-right font-medium"
            >
              <option value="browser" className="bg-sky-950 text-white">🌐 Browser GPS</option>
              <option value="narkatiyaganj" className="bg-sky-950 text-white">🚉 Narkatiaganj Presets</option>
              <option value="patna-jn" className="bg-sky-950 text-white">🚆 Patna Presets</option>
              <option value="dimapur" className="bg-sky-950 text-white">🚉 Dimapur Presets</option>
            </select>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="glass-card p-6">
          <h2 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
            <Ticket className="w-5 h-5 text-rail-400" />
            Quick Actions
          </h2>
          <div className="space-y-3">
            <Link to="/book" className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors group">
              <div className="flex items-center gap-3">
                <Ticket className="w-4 h-4 text-rail-400" />
                <span className="text-sm text-white">Book a Ticket</span>
              </div>
              <ChevronRight className="w-4 h-4 text-rail-500 group-hover:text-white transition-colors" />
            </Link>
            <Link to="/qr-verify" className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors group">
              <div className="flex items-center gap-3">
                <QrCode className="w-4 h-4 text-accent-400" />
                <span className="text-sm text-white">QR Verification</span>
              </div>
              <ChevronRight className="w-4 h-4 text-rail-500 group-hover:text-white transition-colors" />
            </Link>
            <Link to="/map" className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors group">
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-purple-400" />
                <span className="text-sm text-white">View Track Map</span>
              </div>
              <ChevronRight className="w-4 h-4 text-rail-500 group-hover:text-white transition-colors" />
            </Link>
          </div>
        </div>
      </div>

      {/* Booking History */}
      <div className="glass-card mt-6 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display font-semibold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-rail-400" />
            Recent Bookings
          </h2>
          <button onClick={fetchBookings} className="text-rail-400 hover:text-white transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {bookingsLoading ? (
          <div className="p-8 text-center text-rail-400">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="p-8 text-center">
            <Ticket className="w-10 h-10 text-rail-600 mx-auto mb-3" />
            <p className="text-rail-300">No bookings yet. <Link to="/book" className="text-rail-400 hover:text-rail-300">Book your first ticket →</Link></p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Passenger</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>QR</th>
                </tr>
              </thead>
              <tbody>
                {bookings.slice(0, 8).map((b) => (
                  <tr key={b.id}>
                    <td>
                      <div className="font-medium">{b.source_station}</div>
                      <div className="text-xs text-rail-400">→ {b.destination_station}</div>
                    </td>
                    <td>{b.passenger_name}</td>
                    <td className="text-rail-300">{b.journey_date}</td>
                    <td>
                      <span className={b.booking_status === 'confirmed' ? 'badge-allowed' : 'badge-restricted'}>
                        {b.booking_status}
                      </span>
                    </td>
                    <td>
                      {b.qr_verified ? (
                        <CheckCircle className="w-4 h-4 text-success-400" />
                      ) : (
                        <span className="text-rail-500 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
