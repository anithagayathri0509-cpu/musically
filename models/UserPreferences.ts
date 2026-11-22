import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUserPreferences extends Document {
  userId: string;
  theme: "dark" | "amoled";
  volume: number;
  shuffle: boolean;
  repeatMode: "off" | "all" | "one";
  preferredGenres: string[];
}

const UserPreferencesSchema = new Schema<IUserPreferences>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    theme: { type: String, enum: ["dark", "amoled"], default: "dark" },
    volume: { type: Number, default: 0.8 },
    shuffle: { type: Boolean, default: false },
    repeatMode: { type: String, enum: ["off", "all", "one"], default: "off" },
    preferredGenres: { type: [String], default: ["Synthwave", "Lo-Fi", "Electronic"] },
  },
  { timestamps: true }
);

export const UserPreferences: Model<IUserPreferences> =
  mongoose.models.UserPreferences ||
  mongoose.model<IUserPreferences>("UserPreferences", UserPreferencesSchema);

