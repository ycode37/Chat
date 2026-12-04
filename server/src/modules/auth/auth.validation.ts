import { z } from "zod";
import { HttpError } from "../../common/middleware/error-handler";

const emailSchema = z
  .string({ error: "Email is required." })
  .trim()
  .toLowerCase()
  .email("A valid email is required.");

const registerSchema = z.object({
  name: z
    .string({ error: "Name is required." })
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(50, "Name must be at most 50 characters."),
  email: emailSchema,
  phone: z
    .union([z.string(), z.number()], { error: "Phone is required." })
    .transform((v) => String(v).replace(/\D/g, ""))
    .refine((v) => /^\d{10}$/.test(v), "A valid 10-digit phone number is required.")
    .transform(Number), // your model stores phone as a number
  password: z
    .string({ error: "Password is required." })
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be at most 72 characters."), // bcrypt ignores anything past 72 bytes
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ error: "Password is required." }).min(1, "Password is required."),
});

const registrationOtpSchema = z.object({
  email: emailSchema,
  code: z.string({ error: "Verification code is required." }).regex(/^\d{6}$/, "Enter a valid 6-digit code."),
});

const resendOtpSchema = z.object({
  email: emailSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegistrationOtpInput = z.infer<typeof registrationOtpSchema>;

export function validateRegister(input: unknown): RegisterInput {
  const result = registerSchema.safeParse(input);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0].message);
  }
  return result.data;
}

export function validateLogin(input: unknown): LoginInput {
  const result = loginSchema.safeParse(input);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0].message);
  }
  return result.data;
}

export function validateRegistrationOtp(input: unknown): RegistrationOtpInput {
  const result = registrationOtpSchema.safeParse(input);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0].message);
  }
  return result.data;
}

export function validateResendOtp(input: unknown): Pick<RegistrationOtpInput, "email"> {
  const result = resendOtpSchema.safeParse(input);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0].message);
  }
  return result.data;
}