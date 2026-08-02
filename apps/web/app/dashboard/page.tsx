import { redirect } from "next/navigation";
import { getMe, getProjects } from "@/lib/api";
import { Header } from "@/components/layout/Header";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default async function DashboardPage() {
  const me = await getMe();
  if (!me) redirect("/login");

  const data = await getProjects();

  return (
    <div className="min-h-screen bg-background">
      <Header user={me.user as { displayName: string | null; email: string }} />
      <main className="mx-auto max-w-7xl px-6 pt-28 pb-20">
        <DashboardClient initialProjects={data.projects as any[]} />
      </main>
    </div>
  );
}
