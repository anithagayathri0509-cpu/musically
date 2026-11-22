import { Track, ListeningHistoryEntry } from "@/lib/types";
import { INITIAL_TRACKS } from "./catalog";
import { getUserLikedTracks, getListeningHistory, getUserPreferences } from "../user/userService";

export interface RecommendationResult {
  madeForYou: Track[];
  recentlyPlayed: Track[];
  trending: Track[];
  newReleases: Track[];
  genreMixes: { genre: string; tracks: Track[] }[];
}

export async function getPersonalizedRecommendations(userId?: string): Promise<RecommendationResult> {
  const allTracks = [...INITIAL_TRACKS];

  // If no user is logged in, return diverse discovery catalog
  if (!userId) {
    return {
      madeForYou: allTracks.slice(0, 5),
      recentlyPlayed: allTracks.slice(3, 8),
      trending: [...allTracks].sort((a, b) => (b.plays || 0) - (a.plays || 0)),
      newReleases: allTracks.filter((t) => t.year === 2024),
      genreMixes: [
        { genre: "Synthwave", tracks: allTracks.filter((t) => t.genre === "Synthwave") },
        { genre: "Lo-Fi", tracks: allTracks.filter((t) => t.genre === "Lo-Fi") },
        { genre: "Electronic", tracks: allTracks.filter((t) => t.genre === "Electronic") },
      ],
    };
  }

  // Load user data
  const [likes, history, prefs] = await Promise.all([
    getUserLikedTracks(userId),
    getListeningHistory(userId, 20),
    getUserPreferences(userId),
  ]);

  // Extract preferred genres & artists
  const genreAffinity = new Map<string, number>();
  const artistAffinity = new Map<string, number>();

  // Add preference weight
  prefs.preferredGenres.forEach((g) => {
    genreAffinity.set(g, (genreAffinity.get(g) || 0) + 3);
  });

  // Add liked track weight
  likes.forEach((t) => {
    if (t.genre) genreAffinity.set(t.genre, (genreAffinity.get(t.genre) || 0) + 2);
    artistAffinity.set(t.artist, (artistAffinity.get(t.artist) || 0) + 3);
  });

  // Add listening history weight (recent plays have higher relevance)
  history.forEach((h: ListeningHistoryEntry, idx: number) => {
    const weight = Math.max(1, 5 - idx * 0.2);
    if (h.track.genre) {
      genreAffinity.set(h.track.genre, (genreAffinity.get(h.track.genre) || 0) + weight);
    }
    artistAffinity.set(h.track.artist, (artistAffinity.get(h.track.artist) || 0) + weight);
  });

  // Score candidate tracks for "Made For You"
  const scoredTracks = allTracks.map((t) => {
    let score = 0;
    if (t.genre && genreAffinity.has(t.genre)) {
      score += (genreAffinity.get(t.genre) || 0) * 2;
    }
    if (artistAffinity.has(t.artist)) {
      score += (artistAffinity.get(t.artist) || 0) * 3;
    }
    // slight novelty boost for unlistened tracks
    const inHistory = history.some((h) => h.track.id === t.id);
    if (!inHistory) score += 1.5;

    return { track: t, score };
  });

  // Sort by recommendation score descending
  scoredTracks.sort((a, b) => b.score - a.score);
  const madeForYou = scoredTracks.slice(0, 6).map((item) => item.track);

  // Recently played from actual listening history, or fallback to top tracks (deduplicated by track id)
  const uniqueHistoryTracks: Track[] = [];
  const seenTrackIds = new Set<string>();
  for (const h of history) {
    if (h.track && h.track.id && !seenTrackIds.has(h.track.id)) {
      seenTrackIds.add(h.track.id);
      uniqueHistoryTracks.push(h.track);
    }
  }

  const recentlyPlayed =
    uniqueHistoryTracks.length > 0 ? uniqueHistoryTracks : allTracks.slice(0, 5);

  const trending = [...allTracks].sort((a, b) => (b.plays || 0) - (a.plays || 0));
  const newReleases = allTracks.filter((t) => t.year === 2024);

  const genres = ["Synthwave", "Lo-Fi", "Electronic", "Ambient"];
  const genreMixes = genres.map((g) => ({
    genre: g,
    tracks: allTracks.filter((t) => t.genre === g),
  }));

  return {
    madeForYou,
    recentlyPlayed,
    trending,
    newReleases,
    genreMixes,
  };
}

