"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Heart, Plus, Music2, Disc, Play } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { usePlaylist } from "@/contexts/PlaylistContext";
import { PlaylistCard } from "@/components/music/PlaylistCard";
import { Track, Playlist, Album } from "@/lib/types";

export default function LibraryPage() {
  const { user } = useAuth();
  const { playPlaylist } = usePlayer();
  const { playlists: contextPlaylists, openCreatePlaylist } = usePlaylist();

  const [activeTab, setActiveTab] = useState<"all" | "playlists" | "albums" | "liked">("all");
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [savedAlbums, setSavedAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLibrary() {
      try {
        const res = await fetch("/api/library");
        const data = await res.json();
        setPlaylists(data.playlists || []);
        setLikedTracks(data.likedTracks || []);
        setSavedAlbums(data.savedAlbums || []);
      } catch (err) {
        console.error("Failed to load library data", err);
      } finally {
        setLoading(false);
      }
    }
    loadLibrary();
  }, [user]);

  const displayPlaylists = contextPlaylists.length > 0 ? contextPlaylists : playlists;

  const showPlaylists = activeTab === "all" || activeTab === "playlists";
  const showAlbums = activeTab === "all" || activeTab === "albums";
  const showLiked = activeTab === "all" || activeTab === "liked";

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 sm:space-y-8">
      {/* Page Title & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
            Your Library
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Personal audio collection, saved albums, and curated playlists
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(["all", "playlists", "albums", "liked"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize shrink-0 transition ${
                activeTab === tab
                  ? "neon-gradient-gold text-black shadow-[0_0_12px_rgba(250,204,21,0.4)]"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of collections */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Permanent Liked Songs Hero Card */}
        {showLiked && (
          <Link
            href="/liked"
            className="group col-span-2 rounded-2xl p-6 neon-badge-grading flex flex-col justify-between shadow-xl hover:shadow-[0_8px_30px_rgba(250,204,21,0.25)] transition hover:scale-[1.02] relative cursor-pointer min-h-[200px] border border-[#facc15]/30"
          >
            <div className="space-y-1">
              <p className="text-xs uppercase font-extrabold tracking-wider text-[#facc15]">
                Personal Collection
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-white">Liked Songs</h2>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-amber-200">
                {likedTracks.length} liked tracks
              </span>

              {likedTracks.length > 0 && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    playPlaylist(likedTracks, 0);
                  }}
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-2xl opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition hover:scale-105"
                  title="Play all liked songs"
                >
                  <Play className="w-5 h-5 fill-black translate-x-0.5" />
                </button>
              )}
            </div>
          </Link>
        )}

        {/* User Playlists */}
        {showPlaylists &&
          displayPlaylists.map((playlist) => (
            <PlaylistCard key={playlist.id} playlist={playlist} />
          ))}

        {/* Saved Albums */}
        {showAlbums &&
          savedAlbums.map((album) => (
            <Link
              key={album.id}
              href={`/album/${album.id}`}
              className="group p-3.5 sm:p-4 rounded-2xl bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition flex flex-col border border-[var(--border-subtle)] hover:border-[#facc15]/40"
            >
              <img
                src={album.artwork}
                alt={album.title}
                className="w-full aspect-square rounded-xl object-cover mb-3 border border-white/10"
              />
              <h4 className="font-bold text-sm text-[var(--text-primary)] truncate group-hover:text-[#facc15] transition">
                {album.title}
              </h4>
              <p className="text-xs text-[var(--text-subdued)] truncate mt-0.5">{album.artist}</p>
            </Link>
          ))}
      </div>

      {/* Guest or Empty state prompt */}
      {!user && (
        <div className="text-center py-12 px-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-3">
          <Music2 className="w-10 h-10 mx-auto text-[#facc15] opacity-80" />
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
            Create and organize your library
          </h3>
          <p className="text-xs text-[var(--text-subdued)] max-w-sm mx-auto">
            Log in to save liked songs, curate unlimited personal playlists, and sync playback history across devices.
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="px-6 py-2.5 rounded-full neon-gradient-gold text-black font-bold text-xs sm:text-sm inline-block shadow-md hover:scale-105 transition"
            >
              Log in to Sonora
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
