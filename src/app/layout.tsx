import type { Metadata } from "next";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PublicShell from "@/components/PublicShell";
import RealtimeListener from "@/components/RealtimeListener";

export const metadata: Metadata = {
  title: "Launcher | Verified Local Specialists in Nanded",
  description:
    "Connect with verified local engineers, lawyers, accountants, IT developers, and advisors in Nanded for one transparent platform fee.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  let unreadCount = 0;

  if (user) {
    unreadCount = await prisma.notification.count({
      where: { userId: user.id, isRead: false },
    });
  }

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#faf8f4] text-[#13202e]">
        <RealtimeListener />
        <PublicShell
          navbar={<Navbar user={user} initialUnreadCount={unreadCount} />}
          footer={<Footer />}
        >
          {children}
        </PublicShell>
      </body>
    </html>
  );
}
