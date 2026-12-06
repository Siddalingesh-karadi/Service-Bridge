import { io } from 'socket.io-client';
import { getToken } from './api.js';

// Same server as the API (strip the trailing /api); cookie or Bearer token authenticates the connection
export const socket = io(import.meta.env.VITE_API_URL.replace(/\/api\/?$/, ''), {
  withCredentials: true,
  autoConnect: false,
  auth: (cb) => cb({ token: getToken() }),
});
