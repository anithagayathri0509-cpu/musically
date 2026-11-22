import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getListeningHistory, logTrackPlay } from "@/services/user/userService";

export async function GET() {
  const user = await getCurrentUser();
  const userId = user?.id || "guest";
  const history = await getListeningHistory(userId, 30);
  return NextResponse.json({ history });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  const userId = user?.id || "guest";

  try {
    const { track, playbackPosition } = await req.json();
    if (!track || !track.id) {
      return NextResponse.json({ error: "Invalid track data" }, { status: 400 });
    }

    await logTrackPlay(userId, track, playbackPosition || 0);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Log history error:", err);
    return NextResponse.json({ error: "Failed to log play" }, { status: 500 });
  }
}

