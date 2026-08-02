"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, ExternalLink, Trash2, Upload, Globe, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createProject, deleteProject, logoutUser } from "@/lib/api";
import { toast } from "sonner";

interface Project {
  id: string;
  name: string;
  subdomain: string;
  createdAt: string;
}

export function DashboardClient({ initialProjects }: { initialProjects: Project[] }) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [creating, setCreating] = useState(false);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const data = await createProject({ name, subdomain: subdomain || undefined });
      const project = (data as any).project as Project;
      setProjects([project, ...projects]);
      setName("");
      setSubdomain("");
      setShowCreate(false);
      toast.success("项目创建成功");
      router.push(`/deploy?project=${project.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "创建失败");
    } finally {
      setCreating(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm("确定删除这个项目吗？所有版本都将被清除。")) return;
    try {
      await deleteProject(id);
      setProjects(projects.filter((p) => p.id !== id));
      toast.success("项目已删除");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "删除失败");
    }
  }

  async function onLogout() {
    await logoutUser();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">控制台</h1>
          <p className="text-muted-foreground">管理你的站点与部署</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={onLogout}>
            退出登录
          </Button>
          <Button onClick={() => setShowCreate(true)} variant="lemon">
            <Plus className="mr-2 h-4 w-4" />
            新建项目
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-8 overflow-hidden"
          >
            <form
              onSubmit={onCreate}
              className="neu-card p-6"
            >
              <h2 className="mb-4 text-lg font-semibold text-foreground">新建项目</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">项目名称</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full rounded-xl neu-pressed-sm px-4 py-2.5 text-sm outline-none focus:neu-pressed bg-transparent text-foreground placeholder:text-muted-foreground"
                    placeholder="My Awesome Site"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">子域名</label>
                  <div className="flex items-center rounded-xl neu-pressed-sm px-3 focus-within:neu-pressed">
                    <span className="text-sm text-muted-foreground">https://</span>
                    <input
                      value={subdomain}
                      onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                      className="w-full bg-transparent px-1 py-2.5 text-sm outline-none text-foreground placeholder:text-muted-foreground"
                      placeholder="my-site"
                    />
                    <span className="text-sm text-muted-foreground">.lemonhub.net</span>
                  </div>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                  取消
                </Button>
                <Button type="submit" disabled={creating} variant="lemon">
                  {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  创建
                </Button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {projects.map((project) => (
            <motion.div
              key={project.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="neu-card p-6 group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{project.name}</h3>
                  <a
                    href={`https://${project.subdomain}.lemonhub.net`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    {project.subdomain}.lemonhub.net
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-full neu-convex text-primary">
                  <Globe className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2">
                <Button asChild variant="outline" className="flex-1">
                  <Link href={`/deploy?project=${project.id}`}>
                    <Upload className="mr-2 h-4 w-4" />
                    部署
                  </Link>
                </Button>
                <Button asChild variant="ghost" className="flex-1">
                  <Link href={`/p/${project.id}`}>详情</Link>
                </Button>
              </div>

              <button
                onClick={() => onDelete(project.id)}
                className="absolute right-3 top-3 rounded-full p-2 text-muted-foreground opacity-0 transition-opacity hover:text-destructive hover:neu-pressed-sm group-hover:opacity-100"
                aria-label="删除项目"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>

        {projects.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="col-span-full flex flex-col items-center justify-center rounded-2xl neu-pressed py-20"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full neu-convex text-4xl">🍋</div>
            <p className="mt-4 text-lg font-semibold text-foreground">还没有项目</p>
            <p className="text-muted-foreground">点击右上角创建一个，3 秒上线</p>
          </motion.div>
        )}
      </div>
    </>
  );
}
