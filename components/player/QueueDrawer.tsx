"use client";

import React from "react";
import { X, Play, Trash2, ListMusic, Music } from "lucide-react";
import { usePlayer } from "@/contexts/PlayerContext";
import { formatDuration } from "@/lib/audio";

interface QueueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QueueDrawer({ isOpen, onClose }: QueueDrawerProps) {
  const { queue, currentIndex, currentTrack, playTrack, removeFromQueue, clearQueue, isPlaying } =
    usePlayer();

  if (!isOpen) return null;

  const nextTracks = queue.slice(currentIndex + 1);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside className="fixed right-0 top-0 bottom-24 w-80 sm:w-96 bg-[var(--bg-card)] border-l border-[var(--border-subtle)] z-50 flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold">
            <ListMusic className="w-5 h-5 text-[#facc15]" />
            <span>Play Queue</span>
          </div>
          <div className="flex items-center gap-2">
            {nextTracks.length > 0 && (
              <button
                onClick={clearQueue}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-1 rounded bg-[var(--bg-card-hover)] transition"
              >
                Clear
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Now Playing */}
          {currentTrack && (
            <div>
              <h3 className="text-xs uppercase font-semibold text-[var(--text-subdued)] tracking-wider mb-2">
                Now Playing
              </h3>
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--bg-card-hover)] border border-[var(--border-subtle)]">
                <img
                  src={currentTrack.artwork}
                  alt={currentTrack.title}
                  className="w-12 h-12 rounded object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-[#facc15] truncate flex items-center gap-2">
                    {currentTrack.title}
                    {isPlaying && (
                      <span className="flex items-end gap-0.5 h-3">
                        <span className="w-0.5 h-full bg-[#facc15] shadow-[0_0_4px_#facc15] animate-pulse"></span>
                        <span className="w-0.5 h-2 bg-[#facc15] shadow-[0_0_4px_#facc15] animate-pulse"></span>
                        <span className="w-0.5 h-3 bg-[#facc15] shadow-[0_0_4px_#facc15] animate-pulse"></span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">{currentTrack.artist}</div>
                </div>
                <span className="text-xs text-[var(--text-subdued)] font-mono">
                  {formatDuration(currentTrack.duration)}
                </span>
              </div>
            </div>
          )}

          {/* Next Up */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs uppercase font-semibold text-[#a0a0a0] tracking-wider">
                Next In Queue ({nextTracks.length})
              </h3>
            </div>

            {nextTracks.length === 0 ? (
              <div className="text-center py-8 text-sm text-[#727272]">
                <Music className="w-8 h-8 mx-auto mb-2 opacity-40" />
                No tracks in queue. Add songs from albums or search!
              </div>
            ) : (
              <div className="space-y-1.5">
                {nextTracks.map((track, relativeIdx) => {
                  const absoluteIdx = currentIndex + 1 + relativeIdx;
                  return (
                    <div
                      key={`${track.id}-${absoluteIdx}`}
                      className="group flex items-center gap-3 p-2 rounded-lg hover:bg-[#282828] transition"
                    >
                      <button
                        onClick={() => playTrack(track)}
                        className="w-10 h-10 rounded overflow-hidden relative group/img shrink-0"
                      >
                        <img
                          src={track.artwork}
                          alt={track.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition">
                          <Play className="w-4 h-4 fill-white text-white translate-x-0.5" />
                        </div>
                      </button>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate group-hover:text-[#1db954] transition">
                          {track.title}
                        </p>
                        <p className="text-xs text-[#b3b3b3] truncate">{track.artist}</p>
                      </div>

                      <span className="text-xs text-[#727272] font-mono">
                        {formatDuration(track.duration)}
                      </span>

                      <button
                        onClick={() => removeFromQueue(absoluteIdx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-[#b3b3b3] hover:text-red-400 transition"
                        title="Remove from queue"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

