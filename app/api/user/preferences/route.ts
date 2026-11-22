import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences, updateUserPreferences } from "@/services/user/userService";

export async function GET() {
  const user = await getCurrentUser();
  const userId = user?.id || "guest";
  const prefs = await getUserPreferences(userId);
  return NextResponse.json({ preferences: prefs });
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  const userId = user?.id || "guest";
  try {
    const body = await req.json();
    const updated = await updateUserPreferences(userId, body);
    return NextResponse.json({ preferences: updated });
  } catch (err) {
    console.error("Update prefs error:", err);
    return NextResponse.json({ error: "Failed to update preferences" }, { status: 500 });
  }
}

