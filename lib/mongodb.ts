import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose | null> | null;
  isAvailable: boolean;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

let cached: MongooseCache = global.mongooseCache || {
  conn: null,
  promise: null,
  isAvailable: false,
};

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

let lastFailedAttempt = 0;
const RETRY_INTERVAL_MS = 30000; // Wait 30s before re-attempting failed connection

export async function connectToDatabase(): Promise<{ isConnected: boolean; mongooseInstance: typeof mongoose | null }> {
  if (!MONGODB_URI) {
    return { isConnected: false, mongooseInstance: null };
  }

  if (cached.conn) {
    return { isConnected: true, mongooseInstance: cached.conn };
  }

  const now = Date.now();
  if (now - lastFailedAttempt < RETRY_INTERVAL_MS && !cached.promise) {
    return { isConnected: false, mongooseInstance: null };
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
    };

    cached.promise = mongoose
      .connect(MONGODB_URI, opts)
      .then((mongooseInstance) => {
        cached.isAvailable = true;
        console.log("Connected to MongoDB successfully");
        return mongooseInstance;
      })
      .catch((err) => {
        lastFailedAttempt = Date.now();
        cached.promise = null;
        cached.isAvailable = false;
        console.warn("MongoDB connection notice: Local or Atlas database unavailable. Using fast local dev storage fallback.");
        return null;
      });
  }

  try {
    const result = await cached.promise;
    cached.conn = result;
    return { isConnected: Boolean(result), mongooseInstance: result };
  } catch {
    cached.promise = null;
    return { isConnected: false, mongooseInstance: null };
  }
}
