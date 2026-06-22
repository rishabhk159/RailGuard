/**
 * RailGuard Admin - QR Code Generator
 */

import { useState, useEffect } from 'react';
import { QrCode, Plus, RefreshCw, Clock, CheckCircle, XCircle } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const STATIONS = [
  { id: 'PATNA_JN', name: 'Patna Junction' },
  { id: 'PATNA_SAHIB', name: 'Patna Sahib' },
  { id: 'RAJENDRA_NGR', name: 'Rajendra Nagar Terminal' },
];

export default function AdminQR() {
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedStation, setSelectedStation] = useState(STATIONS[0].id);
  const [latestQR, setLatestQR] = useState(null);
  const [countdown, setCountdown] = useState(null);

  useEffect(() => { fetchTokens(); }, []);

  useEffect(() => {
    if (!countdown) return;
    if (countdown <= 0) { setCountdown(null); setLatestQR(null); fetchTokens(); return; }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const fetchTokens = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/qr/list');
      setTokens(data.tokens);
    } catch { toast.error('Failed to load tokens'); }
    finally { setLoading(false); }
  };

  const generateQR = async () => {
    setGenerating(true);
    try {
      const { data } = await api.post('/qr/generate', { station_id: selectedStation });
      setLatestQR(data);
      setCountdown(60);
      toast.success('QR code generated! Valid for 60 seconds.');
      fetchTokens();
    } catch { toast.error('Failed to generate QR'); }
    finally { setGenerating(false); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <QrCode className="w-6 h-6 text-accent-400" /> QR Code Manager
        </h2>
        <button onClick={fetchTokens} className="btn-secondary text-sm py-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Generator */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-white mb-4">Generate New QR</h3>
          <div className="space-y-4">
            <div>
              <label className="form-label">Select Station</label>
              <select
                id="qr-station-select"
                value={selectedStation}
                onChange={(e) => setSelectedStation(e.target.value)}
                className="input-field"
              >
                {STATIONS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <button
              id="generate-qr-btn"
              onClick={generateQR}
              disabled={generating}
              className="btn-primary w-full"
            >
              {generating ? (
                <span className="flex items-center gap-2 justify-center">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating...
                </span>
              ) : (
                <><Plus className="w-4 h-4" /> Generate QR Code</>
              )}
            </button>
          </div>
        </div>

        {/* Live QR Display */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-white mb-4">Live QR Code</h3>
          {latestQR ? (
            <div className="text-center">
              <img
                src={latestQR.qr_image}
                alt="Generated QR Code"
                className="w-48 h-48 mx-auto rounded-xl mb-3"
              />
              <div className={`text-lg font-bold mb-1 ${countdown > 10 ? 'text-success-400' : 'text-danger-400'}`}>
                <Clock className="w-4 h-4 inline mr-1" />
                {countdown}s remaining
              </div>
              <div className="text-xs text-rail-400 font-mono break-all px-2">{latestQR.token}</div>
              <div className="text-sm text-rail-300 mt-1">Station: {latestQR.station_id}</div>
              {countdown === null && (
                <div className="mt-2 badge-restricted mx-auto inline-flex">
                  <XCircle className="w-3 h-3" /> Expired
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-10 text-rail-500">
              <QrCode className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Generate a QR code to display it here</p>
            </div>
          )}
        </div>
      </div>

      {/* Token History */}
      <div className="glass-card overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10">
          <h3 className="font-semibold text-white">Token History (last 100)</h3>
        </div>
        {loading ? (
          <div className="p-8 text-center text-rail-400 flex items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin" /> Loading...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Token</th><th>Station</th><th>Expiry</th><th>Status</th></tr></thead>
              <tbody>
                {tokens.map((t) => {
                  const expired = new Date(t.expiry_time) < new Date();
                  return (
                    <tr key={t.id}>
                      <td className="font-mono text-xs text-rail-300">{t.token.substring(0, 16)}...</td>
                      <td className="text-sm">{t.station_id}</td>
                      <td className="text-xs text-rail-400">{new Date(t.expiry_time).toLocaleTimeString()}</td>
                      <td>
                        {t.used ? (
                          <span className="badge-allowed"><CheckCircle className="w-3 h-3" /> Used</span>
                        ) : expired ? (
                          <span className="badge-restricted"><XCircle className="w-3 h-3" /> Expired</span>
                        ) : (
                          <span className="badge-pending"><Clock className="w-3 h-3" /> Active</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {tokens.length === 0 && <div className="p-6 text-center text-rail-500">No tokens yet</div>}
          </div>
        )}
      </div>
    </div>
  );
}
