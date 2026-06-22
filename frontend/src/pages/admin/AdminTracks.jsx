/**
 * RailGuard Admin - Railway Track Data Manager
 */

import { useState, useEffect } from 'react';
import { Map, Plus, Trash2, RefreshCw } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function AdminTracks() {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ latitude: '', longitude: '', track_name: '' });
  const [adding, setAdding] = useState(false);

  useEffect(() => { fetchTracks(); }, []);

  const fetchTracks = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tracks/');
      setTracks(data.tracks);
    } catch { toast.error('Failed to load tracks'); }
    finally { setLoading(false); }
  };

  const addTrack = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      await api.post('/tracks/', {
        latitude: parseFloat(form.latitude),
        longitude: parseFloat(form.longitude),
        track_name: form.track_name,
      });
      toast.success('Track point added');
      setForm({ latitude: '', longitude: '', track_name: '' });
      fetchTracks();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to add track'); }
    finally { setAdding(false); }
  };

  const deleteTrack = async (id) => {
    if (!confirm('Delete this track point?')) return;
    try {
      await api.delete(`/tracks/${id}`);
      toast.success('Track point deleted');
      fetchTracks();
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <Map className="w-6 h-6 text-rail-400" /> Track Data
        </h2>
        <button onClick={fetchTracks} className="btn-secondary text-sm py-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Add Form */}
      <div className="glass-card p-6 mb-6">
        <h3 className="font-semibold text-white mb-4">Add Track Point</h3>
        <form id="add-track-form" onSubmit={addTrack} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="form-label">Track Name</label>
            <input
              id="track-name-input"
              type="text"
              value={form.track_name}
              onChange={(e) => setForm({ ...form, track_name: e.target.value })}
              placeholder="Patna Junction Line"
              required
              className="input-field"
            />
          </div>
          <div>
            <label className="form-label">Latitude</label>
            <input
              id="track-lat-input"
              type="number"
              step="any"
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              placeholder="25.6100"
              required
              className="input-field"
            />
          </div>
          <div>
            <label className="form-label">Longitude</label>
            <input
              id="track-lon-input"
              type="number"
              step="any"
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
              placeholder="85.1400"
              required
              className="input-field"
            />
          </div>
          <div className="flex items-end">
            <button id="add-track-btn" type="submit" disabled={adding} className="btn-primary w-full">
              {adding ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Plus className="w-4 h-4" /> Add</>}
            </button>
          </div>
        </form>
      </div>

      {/* Track Table */}
      <div className="glass-card overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex justify-between">
          <h3 className="font-semibold text-white">Track Points ({tracks.length})</h3>
        </div>
        {loading ? (
          <div className="p-8 text-center text-rail-400 flex items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin" /> Loading...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>#</th><th>Track Name</th><th>Latitude</th><th>Longitude</th><th>Action</th></tr></thead>
              <tbody>
                {tracks.map((t) => (
                  <tr key={t.id}>
                    <td className="text-rail-500 text-xs">{t.id}</td>
                    <td className="font-medium">{t.track_name}</td>
                    <td className="font-mono text-sm">{t.latitude}</td>
                    <td className="font-mono text-sm">{t.longitude}</td>
                    <td>
                      <button
                        id={`delete-track-${t.id}`}
                        onClick={() => deleteTrack(t.id)}
                        className="p-1.5 rounded-lg hover:bg-danger-500/20 text-danger-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
