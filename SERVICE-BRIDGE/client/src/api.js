import axios from 'axios';

const TOKEN_KEY = 'sb_token';
export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t) => {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
};

export const API_URL = import.meta.env.VITE_API_URL
  || (import.meta.env.PROD ? 'https://service-bridge.onrender.com/api' : 'http://localhost:5000/api');

export const api = axios.create({ baseURL: API_URL, withCredentials: true });
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errorText = (err) => {
  const d = err.response?.data;
  if (d?.details?.length) return d.details.map((x) => `${x.field}: ${x.message}`).join(' | ');
  return d?.message || 'Cannot reach the server. Is the API running?';
};
