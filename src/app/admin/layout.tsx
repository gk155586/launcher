import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import DeskShell, { type DeskNavLink } from "@/components/DeskShell";

export default async function AdminDeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    return <>{children}</>;
  }
  if (user.role !== "ADMIN") {
    redirect(user.role === "EXPERT" ? "/expert-desk" : "/user-desk");
  }

  // Unique single Admin Desk navigation
  const links: DeskNavLink[] = [
    { href: "/admin", label: "Single Control Desk", icon: "shield" },
    { href: "/experts", label: "Public Expert Directory", icon: "badge" },
    { href: "/categories", label: "Industry Categories", icon: "briefcase" },
  ];

  return (
    <DeskShell
      deskType="ADMIN"
      userName={user.name}
      userSubtitle="Single Unique Nanded Admin"
      links={links}
    >
      {children}
    </DeskShell>
  );
}
