"use client";

import React, { useState } from "react";
import { Play, Heart, MoreHorizontal, Clock, ListPlus, ChevronUp, ChevronDown } from "lucide-react";
import { Track } from "@/lib/types";
import { usePlayer } from "@/contexts/PlayerContext";
import { usePlaylist } from "@/contexts/PlaylistContext";
import { formatDuration } from "@/lib/audio";

interface TrackRowProps {
  track: Track;
  index: number;
  allTracks?: Track[];
  onAddToPlaylist?: (track: Track) => void;
  onRemoveFromPlaylist?: (trackId: string) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  showAlbum?: boolean;
}

export function TrackRow({
  track,
  index,
  allTracks,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onMoveUp,
  onMoveDown,
  showAlbum = true,
}: TrackRowProps) {
  const { currentTrack, isPlaying, playTrack, togglePlay, toggleLike, isLiked, addToQueue } =
    usePlayer();
  const { openAddToPlaylist: globalAddToPlaylist } = usePlaylist();
  const [showMenu, setShowMenu] = useState(false);

  const isCurrent = currentTrack?.id === track.id;
  const isTrackPlaying = isCurrent && isPlaying;
  const liked = isLiked(track.id);

  const handleRowClick = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, allTracks);
    }
  };

  return (
    <div
      onClick={handleRowClick}
      className={`group grid grid-cols-12 items-center px-3 sm:px-4 py-2.5 rounded-xl text-sm transition cursor-pointer select-none ${
        isCurrent
          ? "bg-[#facc15]/10 text-[#facc15] border border-[#facc15]/20 shadow-[0_0_12px_rgba(250,204,21,0.1)]"
          : "hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)]"
      }`}
    >
      {/* Col 1: Index / Play Icon */}
      <div className="col-span-1 flex items-center justify-center sm:justify-start w-7 sm:w-8 shrink-0">
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleRowClick();
          }}
          className="w-7 h-7 flex items-center justify-center text-inherit hover:text-[var(--text-primary)] transition"
        >
          {isTrackPlaying ? (
            <span className="flex items-end gap-0.5 h-3.5">
              <span className="w-0.5 h-full bg-[#facc15] shadow-[0_0_6px_#facc15] animate-pulse"></span>
              <span className="w-0.5 h-2 bg-[#facc15] shadow-[0_0_6px_#facc15] animate-pulse"></span>
              <span className="w-0.5 h-3.5 bg-[#facc15] shadow-[0_0_6px_#facc15] animate-pulse"></span>
            </span>
          ) : (
            <>
              <span className="group-hover:hidden text-xs text-[var(--text-subdued)] font-mono">
                {index + 1}
              </span>
              <Play className="w-4 h-4 fill-current text-[#facc15] hidden group-hover:block drop-shadow-[0_0_6px_#facc15]" />
            </>
          )}
        </button>
      </div>

      {/* Col 2: Title, Artist, Thumbnail */}
      <div
        className={`flex items-center gap-2.5 sm:gap-3 min-w-0 ${
          showAlbum ? "col-span-8 sm:col-span-5 md:col-span-5" : "col-span-8 sm:col-span-7"
        }`}
      >
        <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white/10 shadow-sm bg-black/40">
          <img
            src={track.artwork}
            alt={track.title}
            className="w-full h-full object-cover group-hover:scale-105 transition"
          />
        </div>
        <div className="min-w-0 pr-1.5 flex-1">
          <p
            className={`font-medium truncate text-xs sm:text-sm flex items-center gap-1.5 ${
              isCurrent
                ? "text-[#facc15] font-semibold drop-shadow-[0_0_6px_rgba(250,204,21,0.5)]"
                : "text-[var(--text-primary)] group-hover:text-[#facc15] transition"
            }`}
          >
            <span className="truncate">{track.title}</span>
            {track.provider === "youtube" ? (
              <span
                className="text-[9px] uppercase font-bold tracking-wider px-1 py-0.2 rounded bg-red-600/20 text-red-400 border border-red-500/30 shrink-0"
                title="YouTube stream (foreground playback on mobile)"
              >
                YT
              </span>
            ) : (
              <span
                className="text-[9px] uppercase font-bold tracking-wider px-1 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0"
                title="Direct MP3 audio stream (supports mobile background play)"
              >
                AUDIO
              </span>
            )}
          </p>
          <p className="text-[11px] sm:text-xs text-[var(--text-subdued)] truncate group-hover:text-[var(--text-secondary)]">
            {track.artist}
          </p>
        </div>
      </div>

      {/* Col 3: Album (hidden on small/mobile screens) */}
      {showAlbum && (
        <div className="hidden sm:block col-span-3 text-xs text-[var(--text-subdued)] truncate hover:text-[var(--text-primary)] transition">
          {track.album}
        </div>
      )}

      {/* Col 4: Like, Add to playlist, Duration & Options */}
      <div className="col-span-3 sm:col-span-3 md:col-span-3 flex items-center justify-end gap-1.5 sm:gap-2.5 pr-1">
        {/* Direct Add to Playlist button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (onAddToPlaylist) onAddToPlaylist(track);
            else globalAddToPlaylist(track);
          }}
          className="opacity-0 group-hover:opacity-100 p-1.5 text-[var(--text-secondary)] hover:text-[#facc15] hover:scale-110 transition rounded-full hover:bg-[var(--bg-card)] hidden sm:block"
          title="Add to playlist"
        >
          <ListPlus className="w-4 h-4" />
        </button>

        {/* Like Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleLike(track);
          }}
          className={`p-1.5 rounded-full transition hover:scale-110 active:scale-90 ${
            liked
              ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]"
              : "text-[var(--text-subdued)] hover:text-[var(--text-primary)]"
          }`}
          title={liked ? "Remove from Liked Songs" : "Save to Liked Songs"}
        >
          <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
        </button>

        {/* Duration */}
        <span className="text-xs font-mono text-[var(--text-subdued)] w-10 text-right hidden sm:inline">
          {formatDuration(track.duration)}
        </span>

        {/* Reordering & Dropdown menu */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-1 rounded-full text-[var(--text-subdued)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] transition"
            title="More options"
          >
            <MoreHorizontal className="w-4 h-4" />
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
              <div className="absolute right-0 mt-2 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl py-1.5 z-40 text-xs text-[var(--text-secondary)] animate-in fade-in zoom-in-95 backdrop-blur-xl">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    addToQueue(track);
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-[var(--bg-card-hover)] hover:text-[#facc15] flex items-center gap-2 transition"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Add to Queue
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onAddToPlaylist) onAddToPlaylist(track);
                    else globalAddToPlaylist(track);
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-[var(--bg-card-hover)] hover:text-[#facc15] flex items-center gap-2 transition"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  Add to Playlist
                </button>
                {onMoveUp && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveUp();
                      setShowMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[var(--bg-card-hover)] flex items-center gap-2 transition"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                    Move Up
                  </button>
                )}
                {onMoveDown && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveDown();
                      setShowMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[var(--bg-card-hover)] flex items-center gap-2 transition"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    Move Down
                  </button>
                )}
                {onRemoveFromPlaylist && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFromPlaylist(track.id);
                      setShowMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition"
                  >
                    Remove from Playlist
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
