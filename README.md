# Sonora — Premium Audio Streaming Platform
Spotify-Inspired High-Fidelity Music Streaming Web Application

Sonora is a full-featured, audio-first music streaming platform built with Next.js App Router, TypeScript, Tailwind CSS, and MongoDB. Designed with a dark desktop application aesthetic, it provides gapless HTML5 audio streaming, dynamic queue management, custom playlists, personalized recommendations, and secure authentication.

---

## 🎧 Architecture & Highlights

- **Desktop-Grade UI/UX**: Inspired by Spotify's three-column layout (collapsible sidebar, responsive top nav, scrollable viewport, persistent bottom audio player, and expanded now-playing overlay).
- **Persistent Global Audio Engine**: Centralized HTML5 audio state machine in `contexts/PlayerContext.tsx` supporting Play, Pause, Next, Previous, Scrubber Seek, Volume/Mute, Smart Shuffle, Repeat Modes (`off` | `all` | `one`), and MediaSession lockscreen metadata.
- **Audio Provider Abstraction**: Reusable `IAudioProvider` interface (`lib/audio.ts`) allowing seamless integration of licensed audio streams, CDNs, or custom feeds without violating vendor terms.
- **Dynamic Audio Queue**: Full queue inspection, real-time "Now Playing" and "Next Up" visualizer, track reordering, track removal, and instant clear.
- **MongoDB Atlas & Mongoose**:
  - `User`: Credentials authentication with bcrypt password hashing and secure HTTP-only cookie sessions via `jose`.
  - `Playlist`: Custom playlists with real-time track addition, removal, reordering, and metadata editing.
  - `UserLibrary`: Liked songs, followed artists, and saved albums.
  - `ListeningHistory`: Timestamped play counts, last played timestamps, and recently played feeds.
  - `UserPreferences`: Preferred genres, volume presets, and theme settings.
- **Algorithmic Recommendations**: Tailored discovery engine (`services/music/recommendationService.ts`) computing affinity scores from user listening history, liked tracks, and preferred genres.
- **Live Search & Filter**: Real-time debounce search across songs, artists, albums, playlists, and genre chips with "Top Result" spotlighting.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Configure your MongoDB Atlas connection string and authentication secret:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/sonora?retryWrites=true&w=majority
AUTH_SECRET=your-32-character-secret-key-here
```
> *Note: If `MONGODB_URI` is not provided or connecting, Sonora operates in a graceful development fallback mode with pre-seeded demo accounts and local state preservation so all features can be evaluated immediately!*

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production
```bash
npm run build
npm run start
```

---

## 🔑 Demo Account
For instant testing without registration, click **"Click to fill Demo Account"** in the login modal or enter:
- **Email / Username**: `demo@sonoramusic.com` (or `alexrivera`)
- **Password**: `password123`

---

## 📁 Project Structure

```text
├── app/
│   ├── album/[id]/        # Album view & tracklist
│   ├── api/               # API Route Handlers (Auth, Playlists, Library, Search, etc.)
│   ├── artist/[id]/       # Artist view, discography & top tracks
│   ├── history/           # Recently played timeline
│   ├── library/           # User playlists, saved albums, liked songs
│   ├── liked/             # Liked songs playlist view
│   ├── login/ & register/ # Standalone authentication routes
│   ├── playlist/[id]/     # Playlist manager, editor & track recommender
│   ├── profile/           # User preferences & stats
│   ├── search/            # Instant music search & category browser
│   ├── globals.css        # Spotify dark design tokens & custom scrubbers
│   ├── layout.tsx         # Root layout with providers
│   └── page.tsx           # Home overview, Made For You & Trending
├── components/
│   ├── auth/              # AuthModal & demo quick-fill
│   ├── layout/            # Sidebar, TopNav, MainLayout
│   ├── music/             # TrackCard, TrackRow, PlaylistCard, ArtistCard
│   ├── player/            # GlobalAudioPlayer, ExpandedPlayer, QueueDrawer
│   └── playlist/          # CreatePlaylistModal, AddToPlaylistModal
├── contexts/
│   ├── AuthContext.tsx    # Session & user state
│   └── PlayerContext.tsx  # Centralized HTML5 audio playback & queue state
├── lib/
│   ├── audio.ts           # HTML5AudioProvider & audio abstraction
│   ├── auth.ts            # JWT signing, cookie management & bcrypt
│   ├── mongodb.ts         # Resilient Mongoose connection caching
│   ├── types.ts           # Unified TypeScript definitions
│   └── validations.ts     # Input sanitization & validation
├── models/
│   ├── User.ts
│   ├── Playlist.ts
│   ├── UserLibrary.ts
│   ├── ListeningHistory.ts
│   └── UserPreferences.ts
└── services/
    ├── music/             # Audio catalog & recommendation algorithm
    ├── playlist/          # Playlist CRUD service
    └── user/              # Library, likes & history service
```
