export interface Track {
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  album: string;
  albumId?: string;
  duration: number; // in seconds
  audioUrl: string;
  artwork: string;
  genre?: string;
  year?: number;
  provider?: 'licensed' | 'jamendo' | 'archive' | 'sample' | 'youtube' | 'audius';
  youtubeId?: string;
  license?: string;
  plays?: number;
  addedAt?: string;
}

export interface Playlist {
  id: string;
  _id?: string;
  userId: string;
  userName?: string;
  name: string;
  description?: string;
  artwork?: string;
  tracks: Track[];
  isPublic?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  artwork: string;
  releaseYear: number;
  genre: string;
  tracks: Track[];
}

export interface Artist {
  id: string;
  name: string;
  avatar: string;
  banner?: string;
  bio?: string;
  genres: string[];
  monthlyListeners: number;
  topTracks: Track[];
  albums: Album[];
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  username: string;
  email: string;
  profileImage?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserLibrary {
  userId: string;
  likedTracks: Track[];
  savedAlbums: string[];
  followedArtists: string[];
}

export interface ListeningHistoryEntry {
  id?: string;
  userId: string;
  track: Track;
  lastPlayedAt: string;
  playbackPosition?: number;
}

export interface UserPreferences {
  userId: string;
  theme: 'dark' | 'amoled';
  volume: number;
  shuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  preferredGenres: string[];
}

export type RepeatMode = 'off' | 'all' | 'one';

