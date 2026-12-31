import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import DeskShell, { type DeskNavLink } from "@/components/DeskShell";

export default async function ExpertDeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    return <>{children}</>;
  }
  if (user.role === "USER") {
    redirect("/user-desk");
  }
  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  const links: DeskNavLink[] = [
    { href: "/expert-desk", label: "Overview", icon: "home" },
    { href: "/expert-desk/enquiries", label: "Matched Enquiries", icon: "problems" },
    { href: "/expert-desk/consultations", label: "Consultations", icon: "calendar" },
    { href: "/expert-desk/profile", label: "Profile & Skills", icon: "user" },
    { href: "/expert-desk/verification", label: "Verification Vault", icon: "badge" },
  ];

  return (
    <DeskShell
      deskType="EXPERT"
      userName={user.name}
      userSubtitle={user.locality || "Nanded Specialist"}
      publicProfileHref={user.expertProfileId ? `/experts/${user.expertProfileId}` : null}
      links={links}
    >
      {children}
    </DeskShell>
  );
}
