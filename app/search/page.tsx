"use client";

import React, { useState, useEffect, useTransition, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search as SearchIcon, X, Play, Music, User, Disc, ListMusic } from "lucide-react";
import { Track, Artist, Album, Playlist } from "@/lib/types";
import { TrackRow } from "@/components/music/TrackRow";
import { ArtistCard } from "@/components/music/ArtistCard";
import { PlaylistCard } from "@/components/music/PlaylistCard";
import { GENRE_CATEGORIES } from "@/services/music/catalog";
import { usePlayer } from "@/contexts/PlayerContext";
import Link from "next/link";

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { playTrack, playPlaylist } = usePlayer();

  const initialQuery = searchParams.get("q") || "";
  const initialGenre = searchParams.get("genre") || "";

  const [query, setQuery] = useState(initialQuery);
  const [selectedGenre, setSelectedGenre] = useState(initialGenre);
  const [results, setResults] = useState<{
    tracks: Track[];
    artists: Artist[];
    albums: Album[];
    playlists: Playlist[];
  }>({
    tracks: [],
    artists: [],
    albums: [],
    playlists: [],
  });
  const [loading, setLoading] = useState(false);
  const [audioOnlyFilter, setAudioOnlyFilter] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    let ignore = false;
    const trimmed = query.trim();

    if (!trimmed && !selectedGenre) {
      setResults({ tracks: [], artists: [], albums: [], playlists: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    const debounce = setTimeout(async () => {
      try {
        const url = `/api/search?q=${encodeURIComponent(trimmed)}&genre=${encodeURIComponent(
          selectedGenre
        )}`;
        const res = await fetch(url);
        const data = await res.json();
        if (!ignore) {
          setResults({
            tracks: data.tracks || [],
            artists: data.artists || [],
            albums: data.albums || [],
            playlists: data.playlists || [],
          });
        }
      } catch (err) {
        console.error("Search error", err);
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 250);

    return () => {
      ignore = true;
      clearTimeout(debounce);
    };
  }, [query, selectedGenre]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    startTransition(() => {
      const params = new URLSearchParams(window.location.search);
      if (val) params.set("q", val);
      else params.delete("q");
      router.replace(`/search?${params.toString()}`);
    });
  };

  const handleSelectGenre = (genreId: string) => {
    const nextGenre = selectedGenre === genreId ? "" : genreId;
    setSelectedGenre(nextGenre);
    startTransition(() => {
      const params = new URLSearchParams(window.location.search);
      if (nextGenre) params.set("genre", nextGenre);
      else params.delete("genre");
      router.replace(`/search?${params.toString()}`);
    });
  };

  const displayedTracks = audioOnlyFilter
    ? results.tracks.filter((t) => t.provider !== "youtube")
    : results.tracks;
  const topResult = displayedTracks[0];
  const hasResults =
    displayedTracks.length > 0 ||
    results.tracks.length > 0 ||
    results.artists.length > 0 ||
    results.albums.length > 0 ||
    results.playlists.length > 0;

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 sm:space-y-8">
      {/* Search Bar Input */}
      <div className="relative max-w-xl">
        <input
          type="text"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="What do you want to listen to? (Tracks, artists, albums...)"
          className="w-full pl-12 pr-10 py-3.5 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] focus:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] focus:border-[#facc15] text-[var(--text-primary)] placeholder-[var(--text-subdued)] text-sm focus:outline-none transition-all shadow-lg"
          autoFocus
        />
        <SearchIcon className="w-5 h-5 text-[var(--text-subdued)] absolute left-4 top-4" />
        {query && (
          <button
            onClick={() => handleQueryChange("")}
            className="absolute right-4 top-4 text-[var(--text-subdued)] hover:text-[var(--text-primary)]"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Genre Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => handleSelectGenre("")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
            !selectedGenre
              ? "neon-gradient-gold text-black shadow-[0_0_12px_rgba(250,204,21,0.4)]"
              : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
          }`}
        >
          All
        </button>
        {GENRE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => handleSelectGenre(cat.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
              selectedGenre === cat.id
                ? "neon-gradient-gold text-black shadow-[0_0_12px_rgba(250,204,21,0.4)]"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)]"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Search results view */}
      {query.trim() || selectedGenre ? (
        loading ? (
          <div className="flex items-center justify-center py-20 text-[var(--text-subdued)] text-sm">
            Searching audio library...
          </div>
        ) : hasResults ? (
          <div className="space-y-10">
            {/* Top Result + Songs split view */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Top Result Spotlight */}
              {topResult && (
                <div className="lg:col-span-4 flex flex-col">
                  <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mb-3">Top Result</h3>
                  <div
                    onClick={() => playTrack(topResult, displayedTracks)}
                    className="group flex-1 p-6 rounded-2xl bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition border border-[var(--border-subtle)] hover:border-[#facc15]/30 cursor-pointer flex flex-col justify-between relative shadow-xl"
                  >
                    <div>
                      <img
                        src={topResult.artwork}
                        alt={topResult.title}
                        className="w-24 h-24 rounded-xl object-cover shadow-lg mb-4 border border-white/10"
                      />
                      <h4 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] tracking-tight truncate group-hover:text-[#facc15] transition">
                        {topResult.title}
                      </h4>
                      <p className="text-sm text-[var(--text-secondary)] mt-1">
                        Song • <span className="text-[var(--text-primary)] font-medium">{topResult.artist}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <span className="text-xs uppercase font-bold text-[#facc15] tracking-wider px-2 py-0.5 rounded bg-[#facc15]/10 border border-[#facc15]/20">
                        {topResult.genre || "Audio"}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          playTrack(topResult, displayedTracks);
                        }}
                        className="w-12 h-12 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_15px_rgba(250,204,21,0.5)] opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition hover:scale-105"
                      >
                        <Play className="w-5 h-5 fill-black translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Matching Tracks list */}
              <div className={`${topResult ? "lg:col-span-8" : "lg:col-span-12"} flex flex-col`}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">Songs</h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAudioOnlyFilter(false)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition ${
                        !audioOnlyFilter
                          ? "neon-gradient-gold text-black"
                          : "bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                      }`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setAudioOnlyFilter(true)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition ${
                        audioOnlyFilter
                          ? "bg-emerald-500 text-black font-bold"
                          : "bg-[var(--bg-card)] text-emerald-400 border border-emerald-500/30"
                      }`}
                    >
                      BG Audio Ready
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  {displayedTracks.slice(0, 12).map((track, idx) => (
                    <TrackRow
                      key={`${track.id}-${idx}`}
                      track={track}
                      index={idx}
                      allTracks={displayedTracks}
                    />
                  ))}
                  {displayedTracks.length === 0 && (
                    <p className="text-xs text-[var(--text-subdued)] py-6 text-center">
                      No direct background-audio tracks matched this query. Switch to &quot;All&quot; to see YouTube results.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Artist Results */}
            {results.artists.length > 0 && (
              <section>
                <h3 className="text-xl font-bold text-white mb-4">Artists</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {results.artists.map((artist) => (
                    <ArtistCard key={artist.id} artist={artist} />
                  ))}
                </div>
              </section>
            )}

            {/* Album Results */}
            {results.albums.length > 0 && (
              <section>
                <h3 className="text-xl font-bold text-white mb-4">Albums</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {results.albums.map((album) => (
                    <Link
                      key={album.id}
                      href={`/album/${album.id}`}
                      className="group p-4 rounded-xl bg-[#181818] hover:bg-[#282828] transition flex flex-col border border-[rgba(255,255,255,0.03)]"
                    >
                      <img
                        src={album.artwork}
                        alt={album.title}
                        className="w-full aspect-square rounded-lg object-cover mb-3"
                      />
                      <h4 className="font-bold text-sm text-white truncate">{album.title}</h4>
                      <p className="text-xs text-[#b3b3b3] truncate mt-0.5">{album.artist}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Playlist Results */}
            {results.playlists.length > 0 && (
              <section>
                <h3 className="text-xl font-bold text-white mb-4">Playlists</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {results.playlists.map((playlist) => (
                    <PlaylistCard key={playlist.id} playlist={playlist} />
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="text-center py-20 text-[#a0a0a0]">
            <p className="text-lg font-semibold text-white">No results found for &quot;{query}&quot;</p>
            <p className="text-xs text-[#808080] mt-1">
              Please check your spelling or try different keywords or genres.
            </p>
          </div>
        )
      ) : (
        /* Browse All Category Tiles */
        <section>
          <h2 className="text-2xl font-bold text-white tracking-tight mb-5">Browse All</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {GENRE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleSelectGenre(cat.id)}
                className={`relative aspect-square rounded-2xl p-4 overflow-hidden bg-gradient-to-br ${cat.color} group hover:scale-[1.03] transition-all shadow-xl text-left flex flex-col justify-between`}
              >
                <span className="font-extrabold text-base md:text-lg text-white drop-shadow-md z-10">
                  {cat.name}
                </span>
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="absolute -bottom-3 -right-3 w-20 h-20 rounded-lg rotate-[25deg] shadow-2xl object-cover opacity-85 group-hover:rotate-[15deg] group-hover:scale-110 transition duration-300"
                />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-[#a0a0a0] flex items-center justify-center">
          Loading search...
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
