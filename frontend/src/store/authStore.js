import { create } from 'zustand';
import axios from 'axios';

axios.defaults.baseURL = 'http://localhost:8000';

// Request interceptor to automatically append JWT bearer tokens
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const useAuthStore = create((set) => ({
  user: null, // { id, username, email, is_admin }
  token: localStorage.getItem('token') || null,
  isLoading: false,
  setAuth: (user, token) => {
    localStorage.setItem('token', token);
    set({ user, token });
  },
  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null });
  },
  initialize: async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    set({ isLoading: true });
    try {
      const res = await axios.get('/api/auth/me');
      set({ user: res.data, token, isLoading: false });
    } catch (e) {
      localStorage.removeItem('token');
      set({ user: null, token: null, isLoading: false });
    }
  }
}));
