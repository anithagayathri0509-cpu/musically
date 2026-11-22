import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { clonePlaylist } from "@/services/playlist/playlistService";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to clone this playlist" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const cloned = await clonePlaylist(id, user.id);
    if (!cloned) {
      return NextResponse.json({ error: "Playlist not found or cannot be cloned" }, { status: 404 });
    }
    return NextResponse.json({ playlist: cloned }, { status: 201 });
  } catch (err) {
    console.error("Clone playlist error:", err);
    return NextResponse.json({ error: "Failed to clone playlist" }, { status: 500 });
  }
}
