"use client";

import React, { useState } from "react";
import { Play, Pause, Heart, MoreVertical, Plus, ListPlus } from "lucide-react";
import { Track } from "@/lib/types";
import { usePlayer } from "@/contexts/PlayerContext";
import { usePlaylist } from "@/contexts/PlaylistContext";

interface TrackCardProps {
  track: Track;
  allTracks?: Track[];
  onAddToPlaylist?: (track: Track) => void;
}

export function TrackCard({ track, allTracks, onAddToPlaylist }: TrackCardProps) {
  const { currentTrack, isPlaying, playTrack, togglePlay, toggleLike, isLiked, addToQueue } =
    usePlayer();
  const { openAddToPlaylist: globalAddToPlaylist } = usePlaylist();
  const [showMenu, setShowMenu] = useState(false);

  const isCurrent = currentTrack?.id === track.id;
  const isTrackPlaying = isCurrent && isPlaying;
  const liked = isLiked(track.id);

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, allTracks);
    }
  };

  return (
    <div
      onClick={handlePlayClick}
      className="group relative p-3.5 rounded-2xl bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all duration-300 ease-in-out cursor-pointer flex flex-col border border-[var(--border-subtle)] hover:border-[#facc15]/40 hover:-translate-y-1 shadow-md hover:shadow-[0_8px_25px_rgba(250,204,21,0.15)]"
    >
      {/* Artwork container */}
      <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-3 bg-black/40 shadow-md">
        <img
          src={track.artwork}
          alt={track.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Floating Glowing Gold Play Button on Hover */}
        <button
          onClick={handlePlayClick}
          className={`absolute bottom-2.5 right-2.5 w-11 h-11 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_15px_rgba(250,204,21,0.5)] transition-all duration-300 hover:scale-105 active:scale-95 z-10 ${
            isTrackPlaying
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
          }`}
          title={isTrackPlaying ? "Pause" : "Play"}
        >
          {isTrackPlaying ? (
            <Pause className="w-5 h-5 fill-black" />
          ) : (
            <Play className="w-5 h-5 fill-black translate-x-0.5" />
          )}
        </button>

        {/* Quick Like Overlay */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleLike(track);
          }}
          className={`absolute top-2 right-2 p-1.5 rounded-full bg-black/60 backdrop-blur-sm transition ${
            liked ? "text-[#facc15] opacity-100" : "text-white/70 opacity-0 group-hover:opacity-100 hover:text-white"
          }`}
          title={liked ? "Remove from Liked" : "Like track"}
        >
          <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
        </button>
      </div>

      {/* Track Info */}
      <div className="flex items-start justify-between min-w-0">
        <div className="min-w-0 flex-1 pr-1">
          <h4
            className={`font-bold text-sm truncate ${
              isCurrent ? "text-[#facc15]" : "text-[var(--text-primary)] group-hover:text-[#facc15]"
            } transition-colors`}
          >
            {track.title}
          </h4>
          <p className="text-xs text-[var(--text-subdued)] truncate mt-0.5 flex items-center gap-1.5">
            <span className="truncate hover:underline">{track.artist}</span>
            {track.provider === "youtube" ? (
              <span className="text-[9px] uppercase font-bold px-1 rounded bg-red-600/20 text-red-400 border border-red-500/30 shrink-0">
                YT
              </span>
            ) : (
              <span className="text-[9px] uppercase font-bold px-1 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                AUDIO
              </span>
            )}
          </p>
        </div>

        {/* Options Menu Toggle */}
        <div className="relative shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-1 rounded-full text-[var(--text-subdued)] hover:text-[var(--text-primary)] hover:bg-black/10 dark:hover:bg-white/10 opacity-0 group-hover:opacity-100 transition"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showMenu && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(false);
                }}
              />
              <div className="absolute right-0 mt-1 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl py-1.5 z-40 text-xs text-[var(--text-secondary)] animate-in fade-in zoom-in-95">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    addToQueue(track);
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-[var(--bg-card-hover)] hover:text-[#facc15] flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add to Queue
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onAddToPlaylist) onAddToPlaylist(track);
                    else globalAddToPlaylist(track);
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-[var(--bg-card-hover)] hover:text-[#facc15] flex items-center gap-2"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  Add to Playlist
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
