"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Calendar,
  ExternalLink,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";

export interface DeskNavLink {
  href: string;
  label: string;
  icon: "home" | "problems" | "calendar" | "user" | "shield" | "badge" | "briefcase" | "sparkles";
}

const ICONS = {
  home: Home,
  problems: FileText,
  calendar: Calendar,
  user: User,
  shield: ShieldCheck,
  badge: BadgeCheck,
  briefcase: Briefcase,
  sparkles: Sparkles,
};

const THEME_CONFIG = {
  USER: {
    title: "User Desk",
    subtitle: "Business & Startup Portal",
    badgeBg: "bg-[#c85a17]",
    activeNav: "bg-[#c85a17] text-white shadow-sm",
    sidebarBg: "bg-white border-[#e4ddd1]",
    headerBg: "bg-white/95 border-[#e4ddd1]",
    textPrimary: "text-[#13202e]",
    textMuted: "text-[#5e6a78]",
    hoverNav: "text-[#4a5565] hover:bg-[#f2ebe0] hover:text-[#13202e]",
  },
  EXPERT: {
    title: "Expert Desk",
    subtitle: "Verified Specialist Portal",
    badgeBg: "bg-[#0f6d52]",
    activeNav: "bg-[#0f6d52] text-white shadow-sm",
    sidebarBg: "bg-white border-[#e4ddd1]",
    headerBg: "bg-white/95 border-[#e4ddd1]",
    textPrimary: "text-[#13202e]",
    textMuted: "text-[#5e6a78]",
    hoverNav: "text-[#4a5565] hover:bg-emerald-50 hover:text-[#0f6d52]",
  },
  ADMIN: {
    title: "Admin Desk",
    subtitle: "Single Unique Admin Control",
    badgeBg: "bg-amber-400 text-[#13202e]",
    activeNav: "bg-amber-400 text-[#13202e] font-bold shadow-sm",
    sidebarBg: "bg-[#13202e] border-[#1f3247] text-white",
    headerBg: "bg-[#13202e] border-[#1f3247] text-white",
    textPrimary: "text-white",
    textMuted: "text-[#a9b6c6]",
    hoverNav: "text-[#d4dce6] hover:bg-white/10 hover:text-white",
  },
} as const;

export default function DeskShell({
  deskType,
  userName,
  userSubtitle,
  publicProfileHref,
  links,
  children,
}: {
  deskType: "USER" | "EXPERT" | "ADMIN";
  userName: string;
  userSubtitle?: string | null;
  publicProfileHref?: string | null;
  links: DeskNavLink[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = THEME_CONFIG[deskType];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#faf8f4]">
      {/* MOBILE TOP BAR */}
      <div
        className={`flex items-center justify-between border-b px-4 py-3 lg:hidden ${theme.headerBg}`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${theme.badgeBg}`}
          >
            {deskType === "ADMIN" ? (
              <ShieldCheck className="h-5 w-5" />
            ) : deskType === "EXPERT" ? (
              <UserCheck className="h-5 w-5" />
            ) : (
              <LayoutDashboard className="h-5 w-5" />
            )}
          </div>
          <div>
            <div className={`text-sm font-bold ${theme.textPrimary}`}>{theme.title}</div>
            <div className={`text-[11px] ${theme.textMuted}`}>{userName}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-current/20 p-2"
          aria-label="Toggle Desk Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* DEDICATED DESK SIDEBAR */}
      <aside
        className={`${
          mobileOpen ? "block animate-menu-pop" : "hidden"
        } lg:flex lg:w-72 lg:flex-col lg:justify-between border-r p-5 shrink-0 ${theme.sidebarBg}`}
      >
        <div className="space-y-6">
          {/* Desk Brand */}
          <div className="pb-4 border-b border-current/10 space-y-2">
            <BrandLogo size="sm" dark={deskType === "ADMIN"} />
            <div className="pt-1">
              <div className={`text-xs font-bold uppercase tracking-wider ${theme.textPrimary}`}>
                {theme.title}
              </div>
              <div className={`text-[11px] ${theme.textMuted}`}>{theme.subtitle}</div>
            </div>
          </div>

          {/* Signed-in Identity Card */}
          <div
            className={`rounded-2xl p-3.5 ${
              deskType === "ADMIN"
                ? "bg-white/10"
                : "bg-[#faf8f4] border border-[#e4ddd1]"
            }`}
          >
            <div className={`text-sm font-bold ${theme.textPrimary}`}>{userName}</div>
            {userSubtitle && (
              <div className={`text-xs mt-0.5 ${theme.textMuted}`}>{userSubtitle}</div>
            )}
            {publicProfileHref && (
              <Link
                href={publicProfileHref}
                className={`mt-2.5 inline-flex items-center gap-1 text-xs font-semibold ${
                  deskType === "EXPERT" ? "text-[#0f6d52]" : "text-[#c85a17]"
                } hover:underline`}
              >
                <span>My Public Profile</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>

          {/* Desk Navigation */}
          <nav className="space-y-1.5">
            {links.map((item) => {
              const Icon = ICONS[item.icon];
              const isActive =
                item.href === "/user-desk" ||
                item.href === "/expert-desk" ||
                item.href === "/admin"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-500 ease-[cubic-bezier(0.22,1.18,0.36,1)] ${
                    isActive
                      ? `${theme.activeNav} translate-x-1 scale-[1.02]`
                      : `${theme.hoverNav} hover:translate-x-1.5`
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 transition-transform duration-500 group-hover:scale-110" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Actions */}
        <div className="mt-8 space-y-2 border-t border-current/10 pt-4">
          <Link
            href="/"
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${theme.hoverNav}`}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Public Website</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${theme.hoverNav}`}
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* DESK CONTENT AREA */}
      <div className="flex-1 min-w-0">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">{children}</div>
      </div>
    </div>
  );
}
