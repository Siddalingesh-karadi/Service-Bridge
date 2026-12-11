import { io } from 'socket.io-client';
import { API_URL } from './api.js';

const socketBase = API_URL.startsWith('/')
  ? undefined
  : API_URL.replace(/\/api\/?$/, '');

// Authenticates via the same httpOnly session cookie as the REST API.
export const socket = io(socketBase, {
  withCredentials: true,
  autoConnect: false,
});
