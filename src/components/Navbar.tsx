"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { BrandLogo } from "./BrandLogo";
import { SlidingTaskbar } from "./SlidingNav";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  link: string | null;
  type: string;
  isRead: boolean;
}

export default function Navbar({
  user,
  initialUnreadCount,
}: {
  user: SessionUser | null;
  initialUnreadCount: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [loadingNotif, setLoadingNotif] = useState(false);

  // Strictly for Users / Business Owners — ZERO Admin or Expert Desk links here
  const navItems = [
    { key: "/", href: "/", label: "Home" },
    { key: "/experts", href: "/experts", label: "Experts" },
    { key: "/categories", href: "/categories", label: "Categories" },
    { key: "/submit-problem", href: "/submit-problem", label: "Submit a Problem" },
  ];

  const activeNavKey =
    pathname === "/"
      ? "/"
      : navItems.find((item) => item.key !== "/" && pathname.startsWith(item.key))?.key ?? "";

  const myDeskHref =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "EXPERT"
        ? "/expert-desk"
        : "/user-desk";

  const myDeskLabel =
    user?.role === "ADMIN"
      ? "Admin Desk"
      : user?.role === "EXPERT"
        ? "Expert Desk"
        : "My User Desk";

  async function toggleNotifications() {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && user) {
      setLoadingNotif(true);
      try {
        const res = await fetch("/api/notifications");
        if (res.ok) {
          const data = await res.json();
          setNotifications(data.notifications || []);
        }
      } finally {
        setLoadingNotif(false);
      }
    }
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#e4ddd1] bg-[#faf8f4]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="group transition-transform duration-300 hover:scale-[1.02]">
          <BrandLogo />
        </Link>

        <nav className="hidden lg:flex">
          <SlidingTaskbar items={navItems} activeKey={activeNavKey} variant="warm" />
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleNotifications}
                  aria-label="Notifications"
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#e4ddd1] bg-white text-[#13202e] hover:bg-[#f2ebe0] transition-colors"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c85a17] px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="animate-menu-pop absolute right-0 mt-2 w-80 rounded-2xl border border-[#e4ddd1] bg-white p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between border-b border-[#f2ebe0] pb-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-[#5e6a78]">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-xs font-semibold text-[#c85a17] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {loadingNotif ? (
                        <p className="py-4 text-center text-xs text-[#5e6a78]">Loading...</p>
                      ) : notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[#5e6a78]">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <Link
                            key={n.id}
                            href={n.link || myDeskHref}
                            onClick={() => setNotifOpen(false)}
                            className={`block rounded-xl p-2.5 text-left text-xs transition-colors hover:bg-[#faf8f4] ${
                              n.isRead ? "opacity-75" : "bg-[#f2ebe0]/60"
                            }`}
                          >
                            <div className="font-bold text-[#13202e]">{n.title}</div>
                            <div className="mt-0.5 text-[#5e6a78] line-clamp-2">{n.body}</div>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href={myDeskHref}
                className="btn-kinetic inline-flex items-center gap-1.5 rounded-xl bg-[#13202e] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#c85a17]"
              >
                <LayoutDashboard className="h-4 w-4 text-amber-300" />
                <span>{myDeskLabel}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className="btn-kinetic inline-flex h-10 items-center gap-1 rounded-xl border border-[#e4ddd1] bg-white px-3 text-xs font-bold text-[#4a5565] hover:bg-[#f2ebe0]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="btn-kinetic rounded-xl px-4 py-2 text-sm font-bold text-[#13202e] hover:bg-[#f2ebe0]"
              >
                Sign In
              </Link>
              <Link
                href="/submit-problem"
                className="btn-kinetic inline-flex items-center gap-1.5 rounded-xl bg-[#c85a17] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#a94910]"
              >
                <span>Post a Problem</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e4ddd1] bg-white lg:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="animate-menu-pop border-t border-[#e4ddd1] bg-white px-4 py-4 lg:hidden space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`block rounded-xl px-3 py-2.5 text-sm font-bold transition-all ${
                activeNavKey === item.key
                  ? "bg-[#f2ebe0] text-[#13202e] translate-x-1"
                  : "text-[#13202e] hover:bg-[#f2ebe0] hover:translate-x-1"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#e4ddd1]">
            {user ? (
              <div className="space-y-2">
                <Link
                  href={myDeskHref}
                  onClick={() => setMobileOpen(false)}
                  className="btn-kinetic block w-full rounded-xl bg-[#13202e] py-2.5 text-center text-sm font-bold text-white"
                >
                  {myDeskLabel}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-xl border border-[#e4ddd1] py-2.5 text-sm font-semibold text-[#4a5565]"
                >
                  Sign Out ({user.name})
                </button>
              </div>
            ) : (
              <Link
                href="/auth/login"
                onClick={() => setMobileOpen(false)}
                className="block w-full rounded-xl bg-[#13202e] py-2.5 text-center text-sm font-bold text-white"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
