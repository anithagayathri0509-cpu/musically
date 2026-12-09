"use client";

import React, { useState, useEffect } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Volume1,
  Maximize2,
  ListMusic,
  Heart,
  Laptop2,
  Loader2,
  AlertCircle,
  ListPlus,
  X,
} from "lucide-react";
import { usePlayer } from "@/contexts/PlayerContext";
import { usePlaylist } from "@/contexts/PlaylistContext";
import { formatDuration } from "@/lib/audio";
import { QueueDrawer } from "./QueueDrawer";

export function GlobalAudioPlayer() {
  const {
    currentTrack,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    error,
    togglePlay,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    isLiked,
    setIsExpanded,
  } = usePlayer();
  const { openAddToPlaylist } = usePlaylist();

  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isDismissedError, setIsDismissedError] = useState(false);

  useEffect(() => {
    if (error) {
      setIsDismissedError(false);
    }
  }, [error]);

  if (!currentTrack) {
    return null;
  }

  const liked = isLiked(currentTrack.id);
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <>
      {/* ----------------- MOBILE MINI PLAYER (Floating above MobileNav) ----------------- */}
      <div className="flex md:hidden fixed bottom-14 left-2 right-2 z-40 bg-[var(--bg-card)]/95 backdrop-blur-xl border border-[var(--border-neon)] rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.6)] overflow-hidden select-none transition-all duration-200">
        {/* Top mini progress line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-black/20">
          <div
            className="h-full bg-gradient-to-r from-amber-300 via-[#facc15] to-[#00f0ff] shadow-[0_0_8px_rgba(250,204,21,0.8)]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex items-center justify-between w-full p-2 gap-2.5">
          {/* Artwork & Title (Tapping expands full player) */}
          <div
            onClick={() => setIsExpanded(true)}
            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
          >
            <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-black/40 shrink-0 border border-white/10 shadow">
              <img
                src={currentTrack.artwork}
                alt={currentTrack.title}
                className="w-full h-full object-cover"
              />
              {isPlaying && (
                <div className="absolute bottom-1 right-1 w-2 h-2 rounded-full bg-[#facc15] shadow-[0_0_6px_#facc15] animate-ping" />
              )}
            </div>

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {currentTrack.title}
                </span>
                <span
                  className={`text-[8px] uppercase font-bold px-1 py-0.2 rounded shrink-0 ${
                    currentTrack.provider === "youtube"
                      ? "bg-red-600/20 text-red-400 border border-red-500/30"
                      : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                  }`}
                >
                  {currentTrack.provider === "youtube" ? "YT" : "BG"}
                </span>
              </div>
              <span className="text-[11px] text-[var(--text-secondary)] truncate">
                {currentTrack.artist}
              </span>
            </div>
          </div>

          {/* Controls: Like, Play/Pause, Next */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => toggleLike(currentTrack)}
              className={`p-2 rounded-full transition active:scale-90 ${
                liked
                  ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.7)]"
                  : "text-[var(--text-subdued)] hover:text-[var(--text-primary)]"
              }`}
              title={liked ? "Remove from Liked" : "Like song"}
            >
              <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
            </button>

            <button
              onClick={togglePlay}
              disabled={isLoading}
              className="w-9 h-9 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_12px_rgba(250,204,21,0.5)] active:scale-95 transition"
              title={isPlaying ? "Pause" : "Play"}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-black" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-black" />
              ) : (
                <Play className="w-4 h-4 fill-black translate-x-0.5" />
              )}
            </button>

            <button
              onClick={playNext}
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition active:scale-90"
              title="Next track"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>
      </div>

      {/* ----------------- DESKTOP FULL CONSOLE PLAYER (md and up) ----------------- */}
      <div className="hidden md:flex h-24 bg-[var(--player-bg)] border-t border-[var(--border-subtle)] px-4 items-center justify-between select-none z-30 relative shadow-2xl transition-colors">
        {/* Error notification bar if audio stream failed */}
        {error && !isDismissedError && (
          <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-red-600/90 text-white text-xs px-4 py-1.5 rounded-full flex items-center gap-2 shadow-lg animate-bounce">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{error}</span>
            <button
              onClick={() => setIsDismissedError(true)}
              className="hover:bg-white/20 rounded-full p-0.5 transition"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* LEFT SECTION: Track details, Like & Add to Playlist */}
        <div className="flex items-center gap-3 w-1/4 min-w-[200px] max-w-[320px]">
          <div
            onClick={() => setIsExpanded(true)}
            className="relative w-14 h-14 rounded-xl overflow-hidden bg-black/40 cursor-pointer group shadow-md shrink-0 border border-[var(--border-subtle)] hover:border-[#facc15]/50 transition"
          >
            <img
              src={currentTrack.artwork}
              alt={currentTrack.title}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
              <Maximize2 className="w-4 h-4 text-[#facc15] drop-shadow-[0_0_6px_#facc15]" />
            </div>
          </div>

          <div className="flex flex-col min-w-0">
            <span
              onClick={() => setIsExpanded(true)}
              className="text-sm font-semibold text-[var(--text-primary)] truncate cursor-pointer hover:text-[#facc15] transition"
            >
              {currentTrack.title}
            </span>
            <span className="text-xs text-[var(--text-secondary)] truncate hover:text-[var(--text-primary)] cursor-pointer">
              {currentTrack.artist}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => toggleLike(currentTrack)}
              className={`p-2 rounded-full transition hover:scale-110 active:scale-95 ${
                liked
                  ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.7)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
              title={liked ? "Remove from Liked Songs" : "Save to Liked Songs"}
            >
              <Heart className={`w-5 h-5 ${liked ? "fill-current" : ""}`} />
            </button>

            <button
              onClick={() => openAddToPlaylist(currentTrack)}
              className="p-2 rounded-full text-[var(--text-secondary)] hover:text-[#facc15] hover:scale-110 active:scale-95 transition"
              title="Add current track to playlist"
            >
              <ListPlus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* CENTER SECTION: Transport Controls & Scrubber */}
        <div className="flex flex-col items-center max-w-[680px] w-2/4 px-4">
          <div className="flex items-center gap-5 mb-1.5">
            {/* Shuffle button */}
            <button
              onClick={toggleShuffle}
              className={`p-1.5 rounded-full transition hover:scale-110 active:scale-95 ${
                shuffle
                  ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
              title={shuffle ? "Disable shuffle" : "Enable shuffle"}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            {/* Previous track */}
            <button
              onClick={playPrevious}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition p-1 hover:scale-110 active:scale-95"
              title="Previous"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>

            {/* Play/Pause button */}
            <button
              onClick={togglePlay}
              disabled={isLoading}
              className="w-10 h-10 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_15px_rgba(250,204,21,0.5)] hover:scale-105 active:scale-95 transition"
              title={isPlaying ? "Pause" : "Play"}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-black" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5 fill-black" />
              ) : (
                <Play className="w-5 h-5 fill-black translate-x-0.5" />
              )}
            </button>

            {/* Next track */}
            <button
              onClick={playNext}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition p-1 hover:scale-110 active:scale-95"
              title="Next"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>

            {/* Repeat button */}
            <button
              onClick={cycleRepeat}
              className={`p-1.5 rounded-full transition hover:scale-110 active:scale-95 ${
                repeatMode !== "off"
                  ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
              title={`Repeat: ${repeatMode}`}
            >
              {repeatMode === "one" ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Scrubber slider and time display */}
          <div className="w-full flex items-center gap-2.5 text-xs text-[var(--text-secondary)] font-mono scrubber-container">
            <span className="w-10 text-right">{formatDuration(currentTime)}</span>
            <div className="relative flex-1 flex items-center group">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={currentTime}
                onChange={(e) => seek(parseFloat(e.target.value))}
                className="w-full h-1 rounded-lg appearance-none cursor-pointer group-hover:h-1.5 transition-all"
                style={{
                  background: `linear-gradient(to right, #facc15 0%, #facc15 ${progressPercent}%, rgba(250,204,21,0.2) ${progressPercent}%, rgba(255,255,255,0.15) 100%)`,
                }}
              />
            </div>
            <span className="w-10">{formatDuration(duration)}</span>
          </div>
        </div>

        {/* RIGHT SECTION: Queue, Output device, Volume & Expand */}
        <div className="flex items-center justify-end gap-3 w-1/4 min-w-[200px]">
          {/* Queue toggle */}
          <button
            onClick={() => setIsQueueOpen(!isQueueOpen)}
            className={`p-2 rounded-full transition hover:scale-105 ${
              isQueueOpen
                ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            title="Now playing queue"
          >
            <ListMusic className="w-5 h-5" />
          </button>

          {/* Device indicator placeholder */}
          <button
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            title="Connected Device: Web Player"
          >
            <Laptop2 className="w-5 h-5" />
          </button>

          {/* Volume control */}
          <div className="flex items-center gap-2 group w-28">
            <button
              onClick={toggleMute}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-5 h-5 text-red-400" />
              ) : volume < 0.5 ? (
                <Volume1 className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer group-hover:h-1.5 transition-all"
              style={{
                background: `linear-gradient(to right, #facc15 0%, #facc15 ${(isMuted ? 0 : volume) * 100}%, rgba(250,204,21,0.2) ${(isMuted ? 0 : volume) * 100}%, rgba(255,255,255,0.15) 100%)`,
              }}
            />
          </div>

          {/* Expand Fullscreen Player */}
          <button
            onClick={() => setIsExpanded(true)}
            className="p-2 text-[var(--text-secondary)] hover:text-[#facc15] transition hover:scale-105"
            title="Expand player"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Queue Drawer */}
      <QueueDrawer isOpen={isQueueOpen} onClose={() => setIsQueueOpen(false)} />
    </>
  );
}
