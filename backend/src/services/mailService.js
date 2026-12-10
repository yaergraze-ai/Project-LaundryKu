import nodemailer from 'nodemailer';

const sentOtpStore = new Map();

export function getLastSentOtp(email) {
  return sentOtpStore.get(String(email || '').toLowerCase()) || null;
}

export function clearSentOtps() {
  sentOtpStore.clear();
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createTransporter() {
  const host = process.env.MAIL_HOST || process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.MAIL_PORT || process.env.SMTP_PORT || 587);
  const user = process.env.MAIL_USER || process.env.SMTP_USER;
  const pass = process.env.MAIL_PASS || process.env.SMTP_PASS;
  if (!user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendOtpEmail({ email, name = 'Pelanggan', code, purpose = 'register' }) {
  const normalizedEmail = String(email).toLowerCase();

  if (process.env.NODE_ENV === 'test') {
    sentOtpStore.set(normalizedEmail, code);
    return { delivered: true, mode: 'memory' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    console.warn(`[MailService] SMTP/MAIL credentials missing; OTP for ${normalizedEmail} could not be emailed.`);
    return { delivered: false, mode: 'disabled' };
  }

  const purposeMap = {
    reset_password: {
      subject: `${code} adalah kode atur ulang kata sandi LaundryKu Anda`,
      action: 'Gunakan kode di bawah ini untuk mengatur ulang kata sandi akun LaundryKu Anda.',
    },
    login_otp: {
      subject: `${code} adalah kode masuk OTP LaundryKu Anda`,
      action: 'Gunakan kode di bawah ini untuk masuk ke akun LaundryKu Anda tanpa kata sandi.',
    },
    login_2fa: {
      subject: `${code} adalah kode masuk 2 langkah LaundryKu Anda`,
      action: 'Masukkan kode verifikasi 2 langkah di bawah ini untuk melanjutkan proses masuk akun LaundryKu Anda.',
    },
    change_email: {
      subject: `${code} adalah kode konfirmasi ganti email LaundryKu`,
      action: 'Masukkan kode di bawah ini untuk mengonfirmasi perubahan alamat email akun LaundryKu Anda.',
    },
    set_password: {
      subject: `${code} adalah kode keamanan pembuatan kata sandi LaundryKu`,
      action: 'Gunakan kode di bawah ini untuk mengonfirmasi pembuatan kata sandi baru pada akun LaundryKu Anda.',
    },
    disable_2fa: {
      subject: `${code} adalah kode konfirmasi nonaktifkan 2FA LaundryKu`,
      action: 'Masukkan kode di bawah ini untuk mengonfirmasi penonaktifan Verifikasi 2 Langkah akun LaundryKu Anda.',
    },
    register: {
      subject: `${code} adalah kode verifikasi LaundryKu Anda`,
      action: 'Gunakan kode di bawah ini untuk menyelesaikan verifikasi email akun LaundryKu Anda.',
    },
  };
  const meta = purposeMap[purpose] || purposeMap.register;
  const subject = meta.subject;
  const actionLine = meta.action;

  const safeName = escapeHtml(name);
  const text = [
    `Halo ${name},`,
    '',
    actionLine,
    '',
    `Kode Verifikasi: ${code}`,
    '',
    'Kode ini berlaku selama 10 menit dan bersifat rahasia. Jangan bagikan kode ini kepada siapa pun.',
    '',
    'Salam hangat,',
    'Tim LaundryKu Cirebon',
  ].join('\n');

  const html = `<!doctype html>
<html lang="id">
<body style="margin:0;padding:24px;background-color:#F4F2EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141715;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#FFFFFF;border-radius:20px;border:1px solid #E5E1D8;overflow:hidden;">
    <tr>
      <td style="padding:28px 28px 12px 28px;">
        <div style="font-size:18px;font-weight:700;color:#156156;letter-spacing:-0.02em;">LaundryKu</div>
        <p style="margin:14px 0 8px 0;font-size:15px;line-height:1.5;color:#141715;">Halo <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#4B524D;">${actionLine}</p>
        <div style="background:#F4F2EE;border-radius:14px;padding:18px;text-align:center;margin:0 0 20px 0;">
          <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.12em;color:#6B726D;margin-bottom:6px;">Kode Verifikasi</div>
          <div style="font-size:32px;font-weight:700;letter-spacing:0.28em;color:#156156;">${code}</div>
        </div>
        <p style="margin:0;font-size:12px;line-height:1.5;color:#6B726D;">Kode berlaku selama 10 menit. Abaikan email ini jika Anda tidak merasa melakukan permintaan ini.</p>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#FAF9F6;border-top:1px solid #EFECE6;font-size:12px;color:#828984;">
        LaundryKu Cirebon · Jl. Kesambi No. 18, Cirebon
      </td>
    </tr>
  </table>
</body>
</html>`;

  const fromName = process.env.MAIL_FROM_NAME || 'LaundryKu';
  const fromAddr =
    process.env.MAIL_FROM_ADDRESS || process.env.MAIL_USER || process.env.SMTP_USER;

  await transporter.sendMail({
    from: `"${fromName}" <${fromAddr}>`,
    to: normalizedEmail,
    subject,
    text,
    html,
    headers: {
      'Auto-Submitted': 'auto-generated',
      'X-Auto-Response-Suppress': 'All',
    },
  });

  return { delivered: true, mode: 'smtp' };
}
