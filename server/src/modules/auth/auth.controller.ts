import { NextFunction, Request, Response } from "express";
import {
  AUTH_SESSION_LIFETIME_MS,
  beginRegistration,
  completeRegistration,
  createAuthSession,
  getUserForSession,
  loginUser,
  resendRegistrationOtp,
} from "./auth.service";

const SESSION_COOKIE_NAME = "relay_session";

function setSessionCookie(res: Response, token: string): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.append(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(
      AUTH_SESSION_LIFETIME_MS / 1000
    )}${secure}`
  );
}

function clearSessionCookie(res: Response): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.append(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  );
}

function getSessionToken(req: Request): string | null {
  const cookie = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
  return cookie ? cookie.slice(SESSION_COOKIE_NAME.length + 1) : null;
}

function publicUser(user: Awaited<ReturnType<typeof loginUser>>) {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

export const RegisterHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await beginRegistration(req.body);
    res.status(202).json({ message: "A verification code has been sent to your email." });
  } catch (error) {
    next(error);
  }
};

export const VerifyRegistrationOtpHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await completeRegistration(req.body);
    const session = await createAuthSession(user._id.toString());
    setSessionCookie(res, session.token);
    res.status(201).json({ message: "Your account has been verified and created." });
  } catch (error) {
    next(error);
  }
};

export const CurrentSessionHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = getSessionToken(req);
    const user = token ? await getUserForSession(token) : null;
    if (!user) {
      clearSessionCookie(res);
      res.status(401).json({ message: "You are not signed in." });
      return;
    }

    res.status(200).json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

export const ResendRegistrationOtpHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await resendRegistrationOtp(req.body);
    res.status(202).json({ message: "A new verification code has been sent to your email." });
  } catch (error) {
    next(error);
  }
};

export const LoginHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await loginUser(req.body);
    const session = await createAuthSession(user._id.toString());
    setSessionCookie(res, session.token);
    res.status(200).json({ message: "User logged in successfully.", user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};
