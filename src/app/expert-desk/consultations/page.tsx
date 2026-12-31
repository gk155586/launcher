import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { loadExpertDeskData } from "@/lib/desk-loaders";
import ExpertDashboardClient from "@/components/ExpertDashboardClient";

export default async function ExpertDeskConsultationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/expert-desk/login");

  const data = await loadExpertDeskData(user);
  return (
    <ExpertDashboardClient
      expertName={user.name}
      profile={data.profile}
      categories={data.categories}
      enquiries={data.enquiries}
      consultations={data.consultations}
      initialTab="CONSULTATIONS"
    />
  );
}
