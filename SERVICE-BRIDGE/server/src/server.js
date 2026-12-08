import http from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { initSockets } from './sockets/index.js';
import { startBookingReminderScheduler } from './modules/bookings/bookingReminders.js';

try {
  await connectDB();
  const server = http.createServer(app);
  initSockets(server);
  startBookingReminderScheduler();
  server.listen(env.port, () => console.log(`API running on http://localhost:${env.port}`));
} catch (err) {
  console.error('Failed to start server:', err.message);
  process.exit(1);
}
