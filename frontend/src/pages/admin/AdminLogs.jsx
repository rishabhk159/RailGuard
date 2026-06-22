/**
 * RailGuard Admin - Verification Logs
 */

import { useState, useEffect } from 'react';
import { FileText, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import StatusBadge from '../../components/StatusBadge';

export default function AdminLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchLogs(); }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/logs');
      setLogs(data.logs);
    } catch { toast.error('Failed to load logs'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <FileText className="w-6 h-6 text-rail-400" /> Verification Logs
        </h2>
        <button onClick={fetchLogs} className="btn-secondary text-sm py-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-rail-400 flex items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin" /> Loading...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr>
                <th>User</th><th>Coordinates</th><th>Distance</th><th>Status</th><th>QR Verified</th><th>Time</th>
              </tr></thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="font-medium text-sm">{log.user_name}</div>
                      <div className="text-xs text-rail-500">ID: {log.user_id}</div>
                    </td>
                    <td className="font-mono text-xs text-rail-300">
                      {log.latitude.toFixed(4)}, {log.longitude.toFixed(4)}
                    </td>
                    <td className="text-sm">
                      <span className={log.distance_from_track < 100 ? 'text-danger-400' : 'text-success-400'}>
                        {log.distance_from_track.toFixed(0)}m
                      </span>
                    </td>
                    <td><StatusBadge status={log.user_status} /></td>
                    <td>
                      {log.qr_verified
                        ? <CheckCircle className="w-4 h-4 text-success-400" />
                        : <XCircle className="w-4 h-4 text-rail-600" />}
                    </td>
                    <td className="text-xs text-rail-400">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {logs.length === 0 && <div className="p-8 text-center text-rail-400">No logs yet</div>}
          </div>
        )}
      </div>
    </div>
  );
}
