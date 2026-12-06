import { redirect } from "next/navigation";
import { DEMO_USER, isAuthenticated } from "@/lib/auth";
import { getCompanies } from "@/lib/store";
import { DashboardClient } from "@/components/DashboardClient";

export default async function HomePage() {
  if (!(await isAuthenticated())) {
    redirect("/login");
  }

  const companies = await getCompanies();

  return (
    <DashboardClient initialCompanies={companies} userName={DEMO_USER.name} />
  );
}
