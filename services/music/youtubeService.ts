import { Track } from "@/lib/types";

// Parse mm:ss or hh:mm:ss to seconds
function parseDurationString(str?: string): number {
  if (!str) return 210;
  // Handle ISO 8601 PT3M45S from Data API
  if (str.startsWith("PT")) {
    let seconds = 0;
    const hours = str.match(/(\d+)H/);
    const minutes = str.match(/(\d+)M/);
    const secs = str.match(/(\d+)S/);
    if (hours) seconds += parseInt(hours[1], 10) * 3600;
    if (minutes) seconds += parseInt(minutes[1], 10) * 60;
    if (secs) seconds += parseInt(secs[1], 10);
    return seconds || 210;
  }

  // Handle standard "04:33" or "1:15:20"
  const parts = str.split(":").map((p) => parseInt(p, 10));
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 210;
}

// Clean YouTube video titles (remove "(Official Music Video)", "[HD]", etc.)
function cleanTitle(raw: string): { title: string; artistHint?: string } {
  let cleaned = raw
    .replace(/\s*[\(\[]\s*(official\s*(music\s*)?video|audio|lyrics|hd|4k|hq|visualizer|remastered)\s*[\)\]]/gi, "")
    .trim();

  // If title has "Artist - Track"
  if (cleaned.includes(" - ")) {
    const [artist, title] = cleaned.split(" - ");
    if (artist && title) {
      return { artistHint: artist.trim(), title: title.trim() };
    }
  }
  return { title: cleaned };
}

export async function searchYouTubeMusic(query: string, maxResults = 15): Promise<Track[]> {
  const apiKey = process.env.MUSIC_PROVIDER_API_KEY || process.env.YOUTUBE_API_KEY;

  // 1. Try official YouTube Data API v3 if API key is provided
  if (apiKey) {
    try {
      const apiUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=${maxResults}&q=${encodeURIComponent(
        query
      )}&key=${apiKey}`;
      const res = await fetch(apiUrl);
      if (res.ok) {
        const data = await res.json();
        if (data.items && Array.isArray(data.items)) {
          return data.items
            .filter((item: any) => item.id?.videoId)
            .map((item: any) => {
              const videoId = item.id.videoId;
              const rawTitle = item.snippet.title || query;
              const { title, artistHint } = cleanTitle(rawTitle);
              const artist = artistHint || item.snippet.channelTitle || "YouTube Artist";
              const artwork =
                item.snippet.thumbnails?.high?.url ||
                item.snippet.thumbnails?.medium?.url ||
                `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

              return {
                id: `yt-${videoId}`,
                youtubeId: videoId,
                title,
                artist,
                album: "YouTube Music",
                duration: 210, // approximate duration until loaded
                audioUrl: `https://www.youtube.com/watch?v=${videoId}`,
                artwork,
                genre: "Music",
                provider: "youtube",
                license: "Standard YouTube License",
              } as Track;
            });
        }
      }
    } catch (err) {
      console.warn("YouTube Data API call failed, falling back to public search:", err);
    }
  }

  // 2. Direct public YouTube search parser fallback (works out of the box without API keys)
  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
      query + " audio"
    )}`;
    const res = await fetch(searchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return [];
    }

    const html = await res.text();
    const match = html.match(/var ytInitialData = ({[\s\S]*?});<\/script>/);
    if (!match) {
      return [];
    }

    const data = JSON.parse(match[1]);
    const sections =
      data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];

    const tracks: Track[] = [];

    for (const sec of sections) {
      const renderers = sec.itemSectionRenderer?.contents || [];
      for (const item of renderers) {
        const vr = item.videoRenderer;
        if (vr && vr.videoId) {
          const videoId = vr.videoId;
          const rawTitle = vr.title?.runs?.map((r: any) => r.text).join("") || "";
          const channelName = vr.ownerText?.runs?.map((r: any) => r.text).join("") || "";
          const durationStr = vr.lengthText?.simpleText || "";
          const seconds = parseDurationString(durationStr);

          // Get highest quality thumbnail
          const thumbArray = vr.thumbnail?.thumbnails || [];
          const thumb =
            thumbArray.length > 0
              ? thumbArray[thumbArray.length - 1].url
              : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

          const { title, artistHint } = cleanTitle(rawTitle);
          const artist = artistHint || channelName || "YouTube Artist";

          tracks.push({
            id: `yt-${videoId}`,
            youtubeId: videoId,
            title,
            artist,
            album: channelName ? `${channelName} Official` : "YouTube Music",
            duration: seconds,
            audioUrl: `https://www.youtube.com/watch?v=${videoId}`,
            artwork: thumb,
            genre: "Music",
            provider: "youtube",
            license: "Standard YouTube License",
          });

          if (tracks.length >= maxResults) break;
        }
      }
      if (tracks.length >= maxResults) break;
    }

    return tracks;
  } catch (err) {
    console.error("Error searching YouTube:", err);
    return [];
  }
}
