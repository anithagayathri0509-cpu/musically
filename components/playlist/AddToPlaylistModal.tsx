"use client";

import React, { useState } from "react";
import { X, Check, Plus, Music2, Search, Loader2 } from "lucide-react";
import { Track } from "@/lib/types";
import { usePlaylist } from "@/contexts/PlaylistContext";
import { PlaylistCover } from "./PlaylistCover";

interface AddToPlaylistModalProps {
  track: Track | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenCreateNew?: () => void;
}

export function AddToPlaylistModal({
  track,
  isOpen,
  onClose,
  onOpenCreateNew,
}: AddToPlaylistModalProps) {
  const { playlists, addTrackToPlaylist, removeTrackFromPlaylist } = usePlaylist();
  const [filterQuery, setFilterQuery] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);

  if (!isOpen || !track) return null;

  const filteredPlaylists = playlists.filter((p) =>
    p.name.toLowerCase().includes(filterQuery.toLowerCase())
  );

  const handleToggle = async (playlistId: string, hasTrack: boolean) => {
    setPendingId(playlistId);
    if (hasTrack) {
      await removeTrackFromPlaylist(playlistId, track.id);
    } else {
      await addTrackToPlaylist(playlistId, track);
    }
    setPendingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-[var(--bg-card)] rounded-2xl p-6 shadow-2xl border border-[var(--border-subtle)] relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-bold text-[var(--text-primary)] mb-1">Add to Playlist</h3>
        <p className="text-xs text-[var(--text-secondary)] mb-4 truncate">
          Select which playlists should include &quot;{track.title}&quot; by {track.artist}
        </p>

        {/* Filter input */}
        <div className="relative mb-3">
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Search your playlists..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-subdued)] text-xs focus:outline-none focus:border-[#facc15]"
          />
          <Search className="w-3.5 h-3.5 text-[var(--text-subdued)] absolute left-3 top-2.5" />
        </div>

        {/* Playlists List */}
        <div className="max-h-64 overflow-y-auto space-y-1.5 my-2 pr-1">
          {filteredPlaylists.length === 0 ? (
            <div className="text-center py-8 text-xs text-[var(--text-subdued)] space-y-2">
              <Music2 className="w-8 h-8 mx-auto opacity-30 text-[#facc15]" />
              <p>No playlists found.</p>
              {onOpenCreateNew && (
                <button
                  onClick={onOpenCreateNew}
                  className="px-4 py-1.5 rounded-full neon-gradient-gold text-black font-semibold text-xs shadow-md transition hover:scale-105"
                >
                  Create New Playlist
                </button>
              )}
            </div>
          ) : (
            filteredPlaylists.map((pl) => {
              const containsTrack = pl.tracks?.some((t) => t.id === track.id);
              const isWorking = pendingId === pl.id;

              return (
                <button
                  key={pl.id}
                  onClick={() => handleToggle(pl.id, Boolean(containsTrack))}
                  disabled={isWorking}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl transition text-left group ${
                    containsTrack
                      ? "bg-[#facc15]/15 border border-[#facc15]/40 text-[#facc15]"
                      : "hover:bg-[var(--bg-card-hover)] border border-transparent text-[var(--text-primary)]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white/10 shadow-sm">
                      <PlaylistCover
                        tracks={pl.tracks}
                        artwork={pl.artwork}
                        name={pl.name}
                        iconClassName="w-4 h-4"
                      />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold truncate ${
                          containsTrack ? "text-[#facc15]" : "text-[var(--text-primary)]"
                        }`}
                      >
                        {pl.name}
                      </p>
                      <p className="text-xs text-[var(--text-subdued)]">
                        {pl.tracks?.length || 0} songs
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 ml-2">
                    {isWorking ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#facc15]" />
                    ) : containsTrack ? (
                      <div className="w-6 h-6 rounded-full bg-[#facc15] text-black flex items-center justify-center shadow-md">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full border border-[var(--border-subtle)] group-hover:border-[#facc15] flex items-center justify-center text-[var(--text-subdued)] group-hover:text-[#facc15] transition">
                        <Plus className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        {onOpenCreateNew && (
          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-xs text-[var(--text-subdued)]">Want a new collection?</span>
            <button
              onClick={onOpenCreateNew}
              className="text-xs font-semibold text-[#facc15] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              New Playlist
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
