/**
 * RailGuard Admin - Analytics Dashboard
 */

import { useState, useEffect } from 'react';
import { Users, Ticket, Shield, QrCode, MapPin, TrendingUp, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const COLORS = ['#22c55e', '#ef4444', '#38bdf8', '#f97316'];

export default function AdminAnalytics() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchStats(); }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/analytics');
      setStats(data);
    } catch {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center py-20 text-rail-400 flex items-center justify-center gap-2"><RefreshCw className="w-5 h-5 animate-spin" /> Loading analytics...</div>;
  if (!stats) return null;

  const statCards = [
    { label: 'Total Users', value: stats.total_users, icon: Users, color: 'text-rail-400', bg: 'bg-rail-400/10' },
    { label: 'Total Bookings', value: stats.total_bookings, icon: Ticket, color: 'text-success-400', bg: 'bg-success-400/10' },
    { label: 'Restricted Checks', value: stats.total_restricted_checks, icon: MapPin, color: 'text-danger-400', bg: 'bg-danger-400/10' },
    { label: 'QR Verified', value: stats.total_qr_verified, icon: QrCode, color: 'text-accent-400', bg: 'bg-accent-400/10' },
    { label: 'Track Points', value: stats.total_track_points, icon: MapPin, color: 'text-purple-400', bg: 'bg-purple-400/10' },
    { label: 'Active QR Tokens', value: stats.active_qr_tokens, icon: Shield, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  ];

  const bookingData = [
    { name: 'Confirmed', value: stats.confirmed_bookings },
    { name: 'Denied', value: stats.denied_bookings },
  ];

  const barData = [
    { name: 'Users', value: stats.total_users },
    { name: 'Bookings', value: stats.total_bookings },
    { name: 'Restricted', value: stats.total_restricted_checks },
    { name: 'QR Verified', value: stats.total_qr_verified },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-2xl font-bold text-white">Analytics Overview</h2>
        <button onClick={fetchStats} className="btn-secondary text-sm py-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="stat-card">
            <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <div className="text-2xl font-display font-bold text-white">{value}</div>
            <div className="text-sm text-rail-300">{label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h3 className="font-semibold text-white mb-4">System Overview</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="name" tick={{ fill: '#7dd3fc', fontSize: 12 }} />
              <YAxis tick={{ fill: '#7dd3fc', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#0c4a6e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
              <Bar dataKey="value" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h3 className="font-semibold text-white mb-4">Booking Status Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={bookingData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {bookingData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#0c4a6e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
