import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { User, IUser } from "@/models/User";
import { connectToDatabase } from "./mongodb";

const AUTH_SECRET = process.env.AUTH_SECRET || "sonora-music-jwt-secret-key-production-32chars";
const SECRET_KEY = new TextEncoder().encode(AUTH_SECRET);
const COOKIE_NAME = "sonora_token";

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  email: string;
  profileImage?: string;
}

// In-memory persistent store for development when MongoDB is connecting or fallback
const devUserStore = new Map<string, { id: string; name: string; username: string; email: string; passwordHash: string; profileImage?: string; createdAt: Date }>();

// Prepopulate a demo user for instant testing
const demoPasswordHash = bcrypt.hashSync("password123", 10);
const demoUserObj = {
  id: "usr-demo-1",
  name: "Alex Rivera",
  username: "demo",
  email: "demo@sonora.music",
  passwordHash: demoPasswordHash,
  profileImage: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  createdAt: new Date(),
};
devUserStore.set("demo@sonora.music", demoUserObj);
devUserStore.set("demo@sonoramusic.com", demoUserObj);
devUserStore.set("demo", demoUserObj);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    profileImage: user.profileImage || "",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET_KEY);
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return {
      id: payload.id as string,
      name: payload.name as string,
      username: payload.username as string,
      email: payload.email as string,
      profileImage: payload.profileImage as string,
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifySessionToken(token);
  } catch {
    return null;
  }
}

export { COOKIE_NAME, devUserStore };

