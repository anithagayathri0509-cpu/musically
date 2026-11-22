import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserLikedTracks } from "@/services/user/userService";
import { getUserPlaylists } from "@/services/playlist/playlistService";
import { INITIAL_ALBUMS } from "@/services/music/catalog";

export async function GET() {
  const user = await getCurrentUser();
  const userId = user?.id || "guest";

  const [likedTracks, playlists] = await Promise.all([
    getUserLikedTracks(userId),
    getUserPlaylists(userId),
  ]);

  return NextResponse.json({
    likedTracks,
    playlists,
    savedAlbums: INITIAL_ALBUMS.slice(0, 3),
  });
}

