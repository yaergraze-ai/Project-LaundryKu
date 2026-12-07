import mongoose from 'mongoose';

const globalForMongoose = globalThis;

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!uri) {
    throw new Error('MONGODB_URI belum diatur pada environment variables.');
  }

  // On Vercel serverless cold/woken containers, readyState can drop to 0/3 while
  // a previously resolved promise is still cached. Only reuse an in-flight promise
  // while Mongoose is actively connecting (readyState === 2).
  if (mongoose.connection.readyState !== 2) {
    globalForMongoose.__laundrykuDbPromise = null;
  }

  if (!globalForMongoose.__laundrykuDbPromise) {
    globalForMongoose.__laundrykuDbPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      })
      .then((m) => m.connection)
      .catch((err) => {
        globalForMongoose.__laundrykuDbPromise = null;
        throw err;
      });
  }

  return globalForMongoose.__laundrykuDbPromise;
}
