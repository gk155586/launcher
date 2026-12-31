import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import DeskShell, { type DeskNavLink } from "@/components/DeskShell";

export default async function UserDeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth/login?next=/user-desk");
  }
  if (user.role === "EXPERT") {
    redirect("/expert-desk");
  }
  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  const links: DeskNavLink[] = [
    { href: "/user-desk", label: "Overview", icon: "home" },
    { href: "/user-desk/problems", label: "My Problems", icon: "problems" },
    { href: "/user-desk/unlocked", label: "Unlocked Contacts", icon: "badge" },
    { href: "/user-desk/consultations", label: "Consultations", icon: "calendar" },
    { href: "/submit-problem", label: "Submit New Problem", icon: "sparkles" },
    { href: `/users/${user.id}`, label: "My Public Page", icon: "user" },
  ];

  return (
    <DeskShell
      deskType="USER"
      userName={user.name}
      userSubtitle={user.businessName || user.locality || "Nanded Business"}
      publicProfileHref={`/users/${user.id}`}
      links={links}
    >
      {children}
    </DeskShell>
  );
}
