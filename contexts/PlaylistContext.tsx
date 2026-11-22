"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Playlist, Track } from "@/lib/types";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { AddToPlaylistModal } from "@/components/playlist/AddToPlaylistModal";
import { CreatePlaylistModal } from "@/components/playlist/CreatePlaylistModal";

interface PlaylistContextType {
  playlists: Playlist[];
  isLoading: boolean;
  activeTrackForModal: Track | null;
  openAddToPlaylist: (track: Track) => void;
  closeAddToPlaylist: () => void;
  openCreatePlaylist: () => void;
  refreshPlaylists: () => Promise<void>;
  addTrackToPlaylist: (playlistId: string, track: Track) => Promise<boolean>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<boolean>;
  createPlaylist: (name: string, description?: string) => Promise<Playlist | null>;
}

const PlaylistContext = createContext<PlaylistContextType | undefined>(undefined);

export function PlaylistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTrackForModal, setActiveTrackForModal] = useState<Track | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const refreshPlaylists = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/playlists");
      const data = await res.json();
      if (data.playlists) {
        setPlaylists(data.playlists);
      }
    } catch (err) {
      console.error("Failed to load playlists:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setPlaylists([]);
      return;
    }
    refreshPlaylists();
  }, [user, refreshPlaylists]);

  const openAddToPlaylist = useCallback((track: Track) => {
    setActiveTrackForModal(track);
  }, []);

  const closeAddToPlaylist = useCallback(() => {
    setActiveTrackForModal(null);
  }, []);

  const openCreatePlaylist = useCallback(() => {
    setIsCreateModalOpen(true);
  }, []);

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, track: Track): Promise<boolean> => {
      try {
        const targetPlaylist = playlists.find((p) => p.id === playlistId);
        if (!targetPlaylist) return false;

        const alreadyHas = targetPlaylist.tracks?.some((t) => t.id === track.id);
        if (alreadyHas) {
          toast(`"${track.title}" is already in "${targetPlaylist.name}"`, "info");
          return false;
        }

        const updatedTracks = [...(targetPlaylist.tracks || []), track];

        // Optimistic UI update
        setPlaylists((prev) =>
          prev.map((p) => (p.id === playlistId ? { ...p, tracks: updatedTracks } : p))
        );

        toast(`Added "${track.title}" to "${targetPlaylist.name}"`, "success");

        const res = await fetch(`/api/playlists/${playlistId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tracks: updatedTracks }),
        });

        if (!res.ok) {
          throw new Error("Failed to persist track to playlist");
        }

        return true;
      } catch (err: any) {
        console.error("Error adding to playlist:", err);
        toast("Failed to add track to playlist", "error");
        refreshPlaylists();
        return false;
      }
    },
    [playlists, toast, refreshPlaylists]
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string): Promise<boolean> => {
      try {
        const targetPlaylist = playlists.find((p) => p.id === playlistId);
        if (!targetPlaylist) return false;

        const updatedTracks = (targetPlaylist.tracks || []).filter((t) => t.id !== trackId);

        setPlaylists((prev) =>
          prev.map((p) => (p.id === playlistId ? { ...p, tracks: updatedTracks } : p))
        );

        toast(`Removed track from "${targetPlaylist.name}"`, "info");

        await fetch(`/api/playlists/${playlistId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tracks: updatedTracks }),
        });

        return true;
      } catch (err) {
        console.error("Error removing from playlist:", err);
        refreshPlaylists();
        return false;
      }
    },
    [playlists, toast, refreshPlaylists]
  );

  const createPlaylist = useCallback(
    async (name: string, description?: string): Promise<Playlist | null> => {
      try {
        const res = await fetch("/api/playlists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description }),
        });
        const data = await res.json();
        if (data.playlist) {
          setPlaylists((prev) => [data.playlist, ...prev]);
          toast(`Playlist "${name}" created!`, "success");
          return data.playlist;
        }
        return null;
      } catch (err) {
        console.error("Error creating playlist:", err);
        toast("Failed to create playlist", "error");
        return null;
      }
    },
    [toast]
  );

  return (
    <PlaylistContext.Provider
      value={{
        playlists,
        isLoading,
        activeTrackForModal,
        openAddToPlaylist,
        closeAddToPlaylist,
        openCreatePlaylist,
        refreshPlaylists,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        createPlaylist,
      }}
    >
      {children}

      {/* Global Add-To-Playlist Modal */}
      <AddToPlaylistModal
        track={activeTrackForModal}
        isOpen={Boolean(activeTrackForModal)}
        onClose={closeAddToPlaylist}
        onOpenCreateNew={() => {
          closeAddToPlaylist();
          openCreatePlaylist();
        }}
      />

      {/* Global Create-Playlist Modal */}
      <CreatePlaylistModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={refreshPlaylists}
      />
    </PlaylistContext.Provider>
  );
}

export function usePlaylist() {
  const context = useContext(PlaylistContext);
  if (!context) {
    throw new Error("usePlaylist must be used within a PlaylistProvider");
  }
  return context;
}

