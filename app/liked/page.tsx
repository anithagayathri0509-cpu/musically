"use client";

import React, { useState, useEffect } from "react";
import { Heart, Play, Shuffle, Clock, Music } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { TrackRow } from "@/components/music/TrackRow";
import { Track } from "@/lib/types";
import { formatDuration } from "@/lib/audio";
import Link from "next/link";

export default function LikedSongsPage() {
  const { user } = useAuth();
  const { playPlaylist, likedTrackIds } = usePlayer();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setTracks([]);
      setLoading(false);
      return;
    }

    async function loadLikes() {
      try {
        const res = await fetch("/api/library/likes");
        const data = await res.json();
        setTracks(data.likedTracks || []);
      } catch (err) {
        console.error("Failed to load liked tracks", err);
      } finally {
        setLoading(false);
      }
    }
    loadLikes();
  }, [user]);

  // Keep tracks in sync with player's likedTrackIds
  const visibleTracks = tracks.filter((t) => likedTrackIds.has(t.id));
  const totalSeconds = visibleTracks.reduce((acc, t) => acc + (t.duration || 0), 0);
  const totalMinutes = Math.floor(totalSeconds / 60);

  const handlePlayAll = () => {
    if (visibleTracks.length > 0) {
      playPlaylist(visibleTracks, 0);
    }
  };

  const handleShufflePlay = () => {
    if (visibleTracks.length > 0) {
      const shuffled = [...visibleTracks].sort(() => Math.random() - 0.5);
      playPlaylist(shuffled, 0);
    }
  };

  return (
    <div className="min-h-full">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 sm:gap-6 p-5 sm:p-6 md:p-8 bg-gradient-to-b from-amber-600/30 via-purple-900/20 to-[var(--bg-main)] border-b border-[var(--border-subtle)] text-center sm:text-left">
        <div className="w-36 h-36 sm:w-48 sm:h-48 md:w-56 md:h-56 rounded-2xl neon-gradient-gold flex items-center justify-center text-black shadow-[0_0_30px_rgba(250,204,21,0.35)] shrink-0">
          <Heart className="w-20 h-20 sm:w-24 sm:h-24 fill-black drop-shadow-md" />
        </div>

        <div className="flex-1 space-y-1.5 sm:space-y-2">
          <span className="text-xs uppercase font-extrabold tracking-wider text-[#facc15]">
            Playlist
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-black text-[var(--text-primary)] tracking-tight">
            Liked Songs
          </h1>
          <div className="flex items-center justify-center sm:justify-start gap-2 text-xs md:text-sm text-[var(--text-secondary)] font-medium pt-1">
            <span className="text-[var(--text-primary)] font-bold">{user?.name || "Music Explorer"}</span>
            <span>•</span>
            <span>{visibleTracks.length} songs</span>
            {visibleTracks.length > 0 && (
              <>
                <span>•</span>
                <span className="text-[var(--text-subdued)]">about {totalMinutes} min</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 sm:px-6 md:px-8 py-4 sm:py-5 flex items-center gap-4">
        {visibleTracks.length > 0 && (
          <>
            <button
              onClick={handlePlayAll}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.5)] hover:scale-105 active:scale-95 transition"
              title="Play all"
            >
              <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-black translate-x-0.5" />
            </button>

            <button
              onClick={handleShufflePlay}
              className="p-3 rounded-full hover:bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[#facc15] transition"
              title="Shuffle play"
            >
              <Shuffle className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </>
        )}
      </div>

      {/* Table Header */}
      {visibleTracks.length > 0 && (
        <div className="px-3 sm:px-6 md:px-8 pb-2">
          <div className="grid grid-cols-12 px-3 sm:px-4 py-2 text-xs uppercase font-semibold text-[var(--text-subdued)] border-b border-[var(--border-subtle)]">
            <div className="col-span-1">#</div>
            <div className="col-span-8 sm:col-span-5 md:col-span-5">Title</div>
            <div className="hidden sm:block col-span-3">Album</div>
            <div className="col-span-3 sm:col-span-3 md:col-span-3 flex justify-end pr-6">
              <Clock className="w-4 h-4" />
            </div>
          </div>
        </div>
      )}

      {/* Track Rows */}
      <div className="px-3 sm:px-6 md:px-8 space-y-1 pb-16">
        {loading ? (
          <div className="text-center py-12 text-[var(--text-subdued)]">
            Loading your liked tracks...
          </div>
        ) : visibleTracks.length > 0 ? (
          visibleTracks.map((track, idx) => (
            <TrackRow
              key={`${track.id}-${idx}`}
              track={track}
              index={idx}
              allTracks={visibleTracks}
            />
          ))
        ) : (
          <div className="text-center py-14 px-4 text-[var(--text-subdued)] space-y-3">
            <div className="w-16 h-16 rounded-full bg-[#facc15]/10 border border-[#facc15]/20 flex items-center justify-center mx-auto text-[#facc15]">
              <Heart className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Songs you like will appear here</h3>
            <p className="text-xs text-[var(--text-subdued)] max-w-sm mx-auto">
              Save songs by tapping the heart icon on any track card or player.
            </p>
            {!user && (
              <div className="pt-2">
                <Link
                  href="/login"
                  className="px-5 py-2 rounded-full neon-gradient-gold text-black font-semibold text-xs inline-block shadow-md hover:scale-105 transition"
                >
                  Log In to Save Songs
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
