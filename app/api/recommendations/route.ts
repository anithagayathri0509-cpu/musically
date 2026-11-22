import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPersonalizedRecommendations } from "@/services/music/recommendationService";

export async function GET() {
  const user = await getCurrentUser();
  const recs = await getPersonalizedRecommendations(user?.id);
  return NextResponse.json(recs);
}

