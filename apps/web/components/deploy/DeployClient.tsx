"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useDropzone } from "react-dropzone";
import JSZip from "jszip";
import { Upload, ArrowLeft, Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deployProject } from "@/lib/api";
import { toast } from "sonner";

interface Project {
  id: string;
  name: string;
  subdomain: string;
}

export function DeployClient({
  initialProjects,
  defaultProjectId,
}: {
  initialProjects: Project[];
  defaultProjectId?: string;
}) {
  const router = useRouter();
  const [projects] = useState(initialProjects);
  const [selectedId, setSelectedId] = useState(defaultProjectId || initialProjects[0]?.id || "");
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"idle" | "zipping" | "uploading" | "done" | "error">("idle");
  const [deployUrl, setDeployUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setFiles(acceptedFiles);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    noClick: files.length > 0,
    noKeyboard: files.length > 0,
  });

  const selectedProject = projects.find((p) => p.id === selectedId);

  async function startDeploy() {
    if (!selectedProject || files.length === 0) return;

    try {
      setStatus("zipping");
      setProgress(0.05);

      const zip = new JSZip();
      for (const file of files) {
        const content = await file.arrayBuffer();
        zip.file(file.webkitRelativePath || file.name, content);
      }

      const blob = await zip.generateAsync(
        { type: "blob", compression: "DEFLATE" },
        (metadata) => setProgress(0.05 + metadata.percent * 0.15)
      );

      setStatus("uploading");

      const formData = new FormData();
      formData.append("file", blob, "build.zip");

      const xhr = new XMLHttpRequest();
      const result = await new Promise<{ version: unknown; url: string }>((resolve, reject) => {
        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            const uploadProgress = event.loaded / event.total;
            setProgress(0.2 + uploadProgress * 0.7);
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText).data);
          } else {
            reject(new Error(JSON.parse(xhr.responseText || "{}").error || "部署失败"));
          }
        });

        xhr.addEventListener("error", () => reject(new Error("网络错误")));
        xhr.open("POST", `/api/deploy?projectId=${selectedProject.id}`);
        xhr.send(formData);
      });

      setProgress(1);
      setDeployUrl(result.url);
      setStatus("done");
      toast.success("部署成功");
    } catch (err) {
      setStatus("error");
      toast.error(err instanceof Error ? err.message : "部署失败");
    }
  }

  function copyUrl() {
    navigator.clipboard.writeText(deployUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function reset() {
    setFiles([]);
    setProgress(0);
    setStatus("idle");
    setDeployUrl("");
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Button asChild variant="ghost" className="mb-6 -ml-3 rounded-full">
        <Link href="/dashboard">
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回控制台
        </Link>
      </Button>

      <h1 className="text-3xl font-bold text-foreground">部署站点</h1>
      <p className="mt-2 text-muted-foreground">拖入构建产物，3 秒获得链接</p>

      <div className="mt-8 space-y-6">
        {projects.length > 1 && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">选择项目</label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-xl neu-pressed-sm px-4 py-2.5 text-sm outline-none focus:neu-pressed bg-transparent text-foreground"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.subdomain}.lemonhub.net)
                </option>
              ))}
            </select>
          </div>
        )}

        {status === "idle" && (
          <div
            {...getRootProps()}
            className={`relative flex min-h-[300px] cursor-pointer flex-col items-center justify-center rounded-2xl transition-all ${
              isDragActive
                ? "neu-pressed border-2 border-dashed border-primary/50"
                : "neu-card border-2 border-dashed border-transparent hover:border-primary/30"
            }`}
          >
            <input
              {...(getInputProps() as any)}
              directory=""
              webkitdirectory=""
            />
            <div className="flex h-20 w-20 items-center justify-center rounded-full neu-convex text-primary">
              <Upload className="h-10 w-10" />
            </div>
            <p className="mt-4 text-lg font-semibold text-foreground">
              {isDragActive ? "释放文件开始部署" : "拖入文件夹或 ZIP"}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">支持 index.html 的静态构建产物</p>
          </div>
        )}

        {files.length > 0 && status === "idle" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="neu-card p-5"
          >
            <div className="flex items-center justify-between">
              <p className="font-medium text-foreground">已选择 {files.length} 个文件</p>
              <Button variant="ghost" size="sm" onClick={() => setFiles([])}>
                重新选择
              </Button>
            </div>
            <Button
              onClick={startDeploy}
              disabled={!selectedProject}
              variant="lemon"
              className="mt-4 w-full"
            >
              开始部署
            </Button>
          </motion.div>
        )}

        <AnimatePresence>
          {(status === "zipping" || status === "uploading") && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center rounded-2xl neu-card py-10"
            >
              <div className="relative h-20 w-20">
                <div className="absolute inset-0 rounded-full neu-convex" />
                <div className="absolute inset-2 rounded-full neu-pressed flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              </div>
              <p className="mt-6 text-lg font-semibold text-foreground">
                {status === "zipping" ? "正在打包..." : "正在部署到全球边缘..."}
              </p>
              <div className="mt-3 h-2 w-48 overflow-hidden rounded-full neu-pressed-sm">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{Math.round(progress * 100)}%</p>
            </motion.div>
          )}
        </AnimatePresence>

        {status === "done" && deployUrl && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="neu-card p-8 text-center"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full neu-convex text-primary">
              <Check className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-foreground">部署完成</h2>
            <p className="mt-1 text-muted-foreground">你的站点已在全球边缘上线</p>

            <div className="mx-auto mt-6 flex max-w-md items-center gap-2 rounded-xl neu-pressed-sm p-2">
              <code className="flex-1 truncate px-3 text-sm font-mono text-foreground">{deployUrl}</code>
              <Button size="sm" variant="ghost" onClick={copyUrl}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button asChild size="sm" variant="lemon">
                <a href={deployUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="mr-1 h-4 w-4" />
                  打开
                </a>
              </Button>
            </div>

            <Button onClick={reset} variant="outline" className="mt-8">
              继续部署
            </Button>
          </motion.div>
        )}

        {status === "error" && (
          <div className="neu-card p-8 text-center border-destructive/30">
            <p className="text-lg font-semibold text-destructive">部署失败</p>
            <Button onClick={reset} variant="outline" className="mt-4">
              重试
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
