/**
 * RailGuard Admin - Users Management
 */

import { useState, useEffect } from 'react';
import { Users, RefreshCw, Shield, User } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users');
      setUsers(data.users);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  const toggleRole = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole });
      toast.success(`Role updated to ${newRole}`);
      fetchUsers();
    } catch { toast.error('Failed to update role'); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <Users className="w-6 h-6 text-rail-400" /> Users
        </h2>
        <button onClick={fetchUsers} className="btn-secondary text-sm py-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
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
                <th>User</th><th>Phone</th><th>Role</th><th>Joined</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-rail-500 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-white">{u.full_name[0]}</span>
                        </div>
                        <div>
                          <div className="font-medium text-white">{u.full_name}</div>
                          <div className="text-xs text-rail-400">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-rail-300">{u.phone}</td>
                    <td>
                      <span className={u.role === 'admin' ? 'badge-pending' : 'badge-allowed'}>
                        {u.role === 'admin' ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />}
                        {u.role}
                      </span>
                    </td>
                    <td className="text-rail-400 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td>
                      <button
                        id={`toggle-role-${u.id}`}
                        onClick={() => toggleRole(u.id, u.role)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-rail-200 transition-colors"
                      >
                        Make {u.role === 'admin' ? 'User' : 'Admin'}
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
