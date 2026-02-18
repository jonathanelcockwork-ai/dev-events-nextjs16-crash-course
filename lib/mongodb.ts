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

// Read the MongoDB URI at module level but do not throw here so importing
// the module is safe. Validation happens when attempting to connect.
const MONGODB_URI = process.env.MONGODB_URI;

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

  // Validate the MongoDB URI when attempting to connect so importing
  // the module doesn't throw during build or on environments where the
  // variable isn't present until runtime.
  if (!MONGODB_URI) {
    throw new Error('Please define the MONGODB_URI environment variable in your environment');
  }

  // If a connection attempt is already in flight, wait for it.
  if (!cached.promise) {
    // `mongoose.connect` resolves to the `mongoose` instance; map to `.connection`.
    cached.promise = mongoose
      .connect(MONGODB_URI!)
      .then((m) => m.connection);
  }

  // Await the connection promise and cache the resulting connection.
  cached.conn = await cached.promise;
  return cached.conn;
}

export default connectToDatabase;
