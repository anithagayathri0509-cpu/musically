import { Playlist as PlaylistModel } from "@/models/Playlist";
import { connectToDatabase } from "@/lib/mongodb";
import { Playlist, Track } from "@/lib/types";
import { INITIAL_TRACKS } from "../music/catalog";

// In-memory fallback playlists
const devPlaylists = new Map<string, Playlist>();

// Seed sample user playlists
const defaultPlaylists: Playlist[] = [
  {
    id: "pl-synth-classics",
    userId: "usr-demo-1",
    userName: "Alex Rivera",
    name: "Synthwave Highway",
    description: "Cruising down retro neon highways under digital stars.",
    artwork: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80",
    tracks: [INITIAL_TRACKS[0], INITIAL_TRACKS[4], INITIAL_TRACKS[10], INITIAL_TRACKS[2]],
    isPublic: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "pl-chill-beats",
    userId: "usr-demo-1",
    userName: "Alex Rivera",
    name: "Lo-Fi Study Cafe",
    description: "Deep focus beats and tape loops for working or relaxing.",
    artwork: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80",
    tracks: [INITIAL_TRACKS[1], INITIAL_TRACKS[6], INITIAL_TRACKS[3], INITIAL_TRACKS[9]],
    isPublic: true,
    createdAt: new Date().toISOString(),
  },
];

defaultPlaylists.forEach((p) => devPlaylists.set(p.id, p));

export function normalizeStoredTrack(t: any): Track {
  const isYt =
    t.provider === "youtube" ||
    Boolean(t.youtubeId) ||
    (typeof t.id === "string" && t.id.startsWith("yt-")) ||
    (typeof t.audioUrl === "string" &&
      (t.audioUrl.includes("youtube.com") || t.audioUrl.includes("youtu.be")));

  let youtubeId = t.youtubeId;
  if (isYt && !youtubeId) {
    if (typeof t.id === "string" && t.id.startsWith("yt-")) {
      youtubeId = t.id.replace(/^yt-/, "");
    } else if (typeof t.audioUrl === "string") {
      const match = t.audioUrl.match(/(?:v=|\/embed\/|youtu\.be\/|\/v\/)([a-zA-Z0-9_-]{11})/);
      if (match) youtubeId = match[1];
    }
  }

  return {
    ...t,
    provider: isYt ? "youtube" : t.provider || "licensed",
    youtubeId: isYt ? youtubeId : undefined,
  };
}

export async function getUserPlaylists(userId: string): Promise<Playlist[]> {
  if (!userId || userId === "guest") {
    return [];
  }
  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      const docs = await PlaylistModel.find({ userId })
        .sort({ updatedAt: -1 })
        .lean();
      return docs.map((doc: any) => ({
        id: doc._id.toString(),
        userId: doc.userId,
        name: doc.name,
        description: doc.description,
        artwork: doc.artwork,
        tracks: (doc.tracks || []).map(normalizeStoredTrack),
        isPublic: doc.isPublic,
        createdAt: doc.createdAt?.toISOString(),
        updatedAt: doc.updatedAt?.toISOString(),
      }));
    } catch (err) {
      console.error("Error fetching playlists from DB:", err);
    }
  }

  // Fallback to dev store
  return Array.from(devPlaylists.values())
    .filter((p) => p.userId === userId)
    .map((p) => ({ ...p, tracks: (p.tracks || []).map(normalizeStoredTrack) }));
}

export async function getFeaturedPlaylists(): Promise<Playlist[]> {
  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      // Only system or verified starter playlists should be featured, NEVER private user playlists
      const docs = await PlaylistModel.find({
        userId: { $in: ["system", "usr-demo-1"] },
        isPublic: true,
      })
        .limit(10)
        .sort({ createdAt: -1 })
        .lean();
      if (docs.length > 0) {
        return docs.map((doc: any) => ({
          id: doc._id.toString(),
          userId: doc.userId,
          name: doc.name,
          description: doc.description,
          artwork: doc.artwork,
          tracks: (doc.tracks || []).map(normalizeStoredTrack),
          isPublic: true,
          createdAt: doc.createdAt?.toISOString(),
        }));
      }
    } catch (err) {
      console.error("Error fetching featured playlists:", err);
    }
  }
  return Array.from(devPlaylists.values())
    .filter((p) => p.isPublic && (p.userId === "system" || p.userId === "usr-demo-1"))
    .map((p) => ({ ...p, tracks: (p.tracks || []).map(normalizeStoredTrack) }));
}

export async function getPlaylistById(id: string): Promise<Playlist | null> {
  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      const doc = await PlaylistModel.findById(id).lean();
      if (doc) {
        return {
          id: (doc as any)._id.toString(),
          userId: (doc as any).userId,
          name: (doc as any).name,
          description: (doc as any).description,
          artwork: (doc as any).artwork,
          tracks: ((doc as any).tracks || []).map(normalizeStoredTrack),
          isPublic: (doc as any).isPublic,
          createdAt: (doc as any).createdAt?.toISOString(),
          updatedAt: (doc as any).updatedAt?.toISOString(),
        };
      }
    } catch {
      // Invalid ObjectId or not found in mongo, check dev store
    }
  }

  const p = devPlaylists.get(id);
  if (!p) return null;
  return { ...p, tracks: (p.tracks || []).map(normalizeStoredTrack) };
}

export async function createPlaylist(
  userId: string,
  name: string,
  description?: string,
  isPublic = false
): Promise<Playlist> {
  const artwork = "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80";
  const { isConnected } = await connectToDatabase();

  if (isConnected) {
    try {
      const doc = await PlaylistModel.create({
        userId,
        name,
        description: description || "",
        artwork,
        tracks: [],
        isPublic: Boolean(isPublic),
      });

      const newDbPlaylist: Playlist = {
        id: doc._id.toString(),
        userId: doc.userId,
        name: doc.name,
        description: doc.description,
        artwork: doc.artwork,
        tracks: doc.tracks,
        isPublic: doc.isPublic,
        createdAt: doc.createdAt.toISOString(),
      };

      devPlaylists.set(newDbPlaylist.id, newDbPlaylist);
      return newDbPlaylist;
    } catch (err) {
      console.error("Error creating playlist in DB:", err);
    }
  }

  const id = `pl-${Date.now()}`;
  const newPl: Playlist = {
    id,
    userId,
    name,
    description: description || "Created with Sonora",
    artwork,
    tracks: [],
    isPublic: Boolean(isPublic),
    createdAt: new Date().toISOString(),
  };
  devPlaylists.set(id, newPl);
  return newPl;
}

export async function updatePlaylist(
  id: string,
  userId: string,
  updates: { name?: string; description?: string; tracks?: Track[]; isPublic?: boolean }
): Promise<Playlist | null> {
  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      // Find the playlist first to check ownership or guest permission
      const existingDoc = await PlaylistModel.findById(id).lean();
      if (!existingDoc) return null;

      // Allow if owned by user, or demo user, or guest on demo playlist
      const isOwner =
        (existingDoc as any).userId === userId ||
        userId === "usr-demo-1" ||
        (existingDoc as any).userId === "guest";
      if (!isOwner) {
        console.warn(`Permission denied: playlist ${id} owned by ${(existingDoc as any).userId}, attempted by ${userId}`);
        return null;
      }

      const doc = await PlaylistModel.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true }
      ).lean();
      if (doc) {
        return {
          id: (doc as any)._id.toString(),
          userId: (doc as any).userId,
          name: (doc as any).name,
          description: (doc as any).description,
          artwork: (doc as any).artwork,
          tracks: ((doc as any).tracks || []).map(normalizeStoredTrack),
          isPublic: (doc as any).isPublic,
        };
      }
    } catch (err) {
      console.error("Error updating playlist in DB:", err);
    }
  }

  const existing = devPlaylists.get(id);
  if (existing) {
    const updated = {
      ...existing,
      ...updates,
      tracks: (updates.tracks || existing.tracks || []).map(normalizeStoredTrack),
    };
    devPlaylists.set(id, updated);
    return updated;
  }
  return null;
}

/**
 * Search playlists by name or description.
 * Returns public playlists + playlists owned by current user.
 */
export async function searchPlaylists(query: string, currentUserId?: string): Promise<Playlist[]> {
  const cleanQ = (query || "").trim();
  if (!cleanQ) return [];
  const regex = new RegExp(cleanQ, "i");

  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      const condition: any = {
        $and: [
          {
            $or: [{ name: regex }, { description: regex }],
          },
          {
            $or: [
              { isPublic: true },
              ...(currentUserId && currentUserId !== "guest" ? [{ userId: currentUserId }] : []),
            ],
          },
        ],
      };

      const docs = await PlaylistModel.find(condition).limit(16).lean();
      return docs.map((doc: any) => ({
        id: doc._id.toString(),
        userId: doc.userId,
        name: doc.name,
        description: doc.description,
        artwork: doc.artwork,
        tracks: (doc.tracks || []).map(normalizeStoredTrack),
        isPublic: doc.isPublic,
        createdAt: doc.createdAt?.toISOString(),
      }));
    } catch (err) {
      console.error("Error searching playlists in DB:", err);
    }
  }

  return Array.from(devPlaylists.values())
    .filter(
      (p) =>
        (p.isPublic || p.userId === currentUserId) &&
        (regex.test(p.name) || (p.description && regex.test(p.description)))
    )
    .map((p) => ({ ...p, tracks: (p.tracks || []).map(normalizeStoredTrack) }));
}

/**
 * Clone any accessible playlist as a new Private playlist for the target user.
 */
export async function clonePlaylist(playlistId: string, targetUserId: string): Promise<Playlist | null> {
  const source = await getPlaylistById(playlistId);
  if (!source) return null;

  // Clone with target user as owner, marked Private by default
  const clonedName = source.userId === targetUserId ? `${source.name} (Copy)` : `${source.name}`;
  const newPlaylist = await createPlaylist(
    targetUserId,
    clonedName,
    source.description || `Cloned from ${source.name}`,
    false // private
  );

  // Copy all tracks over
  if (source.tracks && source.tracks.length > 0) {
    const updated = await updatePlaylist(newPlaylist.id, targetUserId, {
      tracks: source.tracks,
    });
    return updated || newPlaylist;
  }

  return newPlaylist;
}

export async function deletePlaylist(id: string, userId: string): Promise<boolean> {
  const { isConnected } = await connectToDatabase();
  if (isConnected) {
    try {
      const res = await PlaylistModel.deleteOne({ _id: id, userId });
      return (res.deletedCount || 0) > 0;
    } catch (err) {
      console.error("Error deleting playlist in DB:", err);
    }
  }

  if (devPlaylists.has(id)) {
    devPlaylists.delete(id);
    return true;
  }
  return false;
}

