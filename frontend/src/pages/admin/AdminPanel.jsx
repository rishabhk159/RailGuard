/**
 * RailGuard - Admin Panel
 * Tab-based admin dashboard with sidebar navigation.
 */

import { useState } from 'react';
import {
  Shield, Users, Ticket, FileText, QrCode,
  Map, BarChart3, ChevronRight, Menu
} from 'lucide-react';
import AdminAnalytics from './AdminAnalytics';
import AdminUsers from './AdminUsers';
import AdminBookings from './AdminBookings';
import AdminQR from './AdminQR';
import AdminTracks from './AdminTracks';
import AdminLogs from './AdminLogs';

const TABS = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'bookings', label: 'Bookings', icon: Ticket },
  { id: 'logs', label: 'Logs', icon: FileText },
  { id: 'qr', label: 'QR Codes', icon: QrCode },
  { id: 'tracks', label: 'Track Data', icon: Map },
];

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('analytics');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const renderContent = () => {
    switch (activeTab) {
      case 'analytics': return <AdminAnalytics />;
      case 'users': return <AdminUsers />;
      case 'bookings': return <AdminBookings />;
      case 'logs': return <AdminLogs />;
      case 'qr': return <AdminQR />;
      case 'tracks': return <AdminTracks />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 glass-card-dark border-r border-white/10 transform transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0 lg:flex-shrink-0`}>
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-accent-400" />
            <span className="font-display font-bold text-white">Admin Panel</span>
          </div>
          <p className="text-xs text-rail-400 mt-1">RailGuard Management</p>
        </div>
        <nav className="p-4 space-y-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              id={`admin-tab-${id}`}
              onClick={() => { setActiveTab(id); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === id
                  ? 'bg-rail-500/20 text-rail-300 border border-rail-500/30'
                  : 'text-rail-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {activeTab === id && <ChevronRight className="w-3 h-3 ml-auto" />}
            </button>
          ))}
        </nav>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-white/10">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-white/10">
            <Menu className="w-5 h-5 text-white" />
          </button>
          <span className="font-semibold text-white">{TABS.find(t => t.id === activeTab)?.label}</span>
        </div>

        <div className="p-4 md:p-6 lg:p-8 page-enter">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
