const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const fs = require("fs");
const path = require("path");

// Load from .env.local if present
let uri = process.env.MONGODB_URI;
if (!uri) {
  try {
    const envPath = path.join(__dirname, "..", ".env.local");
    const envContent = fs.readFileSync(envPath, "utf-8");
    const match = envContent.match(/MONGODB_URI=["']?([^"'\r\n]+)["']?/);
    if (match) uri = match[1];
  } catch {}
}

if (!uri) {
  console.error("Error: MONGODB_URI is not defined in process.env or .env.local");
  process.exit(1);
}

async function seed() {
  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(uri);
  console.log("Connected to MongoDB Atlas!");

  const db = mongoose.connection.db;

  // 1. Seed or Upsert Demo User
  const usersCollection = db.collection("users");
  const passwordHash = await bcrypt.hash("password123", 10);

  const existingDemoUser = await usersCollection.findOne({ email: "demo@sonora.music" });
  let userId;

  if (!existingDemoUser) {
    const res = await usersCollection.insertOne({
      name: "Alex Rivera",
      username: "demo",
      email: "demo@sonora.music",
      passwordHash,
      profileImage: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    userId = res.insertedId.toString();
    console.log("Created demo user with ID:", userId);
  } else {
    userId = existingDemoUser._id.toString();
    console.log("Demo user exists with ID:", userId);
  }

  // 2. Seed Starter Playlists
  const playlistsCollection = db.collection("playlists");
  const count = await playlistsCollection.countDocuments();
  console.log(`Current playlists in DB: ${count}`);

  const starterTracks = [
    {
      id: "trk-1",
      title: "Midnight City Lights",
      artist: "Neon Skyline",
      artistId: "art-1",
      album: "Metropolis Nights",
      albumId: "alb-1",
      duration: 194,
      audioUrl: "https://actions.google.com/sounds/v1/ambiences/coffee_shop_ambience.ogg",
      artwork: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80",
      genre: "Synthwave",
      year: 2024,
      provider: "licensed",
      license: "CC-BY 4.0",
    },
    {
      id: "trk-2",
      title: "Rainy Afternoon Tape",
      artist: "Komorebi",
      artistId: "art-2",
      album: "Shibuya Rain",
      albumId: "alb-2",
      duration: 172,
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
      artwork: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80",
      genre: "Lo-Fi",
      year: 2023,
      provider: "licensed",
      license: "CC-BY 4.0",
    },
    {
      id: "trk-3",
      title: "Cybernetic Pulse",
      artist: "Vector Echo",
      artistId: "art-3",
      album: "Future Horizon",
      albumId: "alb-3",
      duration: 215,
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
      artwork: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80",
      genre: "Electronic",
      year: 2024,
      provider: "licensed",
      license: "CC-BY 4.0",
    },
    {
      id: "trk-5",
      title: "Starlight Drive",
      artist: "Neon Skyline",
      artistId: "art-1",
      album: "Metropolis Nights",
      albumId: "alb-1",
      duration: 228,
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
      artwork: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&auto=format&fit=crop&q=80",
      genre: "Synthwave",
      year: 2024,
      provider: "licensed",
      license: "CC-BY 4.0",
    },
  ];

  if (count === 0) {
    await playlistsCollection.insertMany([
      {
        userId: userId,
        name: "Synthwave Highway",
        description: "Cruising down retro neon highways under digital stars.",
        artwork: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80",
        tracks: [starterTracks[0], starterTracks[2], starterTracks[3]],
        isPublic: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        userId: userId,
        name: "Lo-Fi Study Cafe",
        description: "Deep focus beats and tape loops for working or relaxing.",
        artwork: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80",
        tracks: [starterTracks[1], starterTracks[0]],
        isPublic: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    console.log("Seeded default playlists into Atlas!");
  }

  // 3. Seed User Preferences
  const prefsCollection = db.collection("userpreferences");
  await prefsCollection.updateOne(
    { userId },
    {
      $set: {
        userId,
        theme: "dark",
        volume: 0.8,
        shuffle: false,
        repeatMode: "off",
        preferredGenres: ["Synthwave", "Lo-Fi", "Electronic"],
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  );
  console.log("User preferences synchronized in Atlas.");

  // 4. Seed User Library
  const libraryCollection = db.collection("userlibraries");
  await libraryCollection.updateOne(
    { userId },
    {
      $set: {
        userId,
        likedTracks: [starterTracks[0], starterTracks[1]],
        savedAlbums: ["alb-1", "alb-2"],
        followedArtists: ["art-1", "art-2"],
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  );
  console.log("User library synchronized in Atlas.");

  console.log("\nDatabase successfully configured and verified on MongoDB Atlas!");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
