import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
    name: string;
phone: number;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

const authUserSchema: Schema<IUser> = new Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    phone: {
      type: Number,
      required: [true, "Phone is required"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
    },
  },
  {
    timestamps: true,
  }
);

export const authUser: Model<IUser> =
  mongoose.models.AuthUser ||
  mongoose.model<IUser>("AuthUser", authUserSchema, "auth_users");