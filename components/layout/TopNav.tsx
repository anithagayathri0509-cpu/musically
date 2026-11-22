"use client";

import React, { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  User as UserIcon,
  LogOut,
  Heart,
  Sun,
  Moon,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

interface TopNavProps {
  onOpenAuth: (initialTab: "login" | "register") => void;
}

export function TopNav({ onOpenAuth }: TopNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-3.5 bg-[var(--nav-bg)] backdrop-blur-md border-b border-[var(--border-subtle)] transition-colors">
      {/* Navigation history controls & breadcrumb */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => router.back()}
          className="w-8 h-8 rounded-full bg-black/20 dark:bg-black/60 hover:bg-black/40 text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition border border-[var(--border-subtle)]"
          title="Go back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={() => router.forward()}
          className="w-8 h-8 rounded-full bg-black/20 dark:bg-black/60 hover:bg-black/40 text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition border border-[var(--border-subtle)]"
          title="Go forward"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Current breadcrumb indicator */}
        <span className="ml-2 text-xs uppercase font-semibold tracking-widest text-[var(--text-subdued)] hidden sm:inline">
          {pathname === "/"
            ? "Overview"
            : pathname.replace("/", "").replace(/-/g, " ")}
        </span>
      </div>

      {/* Right Controls: Theme Toggle + User profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] text-[#facc15] hover:shadow-[0_0_12px_rgba(250,204,21,0.4)] transition hover:scale-105 active:scale-95"
          title={`Switch to ${isDark ? "Light" : "Dark"} mode`}
          aria-label="Toggle Dark and Light theme"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-300 drop-shadow-[0_0_8px_rgba(253,224,71,0.85)]" />
          ) : (
            <Moon className="w-4 h-4 text-amber-600" />
          )}
        </button>

        {user ? (
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-2 p-1 pr-2.5 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] hover:border-[#facc15]/40 transition group shadow-sm"
            >
              <div className="w-7 h-7 rounded-full overflow-hidden bg-gradient-to-tr from-amber-400 to-yellow-200 relative flex items-center justify-center text-xs font-bold text-black shadow-[0_0_8px_rgba(250,204,21,0.4)]">
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-4 h-4 text-black" />
                )}
              </div>
              <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)] max-w-[90px] sm:max-w-[120px] truncate">
                {user.name}
              </span>
            </button>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setIsDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-52 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100 backdrop-blur-xl">
                  <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
                    <p className="text-xs text-[var(--text-subdued)]">Signed in as</p>
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      @{user.username}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      router.push("/profile");
                    }}
                    className="w-full text-left px-3 py-2 text-xs sm:text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[#facc15] flex items-center gap-2 transition"
                  >
                    <UserIcon className="w-4 h-4 text-[#facc15]" />
                    Profile & Settings
                  </button>
                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      router.push("/library");
                    }}
                    className="w-full text-left px-3 py-2 text-xs sm:text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[#00f0ff] flex items-center gap-2 transition"
                  >
                    <Heart className="w-4 h-4 text-[#00f0ff]" />
                    Your Library
                  </button>
                  <button
                    onClick={async () => {
                      setIsDropdownOpen(false);
                      await logout();
                    }}
                    className="w-full text-left px-3 py-2 text-xs sm:text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 flex items-center gap-2 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    Log out
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => onOpenAuth("register")}
              className="px-2.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              Sign up
            </button>
            <button
              onClick={() => onOpenAuth("login")}
              className="px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full neon-gradient-gold text-black font-bold text-xs sm:text-sm transition hover:scale-105 active:scale-95 shadow-[0_0_15px_rgba(250,204,21,0.4)]"
            >
              Log in
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
