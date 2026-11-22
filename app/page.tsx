"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Play, Sparkles, TrendingUp, Compass, Flame, Music, Disc } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { TrackCard } from "@/components/music/TrackCard";
import { PlaylistCard } from "@/components/music/PlaylistCard";
import { ArtistCard } from "@/components/music/ArtistCard";
import { INITIAL_ALBUMS, INITIAL_ARTISTS, GENRE_CATEGORIES } from "@/services/music/catalog";
import { Track, Playlist } from "@/lib/types";

export default function HomePage() {
  const { user } = useAuth();
  const { playTrack, playPlaylist } = usePlayer();

  const [greeting, setGreeting] = useState("Good day");
  const [recommendations, setRecommendations] = useState<{
    madeForYou: Track[];
    recentlyPlayed: Track[];
    trending: Track[];
    newReleases: Track[];
  } | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Dynamic greeting based on current time
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 18) setGreeting("Good afternoon");
    else setGreeting("Good evening");

    // Fetch recommendations and featured discovery playlists
    async function loadData() {
      try {
        const [recRes, plRes] = await Promise.all([
          fetch("/api/recommendations"),
          fetch("/api/playlists?featured=true"),
        ]);
        const recData = await recRes.json();
        const plData = await plRes.json();
        setRecommendations(recData);
        setPlaylists(plData.playlists || []);
      } catch (err) {
        console.error("Failed to load home data", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user]);

  // Quick 6 top shelf cards (Spotify style) - deduplicated by ID
  const quickCards = (recommendations?.recentlyPlayed || []).reduce<Track[]>((acc, track) => {
    if (!acc.some((t) => t.id === track.id)) {
      acc.push(track);
    }
    return acc;
  }, []).slice(0, 6);

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-8 sm:space-y-10">
      {/* Top Hero Banner with Dynamic Gradient Greeting */}
      <div className="relative rounded-3xl p-6 sm:p-8 overflow-hidden bg-gradient-to-r from-amber-950/40 via-purple-950/30 to-cyan-950/30 border border-[#facc15]/20 shadow-[0_0_35px_rgba(250,204,21,0.12)]">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-[#facc15] shadow-[0_0_8px_#facc15] animate-ping" />
              <span className="text-xs uppercase font-bold tracking-widest text-[#facc15]">
                Sonora High-Fidelity Audio
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-[var(--text-primary)] tracking-tight">
              {greeting}, {user ? user.name.split(" ")[0] : "Music Lover"}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-xl">
              Experience studio-quality audio streams with zero interruptions. Curate, discover, and enjoy your personal sonic sanctuary.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/search"
              className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] font-semibold text-xs sm:text-sm transition border border-[var(--border-subtle)] hover:border-[#facc15]/40 flex items-center gap-2 shadow-sm"
            >
              <Compass className="w-4 h-4 text-[#facc15]" />
              Explore Catalog
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Grid (6 rectangular cards) */}
      {quickCards.length > 0 && (
        <section>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {quickCards.map((track, idx) => (
              <div
                key={`${track.id}-${idx}`}
                onClick={() => playTrack(track, quickCards)}
                className="group flex items-center gap-3 bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] hover:border-[#facc15]/30 rounded-xl overflow-hidden transition-all duration-200 cursor-pointer shadow-md pr-4 relative"
              >
                <img
                  src={track.artwork}
                  alt={track.title}
                  className="w-14 h-14 sm:w-16 sm:h-16 object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate group-hover:text-[#facc15] transition">
                    {track.title}
                  </p>
                  <p className="text-xs text-[var(--text-subdued)] truncate">{track.artist}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    playTrack(track, quickCards);
                  }}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_12px_rgba(250,204,21,0.4)] opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200"
                  title="Play"
                >
                  <Play className="w-4 h-4 fill-black translate-x-0.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Made For You Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]" />
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              Made For You
            </h2>
          </div>
          <Link
            href="/search?genre=lo-fi"
            className="text-xs font-semibold text-[var(--text-subdued)] hover:text-[#facc15] uppercase tracking-wider transition"
          >
            Show all
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {(recommendations?.madeForYou || []).slice(0, 6).map((track, idx) => (
            <TrackCard
              key={`${track.id}-${idx}`}
              track={track}
              allTracks={recommendations?.madeForYou}
            />
          ))}
        </div>
      </section>

      {/* Trending Tracks */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              Trending Right Now
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {(recommendations?.trending || []).slice(0, 6).map((track, idx) => (
            <TrackCard
              key={`${track.id}-${idx}`}
              track={track}
              allTracks={recommendations?.trending}
            />
          ))}
        </div>
      </section>

      {/* Featured Playlists */}
      {playlists.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Music className="w-5 h-5 text-[#00f0ff] drop-shadow-[0_0_8px_rgba(0,240,255,0.6)]" />
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                Featured Playlists
              </h2>
            </div>
            <Link
              href="/library"
              className="text-xs font-semibold text-[var(--text-subdued)] hover:text-[#00f0ff] uppercase tracking-wider transition"
            >
              See all
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {playlists.slice(0, 6).map((playlist) => (
              <PlaylistCard key={playlist.id} playlist={playlist} />
            ))}
          </div>
        </section>
      )}

      {/* Popular Artists */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Popular Artists
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {INITIAL_ARTISTS.map((artist) => (
            <ArtistCard key={artist.id} artist={artist} />
          ))}
        </div>
      </section>

      {/* Featured Albums */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Disc className="w-5 h-5 text-[#a855f7] drop-shadow-[0_0_8px_rgba(168,85,247,0.6)]" />
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              Featured Albums
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {INITIAL_ALBUMS.map((album) => (
            <Link
              key={album.id}
              href={`/album/${album.id}`}
              className="group p-3.5 sm:p-4 rounded-2xl bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all duration-300 flex flex-col border border-[var(--border-subtle)] hover:border-[#facc15]/40 hover:-translate-y-1 shadow-md hover:shadow-[0_8px_25px_rgba(250,204,21,0.15)] cursor-pointer"
            >
              <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-3 bg-black/40 shadow-md">
                <img
                  src={album.artwork}
                  alt={album.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    playPlaylist(album.tracks, 0);
                  }}
                  className="absolute bottom-2.5 right-2.5 w-11 h-11 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_15px_rgba(250,204,21,0.5)] opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 hover:scale-105 active:scale-95"
                >
                  <Play className="w-5 h-5 fill-black translate-x-0.5" />
                </button>
              </div>

              <h4 className="font-bold text-sm text-[var(--text-primary)] truncate group-hover:text-[#facc15] transition-colors">
                {album.title}
              </h4>
              <p className="text-xs text-[var(--text-subdued)] truncate mt-0.5">{album.artist}</p>
              <span className="text-[10px] text-[var(--text-subdued)] mt-1">{album.releaseYear} • Album</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Genre Exploration Shelf */}
      <section>
        <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-[var(--text-primary)] tracking-tight mb-4">
          Explore Genres
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {GENRE_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/search?genre=${cat.id}`}
              className={`relative h-24 rounded-2xl p-3 overflow-hidden bg-gradient-to-br ${cat.color} group hover:scale-105 transition-transform shadow-lg cursor-pointer flex flex-col justify-between border border-white/10`}
            >
              <span className="font-bold text-sm text-white drop-shadow-md z-10 leading-tight">
                {cat.name}
              </span>
              <img
                src={cat.image}
                alt={cat.name}
                className="absolute -bottom-2 -right-2 w-14 h-14 rounded-md rotate-[25deg] shadow-2xl object-cover opacity-80 group-hover:rotate-[15deg] group-hover:scale-110 transition duration-300"
              />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
