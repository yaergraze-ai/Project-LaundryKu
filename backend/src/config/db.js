import mongoose from 'mongoose';

const globalForMongoose = globalThis;

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!uri) {
    throw new Error('MONGODB_URI belum diatur pada environment variables.');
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
