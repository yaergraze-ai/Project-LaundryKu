import 'dotenv/config';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from './app.js';
import { seedDatabase } from './seed/seed.js';

const PORT = Number(process.env.PORT || 4000);

async function startLocal() {
  let uri = process.env.MONGODB_URI;
  if (!uri || uri.includes('localhost') || uri.includes('127.0.0.1') || process.env.USE_MEMORY_DB === 'true') {
    const mem = await MongoMemoryServer.create();
    uri = mem.getUri();
    console.log('[Local QA] MongoMemoryServer started');
  }
  await mongoose.connect(uri);
  await seedDatabase();
  const app = createApp();
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`[Local QA] LaundryKu API ready at http://127.0.0.1:${PORT}`);
  });
}

startLocal().catch((err) => {
  console.error('[Local QA Error]', err.message);
  process.exit(1);
});
