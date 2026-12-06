import { io } from 'socket.io-client';
import { API_URL, getToken } from './api.js';

// Same server as the API (strip the trailing /api); cookie or Bearer token authenticates the connection
export const socket = io(API_URL.replace(/\/api\/?$/, ''), {
  withCredentials: true,
  autoConnect: false,
  auth: (cb) => cb({ token: getToken() }),
});
