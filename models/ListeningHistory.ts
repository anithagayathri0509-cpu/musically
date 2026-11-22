import mongoose, { Schema, Document, Model } from "mongoose";
import { Track } from "@/lib/types";

export interface IListeningHistory extends Document {
  userId: string;
  trackId: string;
  track: Track;
  lastPlayedAt: Date;
  playbackPosition: number;
}

const ListeningHistorySchema = new Schema<IListeningHistory>(
  {
    userId: { type: String, required: true, index: true },
    trackId: { type: String, required: true, index: true },
    track: { type: Schema.Types.Mixed, required: true },
    lastPlayedAt: { type: Date, default: Date.now },
    playbackPosition: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Compound index for querying recent plays for a user quickly
ListeningHistorySchema.index({ userId: 1, lastPlayedAt: -1 });

export const ListeningHistory: Model<IListeningHistory> =
  mongoose.models.ListeningHistory ||
  mongoose.model<IListeningHistory>("ListeningHistory", ListeningHistorySchema);

