import { UserLibrary as UserLibraryModel } from "@/models/UserLibrary";
import { ListeningHistory as ListeningHistoryModel } from "@/models/ListeningHistory";
import { UserPreferences as UserPreferencesModel } from "@/models/UserPreferences";
import { connectToDatabase } from "@/lib/mongodb";
import { Track, ListeningHistoryEntry, UserPreferences } from "@/lib/types";
import { INITIAL_TRACKS } from "../music/catalog";

// Fallback in-memory state for dev
const devLikedTracks = new Map<string, Track[]>();
const devListeningHistory = new Map<string, ListeningHistoryEntry[]>();
const devPreferences = new Map<string, UserPreferences>();

// Seed initial likes for demo user
devLikedTracks.set("usr-demo-1", [INITIAL_TRACKS[0], INITIAL_TRACKS[1], INITIAL_TRACKS[5]]);

export async function getUserLikedTracks(userId: string): Promise<Track[]> {
  if (!userId || userId === "guest") {
    return [];
  }
  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      const lib = await UserLibraryModel.findOne({ userId }).lean();
      if (lib && (lib as any).likedTracks) {
        return (lib as any).likedTracks;
      }
    } catch (err) {
      console.error("Error getting liked tracks from DB:", err);
    }
  }
  return devLikedTracks.get(userId) || [];
}

export async function toggleLikeTrack(userId: string, track: Track): Promise<{ isLiked: boolean; likedTracks: Track[] }> {
  const { isConnected } = await connectToDatabase();
  let currentLikes = await getUserLikedTracks(userId);
  const exists = currentLikes.some((t) => t.id === track.id);

  let updatedLikes: Track[];
  if (exists) {
    updatedLikes = currentLikes.filter((t) => t.id !== track.id);
  } else {
    updatedLikes = [{ ...track, addedAt: new Date().toISOString() }, ...currentLikes];
  }

  if (isConnected) {
    try {
      await UserLibraryModel.findOneAndUpdate(
        { userId },
        { $set: { likedTracks: updatedLikes } },
        { upsert: true }
      );
    } catch (err) {
      console.error("Error updating likes in DB:", err);
    }
  }

  devLikedTracks.set(userId, updatedLikes);
  return { isLiked: !exists, likedTracks: updatedLikes };
}

export async function logTrackPlay(userId: string, track: Track, playbackPosition: number = 0): Promise<void> {
  const { isConnected } = await connectToDatabase();
  const entry: ListeningHistoryEntry = {
    userId,
    track,
    lastPlayedAt: new Date().toISOString(),
    playbackPosition,
  };

  if (isConnected) {
    try {
      await ListeningHistoryModel.create({
        userId,
        trackId: track.id,
        track,
        lastPlayedAt: new Date(),
        playbackPosition,
      });
    } catch (err) {
      console.error("Error logging history to DB:", err);
    }
  }

  const current = devListeningHistory.get(userId) || [];
  // Keep last 50, avoiding immediate duplicates
  const filtered = current.filter((h) => h.track.id !== track.id);
  devListeningHistory.set(userId, [entry, ...filtered].slice(0, 50));
}

export async function getListeningHistory(userId: string, limit: number = 20): Promise<ListeningHistoryEntry[]> {
  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      const docs = await ListeningHistoryModel.find({ userId })
        .sort({ lastPlayedAt: -1 })
        .limit(limit)
        .lean();
      if (docs && docs.length > 0) {
        return docs.map((d: any) => ({
          id: d._id.toString(),
          userId: d.userId,
          track: d.track,
          lastPlayedAt: d.lastPlayedAt.toISOString(),
          playbackPosition: d.playbackPosition,
        }));
      }
    } catch (err) {
      console.error("Error getting history from DB:", err);
    }
  }

  return (devListeningHistory.get(userId) || []).slice(0, limit);
}

export async function getUserPreferences(userId: string): Promise<UserPreferences> {
  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      const prefs = await UserPreferencesModel.findOne({ userId }).lean();
      if (prefs) {
        return {
          userId: (prefs as any).userId,
          theme: (prefs as any).theme || "dark",
          volume: (prefs as any).volume ?? 0.8,
          shuffle: (prefs as any).shuffle ?? false,
          repeatMode: (prefs as any).repeatMode || "off",
          preferredGenres: (prefs as any).preferredGenres || [],
        };
      }
    } catch (err) {
      console.error("Error getting preferences from DB:", err);
    }
  }

  return (
    devPreferences.get(userId) || {
      userId,
      theme: "dark",
      volume: 0.8,
      shuffle: false,
      repeatMode: "off",
      preferredGenres: ["Synthwave", "Lo-Fi", "Electronic"],
    }
  );
}

export async function updateUserPreferences(userId: string, updates: Partial<UserPreferences>): Promise<UserPreferences> {
  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      const prefs = await UserPreferencesModel.findOneAndUpdate(
        { userId },
        { $set: updates },
        { new: true, upsert: true }
      ).lean();
      if (prefs) {
        return {
          userId: (prefs as any).userId,
          theme: (prefs as any).theme,
          volume: (prefs as any).volume,
          shuffle: (prefs as any).shuffle,
          repeatMode: (prefs as any).repeatMode,
          preferredGenres: (prefs as any).preferredGenres,
        };
      }
    } catch (err) {
      console.error("Error updating preferences in DB:", err);
    }
  }

  const current = await getUserPreferences(userId);
  const updated = { ...current, ...updates };
  devPreferences.set(userId, updated);
  return updated;
}

