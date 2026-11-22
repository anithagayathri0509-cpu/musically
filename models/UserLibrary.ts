import mongoose, { Schema, Document, Model } from "mongoose";
import { Track } from "@/lib/types";

export interface IUserLibrary extends Document {
  userId: string;
  likedTracks: Track[];
  savedAlbums: string[];
  followedArtists: string[];
  createdAt: Date;
  updatedAt: Date;
}

const UserLibrarySchema = new Schema<IUserLibrary>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    likedTracks: { type: [Schema.Types.Mixed] as any, default: [] },
    savedAlbums: { type: [String], default: [] },
    followedArtists: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const UserLibrary: Model<IUserLibrary> =
  mongoose.models.UserLibrary || mongoose.model<IUserLibrary>("UserLibrary", UserLibrarySchema);
