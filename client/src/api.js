import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL
  || (import.meta.env.PROD ? 'https://service-bridge.onrender.com/api' : '/api');

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'X-Requested-With': 'ServiceBridge',
  },
});

export const errorText = (err) => {
  if (err?.code === 'ERR_CANCELED') return '';
  const d = err?.response?.data;
  if (d?.details?.length) return d.details.map((x) => `${x.field}: ${x.message}`).join(' | ');
  return d?.message || 'Cannot reach the server. Is the API running?';
};
