"use client";

import React from "react";
import Link from "next/link";
import { Play, Globe, Lock } from "lucide-react";
import { Playlist } from "@/lib/types";
import { usePlayer } from "@/contexts/PlayerContext";
import { PlaylistCover } from "@/components/playlist/PlaylistCover";

interface PlaylistCardProps {
  playlist: Playlist;
}

export function PlaylistCard({ playlist }: PlaylistCardProps) {
  const { playPlaylist } = usePlayer();

  const handlePlayAll = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (playlist.tracks && playlist.tracks.length > 0) {
      playPlaylist(playlist.tracks, 0);
    }
  };

  return (
    <Link
      href={`/playlist/${playlist.id}`}
      className="group p-3.5 sm:p-4 rounded-2xl bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all duration-300 flex flex-col border border-[var(--border-subtle)] hover:border-[#facc15]/40 hover:-translate-y-1 shadow-md hover:shadow-[0_8px_25px_rgba(250,204,21,0.15)] cursor-pointer"
    >
      <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-3 bg-black/40 shadow-md">
        <PlaylistCover
          tracks={playlist.tracks}
          artwork={playlist.artwork}
          name={playlist.name}
        />

        {/* Privacy badge */}
        <div className="absolute top-2 left-2 z-10">
          {playlist.isPublic ? (
            <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[#00f0ff] border border-[#00f0ff]/30 shadow">
              <Globe className="w-2.5 h-2.5" />
              Public
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[#facc15] border border-[#facc15]/30 shadow">
              <Lock className="w-2.5 h-2.5" />
              Private
            </span>
          )}
        </div>

        {playlist.tracks && playlist.tracks.length > 0 && (
          <button
            onClick={handlePlayAll}
            className="absolute bottom-2.5 right-2.5 w-11 h-11 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_15px_rgba(250,204,21,0.5)] opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 hover:scale-105 active:scale-95 z-10"
            title="Play playlist"
          >
            <Play className="w-5 h-5 fill-black translate-x-0.5" />
          </button>
        )}
      </div>

      <h4 className="font-bold text-sm text-[var(--text-primary)] truncate group-hover:text-[#facc15] transition-colors">
        {playlist.name}
      </h4>
      <p className="text-xs text-[var(--text-subdued)] line-clamp-2 mt-1">
        {playlist.description || `${playlist.tracks?.length || 0} tracks`}
      </p>
    </Link>
  );
}
