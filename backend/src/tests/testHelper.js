import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;

export async function startTestDB() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'laundryku_test_jwt_secret_key_min_32_chars_ok';
  process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-TestKey123456';
  process.env.MIDTRANS_CLIENT_KEY = 'SB-Mid-client-TestKey123456';
  process.env.MIDTRANS_IS_PRODUCTION = 'false';

  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
  return uri;
}

export async function clearTestDB() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function stopTestDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
}
