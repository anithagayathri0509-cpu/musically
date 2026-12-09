import { Track } from "@/lib/types";

const AUDIUS_DISCOVERY_BASE = "https://api.audius.co";
const APP_NAME = "musically";

/**
 * Search Audius open catalog for full-length direct MP3 audio streams.
 * These streams play via native HTML5 <audio>, supporting uninterrupted mobile background playback.
 */
export async function searchAudiusMusic(query: string, limit = 10): Promise<Track[]> {
  if (!query.trim()) return [];

  try {
    const url = `${AUDIUS_DISCOVERY_BASE}/v1/tracks/search?query=${encodeURIComponent(
      query.trim()
    )}&app_name=${APP_NAME}&limit=${limit}`;

    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 1800 },
    });

    if (!res.ok) {
      return [];
    }

    const json = await res.json();
    const items = Array.isArray(json?.data) ? json.data : [];

    return items
      .filter((item: any) => item?.id && item?.is_streamable !== false)
      .map((item: any) => {
        const trackId = String(item.id);
        const artwork =
          item.artwork?.["480x480"] ||
          item.artwork?.["150x150"] ||
          item.artwork?.["1000x1000"] ||
          "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80";

        return {
          id: `aud-${trackId}`,
          title: item.title || query,
          artist: item.user?.name || item.user?.handle || "Audius Artist",
          album: item.genre ? `${item.genre} • Open Audio` : "Audius Hi-Fi",
          duration: typeof item.duration === "number" && item.duration > 0 ? item.duration : 180,
          audioUrl: `${AUDIUS_DISCOVERY_BASE}/v1/tracks/${encodeURIComponent(
            trackId
          )}/stream?app_name=${APP_NAME}`,
          artwork,
          genre: item.genre || "Electronic",
          year: item.release_date ? new Date(item.release_date).getFullYear() : 2024,
          plays: typeof item.play_count === "number" ? item.play_count : 0,
          provider: "audius",
          license: item.license || "Open Audio Stream",
        } as Track;
      });
  } catch (err) {
    console.warn("Audius search error:", err);
    return [];
  }
}
