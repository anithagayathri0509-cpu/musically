"use client";

import React, { useState, useEffect } from "react";
import { Clock, Play, History as HistoryIcon, Music } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { TrackRow } from "@/components/music/TrackRow";
import { ListeningHistoryEntry, Track } from "@/lib/types";

export default function HistoryPage() {
  const { user } = useAuth();
  const { playPlaylist } = usePlayer();
  const [history, setHistory] = useState<ListeningHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHistory() {
      try {
        const res = await fetch("/api/history");
        const data = await res.json();
        setHistory(data.history || []);
      } catch (err) {
        console.error("Failed to load history", err);
      } finally {
        setLoading(false);
      }
    }
    loadHistory();
  }, [user]);

  const tracks = history.map((h) => h.track);

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#a855f7]/20 text-[#a855f7] flex items-center justify-center border border-[#a855f7]/30 shadow-[0_0_10px_rgba(168,85,247,0.3)]">
          <HistoryIcon className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
            Recently Played
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">Your audio journey and listening timeline</p>
        </div>
      </div>

      {tracks.length > 0 && (
        <div className="flex items-center gap-4 py-2">
          <button
            onClick={() => playPlaylist(tracks, 0)}
            className="px-6 py-2.5 rounded-full neon-gradient-gold text-black font-bold text-xs sm:text-sm transition hover:scale-105 active:scale-95 flex items-center gap-2 shadow-[0_0_15px_rgba(250,204,21,0.4)]"
          >
            <Play className="w-4 h-4 fill-black" />
            Resume History
          </button>
        </div>
      )}

      {/* Table list */}
      <div className="space-y-1 pb-16">
        {tracks.length > 0 ? (
          tracks.map((track, idx) => (
            <TrackRow
              key={`${track.id}-${idx}`}
              track={track}
              index={idx}
              allTracks={tracks}
            />
          ))
        ) : (
          <div className="text-center py-20 text-[var(--text-subdued)]">
            <Music className="w-12 h-12 mx-auto mb-3 opacity-30 text-[#facc15]" />
            <p className="text-base font-semibold text-[var(--text-primary)]">No listening history yet</p>
            <p className="text-xs text-[var(--text-subdued)] mt-1">Play any track to record your history.</p>
          </div>
        )}
      </div>
    </div>
  );
}
