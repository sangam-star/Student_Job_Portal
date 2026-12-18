const nodemailer = require('nodemailer');
const env = require('./env');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

async function sendEmail({ to, subject, html, text }) {
  const mailer = getTransporter();
  if (!mailer) {
    if (env.nodeEnv !== 'test') {
      console.log(`[Email Simulation] To: ${to} | Subject: ${subject}`);
    }
    return { simulated: true };
  }

  return mailer.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });
}

module.exports = { sendEmail };
