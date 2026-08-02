import { notFound, redirect } from "next/navigation";
import { getMe, getProject } from "@/lib/api";
import { Header } from "@/components/layout/Header";
import { ProjectDetailClient } from "@/components/project/ProjectDetailClient";

export default async function ProjectDetailPage({ params }: { params: { id: string } }) {
  const me = await getMe();
  if (!me) redirect("/login");

  try {
    const data = await getProject(params.id);
    const project = (data as any).project;
    if (!project) return notFound();

    return (
      <div className="min-h-screen bg-background">
        <Header user={me.user as { displayName: string | null; email: string }} />
        <main className="mx-auto max-w-7xl px-6 pt-28 pb-20">
          <ProjectDetailClient project={project as any} />
        </main>
      </div>
    );
  } catch {
    notFound();
  }
}
