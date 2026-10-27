// scripts/test-smtp-verify.js
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

async function testSmtp() {
  console.log('=== SMTP VERIFICATION DIAGNOSTIC ===');
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER || process.env.GMAIL_USER || 'rizsameer007@gmail.com';
  const pass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || 'omtwhgywbdpfuqad';

  console.log('SMTP Config:', { host, port, user, hasPass: Boolean(pass) });

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    family: 4,
    auth: { user, pass },
    tls: { rejectUnauthorized: false }
  });

  try {
    await transporter.verify();
    console.log('✅ SMTP connection verified successfully!');
  } catch (err) {
    console.error('❌ SMTP verification failed:', err.message);
  }
}

testSmtp();
