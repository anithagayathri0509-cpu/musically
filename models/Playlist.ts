import mongoose, { Schema, Document, Model } from "mongoose";
import { Track } from "@/lib/types";

export interface IPlaylist extends Document {
  userId: string;
  name: string;
  description?: string;
  artwork?: string;
  tracks: Track[];
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TrackSubSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    artist: { type: String, required: true },
    artistId: { type: String },
    album: { type: String, default: "Single" },
    albumId: { type: String },
    duration: { type: Number, default: 210 },
    audioUrl: { type: String, required: true },
    artwork: { type: String, required: true },
    genre: { type: String },
    year: { type: Number },
    provider: { type: String, default: "licensed" },
    youtubeId: { type: String },
  },
  { _id: false, strict: false }
);

const PlaylistSchema = new Schema<IPlaylist>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    artwork: { type: String, default: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80" },
    tracks: [TrackSubSchema],
    isPublic: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Playlist: Model<IPlaylist> = mongoose.models.Playlist || mongoose.model<IPlaylist>("Playlist", PlaylistSchema);

