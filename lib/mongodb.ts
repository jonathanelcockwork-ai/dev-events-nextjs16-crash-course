/**
 * lib/mongodb.ts
 *
 * Typed Mongoose connection helper for Next.js (TypeScript).
 * - Uses a cached global object to avoid creating multiple connections
 *   during development/hot-reloading.
 * - Exports `connectToDatabase()` which returns a `mongoose.Connection`.
 */

import mongoose, { Connection } from 'mongoose';

declare global {
  // Stored on the NodeJS global so HMR/reloads reuse the same connection.
  // `undefined` for the first initialization, then set to the cached object.
  // eslint-disable-next-line no-var
  var __mongoose_global__: {
    conn: Connection | null;
    promise: Promise<Connection> | null;
  } | undefined;
}

// Ensure the MongoDB URI is provided at runtime.
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable in your environment');
}

// Create or reuse the cached global object. This prevents multiple
// connections when Next.js hot-reloads code during development.
const cached = global.__mongoose_global__ ?? { conn: null as Connection | null, promise: null as Promise<Connection> | null };
if (!global.__mongoose_global__) {
  global.__mongoose_global__ = cached;
}

/**
 * Connects to MongoDB using Mongoose and returns the underlying connection.
 * - Uses a cached Promise to ensure only a single connect() call runs.
 * - Returns a `mongoose.Connection` which can be used to register models
 *   or to access `db`/`client` properties.
 */
export async function connectToDatabase(): Promise<Connection> {
  // Return existing connection if already established.
  if (cached.conn) {
    return cached.conn;
  }

  // If a connection attempt is already in flight, wait for it.
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI!)
      .then((m) => m.connection)
      .catch((err) => {
        cached.promise = null; // Allow retry on next call
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}

export default connectToDatabase;
