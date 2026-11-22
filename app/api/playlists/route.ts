import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserPlaylists, getFeaturedPlaylists, createPlaylist } from "@/services/playlist/playlistService";
import { sanitizeText } from "@/lib/validations";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const featuredOnly = searchParams.get("featured") === "true";

  if (featuredOnly) {
    const playlists = await getFeaturedPlaylists();
    return NextResponse.json({ playlists });
  }

  const user = await getCurrentUser();
  if (!user) {
    // Guests have no personal user playlists
    return NextResponse.json({ playlists: [] });
  }

  const playlists = await getUserPlaylists(user.id);
  return NextResponse.json({ playlists });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to create a playlist" }, { status: 401 });
  }

  try {
    const { name, description, isPublic } = await req.json();
    const cleanName = sanitizeText(name || "");
    if (!cleanName) {
      return NextResponse.json({ error: "Playlist name is required" }, { status: 400 });
    }

    const playlist = await createPlaylist(
      user.id,
      cleanName,
      sanitizeText(description || ""),
      Boolean(isPublic)
    );
    return NextResponse.json({ playlist }, { status: 201 });
  } catch (err) {
    console.error("Create playlist error:", err);
    return NextResponse.json({ error: "Failed to create playlist" }, { status: 500 });
  }
}

