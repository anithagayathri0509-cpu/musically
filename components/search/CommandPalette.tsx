"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Music, Disc, User, X, Loader2, Play, Plus } from "lucide-react";
import { Track } from "@/lib/types";
import { usePlayer } from "@/contexts/PlayerContext";
import { useToast } from "@/contexts/ToastContext";

export function CommandPalette() {
  const router = useRouter();
  const { playTrack, addToQueue } = usePlayer();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Ctrl+K or Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setTracks([]);
    }
  }, [isOpen]);

  // Debounced search query
  useEffect(() => {
    if (!query.trim()) {
      setTracks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();
        setTracks(data.tracks?.slice(0, 8) || []);
      } catch (err) {
        console.error("Palette search error", err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
      <div
        className="fixed inset-0"
        onClick={() => setIsOpen(false)}
      />

      <div className="relative w-full max-w-2xl bg-[var(--bg-card)] rounded-2xl shadow-2xl border border-[var(--border-subtle)] overflow-hidden z-10 animate-in zoom-in-95 duration-150 backdrop-blur-xl">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-card-hover)]">
          <Search className="w-5 h-5 text-[var(--text-subdued)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Quick search any song, artist, YouTube track... (Esc to close)"
            className="flex-1 bg-transparent text-[var(--text-primary)] placeholder-[var(--text-subdued)] text-sm focus:outline-none"
          />
          {loading && <Loader2 className="w-4 h-4 animate-spin text-[#facc15]" />}
          <kbd className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono text-[var(--text-subdued)] bg-black/10 dark:bg-white/10">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-[var(--border-subtle)]">
          {query.trim() === "" ? (
            <div className="p-8 text-center text-xs text-[var(--text-subdued)]">
              Type a song title, artist name, or genre to instantly stream or queue tracks.
            </div>
          ) : tracks.length > 0 ? (
            tracks.map((track, idx) => (
              <div
                key={`${track.id}-${idx}`}
                onClick={() => {
                  playTrack(track);
                  setIsOpen(false);
                }}
                className="group flex items-center justify-between p-2.5 rounded-xl hover:bg-[var(--bg-card-hover)] cursor-pointer transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={track.artwork}
                    alt={track.title}
                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[#facc15] transition flex items-center gap-1.5">
                      <span className="truncate">{track.title}</span>
                      {track.provider === "youtube" && (
                        <span className="text-[9px] uppercase font-bold tracking-wider px-1 rounded bg-red-600/20 text-red-400 border border-red-500/30">
                          YT
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[var(--text-subdued)] truncate">{track.artist}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      addToQueue(track);
                      toast(`Added "${track.title}" to queue`);
                    }}
                    className="p-1.5 rounded-full hover:bg-white/10 text-[var(--text-subdued)] hover:text-[#facc15] transition"
                    title="Add to queue"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playTrack(track);
                      setIsOpen(false);
                    }}
                    className="w-8 h-8 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow opacity-0 group-hover:opacity-100 transition hover:scale-105"
                  >
                    <Play className="w-3.5 h-3.5 fill-black translate-x-0.5" />
                  </button>
                </div>
              </div>
            ))
          ) : !loading ? (
            <div className="p-8 text-center text-xs text-[var(--text-subdued)]">
              No matching tracks found for &quot;{query}&quot;
            </div>
          ) : null}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2 bg-[var(--bg-card)] border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-subdued)] flex items-center justify-between">
          <span>Press Enter to play • Esc to exit</span>
          <button
            onClick={() => {
              setIsOpen(false);
              router.push(`/search?q=${encodeURIComponent(query)}`);
            }}
            className="text-[#facc15] hover:underline"
          >
            See all results in Search &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}

