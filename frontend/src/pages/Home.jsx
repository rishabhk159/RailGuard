/**
 * RailGuard - Home Page
 * Landing page with animated hero, feature cards, and CTA.
 */

import { Link } from 'react-router-dom';
import { Train, Shield, MapPin, QrCode, ChevronRight, Zap, Lock, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: MapPin,
    title: 'Geo-Fencing',
    description: 'Real-time GPS tracking detects if you\'re within 100m of any railway track before allowing a booking.',
    color: 'text-rail-400',
    bg: 'bg-rail-400/10',
  },
  {
    icon: QrCode,
    title: 'Dynamic QR',
    description: 'One-time QR codes valid for 60 seconds ensure only authorized passengers near stations can book.',
    color: 'text-accent-400',
    bg: 'bg-accent-400/10',
  },
  {
    icon: Shield,
    title: 'Secure Auth',
    description: 'JWT authentication with bcrypt password hashing keeps your account safe at every step.',
    color: 'text-success-400',
    bg: 'bg-success-400/10',
  },
  {
    icon: Globe,
    title: 'Live Map',
    description: 'OpenStreetMap integration shows railway tracks, restricted zones, and your live location.',
    color: 'text-purple-400',
    bg: 'bg-purple-400/10',
  },
];

const stats = [
  { label: 'Railway Lines', value: '2+' },
  { label: 'Track Points', value: '28' },
  { label: 'Detection Radius', value: '100m' },
  { label: 'QR Validity', value: '60s' },
];

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative animated-bg overflow-hidden">
        {/* Decorative rail tracks */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-rail-400 via-rail-600 to-transparent" />
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-transparent via-rail-500 to-transparent" />
          <div className="absolute right-0 top-0 bottom-0 w-1 bg-gradient-to-b from-rail-400 via-rail-600 to-transparent" />
          <div className="absolute right-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-transparent via-rail-500 to-transparent" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-36 relative z-10">
          <div className="text-center max-w-4xl mx-auto animate-slide-up">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rail-500/20 border border-rail-400/30 text-rail-300 text-sm font-medium mb-8">
              <Zap className="w-4 h-4 text-rail-400" />
              Smart Railway Safety System
            </div>

            {/* Heading */}
            <h1 className="font-display text-5xl md:text-7xl font-extrabold text-white leading-tight mb-6">
              Book Tickets{' '}
              <span className="bg-gradient-to-r from-rail-400 to-accent-400 bg-clip-text text-transparent">
                Safely
              </span>
              <br />Near Railway Tracks
            </h1>

            <p className="text-xl text-rail-200 mb-10 max-w-2xl mx-auto leading-relaxed">
              RailGuard uses real-time GPS geo-fencing to detect if you're near a railway track. 
              Complete dynamic QR verification to unlock secure ticket booking.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {isAuthenticated ? (
                <Link to="/dashboard" className="btn-primary text-base px-8 py-4">
                  Go to Dashboard
                  <ChevronRight className="w-5 h-5" />
                </Link>
              ) : (
                <>
                  <Link to="/register" id="hero-register-btn" className="btn-primary text-base px-8 py-4">
                    Get Started Free
                    <ChevronRight className="w-5 h-5" />
                  </Link>
                  <Link to="/login" id="hero-login-btn" className="btn-secondary text-base px-8 py-4">
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Stats Row */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((s) => (
              <div key={s.label} className="glass-card p-5 text-center">
                <div className="font-display text-3xl font-bold text-rail-300 mb-1">{s.value}</div>
                <div className="text-sm text-rail-400">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-display text-4xl font-bold text-white mb-4">
            How RailGuard Works
          </h2>
          <p className="text-rail-300 text-lg max-w-xl mx-auto">
            A multi-layer safety system ensuring only authorized passengers can book tickets near railway infrastructure.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="glass-card p-6 hover:border-rail-400/40 transition-all duration-300 group">
                <div className={`w-12 h-12 rounded-xl ${f.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <Icon className={`w-6 h-6 ${f.color}`} />
                </div>
                <div className="text-xs font-mono text-rail-400 mb-2">0{i + 1}</div>
                <h3 className="font-display text-lg font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-rail-300 text-sm leading-relaxed">{f.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workflow Section */}
      <section className="py-16 px-4 bg-rail-950/50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-display text-3xl font-bold text-white mb-12">Booking Workflow</h2>
          <div className="flex flex-col md:flex-row items-center justify-center gap-4">
            {[
              { step: 'Login', icon: Lock },
              { step: 'GPS Check', icon: MapPin },
              { step: 'QR Verify*', icon: QrCode },
              { step: 'Book Ticket', icon: Train },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="flex items-center gap-4">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-14 h-14 rounded-full bg-rail-500/20 border border-rail-400/30 flex items-center justify-center">
                      <Icon className="w-6 h-6 text-rail-400" />
                    </div>
                    <span className="text-sm text-rail-300 font-medium">{item.step}</span>
                  </div>
                  {i < 3 && <ChevronRight className="w-5 h-5 text-rail-600 hidden md:block" />}
                </div>
              );
            })}
          </div>
          <p className="mt-8 text-rail-400 text-sm">* QR verification only required when near railway tracks</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 text-center border-t border-white/10">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Train className="w-5 h-5 text-rail-400" />
          <span className="font-display font-bold text-white">RailGuard</span>
        </div>
        <p className="text-rail-400 text-sm">Final Year Project — Railway Geo-Fencing Safety System</p>
      </footer>
    </div>
  );
}
