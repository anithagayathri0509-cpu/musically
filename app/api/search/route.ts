import { NextResponse } from "next/server";
import { INITIAL_TRACKS, INITIAL_ALBUMS, INITIAL_ARTISTS, GENRE_CATEGORIES } from "@/services/music/catalog";
import { searchYouTubeMusic } from "@/services/music/youtubeService";
import { getUserPlaylists, searchPlaylists } from "@/services/playlist/playlistService";
import { getCurrentUser } from "@/lib/auth";
import { Track } from "@/lib/types";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") || "").trim();
  const genre = (searchParams.get("genre") || "").trim().toLowerCase();

  if (!query && !genre) {
    return NextResponse.json({
      tracks: [],
      artists: [],
      albums: [],
      playlists: [],
      genres: GENRE_CATEGORIES,
    });
  }

  const queryLower = query.toLowerCase();

  // Search local tracks
  let localTracks = INITIAL_TRACKS;
  if (genre) {
    localTracks = localTracks.filter(
      (t) => t.genre?.toLowerCase() === genre || t.genre?.toLowerCase().includes(genre)
    );
  }

  if (queryLower) {
    localTracks = localTracks.filter(
      (t) =>
        t.title.toLowerCase().includes(queryLower) ||
        t.artist.toLowerCase().includes(queryLower) ||
        t.album.toLowerCase().includes(queryLower) ||
        t.genre?.toLowerCase().includes(queryLower)
    );
  }

  // Search live YouTube tracks if query is provided
  let youtubeTracks: Track[] = [];
  if (query) {
    try {
      youtubeTracks = await searchYouTubeMusic(query, 16);
    } catch (err) {
      console.warn("YouTube search failed, continuing with catalog tracks:", err);
    }
  }

  // Prioritize YouTube search results if requested by user query, then local tracks
  const combinedTracks: Track[] = [...youtubeTracks, ...localTracks];

  // Search matching artists
  const filteredArtists = queryLower
    ? INITIAL_ARTISTS.filter(
        (a) =>
          a.name.toLowerCase().includes(queryLower) ||
          a.genres.some((g) => g.toLowerCase().includes(queryLower))
      )
    : [];

  // Search matching albums
  const filteredAlbums = queryLower
    ? INITIAL_ALBUMS.filter(
        (alb) =>
          alb.title.toLowerCase().includes(queryLower) ||
          alb.artist.toLowerCase().includes(queryLower) ||
          alb.genre.toLowerCase().includes(queryLower)
      )
    : [];

  const user = await getCurrentUser();
  const filteredPlaylists = queryLower
    ? await searchPlaylists(queryLower, user?.id)
    : [];

  return NextResponse.json({
    tracks: combinedTracks,
    artists: filteredArtists,
    albums: filteredAlbums,
    playlists: filteredPlaylists,
    genres: GENRE_CATEGORIES,
  });
}
