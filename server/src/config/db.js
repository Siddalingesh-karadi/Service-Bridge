import mongoose from 'mongoose';
import { env } from './env.js';

let listenersAttached = false;
let warnedStandalone = false;

export async function connectDB() {
  mongoose.set('strictQuery', true);
  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err.message);
    });
    mongoose.connection.on('disconnected', () => {
      if (env.nodeEnv !== 'test') {
        console.warn('MongoDB disconnected');
      }
    });
  }
  await mongoose.connect(env.mongoUri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}

/**
 * Runs a multi-document unit of work inside a MongoDB transaction when supported
 * (replica set / Atlas). Falls back cleanly on standalone local mongod instances.
 */
export async function withTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    const msg = String(err?.message || '');
    const isStandalone = err?.code === 20
      || err?.codeName === 'IllegalOperation'
      || msg.includes('Transaction numbers are only allowed on a replica set');
    if (isStandalone) {
      if (!warnedStandalone && env.nodeEnv !== 'test') {
        warnedStandalone = true;
        console.warn('MongoDB standalone instance detected; running without multi-document transactions.');
      }
      return fn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

export const sessionOpt = (session) => (session ? { session } : {});
