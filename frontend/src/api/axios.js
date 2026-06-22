/**
 * RailGuard - Axios Instance
 * Pre-configured with base URL and JWT authorization header interceptor.
 */

import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('railguard_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Global error handler — redirect to login on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('railguard_token');
      localStorage.removeItem('railguard_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
