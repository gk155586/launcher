import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { loadUserDeskData } from "@/lib/desk-loaders";
import UserDashboardClient from "@/components/UserDashboardClient";

export const dynamic = "force-dynamic";

export default async function UserDeskConsultationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/user-desk/consultations");

  const data = await loadUserDeskData(user.id);
  return (
    <UserDashboardClient
      userName={user.name}
      businessName={user.businessName}
      platformConnectionFee={data.platformConnectionFee}
      problems={data.problems}
      unlockedExperts={data.unlockedExperts}
      consultations={data.consultations}
      initialTab="CONSULTATIONS"
    />
  );
}
