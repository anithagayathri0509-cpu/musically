"use client";

import React, { useRef, useEffect, useState } from "react";
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Heart,
  ListMusic,
  Disc3,
  Share2,
  Sliders,
  Keyboard,
  Sparkles,
  ListPlus,
  Mic2,
} from "lucide-react";
import { usePlayer } from "@/contexts/PlayerContext";
import { usePlaylist } from "@/contexts/PlaylistContext";
import { useToast } from "@/contexts/ToastContext";
import { formatDuration } from "@/lib/audio";

export function ExpandedPlayer() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    isExpanded,
    queue,
    currentIndex,
    audioQuality,
    setAudioQuality,
    setIsExpanded,
    togglePlay,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    isLiked,
    playTrack,
  } = usePlayer();

  const { openAddToPlaylist } = usePlaylist();
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [activeTab, setActiveTab] = useState<"controls" | "lyrics">("controls");

  const lyrics = [
    { time: 0, text: `♪ Musical Intro ♪` },
    { time: 14, text: `Cruising through the night beneath the neon glow` },
    { time: 28, text: `Electric frequencies moving in stereo` },
    { time: 42, text: `Feel the rhythm washing all the noise away` },
    { time: 58, text: `Holding on to moments where the soundwaves play` },
    { time: 76, text: `Take me higher where the echoes never fade` },
    { time: 94, text: `Lost inside the melody that we both made` },
    { time: 115, text: `Beat drops down and the universe aligns` },
    { time: 138, text: `Dancing in the shadows of the skyline` },
    { time: 160, text: `♪ Instrumental Bridge ♪` },
    { time: 185, text: `Until the morning starlight brings the dawn` },
  ];

  // Audio Canvas visualizer effect
  useEffect(() => {
    if (!isExpanded || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    const barCount = 48;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const barWidth = width / barCount - 2;

      for (let i = 0; i < barCount; i++) {
        // Dynamic waveform calculation
        const baseHeight = isPlaying
          ? Math.sin(Date.now() * 0.005 + i * 0.3) * 0.4 +
            Math.cos(Date.now() * 0.003 + i * 0.5) * 0.3 +
            0.5
          : 0.08;

        const barHeight = Math.max(3, baseHeight * (height * 0.75));
        const x = i * (barWidth + 2);
        const y = height - barHeight;

        // Gradient color with golden yellow and neon grading
        const grad = ctx.createLinearGradient(0, y, 0, height);
        grad.addColorStop(0, "#facc15");
        grad.addColorStop(1, "rgba(0, 240, 255, 0.2)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [isExpanded, isPlaying]);

  if (!isExpanded || !currentTrack) return null;

  const liked = isLiked(currentTrack.id);
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const upcoming = queue.slice(currentIndex + 1, currentIndex + 4);

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      toast("Track link copied to clipboard!");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#1b1528] via-[#101010] to-[#080808] text-white flex flex-col p-6 sm:p-10 animate-in fade-in zoom-in-95 duration-200 overflow-y-auto">
      {/* Top Header: Collapse button, Title & Action controls */}
      <div className="flex items-center justify-between max-w-5xl mx-auto w-full mb-6">
        <button
          onClick={() => setIsExpanded(false)}
          className="p-2 rounded-full hover:bg-white/10 text-[#b3b3b3] hover:text-white transition flex items-center gap-1.5 text-sm"
        >
          <ChevronDown className="w-6 h-6" />
          <span className="hidden sm:inline">Minimize</span>
        </button>

        <div className="text-center">
          <p className="text-xs uppercase tracking-widest text-[#a0a0a0] font-semibold">
            Playing From Album
          </p>
          <p className="text-sm font-bold text-white truncate max-w-xs">
            {currentTrack.album}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Audio Quality Switcher */}
          <button
            onClick={() => {
              const next = audioQuality === "320k" ? "256k" : audioQuality === "256k" ? "128k" : "320k";
              setAudioQuality(next);
              toast(`Audio Stream Quality: ${next === "320k" ? "320 kbps (Hi-Res)" : next === "256k" ? "256 kbps (High)" : "128 kbps (Standard)"}`);
            }}
            className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-mono font-semibold text-emerald-400 border border-emerald-500/30 transition flex items-center gap-1"
            title="Click to cycle audio quality"
          >
            <Sparkles className="w-3 h-3" />
            <span>{audioQuality.toUpperCase()}</span>
          </button>

          {/* Keyboard shortcut help toggle */}
          <button
            onClick={() => setShowShortcuts(!showShortcuts)}
            className="p-2 rounded-full hover:bg-white/10 text-[#b3b3b3] hover:text-white transition"
            title="Desktop keyboard shortcuts"
          >
            <Keyboard className="w-5 h-5" />
          </button>

          <button
            onClick={handleShare}
            className="p-2 rounded-full hover:bg-white/10 text-[#b3b3b3] hover:text-white transition"
            title="Share track"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Keyboard Shortcuts Modal / Tooltip */}
      {showShortcuts && (
        <div className="max-w-md mx-auto w-full mb-4 p-4 rounded-xl bg-[#202020] border border-white/10 shadow-2xl text-xs space-y-2 animate-in fade-in">
          <div className="flex items-center justify-between font-bold text-white border-b border-white/10 pb-2">
            <span>Spotify Desktop Keyboard Shortcuts</span>
            <button onClick={() => setShowShortcuts(false)} className="text-[#a0a0a0] hover:text-white">✕</button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[#b3b3b3] pt-1">
            <div><kbd className="px-1.5 py-0.5 rounded bg-black/50 text-white font-mono">Space</kbd> Play / Pause</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-black/50 text-white font-mono">L</kbd> Like Song</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-black/50 text-white font-mono">Shift + →</kbd> Next Track</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-black/50 text-white font-mono">Shift + ←</kbd> Prev Track</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-black/50 text-white font-mono">↑ / ↓</kbd> Volume Up / Down</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-black/50 text-white font-mono">S / R</kbd> Shuffle / Repeat</div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center justify-center">
        {/* Left: Giant Album Artwork or Official Stream Card & Visualizer */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center space-y-5">
          <div className="relative group max-w-sm sm:max-w-md w-full aspect-square rounded-2xl overflow-hidden shadow-2xl shadow-black/80 border border-white/10">
            <img
              src={currentTrack.artwork}
              alt={currentTrack.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            {isPlaying && (
              <div className="absolute top-4 right-4 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-2 text-xs font-semibold text-[#facc15] border border-[#facc15]/30 shadow-lg">
                <Disc3 className="w-4 h-4 animate-spin text-[#facc15]" />
                <span>
                  {currentTrack.provider === "youtube"
                    ? "YouTube Official Stream"
                    : `Playing ${audioQuality} Hi-Res`}
                </span>
              </div>
            )}
          </div>

          {/* HTML5 Audio Waveform Visualizer */}
          <div className="w-full max-w-sm sm:max-w-md h-12 bg-black/30 rounded-xl p-2 border border-white/5 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={380}
              height={38}
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Right: Info, Lyrics/Queue preview & Full Controls */}
        <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
          {/* Track title, artist, like */}
          <div className="flex items-center justify-between">
            <div className="min-w-0 pr-4">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
                {currentTrack.title}
              </h1>
              <p className="text-base sm:text-lg text-[#b3b3b3] font-medium mt-1">
                {currentTrack.artist}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-white font-medium">
                  {currentTrack.genre || "Soundtrack"}
                </span>
                <span className="text-xs text-[#727272]">
                  {currentTrack.year || 2024}
                </span>
                <span className="text-[10px] uppercase font-bold text-[#facc15] px-1.5 py-0.5 rounded bg-[#facc15]/10 border border-[#facc15]/30">
                  Lossless
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleLike(currentTrack)}
                className={`p-3 rounded-full hover:bg-white/10 transition ${
                  liked ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" : "text-[#b3b3b3] hover:text-white"
                }`}
                title={liked ? "Remove from Liked" : "Like track"}
              >
                <Heart className={`w-7 h-7 ${liked ? "fill-current" : ""}`} />
              </button>

              <button
                onClick={() => openAddToPlaylist(currentTrack)}
                className="p-3 rounded-full hover:bg-white/10 text-[#b3b3b3] hover:text-[#facc15] transition hover:scale-110"
                title="Add to playlist"
              >
                <ListPlus className="w-7 h-7" />
              </button>
            </div>
          </div>

          {/* Mode Switcher: Controls vs Synchronized Lyrics */}
          <div className="flex rounded-xl bg-white/5 p-1 border border-white/5">
            <button
              onClick={() => setActiveTab("controls")}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition ${
                activeTab === "controls"
                  ? "bg-white/15 text-white shadow-md"
                  : "text-[#808080] hover:text-white"
              }`}
            >
              <ListMusic className="w-4 h-4" />
              <span>Queue & Details</span>
            </button>
            <button
              onClick={() => setActiveTab("lyrics")}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition ${
                activeTab === "lyrics"
                  ? "bg-[#facc15]/20 text-[#facc15] shadow-md border border-[#facc15]/30"
                  : "text-[#808080] hover:text-white"
              }`}
            >
              <Mic2 className="w-4 h-4 text-[#facc15]" />
              <span>Live Lyrics</span>
            </button>
          </div>

          {/* Conditional Content based on Active Tab */}
          {activeTab === "lyrics" ? (
            <div className="h-64 overflow-y-auto pr-2 space-y-3 scrollbar-none py-2">
              {lyrics.map((line, idx) => {
                const nextLineTime = lyrics[idx + 1]?.time || duration || 999;
                const isActive = currentTime >= line.time && currentTime < nextLineTime;

                return (
                  <p
                    key={idx}
                    onClick={() => seek(line.time)}
                    className={`cursor-pointer transition-all duration-300 font-bold select-none ${
                      isActive
                        ? "text-2xl sm:text-3xl text-[#facc15] scale-[1.02] drop-shadow-[0_0_12px_rgba(250,204,21,0.8)]"
                        : "text-lg sm:text-xl text-[#606060] hover:text-white"
                    }`}
                  >
                    {line.text}
                  </p>
                );
              })}
            </div>
          ) : null}

          {/* Scrubber progress */}
          <div className="space-y-1.5 scrubber-container">
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTime}
              onChange={(e) => seek(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, #facc15 0%, #facc15 ${progressPercent}%, rgba(250,204,21,0.2) ${progressPercent}%, rgba(255,255,255,0.2) 100%)`,
              }}
            />
            <div className="flex items-center justify-between text-xs font-mono text-[#a0a0a0]">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(duration)}</span>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex items-center justify-between py-2">
            <button
              onClick={toggleShuffle}
              className={`p-2 transition hover:scale-110 ${
                shuffle ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]" : "text-[#b3b3b3] hover:text-white"
              }`}
            >
              <Shuffle className="w-5 h-5" />
            </button>

            <button
              onClick={playPrevious}
              className="p-2 text-[#b3b3b3] hover:text-white transition hover:scale-110"
            >
              <SkipBack className="w-7 h-7 fill-current" />
            </button>

            <button
              onClick={togglePlay}
              className="w-16 h-16 rounded-full neon-gradient-gold text-black flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.6)] hover:scale-105 active:scale-95 transition"
            >
              {isPlaying ? (
                <Pause className="w-7 h-7 fill-black" />
              ) : (
                <Play className="w-7 h-7 fill-black translate-x-0.5" />
              )}
            </button>

            <button
              onClick={playNext}
              className="p-2 text-[#b3b3b3] hover:text-white transition hover:scale-110"
            >
              <SkipForward className="w-7 h-7 fill-current" />
            </button>

            <button
              onClick={cycleRepeat}
              className={`p-2 transition hover:scale-110 ${
                repeatMode !== "off" ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]" : "text-[#b3b3b3] hover:text-white"
              }`}
            >
              {repeatMode === "one" ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
            </button>
          </div>

          {/* Volume control */}
          <div className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/5">
            <button
              onClick={toggleMute}
              className="text-[#b3b3b3] hover:text-white transition"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-5 h-5 text-red-400" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="flex-1 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-xs text-[#b3b3b3] font-mono w-8 text-right">
              {Math.round((isMuted ? 0 : volume) * 100)}%
            </span>
          </div>

          {/* Upcoming preview */}
          {upcoming.length > 0 && (
            <div className="bg-black/30 rounded-xl p-4 border border-white/5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#a0a0a0] uppercase tracking-wider">
                <ListMusic className="w-4 h-4 text-[#facc15]" />
                <span>Next in queue</span>
              </div>
              {upcoming.map((t, idx) => (
                <div
                  key={`${t.id}-${idx}`}
                  onClick={() => playTrack(t)}
                  className="flex items-center justify-between text-xs hover:bg-white/5 p-1.5 rounded cursor-pointer transition"
                >
                  <span className="font-medium text-white truncate max-w-[200px]">
                    {t.title}
                  </span>
                  <span className="text-[#808080] truncate">{t.artist}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
