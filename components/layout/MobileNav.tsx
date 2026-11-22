"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Library, User } from "lucide-react";

export function MobileNav() {
  const pathname = usePathname();

  const links = [
    { name: "Home", href: "/", icon: Home },
    { name: "Search", href: "/search", icon: Search },
    { name: "Your Library", href: "/library", icon: Library },
    { name: "Profile", href: "/profile", icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[var(--nav-bg)] backdrop-blur-xl border-t border-[var(--border-subtle)] px-2 flex items-center justify-around select-none shadow-[0_-4px_20px_rgba(0,0,0,0.2)]">
      {links.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-lg transition-all ${
              isActive
                ? "text-[#facc15] font-semibold drop-shadow-[0_0_8px_rgba(250,204,21,0.6)] scale-105"
                : "text-[var(--text-subdued)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
