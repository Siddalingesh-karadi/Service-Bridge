import http from 'node:http';
import mongoose from 'mongoose';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { initSockets } from './sockets/index.js';
import { startBookingReminderScheduler } from './modules/bookings/bookingReminders.js';

let server;
let io;
let stopReminders;
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}; shutting down gracefully...`);
  try {
    stopReminders?.();
    if (io) await new Promise((resolve) => io.close(resolve));
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error during shutdown:', err.message);
    process.exit(1);
  }
}

try {
  await connectDB();
  server = http.createServer(app);
  io = initSockets(server);
  stopReminders = startBookingReminderScheduler();
  server.listen(env.port, () => console.log(`API running on http://localhost:${env.port}`));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
} catch (err) {
  console.error('Failed to start server:', err.message);
  process.exit(1);
}
