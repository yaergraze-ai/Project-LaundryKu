import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const PORT = process.env.PORT || 3000;

async function start() {
  await connectDB();
  console.log('MongoDB terhubung.');
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`LaundryKu API berjalan di http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Gagal memulai server:', err.message);
  process.exit(1);
});
