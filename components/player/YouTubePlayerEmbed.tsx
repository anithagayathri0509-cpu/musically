"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePlayer } from "@/contexts/PlayerContext";
import { useToast } from "@/contexts/ToastContext";
import { isYouTubeTrack, extractYouTubeId } from "@/lib/audio";
import { Minimize2, Maximize2, Video } from "lucide-react";

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
    __sonora_yt_player: any;
  }
}

export function YouTubePlayerEmbed() {
  const {
    currentTrack,
    isPlaying,
    volume,
    isMuted,
    isExpanded,
    playNext,
    updatePlaybackTime,
    setIsPlayingState,
    setIsExpanded,
  } = usePlayer();
  const { toast } = useToast();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const currentVideoIdRef = useRef<string | null>(null);
  const isSwitchingTrackRef = useRef<boolean>(false);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const playNextRef = useRef(playNext);
  playNextRef.current = playNext;

  const isApiReadyRef = useRef(false);
  const [isApiReady, setIsApiReady] = useState(false);
  const [isDockMinimized, setIsDockMinimized] = useState(false);
  const hasShownMobileBgNoticeRef = useRef(false);
  const wasPlayingBeforeHideRef = useRef(false);

  const isYT = isYouTubeTrack(currentTrack);
  const videoId = extractYouTubeId(currentTrack);

  // Load YouTube IFrame Player API once
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (window.YT && window.YT.Player) {
      setIsApiReady(true);
      return;
    }

    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    const firstScriptTag = document.getElementsByTagName("script")[0];
    firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);

    window.onYouTubeIframeAPIReady = () => {
      setIsApiReady(true);
    };
  }, []);

  // Initialize or update YouTube Player video ID
  useEffect(() => {
    if (!isApiReady) return;

    if (!isYT || !videoId) {
      if (playerRef.current) {
        try {
          playerRef.current.pauseVideo?.();
        } catch {}
      }
      return;
    }

    if (!playerRef.current) {
      const el = document.getElementById("youtube-player-element");
      if (!el) return;

      currentVideoIdRef.current = videoId;
      isSwitchingTrackRef.current = true;
      playerRef.current = new window.YT.Player("youtube-player-element", {
        height: "100%",
        width: "100%",
        videoId: videoId,
        playerVars: {
          autoplay: 1,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          origin: typeof window !== "undefined" ? window.location.origin : "",
        },
        events: {
          onReady: (event: any) => {
            window.__sonora_yt_player = event.target;
            event.target.setVolume(isMuted ? 0 : volume * 100);
            event.target.playVideo();
          },
          onStateChange: (event: any) => {
            // YT.PlayerState.PLAYING = 1, PAUSED = 2, BUFFERING = 3, CUED = 5, ENDED = 0
            if (event.data === 1) {
              isSwitchingTrackRef.current = false;
              setIsPlayingState(true);
            } else if (event.data === 2) {
              // Ignore transient paused states during track transitions
              if (!isSwitchingTrackRef.current) {
                setIsPlayingState(false);
              }
            } else if (event.data === 0) {
              isSwitchingTrackRef.current = false;
              playNextRef.current();
            }
          },
          onError: (event: any) => {
            console.warn("YouTube player error code:", event.data);
            if (event.data === 101 || event.data === 150) {
              toast("Playback disabled on external apps by owner. Playing next...", "error");
              playNextRef.current();
            }
          },
        },
      });
      window.__sonora_yt_player = playerRef.current;
    } else {
      if (currentVideoIdRef.current === videoId) {
        // Replay same video when repeat is active or same track clicked
        try {
          playerRef.current.seekTo?.(0, true);
          playerRef.current.playVideo?.();
          setIsPlayingState(true);
        } catch {}
      } else {
        currentVideoIdRef.current = videoId;
        isSwitchingTrackRef.current = true;
        try {
          window.__sonora_yt_player = playerRef.current;
          playerRef.current.loadVideoById(videoId);
          playerRef.current.playVideo?.();
          setIsPlayingState(true);
        } catch (err) {
          console.warn("YouTube player update error:", err);
        }
      }
    }
  }, [isApiReady, isYT, videoId, setIsPlayingState, toast]);

  // Synchronize Play / Pause from global player
  useEffect(() => {
    if (!playerRef.current || !isYT) return;
    try {
      if (isPlaying) {
        playerRef.current.playVideo?.();
      } else {
        playerRef.current.pauseVideo?.();
      }
    } catch {}
  }, [isPlaying, isYT]);

  // Synchronize Volume & Mute
  useEffect(() => {
    if (!playerRef.current || !isYT) return;
    try {
      if (isMuted) {
        playerRef.current.mute?.();
      } else {
        playerRef.current.unMute?.();
        playerRef.current.setVolume?.(volume * 100);
      }
    } catch {}
  }, [volume, isMuted, isYT]);

  // Synchronize playback timeline & scrubber
  useEffect(() => {
    if (!isYT || !isPlaying) return;
    const interval = setInterval(() => {
      if (playerRef.current && typeof playerRef.current.getCurrentTime === "function") {
        try {
          const curr = playerRef.current.getCurrentTime() || 0;
          const dur = playerRef.current.getDuration() || 0;
          updatePlaybackTime(curr, dur);
        } catch {}
      }
    }, 250);
    return () => clearInterval(interval);
  }, [isYT, isPlaying, updatePlaybackTime]);

  // Sync visibility changes honestly for YouTube embeds on mobile
  useEffect(() => {
    if (typeof document === "undefined") return;
    isApiReadyRef.current = isApiReady;

    const handleVisibilityChange = () => {
      if (!isYT || !playerRef.current) return;

      if (document.hidden && isPlayingRef.current) {
        wasPlayingBeforeHideRef.current = true;
        // Attempt playback continuation; mobile browsers pause cross-origin YouTube <video> iframes in background
        try {
          playerRef.current.playVideo?.();
        } catch {}

        // After short delay, check if mobile browser paused the YouTube iframe anyway
        setTimeout(() => {
          if (!document.hidden || !playerRef.current) return;
          try {
            const ytState = playerRef.current.getPlayerState?.();
            // State 1 = PLAYING, 3 = BUFFERING. Anything else means OS/YouTube paused it.
            if (ytState !== 1 && ytState !== 3) {
              setIsPlayingState(false);
            }
          } catch {}
        }, 800);
      } else if (!document.hidden) {
        const wasPlaying = wasPlayingBeforeHideRef.current;
        wasPlayingBeforeHideRef.current = false;
        if (wasPlaying) {
          try {
            const ytState = playerRef.current.getPlayerState?.();
            const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
            if (isMobile && ytState !== 1 && ytState !== 3 && !hasShownMobileBgNoticeRef.current) {
              hasShownMobileBgNoticeRef.current = true;
              toast(
                "Mobile browsers pause YouTube video streams when minimized or locked. Licensed MP3 tracks play in the background.",
                "info"
              );
            }
          } catch {}
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isYT, isApiReady, setIsPlayingState, toast]);

  return (
    <div
      ref={containerRef}
      className={`fixed transition-all duration-300 ease-in-out bg-[#0f0f0f] border border-[rgba(255,255,255,0.18)] rounded-2xl shadow-2xl overflow-hidden backdrop-blur-md ${
        !isYT
          ? "pointer-events-none opacity-0 -top-[9999px] -left-[9999px] w-1 h-1 z-0"
          : isExpanded
          ? "top-20 left-1/2 -translate-x-1/2 w-11/12 max-w-2xl h-64 sm:h-96 z-[60] shadow-black/90 opacity-100 pointer-events-auto"
          : isDockMinimized
          ? "bottom-16 right-2 w-[220px] h-[124px] z-0 pointer-events-none md:opacity-100 md:pointer-events-auto md:top-auto md:left-auto md:bottom-28 md:right-6 md:w-64 md:h-14 md:z-40"
          : "bottom-16 right-2 w-[220px] h-[124px] z-0 pointer-events-none md:opacity-100 md:pointer-events-auto md:top-auto md:left-auto md:bottom-28 md:right-6 md:w-80 lg:w-96 md:h-56 md:z-40"
      }`}
    >
      {/* Header Bar with YouTube Branding & Dock Controls */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#181818] border-b border-white/10 text-xs">
        <div className="flex items-center gap-1.5 text-white font-semibold truncate pr-2">
          <Video className="w-4 h-4 text-red-500 shrink-0" />
          <span className="truncate">Official YouTube Player</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded text-[#a0a0a0] hover:text-white hover:bg-white/10"
            title={isExpanded ? "Collapse full player" : "Expand into full player"}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          {!isExpanded && (
            <button
              onClick={() => setIsDockMinimized(!isDockMinimized)}
              className="p-1 rounded text-[#a0a0a0] hover:text-white hover:bg-white/10"
              title={isDockMinimized ? "Expand mini player" : "Minimize mini player"}
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Official YouTube Video Viewport */}
      <div
        className={`w-full h-[calc(100%-32px)] relative bg-black ${
          !isExpanded && isDockMinimized ? "hidden" : "block"
        }`}
      >
        <div id="youtube-player-element" className="w-full h-full" />
      </div>

      {/* Minimized label */}
      {!isExpanded && isDockMinimized && (
        <div className="flex items-center justify-between px-3 h-full">
          <span className="text-xs text-white truncate max-w-[180px]">
            {currentTrack?.title}
          </span>
          <span className="text-[10px] text-red-400 font-mono font-bold">PLAYING</span>
        </div>
      )}
    </div>
  );
}
