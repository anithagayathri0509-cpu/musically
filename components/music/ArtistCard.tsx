"use client";

import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { Artist } from "@/lib/types";
import { usePlayer } from "@/contexts/PlayerContext";

interface ArtistCardProps {
  artist: Artist;
}

export function ArtistCard({ artist }: ArtistCardProps) {
  const { playPlaylist } = usePlayer();

  const handlePlayArtist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (artist.topTracks && artist.topTracks.length > 0) {
      playPlaylist(artist.topTracks, 0);
    }
  };

  return (
    <Link
      href={`/artist/${artist.id}`}
      className="group p-3.5 sm:p-4 rounded-2xl bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all duration-300 flex flex-col items-center text-center border border-[var(--border-subtle)] hover:border-[#facc15]/40 hover:-translate-y-1 shadow-md hover:shadow-[0_8px_25px_rgba(250,204,21,0.15)] cursor-pointer"
    >
      <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden mb-3 bg-black/40 shadow-lg border border-[var(--border-subtle)]">
        <img
          src={artist.avatar}
          alt={artist.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        <button
          onClick={handlePlayArtist}
          className="absolute bottom-2 right-2 w-10 h-10 sm:w-11 sm:h-11 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_15px_rgba(250,204,21,0.5)] opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 hover:scale-105 active:scale-95"
          title={`Play ${artist.name}`}
        >
          <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-black translate-x-0.5" />
        </button>
      </div>

      <h4 className="font-bold text-sm text-[var(--text-primary)] truncate max-w-full group-hover:text-[#facc15] transition-colors">
        {artist.name}
      </h4>
      <span className="text-xs text-[#facc15] font-semibold mt-0.5">Artist</span>
      <p className="text-[11px] text-[var(--text-subdued)] mt-1">
        {(artist.monthlyListeners / 1000000).toFixed(1)}M monthly listeners
      </p>
    </Link>
  );
}
