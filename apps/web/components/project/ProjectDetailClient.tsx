"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Monitor, Smartphone, Globe, Clock, HardDrive, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";
import { activateVersion } from "@/lib/api";
import { toast } from "sonner";

interface Version {
  id: string;
  versionNum: number;
  fileCount: number;
  totalBytes: number;
  status: string;
  createdAt: string;
}

interface Project {
  id: string;
  name: string;
  subdomain: string;
  activeVersionId: string | null;
  versions: Version[];
}

export function ProjectDetailClient({ project }: { project: Project }) {
  const [activeVersionId, setActiveVersionId] = useState(project.activeVersionId);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const url = `https://${project.subdomain}.lemonhub.net`;

  async function onActivate(versionId: string) {
    try {
      await activateVersion(project.id, versionId);
      setActiveVersionId(versionId);
      toast.success("版本已切换");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "切换失败");
    }
  }

  return (
    <>
      <Button asChild variant="ghost" className="mb-6 -ml-3 rounded-full">
        <Link href="/dashboard">
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回控制台
        </Link>
      </Button>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="neu-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h1 className="text-2xl font-bold text-foreground">{project.name}</h1>
              <div className="flex rounded-xl neu-pressed-sm p-1">
                <button
                  onClick={() => setViewport("desktop")}
                  className={`rounded-lg p-2 transition-all ${
                    viewport === "desktop"
                      ? "neu-convex text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Monitor className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewport("mobile")}
                  className={`rounded-lg p-2 transition-all ${
                    viewport === "mobile"
                      ? "neu-convex text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Smartphone className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div
              className={`overflow-hidden rounded-xl neu-pressed-sm transition-all duration-500 ${
                viewport === "mobile" ? "mx-auto h-[640px] w-[360px]" : "h-[600px] w-full"
              }`}
            >
              <iframe src={url} title={project.name} className="h-full w-full" sandbox="allow-scripts allow-same-origin" />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="neu-card p-6">
            <h2 className="mb-4 text-lg font-semibold text-foreground">项目信息</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3 text-muted-foreground">
                <div className="flex h-8 w-8 items-center justify-center rounded-full neu-convex text-primary">
                  <Globe className="h-4 w-4" />
                </div>
                <a href={url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                  {project.subdomain}.lemonhub.net
                </a>
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <div className="flex h-8 w-8 items-center justify-center rounded-full neu-convex text-primary">
                  <Clock className="h-4 w-4" />
                </div>
                {project.versions.length} 个版本
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <div className="flex h-8 w-8 items-center justify-center rounded-full neu-convex text-primary">
                  <HardDrive className="h-4 w-4" />
                </div>
                {formatBytes(
                  project.versions.reduce((acc, v) => acc + v.totalBytes, 0)
                )}{" "}
                总计
              </div>
            </div>
          </div>

          <div className="neu-card p-6">
            <h2 className="mb-4 text-lg font-semibold text-foreground">版本历史</h2>
            <div className="space-y-3">
              {project.versions.map((version, idx) => (
                <motion.div
                  key={version.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`rounded-xl p-4 transition-all ${
                    activeVersionId === version.id
                      ? "neu-pressed border border-primary/30"
                      : "neu-flat-sm hover:neu-flat"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground">版本 {version.versionNum}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(version.createdAt).toLocaleString()} · {version.fileCount} 文件 ·{" "}
                        {formatBytes(version.totalBytes)}
                      </p>
                    </div>
                    {activeVersionId === version.id ? (
                      <span className="flex items-center gap-1 text-sm font-medium text-primary">
                        <Check className="h-4 w-4" /> 当前
                      </span>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => onActivate(version.id)}>
                        切换
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
              {project.versions.length === 0 && (
                <p className="text-center text-sm text-muted-foreground">暂无版本，请先部署</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
