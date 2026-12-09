"use client";

import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";
import { MobileNav } from "./MobileNav";
import { GlobalAudioPlayer } from "@/components/player/GlobalAudioPlayer";
import { ExpandedPlayer } from "@/components/player/ExpandedPlayer";
import { YouTubePlayerEmbed } from "@/components/player/YouTubePlayerEmbed";
import { InstallAppPrompt } from "./InstallAppPrompt";
import { AuthModal } from "@/components/auth/AuthModal";
import { CommandPalette } from "@/components/search/CommandPalette";
import { usePlaylist } from "@/contexts/PlaylistContext";

export function MainLayout({ children }: { children: React.ReactNode }) {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const { openCreatePlaylist } = usePlaylist();

  const handleOpenAuth = (tab: "login" | "register") => {
    setAuthTab(tab);
    setIsAuthOpen(true);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[var(--bg-main)] select-none text-[var(--text-primary)]">
      {/* Top Body (Sidebar + Content View) */}
      <div className="flex flex-1 overflow-hidden relative z-10 bg-[var(--bg-main)]">
        {/* Sidebar */}
        <Sidebar onCreatePlaylistClick={openCreatePlaylist} />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-[var(--bg-main)] relative overflow-hidden">
          {/* Top Navbar */}
          <TopNav onOpenAuth={handleOpenAuth} />

          {/* Scrollable Viewport */}
          <main className="flex-1 overflow-y-auto relative pb-36 md:pb-8">{children}</main>
        </div>
      </div>

      {/* Persistent Bottom Global Player */}
      <GlobalAudioPlayer />

      {/* Mobile Responsive Navigation Bar */}
      <MobileNav />

      {/* Official YouTube Embedded Player */}
      <YouTubePlayerEmbed />

      {/* Quick Universal Command Palette Search */}
      <CommandPalette />

      {/* Expanded Fullscreen Player Modal */}
      <ExpandedPlayer />

      {/* PWA Mobile Installation Prompt */}
      <InstallAppPrompt />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        initialTab={authTab}
        onClose={() => setIsAuthOpen(false)}
      />
    </div>
  );
}
