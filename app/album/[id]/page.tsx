"use client";

import React, { use } from "react";
import Link from "next/link";
import { Play, Shuffle, Clock, Disc } from "lucide-react";
import { INITIAL_ALBUMS } from "@/services/music/catalog";
import { TrackRow } from "@/components/music/TrackRow";
import { usePlayer } from "@/contexts/PlayerContext";

export default function AlbumPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { playPlaylist } = usePlayer();

  const album = INITIAL_ALBUMS.find((a) => a.id === id) || INITIAL_ALBUMS[0];
  const tracks = album.tracks || [];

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

  return (
    <div className="min-h-full">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 sm:gap-6 p-5 sm:p-6 md:p-8 bg-gradient-to-b from-purple-950/40 via-purple-900/10 to-[var(--bg-main)] border-b border-[var(--border-subtle)] text-center sm:text-left">
        <div className="w-36 h-36 sm:w-48 sm:h-48 md:w-56 md:h-56 rounded-2xl overflow-hidden bg-black/40 shadow-2xl shrink-0 border border-white/10">
          <img
            src={album.artwork}
            alt={album.title}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 space-y-1.5 sm:space-y-2">
          <span className="text-xs uppercase font-extrabold tracking-wider text-[#a855f7]">
            Album
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[var(--text-primary)] tracking-tight">
            {album.title}
          </h1>
          <div className="flex items-center justify-center sm:justify-start gap-2 text-xs md:text-sm text-[var(--text-secondary)] font-medium pt-1">
            <span className="text-[var(--text-primary)] font-bold">{album.artist}</span>
            <span>•</span>
            <span>{album.releaseYear}</span>
            <span>•</span>
            <span>{tracks.length} songs</span>
          </div>
        </div>
      </div>

      {/* Action Controls */}
      <div className="px-4 sm:px-6 md:px-8 py-4 sm:py-5 flex items-center gap-4">
        {tracks.length > 0 && (
          <>
            <button
              onClick={handlePlayAll}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.5)] hover:scale-105 active:scale-95 transition"
              title="Play album"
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
      <div className="px-3 sm:px-6 md:px-8 pb-2">
        <div className="grid grid-cols-12 px-3 sm:px-4 py-2 text-xs uppercase font-semibold text-[var(--text-subdued)] border-b border-[var(--border-subtle)]">
          <div className="col-span-1">#</div>
          <div className="col-span-8 sm:col-span-8">Title</div>
          <div className="col-span-3 sm:col-span-3 flex justify-end pr-6">
            <Clock className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Tracks */}
      <div className="px-3 sm:px-6 md:px-8 space-y-1 pb-16">
        {tracks.map((track, idx) => (
          <TrackRow
            key={`${track.id}-${idx}`}
            track={track}
            index={idx}
            allTracks={tracks}
            showAlbum={false}
          />
        ))}
      </div>
    </div>
  );
}
