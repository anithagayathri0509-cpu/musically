"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Radio, Lock, User, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDemoFill = () => {
    setIdentifier("demo@sonora.music");
    setPassword("password123");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await login(identifier, password);
    setLoading(false);

    if (res.success) {
      router.push("/");
    } else {
      setError(res.error || "Login failed");
    }
  };

  return (
    <div className="min-h-full flex items-center justify-center p-4 sm:p-6 bg-[var(--bg-main)]">
      <div className="w-full max-w-md bg-[var(--bg-card)] rounded-2xl p-6 sm:p-8 shadow-2xl border border-[var(--border-subtle)]">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl neon-gradient-gold flex items-center justify-center text-black shadow-[0_0_15px_rgba(250,204,21,0.4)] mb-3">
            <Radio className="w-6 h-6 stroke-[2.5]" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Log in to Sonora</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">Access your saved audio tracks and playlists</p>
        </div>

        <button
          type="button"
          onClick={handleDemoFill}
          className="w-full mb-4 py-2 px-3 rounded-xl bg-[#facc15]/10 border border-[#facc15]/30 hover:bg-[#facc15]/20 text-[#facc15] text-xs font-semibold flex items-center justify-center gap-2 transition shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Click to fill Demo Account credentials</span>
        </button>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Email or Username
            </label>
            <div className="relative">
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="demo or demo@sonora.music"
                required
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm focus:outline-none focus:border-[#facc15] transition"
              />
              <User className="w-4 h-4 text-[var(--text-subdued)] absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Password</label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm focus:outline-none focus:border-[#facc15] transition"
              />
              <Lock className="w-4 h-4 text-[var(--text-subdued)] absolute left-3 top-3" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-3 rounded-full neon-gradient-gold text-black font-bold text-sm transition hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_15px_rgba(250,204,21,0.4)] flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin text-black" />}
            Log In
          </button>
        </form>

        <p className="text-center text-xs text-[var(--text-subdued)] mt-6">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-[#facc15] hover:underline font-semibold ml-1">
            Sign up for Sonora
          </Link>
        </p>
      </div>
    </div>
  );
}
