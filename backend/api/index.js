import 'dotenv/config';
import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';

const app = createApp();

export default async function handler(req, res) {
  try {
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error('[API Bootstrap Error]', err.message);
    return res.status(500).json({
      sukses: false,
      pesan: 'Koneksi ke database sedang bermasalah. Silakan coba beberapa saat lagi.',
    });
  }
}
