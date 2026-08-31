const { Resend } = require("resend");

function getClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function isConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

async function sendPasswordResetEmail({ to, resetUrl }) {
  const client = getClient();
  if (!client) {
    throw new Error("RESEND_NOT_CONFIGURED");
  }

  const from = process.env.RESEND_FROM_EMAIL || "AI Life Navigator <onboarding@resend.dev>";

  await client.emails.send({
    from,
    to,
    subject: "Reset your password",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; color: #22201d;">
        <h1 style="font-size: 20px; font-weight: 600;">Reset your password</h1>
        <p style="color: #635d54; line-height: 1.6;">
          We got a request to reset the password on your AI Life Admin Navigator account.
          This link works for 1 hour.
        </p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background: #1a7a71; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">
            Reset password
          </a>
        </p>
        <p style="color: #9d978a; font-size: 13px; line-height: 1.6;">
          If you didn't request this, you can safely ignore this email — your password won't change.
        </p>
      </div>
    `,
  });
}

module.exports = { sendPasswordResetEmail, isConfigured };
