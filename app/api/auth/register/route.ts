import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { UserLibrary } from "@/models/UserLibrary";
import { UserPreferences } from "@/models/UserPreferences";
import { hashPassword, createSessionToken, COOKIE_NAME, devUserStore, SessionUser } from "@/lib/auth";
import { validateEmail, validateUsername, validatePassword, sanitizeText } from "@/lib/validations";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = sanitizeText(body.name || "");
    const username = sanitizeText(body.username || "").toLowerCase();
    const email = sanitizeText(body.email || "").toLowerCase();
    const password = body.password || "";

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }
    if (!validateUsername(username)) {
      return NextResponse.json(
        { error: "Username must be 3-24 alphanumeric characters or underscores" },
        { status: 400 }
      );
    }
    if (!validateEmail(email)) {
      return NextResponse.json({ error: "Invalid email address format" }, { status: 400 });
    }
    const passCheck = validatePassword(password);
    if (!passCheck.valid) {
      return NextResponse.json({ error: passCheck.message }, { status: 400 });
    }

    const { isConnected } = await connectToDatabase();
    const passwordHash = await hashPassword(password);
    let sessionUser: SessionUser;

    if (isConnected) {
      const existingUser = await User.findOne({
        $or: [{ email }, { username }],
      });
      if (existingUser) {
        if (existingUser.email === email) {
          return NextResponse.json({ error: "Email already registered" }, { status: 409 });
        }
        return NextResponse.json({ error: "Username already taken" }, { status: 409 });
      }

      const newUser = await User.create({
        name,
        username,
        email,
        passwordHash,
        profileImage: `https://api.dicebear.com/7.x/identicon/svg?seed=${username}`,
      });

      // Initialize default library and preferences for user
      await UserLibrary.create({
        userId: newUser._id.toString(),
        likedTracks: [],
        savedAlbums: [],
        followedArtists: [],
      });

      await UserPreferences.create({
        userId: newUser._id.toString(),
        theme: "dark",
        volume: 0.8,
        shuffle: false,
        repeatMode: "off",
        preferredGenres: ["Synthwave", "Lo-Fi", "Electronic"],
      });

      sessionUser = {
        id: newUser._id.toString(),
        name: newUser.name,
        username: newUser.username,
        email: newUser.email,
        profileImage: newUser.profileImage,
      };
    } else {
      // In-memory fallback
      for (const u of devUserStore.values()) {
        if (u.email === email) {
          return NextResponse.json({ error: "Email already registered" }, { status: 409 });
        }
        if (u.username === username) {
          return NextResponse.json({ error: "Username already taken" }, { status: 409 });
        }
      }
      const newId = `usr-${Date.now()}`;
      const newUser = {
        id: newId,
        name,
        username,
        email,
        passwordHash,
        profileImage: `https://api.dicebear.com/7.x/identicon/svg?seed=${username}`,
        createdAt: new Date(),
      };
      devUserStore.set(email, newUser);
      sessionUser = {
        id: newId,
        name,
        username,
        email,
        profileImage: newUser.profileImage,
      };
    }

    const token = await createSessionToken(sessionUser);
    const res = NextResponse.json({ user: sessionUser, success: true }, { status: 201 });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: "/",
    });
    return res;
  } catch (err: unknown) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

