"use client";

import React, { useState } from "react";
import { X, Music2, Loader2, Sparkles, Globe, Lock, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { usePlaylist } from "@/contexts/PlaylistContext";
import { PlaylistCover } from "./PlaylistCover";

interface CreatePlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

const MOOD_SUGGESTIONS = [
  "Late Night Vibes",
  "Tamil Hits",
  "Lo-Fi Study Cafe",
  "Synthwave Drive",
  "Gym Motivation",
  "Chill Acoustic",
  "Weekend Party",
  "Peaceful Piano",
];

export function CreatePlaylistModal({ isOpen, onClose, onCreated }: CreatePlaylistModalProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { refreshPlaylists } = usePlaylist();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false); // default Private per requirements
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a playlist name");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          isPublic,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create playlist");
      }

      await refreshPlaylists();

      setName("");
      setDescription("");
      setIsPublic(false);
      onClose();
      if (onCreated) onCreated();
      if (data.playlist?.id) {
        router.push(`/playlist/${data.playlist.id}`);
      }
    } catch (err: any) {
      setError(err.message || "Failed to create playlist");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div className="w-full max-w-lg bg-[var(--bg-card)] rounded-3xl p-6 sm:p-7 shadow-2xl border border-[var(--border-subtle)] relative overflow-hidden">
        {/* Glow accent in top right */}
        <div className="absolute -top-20 -right-20 w-44 h-44 rounded-full bg-[#facc15]/10 blur-3xl pointer-events-none" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_15px_rgba(250,204,21,0.4)]">
            <Music2 className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
              Create New Playlist
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Build your private collection or share with the community
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <span>{error}</span>
          </div>
        )}

        {/* Live Preview Card */}
        <div className="mb-6 p-3.5 rounded-2xl bg-black/20 dark:bg-white/5 border border-[var(--border-subtle)] flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-white/10 shadow-md">
            <PlaylistCover name={name} iconClassName="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                {name.trim() || "Untitled Playlist"}
              </span>
              {isPublic ? (
                <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#00f0ff]/10 text-[#00f0ff] border border-[#00f0ff]/30">
                  <Globe className="w-2.5 h-2.5" /> Public
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#facc15]/10 text-amber-400 border border-[#facc15]/30">
                  <Lock className="w-2.5 h-2.5" /> Private
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-subdued)] truncate mt-0.5">
              {description.trim() || "No description yet • Dynamic collage thumbnail"}
            </p>
            <p className="text-[10px] text-[var(--text-subdued)] mt-1">
              By {user?.name || "You"} • 0 tracks
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Playlist Name Input */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Playlist Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Midnight Drive, Chill Tamil, Gym Energy"
              maxLength={60}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-subdued)] text-sm focus:outline-none focus:border-[#facc15] transition shadow-inner"
            />
          </div>

          {/* Mood / Quick-picks */}
          <div>
            <span className="text-[11px] font-medium text-[var(--text-subdued)] mb-1.5 block">
              Quick Suggestions:
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
              {MOOD_SUGGESTIONS.map((mood) => (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setName(mood)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition ${
                    name === mood
                      ? "bg-[#facc15]/20 text-[#facc15] border-[#facc15]"
                      : "bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[#facc15]/40"
                  }`}
                >
                  {mood}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Description (Optional)
              </label>
              <span className="text-[10px] text-[var(--text-subdued)] font-mono">
                {description.length}/200
              </span>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Give your playlist a memorable theme or vibe..."
              maxLength={200}
              rows={2}
              className="w-full px-4 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-subdued)] text-xs focus:outline-none focus:border-[#facc15] transition resize-none shadow-inner"
            />
          </div>

          {/* Privacy Toggle: Public vs Private */}
          <div className="pt-1">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
              Playlist Visibility
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {/* Private Option */}
              <div
                onClick={() => setIsPublic(false)}
                className={`p-3 rounded-2xl border cursor-pointer transition flex items-start gap-2.5 ${
                  !isPublic
                    ? "bg-[#facc15]/10 border-[#facc15] shadow-[0_0_12px_rgba(250,204,21,0.15)]"
                    : "bg-[var(--bg-main)] border-[var(--border-subtle)] hover:border-white/20"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    !isPublic
                      ? "bg-[#facc15] text-black"
                      : "bg-black/20 text-[var(--text-subdued)]"
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">Private</span>
                    {!isPublic && <Check className="w-3.5 h-3.5 text-[#facc15]" />}
                  </div>
                  <p className="text-[10px] text-[var(--text-subdued)] mt-0.5 leading-snug">
                    Only you can view and listen. Hidden from search.
                  </p>
                </div>
              </div>

              {/* Public Option */}
              <div
                onClick={() => setIsPublic(true)}
                className={`p-3 rounded-2xl border cursor-pointer transition flex items-start gap-2.5 ${
                  isPublic
                    ? "bg-[#00f0ff]/10 border-[#00f0ff] shadow-[0_0_12px_rgba(0,240,255,0.15)]"
                    : "bg-[var(--bg-main)] border-[var(--border-subtle)] hover:border-white/20"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    isPublic
                      ? "bg-[#00f0ff] text-black"
                      : "bg-black/20 text-[var(--text-subdued)]"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">Public</span>
                    {isPublic && <Check className="w-3.5 h-3.5 text-[#00f0ff]" />}
                  </div>
                  <p className="text-[10px] text-[var(--text-subdued)] mt-0.5 leading-snug">
                    Discoverable by others in Search and Community.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-full neon-gradient-gold text-black font-bold text-xs transition hover:scale-105 active:scale-95 flex items-center gap-2 shadow-[0_0_20px_rgba(250,204,21,0.5)] disabled:opacity-50"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />}
              Create Playlist
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
