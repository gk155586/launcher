"use client";

import React from "react";
import { usePathname } from "next/navigation";

const DESK_PREFIXES = [
  "/user-desk",
  "/expert-desk",
  "/become-expert",
  "/admin",
  "/dashboard",
  "/expert",
];

export default function PublicShell({
  navbar,
  footer,
  children,
}: {
  navbar: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Exact match for /expert vs /experts (note /experts is public directory!)
  const isIsolatedDesk = DESK_PREFIXES.some((prefix) => {
    if (prefix === "/expert") {
      return pathname === "/expert" || pathname.startsWith("/expert/");
    }
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
  });

  if (isIsolatedDesk) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      {navbar}
      <main className="flex-1">{children}</main>
      {footer}
    </div>
  );
}
