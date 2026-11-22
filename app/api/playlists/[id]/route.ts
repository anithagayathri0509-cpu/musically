import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPlaylistById, updatePlaylist, deletePlaylist } from "@/services/playlist/playlistService";
import { sanitizeText } from "@/lib/validations";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const playlist = await getPlaylistById(id);
  if (!playlist) {
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
  }
  return NextResponse.json({ playlist });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  const userId = user?.id || "guest";

  const { id } = await params;
  try {
    const body = await req.json();
    const updates: any = {};
    if (body.name !== undefined) updates.name = sanitizeText(body.name);
    if (body.description !== undefined) updates.description = sanitizeText(body.description);
    if (body.tracks !== undefined && Array.isArray(body.tracks)) updates.tracks = body.tracks;
    if (body.isPublic !== undefined) updates.isPublic = Boolean(body.isPublic);

    const updated = await updatePlaylist(id, userId, updates);
    if (!updated) {
      return NextResponse.json({ error: "Playlist not found or permission denied" }, { status: 404 });
    }
    return NextResponse.json({ playlist: updated });
  } catch (err) {
    console.error("Update playlist error:", err);
    return NextResponse.json({ error: "Failed to update playlist" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  const userId = user?.id || "guest";

  const { id } = await params;
  const success = await deletePlaylist(id, userId);
  if (!success) {
    return NextResponse.json({ error: "Playlist not found or unauthorized" }, { status: 404 });
  }
  return NextResponse.json({ success: true, message: "Playlist deleted successfully" });
}

