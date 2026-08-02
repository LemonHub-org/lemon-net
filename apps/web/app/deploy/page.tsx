import { redirect } from "next/navigation";
import { getMe, getProjects } from "@/lib/api";
import { Header } from "@/components/layout/Header";
import { DeployClient } from "@/components/deploy/DeployClient";

export default async function DeployPage({ searchParams }: { searchParams: { project?: string } }) {
  const me = await getMe();
  if (!me) redirect("/login");

  const data = await getProjects();

  return (
    <div className="min-h-screen bg-background">
      <Header user={me.user as { displayName: string | null; email: string }} />
      <main className="mx-auto max-w-7xl px-6 pt-28 pb-20">
        <DeployClient
          initialProjects={(data.projects as any[]) || []}
          defaultProjectId={searchParams.project}
        />
      </main>
    </div>
  );
}
