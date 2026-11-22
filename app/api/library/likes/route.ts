import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { toggleLikeTrack, getUserLikedTracks } from "@/services/user/userService";

export async function GET() {
  const user = await getCurrentUser();
  const userId = user?.id || "guest";
  const likes = await getUserLikedTracks(userId);
  return NextResponse.json({ likedTracks: likes });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  const userId = user?.id || "guest";

  try {
    const { track } = await req.json();
    if (!track || !track.id) {
      return NextResponse.json({ error: "Invalid track data" }, { status: 400 });
    }

    const result = await toggleLikeTrack(userId, track);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Like track error:", err);
    return NextResponse.json({ error: "Failed to toggle like" }, { status: 500 });
  }
}

