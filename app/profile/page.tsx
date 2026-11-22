"use client";

import React, { useState, useEffect } from "react";
import { User, Settings, Sliders, LogOut, Check, Sun, Moon, Download, Smartphone } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { useTheme } from "@/contexts/ThemeContext";
import { UserPreferences } from "@/lib/types";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { isDark, setTheme } = useTheme();
  const [preferences, setPreferences] = useState<UserPreferences>({
    userId: "",
    theme: "dark",
    volume: 0.8,
    shuffle: false,
    repeatMode: "off",
    preferredGenres: ["Synthwave", "Lo-Fi", "Electronic"],
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function loadPrefs() {
      try {
        const res = await fetch("/api/user/preferences");
        const data = await res.json();
        if (data.preferences) {
          setPreferences(data.preferences);
        }
      } catch (err) {
        console.error("Failed to load preferences", err);
      }
    }
    loadPrefs();
  }, [user]);

  const handleSavePrefs = async () => {
    try {
      await fetch("/api/user/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error("Failed to save preferences", err);
    }
  };

  const toggleGenre = (genre: string) => {
    setPreferences((prev) => {
      const exists = prev.preferredGenres.includes(genre);
      return {
        ...prev,
        preferredGenres: exists
          ? prev.preferredGenres.filter((g) => g !== genre)
          : [...prev.preferredGenres, genre],
      };
    });
  };

  const availableGenres = ["Synthwave", "Lo-Fi", "Electronic", "Ambient", "Indie Pop", "Jazz", "Rock"];

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-4xl space-y-6 sm:space-y-8">
      {/* Profile Header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 p-5 sm:p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-center sm:text-left shadow-lg">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-gradient-to-tr from-amber-400 to-yellow-200 flex items-center justify-center text-black shrink-0 border-2 border-[#facc15] shadow-[0_0_15px_rgba(250,204,21,0.4)]">
          {user?.profileImage ? (
            <img src={user.profileImage} alt={user.name} className="w-full h-full object-cover" />
          ) : (
            <User className="w-10 h-10 sm:w-12 sm:h-12 text-black" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <span className="text-xs uppercase font-extrabold tracking-wider text-[#facc15]">
            Profile
          </span>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[var(--text-primary)] truncate">
            {user?.name || "Music Explorer"}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            @{user?.username || "guest"} • {user?.email || "Guest listening session"}
          </p>
        </div>

        {user && (
          <button
            onClick={() => logout()}
            className="px-4 py-2 rounded-full border border-red-500/30 hover:border-red-500 text-xs font-semibold text-red-400 hover:text-red-300 transition flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Log out
          </button>
        )}
      </div>

      {/* Theme Selection Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-4 shadow-lg">
        <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
          <span>Appearance & Theme</span>
        </h3>
        <p className="text-xs text-[var(--text-secondary)]">
          Choose between Dark Obsidian mode or Radiant Clean Light mode.
        </p>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 pt-1">
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition ${
              isDark
                ? "bg-[#0a0a0d] border-[#facc15] text-[#facc15] shadow-[0_0_15px_rgba(250,204,21,0.3)]"
                : "bg-black/30 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <Moon className="w-6 h-6" />
            <span className="font-semibold text-xs sm:text-sm">Dark Theme</span>
            <span className="text-[10px] text-[var(--text-subdued)]">Deep Obsidian & Glowing Gold</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition ${
              !isDark
                ? "bg-white border-[#eab308] text-[#ca8a04] shadow-[0_0_15px_rgba(234,179,8,0.3)]"
                : "bg-white/5 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <Sun className="w-6 h-6" />
            <span className="font-semibold text-xs sm:text-sm">Light Theme</span>
            <span className="text-[10px] text-[var(--text-subdued)]">Crisp Pearl & Golden Yellow</span>
          </button>
        </div>
      </div>

      {/* PWA Mobile Installation Section */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold">
            <Smartphone className="w-5 h-5 text-[#facc15]" />
            <h2>Mobile App & Offline Playback</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(new Event("sonora:open-install"));
              }
            }}
            className="px-4 py-2 rounded-full neon-gradient-gold text-black text-xs font-bold shadow-[0_0_12px_rgba(250,204,21,0.5)] hover:scale-105 active:scale-95 transition flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Install App</span>
          </button>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Install Musically directly onto your phone or desktop. Enjoy a fullscreen standalone experience with lockscreen media controls, background audio playback, and ultra-fast cached navigation.
        </p>
      </div>

      {/* Preferences Section */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold">
            <Sliders className="w-5 h-5 text-[#facc15]" />
            <h2>Listening Preferences</h2>
          </div>
          {saved && (
            <span className="text-xs text-[#facc15] flex items-center gap-1 font-semibold animate-in fade-in">
              <Check className="w-4 h-4" /> Saved!
            </span>
          )}
        </div>

        {/* Preferred Genres Selection */}
        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2 uppercase tracking-wider">
            Favorite Genres (Powers Recommendations)
          </label>
          <div className="flex flex-wrap gap-2">
            {availableGenres.map((g) => {
              const active = preferences.preferredGenres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    active
                      ? "neon-gradient-gold text-black shadow-sm"
                      : "bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={handleSavePrefs}
            className="px-6 py-2.5 rounded-full neon-gradient-gold text-black font-bold text-xs sm:text-sm hover:scale-105 active:scale-95 transition shadow-[0_0_15px_rgba(250,204,21,0.4)]"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
