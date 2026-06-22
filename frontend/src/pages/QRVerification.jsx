/**
 * RailGuard - QR Verification Page
 * Standalone QR scan page (accessible from dashboard).
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode, CheckCircle, AlertTriangle, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import QRScanner from '../components/QRScanner';

export default function QRVerification() {
  const navigate = useNavigate();
  const [verified, setVerified] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleScan = async (token) => {
    setLoading(true);
    try {
      const { data } = await api.post('/qr/validate', { token });
      setResult(data);
      setVerified(true);
      // Store token in sessionStorage for BookTicket page
      sessionStorage.setItem('qr_verified_token', token);
      toast.success('QR verified! You can now book a ticket.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'QR verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 max-w-xl mx-auto page-enter">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-white flex items-center gap-3">
          <QrCode className="w-8 h-8 text-accent-400" />
          QR Verification
        </h1>
        <p className="text-rail-300 mt-1">Scan the station QR code to unlock ticket booking</p>
      </div>

      {!verified ? (
        <div className="glass-card p-6">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-accent-500/10 border border-accent-500/30 mb-6">
            <AlertTriangle className="w-5 h-5 text-accent-400 flex-shrink-0" />
            <p className="text-sm text-rail-300">
              You must be physically at a railway station to scan the official QR code displayed on the boarding platform.
            </p>
          </div>

          <QRScanner onScan={handleScan} />

          {loading && (
            <div className="mt-4 text-center text-rail-300 text-sm flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Validating token...
            </div>
          )}
        </div>
      ) : (
        <div className="glass-card p-8 text-center animate-slide-up">
          <div className="w-20 h-20 rounded-full bg-success-500/20 border border-success-500/30 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-success-400" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white mb-2">Verified!</h2>
          <p className="text-success-300 mb-2">QR code accepted</p>
          {result?.station_id && (
            <p className="text-rail-300 text-sm mb-6">Station: <span className="text-white font-medium">{result.station_id}</span></p>
          )}
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => { setVerified(false); setResult(null); }}
              className="btn-secondary"
            >
              Scan Another
            </button>
            <button onClick={() => navigate('/book')} className="btn-primary">
              <Ticket className="w-4 h-4" />
              Book Ticket
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
