import mongoose, { type Document, type Model, Schema, type Types } from "mongoose";

export interface IAuthSession extends Document {
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
}

const authSessionSchema = new Schema<IAuthSession>({
  userId: { type: Schema.Types.ObjectId, ref: "AuthUser", required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const authSession: Model<IAuthSession> =
  mongoose.models.AuthSession ||
  mongoose.model<IAuthSession>("AuthSession", authSessionSchema, "auth_sessions");