import mongoose, { type Document, type Model, Schema } from "mongoose";

export interface IRegistrationOtp extends Document {
  name: string;
  phone: number;
  email: string;
  password: string;
  codeHash: string;
  expiresAt: Date;
  lastSentAt: Date;
  attempts: number;
}

const registrationOtpSchema = new Schema<IRegistrationOtp>({
  name: { type: String, required: true },
  phone: { type: Number, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  codeHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  lastSentAt: { type: Date, required: true },
  attempts: { type: Number, required: true, default: 0 },
});

export const registrationOtp: Model<IRegistrationOtp> =
  mongoose.models.RegistrationOtp ||
  mongoose.model<IRegistrationOtp>("RegistrationOtp", registrationOtpSchema, "registration_otps");