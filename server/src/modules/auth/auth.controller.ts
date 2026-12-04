import { NextFunction, Request, Response } from "express";
import {
  beginRegistration,
  completeRegistration,
  loginUser,
  resendRegistrationOtp,
} from "./auth.service";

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
    await completeRegistration(req.body);
    res.status(201).json({ message: "Your account has been verified and created." });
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
    res.status(200).json({ message: "User logged in successfully.", user });
  } catch (error) {
    next(error);
  }
};
