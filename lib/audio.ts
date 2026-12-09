import { Track } from "./types";

/**
 * Universal YouTube Track Detection
 */
export function isYouTubeTrack(track?: Track | null): boolean {
  if (!track) return false;
  if (track.provider === "youtube") return true;
  if (Boolean(track.youtubeId)) return true;
  if (typeof track.id === "string" && track.id.startsWith("yt-")) return true;
  if (
    typeof track.audioUrl === "string" &&
    (track.audioUrl.includes("youtube.com") || track.audioUrl.includes("youtu.be"))
  )
    return true;
  return false;
}

/**
 * Extract YouTube Video ID from any track format
 */
export function extractYouTubeId(track?: Track | null): string | null {
  if (!track) return null;
  if (track.youtubeId) return track.youtubeId;
  if (typeof track.id === "string" && track.id.startsWith("yt-")) {
    return track.id.replace(/^yt-/, "");
  }
  if (typeof track.audioUrl === "string") {
    const match = track.audioUrl.match(/(?:v=|\/embed\/|youtu\.be\/|\/v\/)([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }
  return null;
}

export interface AudioPlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isLoading: boolean;
  error: string | null;
}

export type PlaybackListener = (state: AudioPlaybackState) => void;

/**
 * Standard Audio Provider Interface
 * Modular architecture allowing licensed streaming servers, CDNs, or custom authorized feeds.
 */
export interface IAudioProvider {
  id: string;
  name: string;
  loadTrack(track: Track): void | Promise<void>;
  play(): Promise<void>;
  pause(): void;
  seek(timeInSeconds: number): void;
  setVolume(volume: number): void;
  setMuted(muted: boolean): void;
  cleanup(): void;
  onStateChange(listener: PlaybackListener): () => void;
  onEnded?(listener: () => void): () => void;
  getState(): AudioPlaybackState;
  clearError?(): void;
}

/**
 * Licensed HTML5 Audio Provider
 * Compliantly plays licensed MP3/AAC/OGG streams with real buffering and metadata
 */
export class HTML5AudioProvider implements IAudioProvider {
  id = "html5-licensed";
  name = "Licensed HTML5 Audio Provider";
  private audio: HTMLAudioElement | null = null;
  private currentTrack: Track | null = null;
  private isSwitching = false;
  private listeners: Set<PlaybackListener> = new Set();
  private endedListeners: Set<() => void> = new Set();
  private state: AudioPlaybackState = {
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.8,
    isMuted: false,
    isLoading: false,
    error: null,
  };

  constructor() {
    if (typeof window !== "undefined") {
      this.initAudio();
    }
  }

  private initAudio() {
    if (this.audio) return;
    this.audio = new Audio();
    this.audio.preload = "auto";
    this.audio.volume = this.state.volume;
    (this.audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    this.audio.setAttribute("playsinline", "true");
    this.audio.setAttribute("webkit-playsinline", "true");
    this.audio.style.display = "none";
    if (typeof document !== "undefined" && document.body && !this.audio.parentNode) {
      document.body.appendChild(this.audio);
    }

    this.audio.addEventListener("loadstart", () => {
      this.updateState({ isLoading: true, error: null });
    });

    this.audio.addEventListener("canplay", () => {
      this.updateState({
        isLoading: false,
        duration: this.audio?.duration || this.currentTrack?.duration || 0,
      });
    });

    this.audio.addEventListener("timeupdate", () => {
      if (!this.audio) return;
      this.updateState({
        currentTime: this.audio.currentTime,
        duration: this.audio.duration || this.currentTrack?.duration || 0,
      });
    });

    this.audio.addEventListener("play", () => {
      this.isSwitching = false;
      this.updateState({ isPlaying: true, isLoading: false });
    });

    this.audio.addEventListener("playing", () => {
      this.isSwitching = false;
      this.updateState({ isPlaying: true, isLoading: false, error: null });
    });

    this.audio.addEventListener("pause", () => {
      // Ignore transient pause fired when swapping audio.src for auto-next in background
      if (this.isSwitching) return;
      this.updateState({ isPlaying: false });
    });

    this.audio.addEventListener("ended", () => {
      this.updateState({ isPlaying: false, currentTime: 0 });
      this.endedListeners.forEach((listener) => {
        try {
          listener();
        } catch (e) {
          console.error("Audio ended callback error:", e);
        }
      });
    });

    this.audio.addEventListener("error", () => {
      // Ignore HTML5 audio errors if audio has no src, or if current track is YouTube
      if (
        !this.audio?.src ||
        this.audio.src === window.location.href ||
        (this.currentTrack && isYouTubeTrack(this.currentTrack))
      ) {
        return;
      }
      const err = this.audio?.error;
      let message = "Audio playback failed";
      if (err) {
        if (err.code === 1) message = "Audio playback aborted";
        else if (err.code === 2) message = "Network error loading audio";
        else if (err.code === 3) message = "Audio decoding error";
        else if (err.code === 4) message = "Audio source not supported or unavailable";
      }
      this.updateState({ isPlaying: false, isLoading: false, error: message });
    });
  }

  private updateState(partial: Partial<AudioPlaybackState>) {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((listener) => listener(this.state));
  }

  clearError(): void {
    this.updateState({ error: null });
  }

  loadTrack(track: Track): void {
    if (typeof window === "undefined") return;
    this.initAudio();
    if (!this.audio) return;

    this.currentTrack = track;

    // Guard: YouTube tracks are exclusively handled by YouTube Player, never HTML5 audio
    if (isYouTubeTrack(track)) {
      this.isSwitching = false;
      if (this.audio) {
        try {
          this.audio.pause();
          this.audio.src = "";
          this.audio.currentTime = 0;
        } catch {}
      }
      this.updateState({ isLoading: false, isPlaying: false, error: null });
      return;
    }

    this.isSwitching = true;
    this.updateState({
      isLoading: true,
      error: null,
      currentTime: 0,
      duration: track.duration,
    });

    this.audio.src = track.audioUrl;
    this.audio.load();
  }

  async play(): Promise<void> {
    if (!this.audio) return;

    // Guard: Never play HTML5 audio on YouTube tracks
    if (this.currentTrack && isYouTubeTrack(this.currentTrack)) {
      return;
    }

    // Guard: Do not attempt to play if src is empty or is a YouTube URL
    if (
      !this.audio.src ||
      this.audio.src === window.location.href ||
      this.audio.src.includes("youtube.com") ||
      this.audio.src.includes("youtu.be")
    ) {
      return;
    }

    try {
      await this.audio.play();
      this.updateState({ isPlaying: true, error: null });
    } catch (err: unknown) {
      // Ignore AbortError caused by rapid switching or pause
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (this.currentTrack && isYouTubeTrack(this.currentTrack)) {
        return;
      }
      const msg = err instanceof Error ? err.message : "Playback auto-play prevented or failed";
      this.updateState({ isPlaying: false, error: msg });
    }
  }

  pause(): void {
    if (!this.audio) return;
    this.audio.pause();
    this.updateState({ isPlaying: false });
  }

  seek(timeInSeconds: number): void {
    if (!this.audio) return;
    const clamped = Math.max(0, Math.min(timeInSeconds, this.state.duration || Infinity));
    this.audio.currentTime = clamped;
    this.updateState({ currentTime: clamped });
  }

  setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(volume, 1));
    this.state.volume = clamped;
    if (this.audio) {
      this.audio.volume = clamped;
    }
    this.updateState({ volume: clamped, isMuted: clamped === 0 });
  }

  setMuted(muted: boolean): void {
    if (this.audio) {
      this.audio.muted = muted;
    }
    this.updateState({ isMuted: muted });
  }

  getState(): AudioPlaybackState {
    return { ...this.state };
  }

  onStateChange(listener: PlaybackListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  onEnded(listener: () => void): () => void {
    this.endedListeners.add(listener);
    return () => {
      this.endedListeners.delete(listener);
    };
  }

  cleanup(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.src = "";
      if (this.audio.parentNode) {
        this.audio.parentNode.removeChild(this.audio);
      }
      this.audio = null;
    }
    this.listeners.clear();
    this.endedListeners.clear();
  }
}

/**
 * Format helper for seconds to mm:ss
 */
export function formatDuration(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

