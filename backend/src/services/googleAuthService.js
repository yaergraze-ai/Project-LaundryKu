import { OAuth2Client } from 'google-auth-library';

export async function verifyGoogleIdToken(idToken) {
  const rawClients = process.env.GOOGLE_CLIENT_ID || '';
  const audiences = rawClients
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (audiences.length === 0) {
    throw new Error('Konfigurasi GOOGLE_CLIENT_ID belum diatur di server.');
  }

  const client = new OAuth2Client(audiences[0]);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: audiences.length === 1 ? audiences[0] : audiences,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    throw new Error('Token Google tidak memiliki data akun yang valid.');
  }

  return {
    sub: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    email_verified: Boolean(payload.email_verified),
    picture: payload.picture || null,
  };
}
