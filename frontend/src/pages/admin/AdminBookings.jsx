/**
 * RailGuard Admin - Bookings List
 */

import { useState, useEffect } from 'react';
import { Ticket, RefreshCw, CheckCircle } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => { fetchBookings(); }, []);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/bookings');
      setBookings(data.bookings);
    } catch { toast.error('Failed to load bookings'); }
    finally { setLoading(false); }
  };

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.booking_status === filter);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <Ticket className="w-6 h-6 text-rail-400" /> Bookings
        </h2>
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input-field py-2 text-sm w-auto"
          >
            <option value="all">All</option>
            <option value="confirmed">Confirmed</option>
            <option value="denied">Denied</option>
          </select>
          <button onClick={fetchBookings} className="btn-secondary text-sm py-2">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-rail-400 flex items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin" /> Loading...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr>
                <th>#</th><th>User</th><th>Route</th><th>Date</th><th>Passenger</th><th>Status</th><th>QR</th>
              </tr></thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b.id}>
                    <td className="font-mono text-rail-400 text-xs">#{b.id}</td>
                    <td>
                      <div className="font-medium text-white text-sm">{b.user_name}</div>
                      <div className="text-xs text-rail-400">{b.user_email}</div>
                    </td>
                    <td>
                      <div className="text-sm">{b.source_station}</div>
                      <div className="text-xs text-rail-400">→ {b.destination_station}</div>
                    </td>
                    <td className="text-rail-300 text-sm">{b.journey_date}</td>
                    <td className="text-sm">{b.passenger_name}</td>
                    <td>
                      <span className={b.booking_status === 'confirmed' ? 'badge-allowed' : 'badge-restricted'}>
                        {b.booking_status}
                      </span>
                    </td>
                    <td>
                      {b.qr_verified
                        ? <CheckCircle className="w-4 h-4 text-success-400" />
                        : <span className="text-rail-600 text-xs">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="p-8 text-center text-rail-400">No bookings found</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
