const nodemailer = require('nodemailer');

function boolEnv(v, def = false) {
  if (v === undefined || v === null || v === '') return def;
  return String(v).toLowerCase() === 'true';
}

function makeTransport() {
  const host = process.env.MAIL_HOST;
  const port = Number(process.env.MAIL_PORT || 587);
  const secure = boolEnv(process.env.MAIL_SECURE, port === 465);
  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASS;

  if (!host || !user || !pass) {
    throw new Error('Missing MAIL_* env vars (MAIL_HOST, MAIL_USER, MAIL_PASS).');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

async function sendEmail({ to, subject, text, html }) {
  const devLog = boolEnv(process.env.MAIL_DEV_LOG, false);

  // DEV MODE: don't send, just log
  if (devLog) {
    console.log('[MAIL_DEV_LOG] Would send email:', { to, subject });
    if (text) console.log('[MAIL_DEV_LOG] text:', text);
    return { dev: true };
  }

  const transporter = makeTransport();
  const from = process.env.MAIL_FROM || process.env.MAIL_USER;

  return transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });
}

module.exports = { sendEmail };
