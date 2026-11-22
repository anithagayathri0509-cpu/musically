"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  Library,
  PlusSquare,
  Heart,
  Clock,
  Radio,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Globe,
  Lock,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlaylist } from "@/contexts/PlaylistContext";
import { PlaylistCover } from "@/components/playlist/PlaylistCover";

interface SidebarProps {
  onCreatePlaylistClick: () => void;
}

export function Sidebar({ onCreatePlaylistClick }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { playlists, openCreatePlaylist } = usePlaylist();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navLinks = [
    { name: "Home", href: "/", icon: Home },
    { name: "Search", href: "/search", icon: Search },
    { name: "Your Library", href: "/library", icon: Library },
  ];

  const libraryLinks = [
    { name: "Liked Songs", href: "/liked", icon: Heart, iconColor: "text-[#00f0ff]" },
    { name: "Recently Played", href: "/history", icon: Clock, iconColor: "text-[#a855f7]" },
  ];

  return (
    <aside
      className={`hidden md:flex relative flex-col bg-[var(--bg-sidebar)] text-[var(--text-secondary)] transition-all duration-300 ease-in-out border-r border-[var(--border-subtle)] select-none h-full ${
        isCollapsed ? "w-[72px]" : "w-[260px] min-w-[260px]"
      }`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 py-5">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl neon-gradient-gold flex items-center justify-center text-black shadow-[0_0_15px_rgba(250,204,21,0.4)] group-hover:scale-105 transition-transform">
            <Radio className="w-5 h-5 text-black stroke-[2.5]" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-lg text-[var(--text-primary)] tracking-tight flex items-center gap-1.5">
                Sonora
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#facc15]/20 text-[#facc15] border border-[#facc15]/30">
                  Gold
                </span>
              </span>
              <span className="text-[11px] text-[var(--text-subdued)]">Hi-Fi Audio Stream</span>
            </div>
          )}
        </Link>

        {/* Collapse toggle */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-[var(--text-subdued)] hover:text-[var(--text-primary)] p-1 rounded-full hover:bg-[var(--bg-card)] transition"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Unified Single Scroll Area for entire sidebar content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-none px-2 space-y-4">
        {/* Main Navigation */}
        <nav className="space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-4 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-[var(--bg-card)] text-[#facc15] shadow-[0_0_12px_rgba(250,204,21,0.15)] border border-[#facc15]/20 font-semibold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
                } ${isCollapsed ? "justify-center px-0" : ""}`}
                title={isCollapsed ? item.name : undefined}
              >
                <Icon className={`w-5 h-5 ${isActive ? "text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]" : ""}`} />
                {!isCollapsed && <span>{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="border-t border-[var(--border-subtle)]" />

        {/* Library Section Actions */}
        <div className="space-y-1">
          <button
            onClick={onCreatePlaylistClick || openCreatePlaylist}
            className={`w-full flex items-center gap-4 px-3 py-2 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors ${
              isCollapsed ? "justify-center px-0" : ""
            }`}
            title="Create Playlist"
          >
            <div className="w-6 h-6 rounded bg-[#facc15]/20 text-[#facc15] flex items-center justify-center border border-[#facc15]/40 shadow-[0_0_8px_rgba(250,204,21,0.2)]">
              <PlusSquare className="w-4 h-4" />
            </div>
            {!isCollapsed && <span>Create Playlist</span>}
          </button>

          {libraryLinks.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-4 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-[var(--bg-card)] text-[#facc15] font-semibold border border-[#facc15]/20"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
                } ${isCollapsed ? "justify-center px-0" : ""}`}
                title={isCollapsed ? item.name : undefined}
              >
                <Icon className={`w-5 h-5 ${item.iconColor} drop-shadow-[0_0_6px_currentColor]`} />
                {!isCollapsed && <span>{item.name}</span>}
              </Link>
            );
          })}
        </div>

        {/* Playlists Section */}
        {!isCollapsed && (
          <div className="pt-2">
            <div className="border-t border-[var(--border-subtle)] pt-3 mb-2 flex items-center justify-between px-2">
              <span className="text-[11px] font-bold text-[var(--text-subdued)] uppercase tracking-wider">
                Your Playlists
              </span>
              {user && (
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-[#facc15]/10 text-[#facc15] border border-[#facc15]/20">
                  {playlists.length}
                </span>
              )}
            </div>

            <div className="space-y-1">
              {user ? (
                playlists.length > 0 ? (
                  playlists.map((pl) => {
                    const isActive = pathname === `/playlist/${pl.id}`;
                    return (
                      <Link
                        key={pl.id}
                        href={`/playlist/${pl.id}`}
                        className={`flex items-center gap-2.5 p-1.5 rounded-xl text-xs truncate transition-all ${
                          isActive
                            ? "text-[#facc15] font-semibold bg-[#facc15]/10 border border-[#facc15]/20 shadow-sm"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
                        }`}
                        title={pl.name}
                      >
                        <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-white/10 shadow-sm">
                          <PlaylistCover
                            tracks={pl.tracks}
                            artwork={pl.artwork}
                            name={pl.name}
                            iconClassName="w-4 h-4"
                          />
                        </div>
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="truncate font-semibold text-[13px]">{pl.name}</span>
                          <span className="text-[10px] text-[var(--text-subdued)] flex items-center gap-1.5">
                            {pl.isPublic ? (
                              <span className="flex items-center gap-0.5 text-[#00f0ff]">
                                <Globe className="w-2.5 h-2.5" /> Public
                              </span>
                            ) : (
                              <span className="flex items-center gap-0.5 text-amber-400">
                                <Lock className="w-2.5 h-2.5" /> Private
                              </span>
                            )}
                            <span>•</span>
                            <span>{pl.tracks?.length || 0} tracks</span>
                          </span>
                        </div>
                      </Link>
                    );
                  })
                ) : (
                  <div className="px-2 py-4 text-xs text-[var(--text-subdued)] text-center">
                    <p>No playlists yet.</p>
                    <button
                      onClick={openCreatePlaylist}
                      className="mt-2 text-xs text-[#facc15] hover:underline font-medium"
                    >
                      + Create your first
                    </button>
                  </div>
                )
              ) : (
                <div className="px-2.5 py-3 rounded-xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)] text-center">
                  <p className="text-xs text-[var(--text-subdued)] mb-2">
                    Sign in to view and create playlists
                  </p>
                  <Link
                    href="/login"
                    className="inline-block px-3 py-1 rounded-full text-xs font-semibold neon-gradient-gold text-black shadow-sm hover:scale-105 transition"
                  >
                    Log In
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer / Quality status */}
      {!isCollapsed && (
        <div className="p-3 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-subdued)] flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[#facc15]">
            <Sparkles className="w-3 h-3 drop-shadow-[0_0_4px_#facc15]" />
            Hi-Fi Audio Core
          </span>
          <span className="font-mono uppercase text-[#00f0ff]">320kbps</span>
        </div>
      )}
    </aside>
  );
}
