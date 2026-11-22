"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import {
  Play,
  Shuffle,
  Clock,
  MoreHorizontal,
  Edit2,
  Trash2,
  Plus,
  Music2,
  ArrowUpDown,
  Search,
  Check,
  Loader2,
  Globe,
  Lock,
  Copy,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { useToast } from "@/contexts/ToastContext";
import { usePlaylist } from "@/contexts/PlaylistContext";
import { TrackRow } from "@/components/music/TrackRow";
import { PlaylistCover } from "@/components/playlist/PlaylistCover";
import { Playlist, Track } from "@/lib/types";
import { INITIAL_TRACKS } from "@/services/music/catalog";
import { formatDuration } from "@/lib/audio";

export default function PlaylistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const { playPlaylist } = usePlayer();
  const { toast } = useToast();
  const { refreshPlaylists } = usePlaylist();

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit modal state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editIsPublic, setEditIsPublic] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCloning, setIsCloning] = useState(false);

  // In-playlist music search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const debounce = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`);
        const data = await res.json();
        setSearchResults(data.tracks?.slice(0, 6) || []);
      } catch (err) {
        console.error("In-playlist search error", err);
      } finally {
        setIsSearching(false);
      }
    }, 250);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const loadPlaylist = async () => {
    try {
      const res = await fetch(`/api/playlists/${id}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Playlist not found");
      }
      setPlaylist(data.playlist);
      setEditName(data.playlist.name);
      setEditDesc(data.playlist.description || "");
      setEditIsPublic(Boolean(data.playlist.isPublic));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlaylist();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-[#a0a0a0]">
        Loading playlist...
      </div>
    );
  }

  if (error || !playlist) {
    return (
      <div className="p-8 text-center space-y-4">
        <h2 className="text-2xl font-bold text-white">Playlist not found</h2>
        <p className="text-sm text-[#808080]">The playlist you requested does not exist or has been removed.</p>
        <button
          onClick={() => router.push("/library")}
          className="px-5 py-2 rounded-full bg-white text-black font-semibold text-sm"
        >
          Back to Library
        </button>
      </div>
    );
  }

  const tracks = playlist.tracks || [];
  const totalSeconds = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
  const totalMinutes = Math.floor(totalSeconds / 60);

  const handlePlayAll = () => {
    if (tracks.length > 0) {
      playPlaylist(tracks, 0);
    }
  };

  const handleShufflePlay = () => {
    if (tracks.length > 0) {
      const shuffled = [...tracks].sort(() => Math.random() - 0.5);
      playPlaylist(shuffled, 0);
    }
  };

  const handleRemoveTrack = async (trackId: string) => {
    const updated = tracks.filter((t) => t.id !== trackId);
    setPlaylist((prev) => (prev ? { ...prev, tracks: updated } : null));

    try {
      await fetch(`/api/playlists/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tracks: updated }),
      });
    } catch (err) {
      console.error("Failed to remove track", err);
    }
  };

  const handleMoveTrack = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= tracks.length) return;
    const reordered = [...tracks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    setPlaylist((prev) => (prev ? { ...prev, tracks: reordered } : null));

    try {
      await fetch(`/api/playlists/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tracks: reordered }),
      });
    } catch (err) {
      console.error("Failed to reorder playlist", err);
    }
  };

  const handleAddTrack = async (track: Track) => {
    if (tracks.some((t) => t.id === track.id)) return;
    const updated = [...tracks, track];
    setPlaylist((prev) => (prev ? { ...prev, tracks: updated } : null));

    try {
      await fetch(`/api/playlists/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tracks: updated }),
      });
    } catch (err) {
      console.error("Failed to add track", err);
    }
  };

  const isOwner = Boolean(
    user && (playlist?.userId === user.id || playlist?.userId === "guest" || user.id === "usr-demo-1")
  );

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/playlists/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          description: editDesc,
          isPublic: editIsPublic,
        }),
      });
      const data = await res.json();
      if (data.playlist) {
        setPlaylist((prev) =>
          prev
            ? { ...prev, name: editName, description: editDesc, isPublic: editIsPublic }
            : null
        );
        setIsEditing(false);
        refreshPlaylists();
        toast("Playlist updated successfully", "success");
      }
    } catch (err) {
      console.error("Failed to update playlist details", err);
      toast("Failed to update playlist", "error");
    }
  };

  const handleTogglePrivacy = async () => {
    if (!playlist) return;
    const nextPrivacy = !playlist.isPublic;
    try {
      const res = await fetch(`/api/playlists/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: nextPrivacy }),
      });
      const data = await res.json();
      if (data.playlist) {
        setPlaylist((prev) => (prev ? { ...prev, isPublic: nextPrivacy } : null));
        setEditIsPublic(nextPrivacy);
        refreshPlaylists();
        toast(nextPrivacy ? "Playlist is now Public" : "Playlist is now Private", "info");
      }
    } catch (err) {
      toast("Failed to update privacy setting", "error");
    }
  };

  const handleClonePlaylist = async () => {
    if (!user) {
      toast("Please log in to save this playlist to your account", "info");
      return;
    }
    setIsCloning(true);
    try {
      const res = await fetch(`/api/playlists/${id}/clone`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to clone playlist");
      }
      await refreshPlaylists();
      toast("Playlist saved to your private library!", "success");
      if (data.playlist?.id) {
        router.push(`/playlist/${data.playlist.id}`);
      }
    } catch (err: any) {
      toast(err.message || "Failed to save playlist", "error");
    } finally {
      setIsCloning(false);
    }
  };

  const handleDeletePlaylist = async () => {
    if (!window.confirm("Are you sure you want to delete this playlist?")) return;
    try {
      await fetch(`/api/playlists/${id}`, { method: "DELETE" });
      await refreshPlaylists();
      toast("Playlist deleted", "info");
      router.push("/library");
    } catch (err) {
      console.error("Failed to delete playlist", err);
    }
  };

  // Recommendations to add
  const recommendedToAdd = INITIAL_TRACKS.filter(
    (t) => !tracks.some((pt) => pt.id === t.id)
  ).slice(0, 5);

  return (
    <div className="min-h-full">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 sm:gap-6 p-5 sm:p-6 md:p-8 bg-gradient-to-b from-amber-950/30 via-amber-900/10 to-[var(--bg-main)] border-b border-[var(--border-subtle)] text-center sm:text-left">
        {/* Dynamic Collage Playlist Cover */}
        <div className="w-36 h-36 sm:w-48 sm:h-48 md:w-56 md:h-56 rounded-2xl overflow-hidden bg-black/40 shadow-2xl shrink-0 border border-white/10 relative group">
          <PlaylistCover
            tracks={tracks}
            artwork={playlist.artwork}
            name={playlist.name}
            iconClassName="w-14 h-14"
          />
        </div>

        <div className="flex-1 space-y-1.5 sm:space-y-2">
          {/* Tag & Privacy Badge */}
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <span className="text-[11px] sm:text-xs uppercase font-extrabold tracking-wider text-[#facc15]">
              Playlist
            </span>
            <span>•</span>
            {playlist.isPublic ? (
              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#00f0ff]/15 text-[#00f0ff] border border-[#00f0ff]/30 shadow-sm">
                <Globe className="w-3 h-3" /> Public
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#facc15]/15 text-amber-400 border border-[#facc15]/30 shadow-sm">
                <Lock className="w-3 h-3" /> Private
              </span>
            )}
          </div>

          <h1
            onClick={() => isOwner && setIsEditing(true)}
            className={`text-2xl sm:text-4xl md:text-5xl font-black text-[var(--text-primary)] tracking-tight transition ${
              isOwner ? "cursor-pointer hover:text-[#facc15]" : ""
            }`}
            title={isOwner ? "Click to rename" : undefined}
          >
            {playlist.name}
          </h1>

          {playlist.description && (
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-xl mx-auto sm:mx-0">
              {playlist.description}
            </p>
          )}

          <div className="flex items-center justify-center sm:justify-start gap-2 text-xs md:text-sm text-[var(--text-secondary)] font-medium pt-1">
            <span className="text-[var(--text-primary)] font-bold">
              {playlist.userName || user?.name || "Sonora"}
            </span>
            <span>•</span>
            <span>{tracks.length} songs</span>
            {tracks.length > 0 && (
              <>
                <span>•</span>
                <span className="text-[var(--text-subdued)]">about {totalMinutes} min</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Action Controls */}
      <div className="px-4 sm:px-6 md:px-8 py-3.5 sm:py-5 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {tracks.length > 0 && (
            <>
              <button
                onClick={handlePlayAll}
                className="shrink-0 aspect-square w-12 h-12 sm:w-14 sm:h-14 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.5)] hover:scale-105 active:scale-95 transition"
                title="Play playlist"
              >
                <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-black translate-x-0.5" />
              </button>

              <button
                onClick={handleShufflePlay}
                className="shrink-0 p-2.5 sm:p-3 rounded-full hover:bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[#facc15] transition"
                title="Shuffle play"
              >
                <Shuffle className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </>
          )}

          {isOwner && (
            <button
              onClick={() => setIsEditing(true)}
              className="shrink-0 p-2.5 rounded-full hover:bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
              title="Edit playlist"
            >
              <Edit2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}

          {/* Privacy Toggle button for owner */}
          {isOwner && (
            <button
              onClick={handleTogglePrivacy}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition hover:scale-105 active:scale-95 whitespace-nowrap ${
                playlist.isPublic
                  ? "bg-[#00f0ff]/10 text-[#00f0ff] border-[#00f0ff]/30 hover:bg-[#00f0ff]/20"
                  : "bg-[#facc15]/10 text-[#facc15] border-[#facc15]/30 hover:bg-[#facc15]/20"
              }`}
              title="Toggle Public / Private"
            >
              {playlist.isPublic ? (
                <>
                  <Globe className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Make Private</span>
                  <span className="sm:hidden">Private</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Make Public</span>
                  <span className="sm:hidden">Public</span>
                </>
              )}
            </button>
          )}

          {/* Clone as Private Playlist button (Available for everyone) */}
          <button
            onClick={handleClonePlaylist}
            disabled={isCloning}
            className="shrink-0 px-3 py-1.5 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] hover:text-[#facc15] border border-[var(--border-subtle)] hover:border-[#facc15]/40 text-xs font-semibold flex items-center gap-1.5 transition hover:scale-105 active:scale-95 shadow-sm whitespace-nowrap"
            title="Save a private copy of this playlist with all songs"
          >
            {isCloning ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#facc15]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#facc15]" />
            )}
            <span className="hidden sm:inline">Save as My Private Playlist</span>
            <span className="sm:hidden">Save Copy</span>
          </button>
        </div>

        {/* Options Menu (Owner only) */}
        {isOwner && (
          <div className="relative shrink-0">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2.5 rounded-full hover:bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>

            {isMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsMenuOpen(false)} />
                <div className="absolute right-0 top-10 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl py-1 z-40 text-xs">
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      setIsEditing(true);
                    }}
                    className="w-full text-left px-3.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] flex items-center gap-2"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit details
                  </button>
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      handleTogglePrivacy();
                    }}
                    className="w-full text-left px-3.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] flex items-center gap-2"
                  >
                    {playlist.isPublic ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        Make Private
                      </>
                    ) : (
                      <>
                        <Globe className="w-3.5 h-3.5 text-[#00f0ff]" />
                        Make Public
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      handleDeletePlaylist();
                    }}
                    className="w-full text-left px-3.5 py-2 text-red-400 hover:bg-red-500/10 flex items-center gap-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete playlist
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Table Header */}
      {tracks.length > 0 && (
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

      {/* Tracks List */}
      <div className="px-3 sm:px-6 md:px-8 space-y-1">
        {tracks.length > 0 ? (
          tracks.map((track, idx) => (
            <TrackRow
              key={`${track.id}-${idx}`}
              track={track}
              index={idx}
              allTracks={tracks}
              onRemoveFromPlaylist={handleRemoveTrack}
              onMoveUp={idx > 0 ? () => handleMoveTrack(idx, "up") : undefined}
              onMoveDown={idx < tracks.length - 1 ? () => handleMoveTrack(idx, "down") : undefined}
            />
          ))
        ) : (
          <div className="text-center py-10 sm:py-12 text-[var(--text-subdued)] border-2 border-dashed border-[var(--border-subtle)] rounded-2xl my-4">
            <Music2 className="w-10 h-10 mx-auto mb-2 opacity-30 text-[#facc15]" />
            <p className="font-bold text-[var(--text-primary)] text-sm sm:text-base">
              Let&apos;s find something for your playlist
            </p>
            <p className="text-xs text-[var(--text-subdued)] mt-1">
              Browse recommended tracks below or search and add them instantly.
            </p>
          </div>
        )}
      </div>

      {/* Find more songs for this playlist section */}
      <div className="px-4 sm:px-6 md:px-8 pt-8 pb-16 border-t border-[var(--border-subtle)] mt-8 space-y-6">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
            Add songs to this playlist
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Search any YouTube track or music catalog song to add immediately
          </p>

          <div className="relative max-w-md mt-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs or artists to add..."
              className="w-full pl-9 pr-9 py-2.5 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] focus:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-subdued)] text-xs focus:outline-none focus:border-[#facc15] transition shadow-inner"
            />
            <Search className="w-4 h-4 text-[var(--text-subdued)] absolute left-3 top-3" />
            {isSearching && (
              <Loader2 className="w-4 h-4 animate-spin text-[#facc15] absolute right-3 top-3" />
            )}
          </div>
        </div>

        {/* Live Search Results in Playlist */}
        {searchResults.length > 0 && (
          <div className="space-y-1.5 p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-lg">
            <span className="text-[11px] font-semibold text-[var(--text-subdued)] uppercase tracking-wider px-2">
              Search Results
            </span>
            {searchResults.map((track) => {
              const alreadyIn = tracks.some((t) => t.id === track.id);
              return (
                <div
                  key={track.id}
                  className="flex items-center justify-between p-2 rounded-xl hover:bg-[var(--bg-card-hover)] transition group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={track.artwork}
                      alt={track.title}
                      className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[var(--text-primary)] truncate flex items-center gap-1.5">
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

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[var(--text-subdued)] font-mono hidden sm:inline">
                      {formatDuration(track.duration)}
                    </span>
                    <button
                      onClick={() => handleAddTrack(track)}
                      disabled={alreadyIn}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${
                        alreadyIn
                          ? "bg-[var(--bg-card-hover)] text-[var(--text-subdued)] cursor-default"
                          : "neon-gradient-gold text-black shadow-sm hover:scale-105 active:scale-95"
                      }`}
                    >
                      {alreadyIn ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#facc15]" />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5 text-black" />
                          Add
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recommended Tracks Section */}
        <div>
          <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] mb-1">
            Recommended Tracks
          </h4>
          <p className="text-xs text-[var(--text-subdued)] mb-3">Based on what&apos;s in this playlist</p>

          <div className="space-y-2">
            {recommendedToAdd.map((track) => (
              <div
                key={track.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={track.artwork}
                    alt={track.title}
                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[var(--text-primary)] truncate">{track.title}</p>
                    <p className="text-xs text-[var(--text-subdued)] truncate">{track.artist}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-[var(--text-subdued)] font-mono hidden sm:inline">
                    {formatDuration(track.duration)}
                  </span>
                  <button
                    onClick={() => handleAddTrack(track)}
                    className="px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] hover:border-[#facc15] text-xs font-semibold text-[var(--text-primary)] hover:text-[#facc15] hover:scale-105 active:scale-95 transition flex items-center gap-1.5 bg-[var(--bg-card-hover)]"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#facc15]" />
                    Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Playlist Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md bg-[var(--bg-card)] rounded-2xl p-6 shadow-2xl border border-[var(--border-subtle)]">
            <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4">Edit Details</h3>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm focus:outline-none focus:border-[#facc15]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Description
                </label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm focus:outline-none focus:border-[#facc15] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Visibility
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditIsPublic(false)}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      !editIsPublic
                        ? "bg-[#facc15]/15 border-[#facc15] text-[#facc15]"
                        : "bg-[var(--bg-main)] border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" /> Private
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditIsPublic(true)}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      editIsPublic
                        ? "bg-[#00f0ff]/15 border-[#00f0ff] text-[#00f0ff]"
                        : "bg-[var(--bg-main)] border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" /> Public
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full neon-gradient-gold text-black font-semibold text-sm hover:scale-105 active:scale-95 transition shadow-[0_0_12px_rgba(250,204,21,0.4)]"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

