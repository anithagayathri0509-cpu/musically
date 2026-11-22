import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { verifyPassword, createSessionToken, COOKIE_NAME, devUserStore, SessionUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { identifier, password } = await req.json();

    if (!identifier || !password) {
      return NextResponse.json({ error: "Email or username and password are required" }, { status: 400 });
    }

    const cleanIdentifier = identifier.trim().toLowerCase();
    const { isConnected } = await connectToDatabase();
    let sessionUser: SessionUser | null = null;

    if (isConnected) {
      const user = await User.findOne({
        $or: [{ email: cleanIdentifier }, { username: cleanIdentifier }],
      });

      if (!user) {
        return NextResponse.json({ error: "Invalid email/username or password" }, { status: 401 });
      }

      const isMatch = await verifyPassword(password, user.passwordHash);
      if (!isMatch) {
        return NextResponse.json({ error: "Invalid email/username or password" }, { status: 401 });
      }

      sessionUser = {
        id: user._id.toString(),
        name: user.name,
        username: user.username,
        email: user.email,
        profileImage: user.profileImage,
      };
    } else {
      // Dev store fallback
      let foundUser = null;
      for (const u of devUserStore.values()) {
        if (u.email === cleanIdentifier || u.username === cleanIdentifier) {
          foundUser = u;
          break;
        }
      }

      if (!foundUser) {
        return NextResponse.json({ error: "Invalid email/username or password" }, { status: 401 });
      }

      const isMatch = await verifyPassword(password, foundUser.passwordHash);
      if (!isMatch) {
        return NextResponse.json({ error: "Invalid email/username or password" }, { status: 401 });
      }

      sessionUser = {
        id: foundUser.id,
        name: foundUser.name,
        username: foundUser.username,
        email: foundUser.email,
        profileImage: foundUser.profileImage,
      };
    }

    const token = await createSessionToken(sessionUser);
    const res = NextResponse.json({ user: sessionUser, success: true });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    });
    return res;
  } catch (err: unknown) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

