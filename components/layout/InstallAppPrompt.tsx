"use client";

import React, { useState, useEffect } from "react";
import { Download, X, Share, PlusSquare, Sparkles } from "lucide-react";

declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

export function InstallAppPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Check if already running as installed standalone PWA
    const isStandaloneMode =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(window.navigator.standalone);
    setIsStandalone(isStandaloneMode);

    if (isStandaloneMode) return;

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    // Check if user dismissed prompt recently
    const dismissedAt = localStorage.getItem("musically_pwa_dismissed");
    const isDismissed =
      dismissedAt && Date.now() - parseInt(dismissedAt, 10) < 1000 * 60 * 60 * 24 * 3; // 3 days

    // Handle standard Chromium PWA install prompt (Android / Chrome)
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!isDismissed) {
        setIsOpen(true);
      }
    };

    // Custom event to manually open install prompt from anywhere (e.g. profile page)
    const handleManualOpen = () => {
      setIsOpen(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("sonora:open-install", handleManualOpen);

    // If on iOS and not dismissed, show prompt after a short delay
    if (isIOSDevice && !isDismissed) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 3000);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
        window.removeEventListener("sonora:open-install", handleManualOpen);
      };
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("sonora:open-install", handleManualOpen);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === "accepted") {
        setIsOpen(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setIsOpen(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("musically_pwa_dismissed", Date.now().toString());
    }
  };

  if (!isOpen || isStandalone) return null;

  return (
    <div className="fixed bottom-28 md:bottom-24 left-3 right-3 sm:left-auto sm:right-6 sm:w-96 z-50 bg-[#121217]/95 backdrop-blur-xl border border-[var(--border-neon)] rounded-2xl p-4 shadow-[0_12px_40px_rgba(0,0,0,0.8)] text-white animate-in slide-in-from-bottom-5 duration-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-400 to-yellow-200 flex items-center justify-center text-black shrink-0 shadow-[0_0_12px_rgba(250,204,21,0.5)]">
            <Download className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
              <span>Install Musically App</span>
              <Sparkles className="w-3.5 h-3.5 text-[#facc15]" />
            </h4>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Fast, native audio streaming with background playback and offline caching.
            </p>
          </div>
        </div>

        <button
          onClick={handleDismiss}
          className="text-white/60 hover:text-white p-1 rounded-full hover:bg-white/10 transition shrink-0"
          title="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {isIOS ? (
        <div className="mt-3.5 pt-3 border-t border-white/10 text-xs text-[var(--text-secondary)] space-y-1.5">
          <p className="flex items-center gap-2 text-white font-medium">
            <span>To install on iPhone or iPad:</span>
          </p>
          <div className="flex items-center gap-2 text-[11px] bg-black/40 p-2 rounded-lg border border-white/5">
            <span>1. Tap the</span>
            <Share className="w-3.5 h-3.5 text-[#00f0ff]" />
            <span className="font-semibold text-white">Share</span>
            <span>button in Safari</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] bg-black/40 p-2 rounded-lg border border-white/5">
            <span>2. Tap</span>
            <PlusSquare className="w-3.5 h-3.5 text-[#facc15]" />
            <span className="font-semibold text-white">Add to Home Screen</span>
          </div>
        </div>
      ) : (
        <div className="mt-3.5 flex items-center justify-end gap-2 pt-2 border-t border-white/10">
          <button
            onClick={handleDismiss}
            className="px-3 py-1.5 text-xs text-[var(--text-subdued)] hover:text-white transition"
          >
            Not now
          </button>
          <button
            onClick={handleInstallClick}
            className="px-4 py-1.5 rounded-full neon-gradient-gold text-black text-xs font-bold shadow-[0_0_12px_rgba(250,204,21,0.5)] hover:scale-105 active:scale-95 transition flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Install Now</span>
          </button>
        </div>
      )}
    </div>
  );
}
