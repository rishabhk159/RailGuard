/**
 * RailGuard - Register Page
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Train, User, Mail, Phone, Lock, Eye, EyeOff, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', password: '', confirm_password: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      toast.error('Passwords do not match');
      return;
    }
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', {
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      login(data.user, data.token);
      toast.success('Account created! Welcome to RailGuard 🚆');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { id: 'register-name', name: 'full_name', label: 'Full Name', type: 'text', icon: User, placeholder: 'Rahul Kumar' },
    { id: 'register-email', name: 'email', label: 'Email Address', type: 'email', icon: Mail, placeholder: 'you@example.com' },
    { id: 'register-phone', name: 'phone', label: 'Phone Number', type: 'tel', icon: Phone, placeholder: '+91 9000000000' },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 animated-bg">
      <div className="w-full max-w-md animate-slide-up">
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-2xl bg-rail-500/20 border border-rail-400/30 mb-4">
            <Train className="w-8 h-8 text-rail-400" />
          </div>
          <h1 className="font-display text-3xl font-bold text-white">Create Account</h1>
          <p className="text-rail-300 mt-2">Join RailGuard for safe ticket booking</p>
        </div>

        <div className="glass-card p-8">
          <form id="register-form" onSubmit={handleSubmit} className="space-y-4">
            {fields.map(({ id, name, label, type, icon: Icon, placeholder }) => (
              <div key={name}>
                <label className="form-label" htmlFor={id}>{label}</label>
                <div className="relative">
                  <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rail-400" />
                  <input
                    id={id}
                    type={type}
                    name={name}
                    value={form[name]}
                    onChange={handleChange}
                    placeholder={placeholder}
                    required
                    className="input-field pl-10"
                  />
                </div>
              </div>
            ))}

            {/* Password */}
            <div>
              <label className="form-label" htmlFor="register-password">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rail-400" />
                <input
                  id="register-password"
                  type={showPw ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Min. 8 characters"
                  required
                  className="input-field pl-10 pr-10"
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-rail-400">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="form-label" htmlFor="register-confirm-password">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rail-400" />
                <input
                  id="register-confirm-password"
                  type={showPw ? 'text' : 'password'}
                  name="confirm_password"
                  value={form.confirm_password}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  required
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button id="register-submit-btn" type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating account...
                </span>
              ) : (
                <><UserPlus className="w-4 h-4" /> Create Account</>
              )}
            </button>
          </form>
        </div>

        <p className="text-center mt-6 text-rail-300 text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-rail-400 hover:text-rail-300 font-semibold transition-colors">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
