"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { Play, Check, Users, Disc, Music } from "lucide-react";
import { INITIAL_ARTISTS } from "@/services/music/catalog";
import { TrackRow } from "@/components/music/TrackRow";
import { usePlayer } from "@/contexts/PlayerContext";
import { useToast } from "@/contexts/ToastContext";

export default function ArtistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { playPlaylist } = usePlayer();
  const { toast } = useToast();
  const [isFollowing, setIsFollowing] = useState(false);

  const artist = INITIAL_ARTISTS.find((a) => a.id === id) || INITIAL_ARTISTS[0];

  const handlePlayTopTracks = () => {
    if (artist.topTracks && artist.topTracks.length > 0) {
      playPlaylist(artist.topTracks, 0);
    }
  };

  const handleToggleFollow = () => {
    setIsFollowing((prev) => {
      const next = !prev;
      toast(next ? `Following ${artist.name}` : `Unfollowed ${artist.name}`);
      return next;
    });
  };

  return (
    <div className="min-h-full">
      {/* Banner */}
      <div
        className="relative h-64 sm:h-72 md:h-80 flex flex-col justify-end p-5 sm:p-6 md:p-8 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.3) 0%, rgba(10,10,13,0.92) 100%), url(${
            artist.banner || artist.avatar
          })`,
        }}
      >
        <div className="space-y-2 z-10">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#facc15] uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-[#facc15] shadow-[0_0_6px_#facc15]"></span>
            Verified Artist
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-black text-white tracking-tight drop-shadow-md">
            {artist.name}
          </h1>
          <p className="text-xs md:text-sm text-[#e0e0e0]">
            {(artist.monthlyListeners / 1000000).toFixed(1)}M monthly listeners
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="px-4 sm:px-6 md:px-8 py-4 sm:py-5 flex items-center gap-4">
        <button
          onClick={handlePlayTopTracks}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.5)] hover:scale-105 active:scale-95 transition"
        >
          <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-black translate-x-0.5" />
        </button>

        <button
          onClick={handleToggleFollow}
          className={`px-5 py-2 rounded-full border text-xs font-bold tracking-wider uppercase transition hover:scale-105 active:scale-95 ${
            isFollowing
              ? "border-[#facc15] text-[#facc15] bg-[#facc15]/10 shadow-[0_0_10px_rgba(250,204,21,0.2)]"
              : "border-[var(--border-subtle)] hover:border-white text-[var(--text-primary)]"
          }`}
        >
          {isFollowing ? "Following" : "Follow"}
        </button>
      </div>

      {/* Popular Tracks */}
      <div className="px-3 sm:px-6 md:px-8 space-y-6 pb-16">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mb-3">Popular</h2>
          <div className="space-y-1">
            {artist.topTracks.map((track, idx) => (
              <TrackRow
                key={`${track.id}-${idx}`}
                track={track}
                index={idx}
                allTracks={artist.topTracks}
              />
            ))}
          </div>
        </div>

        {/* Discography */}
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mb-3">Discography</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {artist.albums.map((album) => (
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
                <p className="text-xs text-[var(--text-subdued)] mt-0.5">
                  {album.releaseYear} • {album.tracks.length} songs
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
