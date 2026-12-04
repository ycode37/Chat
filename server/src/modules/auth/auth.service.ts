import bcrypt from "bcryptjs";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { HttpError } from "../../common/middleware/error-handler";
import { type IUser } from "../users/user.model";
import { authUser } from "./auth.model";
import { registrationOtp } from "./otp.model";
import { sendRegistrationOtp } from "./otp.provider";
import { authSession } from "./session.model";
import {
  validateLogin,
  validateRegister,
  validateRegistrationOtp,
  validateResendOtp,
} from "./auth.validation";

const OTP_LIFETIME_MS = 10 * 60 * 1000;
const OTP_RESEND_DELAY_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
export const AUTH_SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

async function createAndSendOtp(
  registration: { name: string; email: string; phone: number; password: string },
  lastSentAt: Date | null
): Promise<void> {
  const now = new Date();
  if (lastSentAt && now.getTime() - lastSentAt.getTime() < OTP_RESEND_DELAY_MS) {
    throw new HttpError(429, "Please wait before requesting another verification code.");
  }

  const code = String(randomInt(100000, 1000000));
  const codeHash = await bcrypt.hash(code, 10);
  await registrationOtp.findOneAndUpdate(
    { email: registration.email },
    {
      ...registration,
      codeHash,
      expiresAt: new Date(now.getTime() + OTP_LIFETIME_MS),
      lastSentAt: now,
      attempts: 0,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  try {
    await sendRegistrationOtp(registration.email, code);
  } catch (error) {
    await registrationOtp.deleteOne({ email: registration.email, codeHash });
    throw error;
  }
}

export async function beginRegistration(input: unknown): Promise<void> {
  const { name, email, phone, password } = validateRegister(input);

  const existingUser = await authUser.findOne({ email });
  if (existingUser) {
    throw new HttpError(409, "User with this email already exists.");
  }

  const pendingRegistration = await registrationOtp.findOne({ email });
  const hashedPassword = await bcrypt.hash(password, 10);
  await createAndSendOtp(
    { name, email, phone, password: hashedPassword },
    pendingRegistration?.lastSentAt ?? null
  );
}

export async function resendRegistrationOtp(input: unknown): Promise<void> {
  const { email } = validateResendOtp(input);
  const pendingRegistration = await registrationOtp.findOne({ email });
  if (!pendingRegistration) {
    throw new HttpError(404, "No pending registration was found for this email.");
  }

  await createAndSendOtp(
    {
      name: pendingRegistration.name,
      email: pendingRegistration.email,
      phone: pendingRegistration.phone,
      password: pendingRegistration.password,
    },
    pendingRegistration.lastSentAt
  );
}

export async function completeRegistration(input: unknown): Promise<IUser> {
  const { email, code } = validateRegistrationOtp(input);
  const pendingRegistration = await registrationOtp.findOne({ email });
  if (!pendingRegistration || pendingRegistration.expiresAt.getTime() <= Date.now()) {
    if (pendingRegistration) {
      await registrationOtp.deleteOne({ _id: pendingRegistration._id });
    }
    throw new HttpError(400, "The verification code is invalid or expired.");
  }

  if (pendingRegistration.attempts >= MAX_OTP_ATTEMPTS) {
    throw new HttpError(429, "Too many invalid codes. Request a new verification code.");
  }

  const codeMatches = await bcrypt.compare(code, pendingRegistration.codeHash);
  if (!codeMatches) {
    const updated = await registrationOtp.findOneAndUpdate(
      {
        _id: pendingRegistration._id,
        codeHash: pendingRegistration.codeHash,
        attempts: { $lt: MAX_OTP_ATTEMPTS },
      },
      { $inc: { attempts: 1 } },
      { new: true }
    );
    if (!updated) {
      throw new HttpError(429, "Too many invalid codes. Request a new verification code.");
    }
    throw new HttpError(400, "The verification code is invalid.");
  }

  const existingUser = await authUser.findOne({ email });
  if (existingUser) {
    await registrationOtp.deleteOne({ _id: pendingRegistration._id });
    throw new HttpError(409, "User with this email already exists.");
  }

  const claimedRegistration = await registrationOtp.findOneAndDelete({
    _id: pendingRegistration._id,
    codeHash: pendingRegistration.codeHash,
    expiresAt: { $gt: new Date() },
    attempts: { $lt: MAX_OTP_ATTEMPTS },
  });
  if (!claimedRegistration) {
    throw new HttpError(400, "The verification code is invalid or expired.");
  }

  return authUser.create({
    name: claimedRegistration.name,
    phone: claimedRegistration.phone,
    email: claimedRegistration.email,
    password: claimedRegistration.password,
  });
}

export async function createAuthSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + AUTH_SESSION_LIFETIME_MS);
  const tokenHash = createHash("sha256").update(token).digest("hex");

  await authSession.create({ userId, tokenHash, expiresAt });
  return { token, expiresAt };
}

export async function getUserForSession(token: string): Promise<IUser | null> {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const session = await authSession.findOne({ tokenHash, expiresAt: { $gt: new Date() } });
  if (!session) {
    return null;
  }

  const user = await authUser.findById(session.userId);
  if (!user) {
    await authSession.deleteOne({ _id: session._id });
  }
  return user;
}

export async function loginUser(input: unknown): Promise<IUser> {
  const { email, password } = validateLogin(input);

  const existingUser = await authUser.findOne({ email });
  const isMatch = existingUser
    ? await bcrypt.compare(password, existingUser.password)
    : false;

  if (!existingUser || !isMatch) {
    throw new HttpError(401, "Invalid email or password.");
  }

  return existingUser;
}