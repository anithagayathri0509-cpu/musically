"use client";

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { Track, RepeatMode } from "@/lib/types";
import { HTML5AudioProvider, AudioPlaybackState, isYouTubeTrack, extractYouTubeId } from "@/lib/audio";
import { INITIAL_TRACKS } from "@/services/music/catalog";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

function normalizeTrack(rawTrack: Track): Track {
  const isYT = isYouTubeTrack(rawTrack);
  if (!isYT) return rawTrack;
  const ytId = extractYouTubeId(rawTrack);
  return {
    ...rawTrack,
    provider: "youtube",
    youtubeId: ytId || rawTrack.youtubeId,
  };
}

interface PlayerContextType {
  currentTrack: Track | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  queue: Track[];
  currentIndex: number;
  isExpanded: boolean;
  likedTrackIds: Set<string>;
  error: string | null;
  audioQuality: "128k" | "256k" | "320k";
  setAudioQuality: (quality: "128k" | "256k" | "320k") => void;
  playTrack: (track: Track, newQueue?: Track[]) => Promise<void>;
  togglePlay: () => Promise<void>;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (track: Track) => void;
  playNextInQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  toggleLike: (track: Track) => Promise<void>;
  isLiked: (trackId: string) => boolean;
  setIsExpanded: (expanded: boolean) => void;
  playPlaylist: (tracks: Track[], startIndex?: number) => Promise<void>;
  updatePlaybackTime: (time: number, totalDuration?: number) => void;
  setIsPlayingState: (playing: boolean) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const providerRef = useRef<HTML5AudioProvider | null>(null);

  const [currentTrack, setCurrentTrack] = useState<Track | null>(INITIAL_TRACKS[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(INITIAL_TRACKS[0].duration);
  const [volume, setVolumeState] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const [queue, setQueue] = useState<Track[]>(INITIAL_TRACKS);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [likedTrackIds, setLikedTrackIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [audioQuality, setAudioQuality] = useState<"128k" | "256k" | "320k">("320k");

  // Keep live mutable refs to avoid stale closures in event listeners & YouTube callbacks
  const repeatModeRef = useRef<RepeatMode>(repeatMode);
  repeatModeRef.current = repeatMode;

  const queueRef = useRef<Track[]>(queue);
  queueRef.current = queue;

  const currentIndexRef = useRef<number>(currentIndex);
  currentIndexRef.current = currentIndex;

  const currentTrackRef = useRef<Track | null>(currentTrack);
  currentTrackRef.current = currentTrack;

  const shuffleRef = useRef<boolean>(shuffle);
  shuffleRef.current = shuffle;

  const isPlayingRef = useRef<boolean>(isPlaying);
  isPlayingRef.current = isPlaying;

  const currentTimeRef = useRef<number>(currentTime);
  currentTimeRef.current = currentTime;

  const durationRef = useRef<number>(duration);
  durationRef.current = duration;

  const playNextRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const playPreviousRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const togglePlayRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const seekRef = useRef<(seconds: number) => void>(() => {});
  const lastMediaPosUpdateRef = useRef<number>(0);

  // Initialize Audio Provider
  useEffect(() => {
    const audioProvider = new HTML5AudioProvider();
    providerRef.current = audioProvider;

    const unsubscribe = audioProvider.onStateChange((state: AudioPlaybackState) => {
      // YouTube tracks are exclusively handled by YouTubePlayerEmbed, never HTML5 audio
      if (isYouTubeTrack(currentTrackRef.current)) {
        return;
      }
      setIsPlaying(state.isPlaying);
      setIsLoading(state.isLoading);
      setCurrentTime(state.currentTime);
      if (state.duration > 0) {
        setDuration(state.duration);
      }
      setError(state.error);
    });

    const unEnded = audioProvider.onEnded?.(() => {
      playNextRef.current();
    });

    return () => {
      unsubscribe();
      unEnded?.();
      audioProvider.cleanup();
    };
  }, []);

  // Synchronize MediaSession Playback State
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
      } catch {}
    }
  }, [isPlaying]);

  // Synchronize MediaSession Position State (throttled ~1s) for mobile lockscreen scrubber
  useEffect(() => {
    if (typeof window === "undefined" || !("mediaSession" in navigator)) return;
    const now = Date.now();
    if (now - lastMediaPosUpdateRef.current < 900) return;
    lastMediaPosUpdateRef.current = now;

    if (
      typeof navigator.mediaSession.setPositionState === "function" &&
      duration > 0 &&
      Number.isFinite(duration) &&
      Number.isFinite(currentTime)
    ) {
      try {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: 1,
          position: Math.max(0, Math.min(currentTime, duration)),
        });
      } catch {}
    }
  }, [currentTime, duration, isPlaying]);

  // Synchronize MediaSession Metadata for Lockscreen & Bluetooth (both YouTube and Catalog)
  useEffect(() => {
    if (typeof window === "undefined" || !("mediaSession" in navigator) || !currentTrack) return;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album || "Musically Hi-Fi",
        artwork: [
          { src: currentTrack.artwork, sizes: "96x96", type: "image/jpeg" },
          { src: currentTrack.artwork, sizes: "128x128", type: "image/jpeg" },
          { src: currentTrack.artwork, sizes: "192x192", type: "image/jpeg" },
          { src: currentTrack.artwork, sizes: "512x512", type: "image/jpeg" },
        ],
      });
    } catch (e) {
      console.warn("MediaSession metadata update error:", e);
    }
  }, [currentTrack]);

  // Fetch user likes from server (clear on logout)
  useEffect(() => {
    if (!user) {
      setLikedTrackIds(new Set());
      return;
    }
    async function loadLikes() {
      try {
        const res = await fetch("/api/library/likes");
        const data = await res.json();
        if (data.likedTracks && Array.isArray(data.likedTracks)) {
          setLikedTrackIds(new Set(data.likedTracks.map((t: Track) => t.id)));
        }
      } catch (e) {
        console.warn("Could not load initial likes", e);
      }
    }
    loadLikes();
  }, [user]);

  // Log track play to history when track starts playing
  const logPlay = useCallback(
    async (track: Track) => {
      try {
        await fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ track }),
        });
      } catch {
        // non-blocking
      }
    },
    []
  );

  const updatePlaybackTime = useCallback((time: number, totalDuration?: number) => {
    setCurrentTime(time);
    if (totalDuration && totalDuration > 0) {
      setDuration(totalDuration);
    }
  }, []);

  const setIsPlayingState = useCallback((playing: boolean) => {
    setIsPlaying(playing);
  }, []);

  const playTrack = useCallback(
    async (rawTrack: Track, newQueue?: Track[]) => {
      setError(null);
      const track = normalizeTrack(rawTrack);
      setCurrentTrack(track);

      const isYT = isYouTubeTrack(track);

      if (newQueue && newQueue.length > 0) {
        setQueue(newQueue.map(normalizeTrack));
        const idx = newQueue.findIndex((t) => t.id === track.id);
        setCurrentIndex(idx >= 0 ? idx : 0);
      } else {
        const existingIdx = queue.findIndex((t) => t.id === track.id);
        if (existingIdx !== -1) {
          setCurrentIndex(existingIdx);
        } else {
          setQueue((prev) => [track, ...prev]);
          setCurrentIndex(0);
        }
      }

      if (isYT) {
        if (providerRef.current) {
          try {
            providerRef.current.pause();
            providerRef.current.clearError?.();
          } catch {}
        }
        setError(null);
        setIsPlaying(true);
        setIsLoading(false);
        setDuration(track.duration || 210);
        setCurrentTime(0);

        if (typeof window !== "undefined" && (window as any).__sonora_yt_player) {
          try {
            if (track.youtubeId) {
              (window as any).__sonora_yt_player.loadVideoById?.(track.youtubeId);
            }
            (window as any).__sonora_yt_player.playVideo?.();
          } catch (e) {
            console.warn("YouTube play trigger error:", e);
          }
        }
      } else {
        if (typeof window !== "undefined" && (window as any).__sonora_yt_player) {
          try {
            (window as any).__sonora_yt_player.pauseVideo?.();
          } catch {}
        }
        if (providerRef.current) {
          await providerRef.current.loadTrack(track);
          await providerRef.current.play();
        }
      }
      logPlay(track);
    },
    [queue, logPlay]
  );

  const togglePlay = useCallback(async () => {
    setError(null);
    if (!currentTrack && queue.length > 0) {
      await playTrack(queue[0]);
      return;
    }
    if (!currentTrack) return;

    const isYT = isYouTubeTrack(currentTrack);

    // Handle YouTube track playback toggle cleanly without triggering HTML5 audio
    if (isYT) {
      if (providerRef.current) {
        try {
          providerRef.current.pause();
          providerRef.current.clearError?.();
        } catch {}
      }
      setError(null);

      if (typeof window !== "undefined" && (window as any).__sonora_yt_player) {
        try {
          if (isPlaying) {
            (window as any).__sonora_yt_player.pauseVideo?.();
            setIsPlaying(false);
          } else {
            (window as any).__sonora_yt_player.playVideo?.();
            setIsPlaying(true);
          }
        } catch {
          setIsPlaying((prev) => !prev);
        }
      } else {
        setIsPlaying((prev) => !prev);
      }
      return;
    }

    // Handle HTML5 audio playback
    if (!providerRef.current) return;
    if (isPlaying) {
      providerRef.current.pause();
    } else {
      if (currentTime === 0) {
        await providerRef.current.loadTrack(currentTrack);
      }
      await providerRef.current.play();
    }
  }, [isPlaying, currentTrack, queue, currentTime, playTrack]);

  const playNext = useCallback(async () => {
    const q = queueRef.current;
    const rep = repeatModeRef.current;
    const curTrk = currentTrackRef.current;
    const curIdx = currentIndexRef.current;
    const shuf = shuffleRef.current;

    if (q.length === 0) return;

    // Case 1: Repeat Single Track ("one")
    if (rep === "one" && curTrk) {
      if (isYouTubeTrack(curTrk)) {
        if (typeof window !== "undefined" && (window as any).__sonora_yt_player) {
          try {
            (window as any).__sonora_yt_player.seekTo?.(0, true);
            (window as any).__sonora_yt_player.playVideo?.();
            setIsPlaying(true);
          } catch {}
        }
      } else if (providerRef.current) {
        providerRef.current.seek(0);
        await providerRef.current.play();
        setIsPlaying(true);
      }
      return;
    }

    // Determine next track index
    let nextIdx: number;
    if (shuf) {
      if (q.length > 1) {
        do {
          nextIdx = Math.floor(Math.random() * q.length);
        } while (nextIdx === curIdx && q.length > 1);
      } else {
        nextIdx = 0;
      }
    } else {
      nextIdx = curIdx + 1;
      if (nextIdx >= q.length) {
        if (rep === "all") {
          // Loop back to beginning of playlist
          nextIdx = 0;
        } else {
          setIsPlaying(false);
          return;
        }
      }
    }

    const nextTrack = q[nextIdx];
    if (nextTrack) {
      setCurrentIndex(nextIdx);

      // If nextTrack is the same song (e.g. 1-song playlist with repeat 'all')
      if (curTrk && nextTrack.id === curTrk.id) {
        if (isYouTubeTrack(nextTrack)) {
          if (typeof window !== "undefined" && (window as any).__sonora_yt_player) {
            try {
              (window as any).__sonora_yt_player.seekTo?.(0, true);
              (window as any).__sonora_yt_player.playVideo?.();
              setIsPlaying(true);
            } catch {}
          }
        } else if (providerRef.current) {
          providerRef.current.seek(0);
          await providerRef.current.play();
          setIsPlaying(true);
        }
      } else {
        await playTrack(nextTrack);
      }
    }
  }, [playTrack]);

  playNextRef.current = playNext;

  const seek = useCallback((seconds: number) => {
    setCurrentTime(seconds);
    if (isYouTubeTrack(currentTrack)) {
      if (typeof window !== "undefined" && (window as any).__sonora_yt_player) {
        try {
          (window as any).__sonora_yt_player.seekTo?.(seconds, true);
        } catch {}
      }
    } else if (providerRef.current) {
      providerRef.current.seek(seconds);
    }
  }, [currentTrack]);

  const playPrevious = useCallback(async () => {
    if (queue.length === 0) return;

    if (currentTime > 3) {
      seek(0);
      return;
    }

    let prevIdx = currentIndex - 1;
    if (prevIdx < 0) {
      prevIdx = repeatMode === "all" ? queue.length - 1 : 0;
    }

    const prevTrack = queue[prevIdx];
    if (prevTrack) {
      setCurrentIndex(prevIdx);
      await playTrack(prevTrack);
    }
  }, [currentTime, currentIndex, queue, repeatMode, playTrack, seek]);

  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(val, 1));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    if (providerRef.current) {
      providerRef.current.setVolume(clamped);
    }
    if (typeof window !== "undefined" && (window as any).__sonora_yt_player) {
      try {
        (window as any).__sonora_yt_player.setVolume?.(clamped * 100);
      } catch {}
    }
  }, []);

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (providerRef.current) {
      providerRef.current.setMuted(nextMuted);
      if (!nextMuted) {
        providerRef.current.setVolume(volume || 0.5);
      }
    }
    if (typeof window !== "undefined" && (window as any).__sonora_yt_player) {
      try {
        if (nextMuted) {
          (window as any).__sonora_yt_player.mute?.();
        } else {
          (window as any).__sonora_yt_player.unMute?.();
        }
      } catch {}
    }
  }, [isMuted, volume]);

  const toggleShuffle = useCallback(() => {
    const next = !shuffle;
    setShuffle(next);
    toast(next ? "Shuffle enabled" : "Shuffle disabled", "info");
  }, [shuffle, toast]);

  const cycleRepeat = useCallback(() => {
    const next: RepeatMode = repeatMode === "off" ? "all" : repeatMode === "all" ? "one" : "off";
    const label =
      next === "all"
        ? "Repeat all enabled"
        : next === "one"
        ? "Repeat current track enabled"
        : "Repeat disabled";
    setRepeatMode(next);
    toast(label, "info");
  }, [repeatMode, toast]);

  const addToQueue = useCallback(
    (track: Track) => {
      setQueue((prev) => [...prev, track]);
      toast(`Added "${track.title}" to queue`);
    },
    [toast]
  );

  const playNextInQueue = useCallback(
    (track: Track) => {
      setQueue((prev) => {
        const copy = [...prev];
        copy.splice(currentIndex + 1, 0, track);
        return copy;
      });
      toast(`Playing "${track.title}" next`);
    },
    [currentIndex, toast]
  );

  const removeFromQueue = useCallback(
    (indexToRemove: number) => {
      setQueue((prev) => prev.filter((_, idx) => idx !== indexToRemove));
      if (indexToRemove < currentIndex) {
        setCurrentIndex((prev) => prev - 1);
      }
    },
    [currentIndex]
  );

  const clearQueue = useCallback(() => {
    if (currentTrack) {
      setQueue([currentTrack]);
      setCurrentIndex(0);
    } else {
      setQueue([]);
      setCurrentIndex(-1);
    }
    toast("Queue cleared", "info");
  }, [currentTrack, toast]);

  const toggleLike = useCallback(
    async (track: Track) => {
      const wasLiked = likedTrackIds.has(track.id);

      // Optimistic update
      setLikedTrackIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) {
          next.delete(track.id);
        } else {
          next.add(track.id);
        }
        return next;
      });

      toast(
        wasLiked ? `Removed "${track.title}" from Liked Songs` : `Added "${track.title}" to Liked Songs`,
        "success"
      );

      try {
        const res = await fetch("/api/library/likes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ track }),
        });
        const data = await res.json();
        if (data.likedTracks) {
          setLikedTrackIds(new Set(data.likedTracks.map((t: Track) => t.id)));
        }
      } catch (err) {
        console.error("Toggle like error:", err);
      }
    },
    [likedTrackIds, toast]
  );

  const isLiked = useCallback(
    (trackId: string) => {
      return likedTrackIds.has(trackId);
    },
    [likedTrackIds]
  );

  const playPlaylist = useCallback(
    async (tracks: Track[], startIndex = 0) => {
      if (!tracks || tracks.length === 0) return;
      setQueue(tracks);
      const safeIndex = Math.max(0, Math.min(startIndex, tracks.length - 1));
      setCurrentIndex(safeIndex);
      await playTrack(tracks[safeIndex], tracks);
    },
    [playTrack]
  );

  // Global Keyboard Shortcuts (Desktop Spotify Experience)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight" && e.shiftKey) {
        e.preventDefault();
        playNext();
      } else if (e.code === "ArrowLeft" && e.shiftKey) {
        e.preventDefault();
        playPrevious();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        seek(Math.min(duration, currentTime + 5));
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        seek(Math.max(0, currentTime - 5));
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        setVolume(Math.min(1, volume + 0.05));
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        setVolume(Math.max(0, volume - 0.05));
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        toggleShuffle();
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        cycleRepeat();
      } else if (e.key.toLowerCase() === "l" && currentTrack) {
        e.preventDefault();
        toggleLike(currentTrack);
      } else if (e.key === "Escape" && isExpanded) {
        e.preventDefault();
        setIsExpanded(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    togglePlay,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    currentTrack,
    isExpanded,
    currentTime,
    duration,
    volume,
  ]);

  // Keep live action refs updated so MediaSession handlers never tear down mid-playback
  togglePlayRef.current = togglePlay;
  playPreviousRef.current = playPrevious;
  seekRef.current = seek;

  // Register Hardware Media Keys & Mobile Lockscreen Controls once via stable refs
  useEffect(() => {
    if (typeof window === "undefined" || !("mediaSession" in navigator)) return;

    const setHandler = (
      action: MediaSessionAction,
      handler: ((details: MediaSessionActionDetails) => void) | null
    ) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {}
    };

    setHandler("play", () => {
      if (!isPlayingRef.current) {
        togglePlayRef.current();
      }
    });
    setHandler("pause", () => {
      if (isPlayingRef.current) {
        togglePlayRef.current();
      }
    });
    setHandler("previoustrack", () => {
      playPreviousRef.current();
    });
    setHandler("nexttrack", () => {
      playNextRef.current();
    });
    setHandler("seekto", (details) => {
      if (details && typeof details.seekTime === "number") {
        seekRef.current(details.seekTime);
      }
    });
    setHandler("seekbackward", (details) => {
      const offset = details?.seekOffset || 10;
      seekRef.current(Math.max(0, currentTimeRef.current - offset));
    });
    setHandler("seekforward", (details) => {
      const offset = details?.seekOffset || 10;
      seekRef.current(Math.min(durationRef.current || Infinity, currentTimeRef.current + offset));
    });
    setHandler("stop", () => {
      if (isPlayingRef.current) {
        togglePlayRef.current();
      }
    });

    return () => {
      const actions: MediaSessionAction[] = [
        "play",
        "pause",
        "previoustrack",
        "nexttrack",
        "seekto",
        "seekbackward",
        "seekforward",
        "stop",
      ];
      actions.forEach((act) => setHandler(act, null));
    };
  }, []);

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        isPlaying,
        isLoading,
        currentTime,
        duration,
        volume,
        isMuted,
        shuffle,
        repeatMode,
        queue,
        currentIndex,
        isExpanded,
        likedTrackIds,
        error,
        audioQuality,
        setAudioQuality,
        playTrack,
        togglePlay,
        playNext,
        playPrevious,
        seek,
        setVolume,
        toggleMute,
        toggleShuffle,
        cycleRepeat,
        addToQueue,
        playNextInQueue,
        removeFromQueue,
        clearQueue,
        toggleLike,
        isLiked,
        setIsExpanded,
        playPlaylist,
        updatePlaybackTime,
        setIsPlayingState,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error("usePlayer must be used within a PlayerProvider");
  }
  return context;
}
