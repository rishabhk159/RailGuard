/**
 * RailGuard - Book Ticket Page
 * Full booking flow: GPS check → QR verification if restricted → submit.
 * When simulation mode is ON (from MapPage), uses simulated GPS position.
 */

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Train, MapPin, Calendar, User, AlertTriangle,
  CheckCircle, QrCode, Ticket, ChevronRight, FlaskConical, Radio
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import QRScanner from '../components/QRScanner';
import StatusBadge from '../components/StatusBadge';
import { useSim } from '../context/SimContext';

const STATIONS = [
  'Patna Junction', 'Patna Sahib', 'Rajendra Nagar Terminal',
  'Gulzarbagh', 'Bankipur', 'Phulwari Sharif',
  'New Delhi', 'Kolkata Chitpur', 'Mumbai CST', 'Varanasi Junction',
  'Gaya Junction', 'Muzaffarpur Junction', 'Hajipur Junction',
];

const STEPS = ['Location Check', 'QR Verification', 'Booking Details', 'Confirmation'];

export default function BookTicket() {
  const navigate = useNavigate();
  const { simMode, simPosition } = useSim();

  const [step, setStep] = useState(0);
  const [geoResult, setGeoResult] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [qrVerified, setQrVerified] = useState(false);
  const [verifiedToken, setVerifiedToken] = useState('');
  const [logId, setLogId] = useState(null);
  const [booking, setBooking] = useState(null);
  const [demoQr, setDemoQr] = useState(null);
  const [generatingDemo, setGeneratingDemo] = useState(false);

  const [form, setForm] = useState({
    source_station: '',
    destination_station: '',
    journey_date: '',
    passenger_name: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Generate a Demo QR code for testing
  const generateDemoQR = async () => {
    setGeneratingDemo(true);
    try {
      const { data } = await api.post('/qr/generate-demo', { station_id: 'NARKATIAGANJ' });
      setDemoQr(data);
      toast.success('Demo QR code generated!');
    } catch {
      toast.error('Failed to generate demo QR');
    } finally {
      setGeneratingDemo(false);
    }
  };

  // Step 1: GPS Check — uses sim position if simulation mode is ON
  const handleGeoCheck = async () => {
    setGeoLoading(true);

    const doCheck = async (latitude, longitude) => {
      try {
        const { data } = await api.post('/geo/check-location', { latitude, longitude });
        setGeoResult(data);
        setLogId(data.log_id);
        if (data.restricted) {
          toast.error('⚠️ Restricted zone detected. QR verification required.');
          setStep(1);
        } else {
          toast.success('✅ Location clear. Proceed to booking.');
          setStep(2);
        }
      } catch {
        toast.error('Failed to check location. Try again.');
      } finally {
        setGeoLoading(false);
      }
    };

    if (simMode && simPosition) {
      // Use simulated position directly — no browser GPS prompt
      toast('🔬 Using simulated GPS position…', { icon: '📍', duration: 2000 });
      await doCheck(simPosition.lat, simPosition.lng);
    } else {
      // Normal real GPS flow
      navigator.geolocation.getCurrentPosition(
        async (pos) => doCheck(pos.coords.latitude, pos.coords.longitude),
        () => {
          toast.error('GPS access denied. Please enable location and retry.');
          setGeoLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  };

  // Step 2: QR Scan
  const handleQRScan = async (token) => {
    try {
      const { data } = await api.post('/qr/validate', { token, log_id: logId });
      if (data.booking_unlocked) {
        setQrVerified(true);
        setVerifiedToken(token);
        toast.success('✅ QR verified! You can now book your ticket.');
        setStep(2);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'QR validation failed. Try again.');
    }
  };

  // Step 3: Submit Booking
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.source_station === form.destination_station) {
      toast.error('Source and destination cannot be the same');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        near_track: geoResult?.restricted || false,
        qr_token: verifiedToken || undefined,
      };
      const { data } = await api.post('/bookings/', payload);
      setBooking(data.booking);
      setStep(3);
      toast.success('🎫 Booking confirmed!');
      sessionStorage.removeItem('qr_verified_token');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 max-w-3xl mx-auto page-enter">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-white flex items-center gap-3">
          <Ticket className="w-8 h-8 text-rail-400" />
          Book a Ticket
        </h1>
        <p className="text-rail-300 mt-1">Complete the steps below to book your journey</p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center mb-8 gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
              i < step ? 'bg-success-500 text-white' :
              i === step ? 'bg-rail-500 text-white animate-pulse-slow' :
              'bg-white/10 text-rail-500'
            }`}>
              {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
            </div>
            <span className={`text-xs hidden sm:block font-medium ${i === step ? 'text-white' : 'text-rail-500'}`}>{s}</span>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-1 ${i < step ? 'bg-success-500' : 'bg-white/10'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step 0: Location Check */}
      {step === 0 && (
        <div className="glass-card p-8 text-center animate-fade-in">

          {/* Sim mode banner */}
          {simMode && simPosition && (
            <div className="mb-6 flex items-center justify-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-purple-500/10 border border-purple-400/30 text-purple-300">
              <Radio className="w-4 h-4 animate-pulse" />
              Simulation active — will use your pin position from the
              <Link to="/map" className="underline hover:text-purple-200 ml-1">Map page</Link>
            </div>
          )}

          <div className="w-20 h-20 rounded-full bg-rail-500/20 border border-rail-400/30 flex items-center justify-center mx-auto mb-6">
            {simMode ? (
              <FlaskConical className="w-10 h-10 text-purple-400" />
            ) : (
              <MapPin className="w-10 h-10 text-rail-400" />
            )}
          </div>
          <h2 className="font-display text-2xl font-bold text-white mb-3">Location Verification</h2>
          <p className="text-rail-300 mb-8 max-w-sm mx-auto">
            {simMode
              ? 'Simulation mode is ON. Your pin position from the Map page will be used.'
              : "We need to check if you're near a railway track. This ensures your safety before booking."}
          </p>
          <button
            id="start-geo-check-btn"
            onClick={handleGeoCheck}
            disabled={geoLoading}
            className="btn-primary mx-auto px-10 py-4 text-base"
          >
            {geoLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {simMode ? 'Checking Sim Position…' : 'Checking GPS…'}
              </span>
            ) : (
              <><MapPin className="w-5 h-5" /> {simMode ? 'Check Simulated Location' : 'Check My Location'}</>
            )}
          </button>
          <p className="mt-4 text-rail-400 text-xs">
            {simMode
              ? `Simulated at ${simPosition?.lat.toFixed(5)}, ${simPosition?.lng.toFixed(5)}`
              : 'Your browser will ask for GPS permission'}
          </p>
        </div>
      )}

      {/* Step 1: QR Verification */}
      {step === 1 && (
        <div className="glass-card p-6 animate-fade-in">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-danger-500/10 border border-danger-500/30 mb-6">
            <AlertTriangle className="w-5 h-5 text-danger-400 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-danger-300 mb-1">Restricted Zone Detected</div>
              <div className="text-sm text-rail-300">
                You are <strong className="text-white">{geoResult?.distance_meters?.toFixed(0)}m</strong> from a railway track.
                Scan the QR code displayed at the station to continue booking.
              </div>
            </div>
          </div>

          <h2 className="font-display text-xl font-bold text-white mb-4 flex items-center gap-2">
            <QrCode className="w-5 h-5 text-accent-400" />
            Scan Station QR Code
          </h2>
          <QRScanner onScan={handleQRScan} onError={(e) => toast.error(e)} />

          {/* Demo Helper Section */}
          <div className="mt-8 pt-6 border-t border-white/10 text-center">
            <h3 className="text-sm font-semibold text-purple-300 mb-2 flex items-center justify-center gap-1.5">
              <FlaskConical className="w-4 h-4" /> Demo QR Generator
            </h3>
            <p className="text-xs text-rail-400 mb-4 max-w-md mx-auto">
              If you are testing the project locally, generate a demo QR code for this station. 
              You can scan it with your phone or click Auto-Verify to bypass.
            </p>
            
            {!demoQr ? (
              <button
                onClick={generateDemoQR}
                disabled={generatingDemo}
                className="sim-btn sim-btn-purple mx-auto px-6 py-2.5 justify-center text-xs font-semibold"
              >
                {generatingDemo ? 'Generating...' : 'Generate Demo QR Code'}
              </button>
            ) : (
              <div className="bg-white/5 p-4 rounded-xl border border-purple-500/20 max-w-sm mx-auto animate-fade-in">
                <img
                  src={demoQr.qr_image}
                  alt="Demo QR Code"
                  className="w-40 h-40 mx-auto rounded-lg mb-3 border border-white/10"
                />
                <div className="text-xs text-purple-300 font-bold mb-2">
                  Station: {demoQr.station_id}
                </div>
                <div className="flex gap-2 justify-center">
                  <button
                    onClick={() => {
                      handleQRScan(demoQr.token);
                    }}
                    className="px-3 py-1.5 bg-success-600 hover:bg-success-700 text-white rounded-lg text-xs font-semibold transition"
                  >
                    Auto-Verify
                  </button>
                  <button
                    onClick={() => setDemoQr(null)}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-semibold transition"
                  >
                    Clear
                  </button>
                </div>
                <div className="mt-3 text-[10px] text-rail-500 font-mono break-all bg-black/30 p-2 rounded-lg">
                  Token: {demoQr.token}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 2: Booking Form */}
      {step === 2 && (
        <div className="glass-card p-6 animate-fade-in">
          {geoResult?.restricted && qrVerified && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-success-500/10 border border-success-500/30 mb-6">
              <CheckCircle className="w-5 h-5 text-success-400" />
              <span className="text-success-300 text-sm font-medium">QR verified — Booking unlocked!</span>
            </div>
          )}

          <h2 className="font-display text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Train className="w-5 h-5 text-rail-400" />
            Journey Details
          </h2>

          <form id="booking-form" onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="form-label" htmlFor="source-station">From Station</label>
                <select
                  id="source-station"
                  value={form.source_station}
                  onChange={(e) => setForm({ ...form, source_station: e.target.value })}
                  required
                  className="input-field"
                >
                  <option value="">Select station</option>
                  {STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label" htmlFor="dest-station">To Station</label>
                <select
                  id="dest-station"
                  value={form.destination_station}
                  onChange={(e) => setForm({ ...form, destination_station: e.target.value })}
                  required
                  className="input-field"
                >
                  <option value="">Select station</option>
                  {STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="form-label" htmlFor="journey-date">Journey Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rail-400" />
                  <input
                    id="journey-date"
                    type="date"
                    value={form.journey_date}
                    onChange={(e) => setForm({ ...form, journey_date: e.target.value })}
                    required
                    min={new Date().toISOString().split('T')[0]}
                    className="input-field pl-10"
                  />
                </div>
              </div>
              <div>
                <label className="form-label" htmlFor="passenger-name">Passenger Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rail-400" />
                  <input
                    id="passenger-name"
                    type="text"
                    value={form.passenger_name}
                    onChange={(e) => setForm({ ...form, passenger_name: e.target.value })}
                    placeholder="Full passenger name"
                    required
                    className="input-field pl-10"
                  />
                </div>
              </div>
            </div>

            <button
              id="submit-booking-btn"
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-4"
            >
              {submitting ? (
                <span className="flex items-center gap-2 justify-center">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Confirming...
                </span>
              ) : (
                <><Ticket className="w-4 h-4" /> Confirm Booking</>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Step 3: Confirmation */}
      {step === 3 && booking && (
        <div className="glass-card p-8 text-center animate-slide-up">
          <div className="w-20 h-20 rounded-full bg-success-500/20 border border-success-500/30 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-success-400" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white mb-2">Booking Confirmed!</h2>
          <p className="text-rail-300 mb-6">Your ticket has been successfully booked.</p>

          <div className="text-left space-y-3 p-5 rounded-xl bg-white/5 border border-white/10 mb-6">
            <div className="flex justify-between">
              <span className="text-rail-400 text-sm">Booking ID</span>
              <span className="text-white font-mono font-medium">#{booking.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rail-400 text-sm">Route</span>
              <span className="text-white text-sm">{booking.source_station} → {booking.destination_station}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rail-400 text-sm">Date</span>
              <span className="text-white text-sm">{booking.journey_date}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rail-400 text-sm">Passenger</span>
              <span className="text-white text-sm">{booking.passenger_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rail-400 text-sm">Status</span>
              <span className="badge-allowed">{booking.booking_status}</span>
            </div>
          </div>

          <div className="flex gap-3 justify-center">
            <button onClick={() => { setStep(0); setGeoResult(null); setQrVerified(false); setVerifiedToken(''); setForm({ source_station: '', destination_station: '', journey_date: '', passenger_name: '' }); }} className="btn-secondary">
              Book Another
            </button>
            <button onClick={() => navigate('/dashboard')} className="btn-primary">
              <ChevronRight className="w-4 h-4" />
              Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
