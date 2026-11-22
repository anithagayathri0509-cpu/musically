"use client";

import React from "react";
import { Music2 } from "lucide-react";
import { Track } from "@/lib/types";

interface PlaylistCoverProps {
  tracks?: Track[];
  artwork?: string;
  name?: string;
  className?: string;
  iconClassName?: string;
}

export function PlaylistCover({
  tracks = [],
  artwork,
  name,
  className = "w-full h-full",
  iconClassName = "w-10 h-10",
}: PlaylistCoverProps) {
  // Collect unique valid artwork URLs from tracks
  const validArtworks = (tracks || [])
    .map((t) => t.artwork)
    .filter((art): art is string => Boolean(art && typeof art === "string" && art.startsWith("http")));

  const uniqueArtworks = Array.from(new Set(validArtworks));

  // Case 1: 4 or more songs with artwork -> 2x2 Collage Grid
  if (uniqueArtworks.length >= 4) {
    const collage = uniqueArtworks.slice(0, 4);
    return (
      <div className={`grid grid-cols-2 grid-rows-2 w-full h-full overflow-hidden bg-black/50 ${className}`}>
        {collage.map((img, i) => (
          <div key={i} className="relative w-full h-full overflow-hidden border border-black/20">
            <img
              src={img}
              alt=""
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        ))}
      </div>
    );
  }

  // Case 2: 2 or 3 songs with artwork -> 2-split Collage
  if (uniqueArtworks.length >= 2) {
    const collage = uniqueArtworks.slice(0, 2);
    return (
      <div className={`grid grid-cols-2 w-full h-full overflow-hidden bg-black/50 ${className}`}>
        {collage.map((img, i) => (
          <div key={i} className="relative w-full h-full overflow-hidden border border-black/20">
            <img
              src={img}
              alt=""
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        ))}
      </div>
    );
  }

  // Case 3: Exactly 1 song with artwork
  if (uniqueArtworks.length === 1) {
    return (
      <div className={`w-full h-full overflow-hidden bg-black/40 ${className}`}>
        <img
          src={uniqueArtworks[0]}
          alt={name || "Playlist"}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  // Case 4: No track artwork, but custom playlist artwork is provided
  if (artwork && !artwork.includes("photo-1514525253161") && !artwork.includes("photo-1511671782779")) {
    return (
      <div className={`w-full h-full overflow-hidden bg-black/40 ${className}`}>
        <img
          src={artwork}
          alt={name || "Playlist"}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  // Case 5: Empty playlist or default placeholder -> Rich Glowing Sonora Gold Gradient & Vinyl Icon
  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-500/25 via-[#18181b] to-black border border-[#facc15]/20 shadow-inner select-none ${className}`}
    >
      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#facc15]/15 border border-[#facc15]/30 text-[#facc15] flex items-center justify-center shadow-[0_0_15px_rgba(250,204,21,0.25)]">
        <Music2 className={iconClassName} />
      </div>
    </div>
  );
}
