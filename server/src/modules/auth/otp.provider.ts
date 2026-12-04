import nodemailer from "nodemailer";
import { env } from "../../config/env";
import { HttpError } from "../../common/middleware/error-handler";

function getTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    throw new HttpError(503, "Email OTP delivery is not configured on the server.");
  }

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}

export async function sendRegistrationOtp(email: string, code: string): Promise<void> {
  const transporter = getTransporter();
  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: email,
    subject: "Your Relay verification code",
    text: `Your Relay verification code is ${code}. It expires in 10 minutes.`,
    html: `<p>Your Relay verification code is <strong>${code}</strong>.</p><p>It expires in 10 minutes.</p>`,
  });
}