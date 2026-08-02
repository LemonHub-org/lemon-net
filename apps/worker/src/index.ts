import type { Env } from "@lemonhub/shared";
import { handleRegister, handleLogin, handleLogout, handleMe, requireAuth } from "./auth";
import { handleHosting } from "./hosting";
import {
  createProject,
  getProjectById,
  getProjectsByUser,
  getProjectBySubdomain,
  deleteProject,
  createVersion,
  updateVersionStatus,
  getVersionsByProject,
  getVersionById,
  setActiveVersion,
} from "./db";
import { generateId, isValidSubdomain, jsonResponse, slugifyName } from "./utils";
import { unzip } from "fflate";

const MAX_PROJECTS_PER_USER = 3;
const MAX_ZIP_BYTES = 100 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 250 * 1024 * 1024;
const MAX_FILES = 500;

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        },
      });
    }

    const url = new URL(request.url);

    try {
      if (url.pathname.startsWith("/api/")) {
        return await handleApi(request, env);
      }
      return await handleHosting(request, env);
    } catch (err) {
      console.error(err);
      return jsonResponse({ error: "Internal Server Error" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;

async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method;
  const path = url.pathname;

  if (path === "/api/auth/register" && method === "POST") return handleRegister(request, env);
  if (path === "/api/auth/login" && method === "POST") return handleLogin(request, env);
  if (path === "/api/auth/logout" && method === "POST") return handleLogout(request, env);
  if (path === "/api/me" && method === "GET") return handleMe(request, env);

  const user = await requireAuth(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);

  if (path === "/api/projects" && method === "GET") {
    const projects = await getProjectsByUser(env.DB, user.id);
    return jsonResponse({ projects });
  }

  if (path === "/api/projects" && method === "POST") {
    const body = await request.json<{ name: string; subdomain?: string }>();
    const name = body.name?.trim();
    if (!name || name.length < 2 || name.length > 40) {
      return jsonResponse({ error: "项目名称长度 2-40 字符" }, 400);
    }

    const existing = await getProjectsByUser(env.DB, user.id);
    if (existing.length >= MAX_PROJECTS_PER_USER) {
      return jsonResponse({ error: "免费用户最多创建 3 个项目" }, 403);
    }

    let subdomain = body.subdomain?.trim().toLowerCase() || slugifyName(name);
    const validation = isValidSubdomain(subdomain);
    if (!validation.valid) return jsonResponse({ error: validation.error }, 400);

    const taken = await getProjectBySubdomain(env.DB, subdomain);
    if (taken) {
      return jsonResponse({ error: "该子域名已被占用" }, 409);
    }

    const project = await createProject(env.DB, {
      id: generateId("p"),
      userId: user.id,
      name,
      subdomain,
    });

    return jsonResponse({ project }, 201);
  }

  const projectMatch = path.match(/^\/api\/projects\/([^/]+)$/);
  if (projectMatch && method === "GET") {
    const project = await getProjectById(env.DB, projectMatch[1]);
    if (!project || project.userId !== user.id) return jsonResponse({ error: "Not found" }, 404);
    const versions = await getVersionsByProject(env.DB, project.id);
    return jsonResponse({ project: { ...project, versions } });
  }

  if (projectMatch && method === "DELETE") {
    const project = await getProjectById(env.DB, projectMatch[1]);
    if (!project || project.userId !== user.id) return jsonResponse({ error: "Not found" }, 404);
    await deleteProject(env.DB, project.id);
    return jsonResponse({ ok: true });
  }

  const versionsMatch = path.match(/^\/api\/projects\/([^/]+)\/versions$/);
  if (versionsMatch && method === "GET") {
    const project = await getProjectById(env.DB, versionsMatch[1]);
    if (!project || project.userId !== user.id) return jsonResponse({ error: "Not found" }, 404);
    const versions = await getVersionsByProject(env.DB, project.id);
    return jsonResponse({ versions });
  }

  const deployMatch = path.match(/^\/api\/projects\/([^/]+)\/deploy$/);
  if (deployMatch && method === "POST") {
    const project = await getProjectById(env.DB, deployMatch[1]);
    if (!project || project.userId !== user.id) return jsonResponse({ error: "Not found" }, 404);
    return handleDeploy(request, env, project);
  }

  const activateMatch = path.match(/^\/api\/projects\/([^/]+)\/versions\/([^/]+)\/activate$/);
  if (activateMatch && method === "POST") {
    const project = await getProjectById(env.DB, activateMatch[1]);
    if (!project || project.userId !== user.id) return jsonResponse({ error: "Not found" }, 404);
    const version = await getVersionById(env.DB, activateMatch[2]);
    if (!version || version.projectId !== project.id || version.status !== "ready") {
      return jsonResponse({ error: "Invalid version" }, 400);
    }
    await setActiveVersion(env.DB, project.id, version.id);
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: "Not found" }, 404);
}

async function handleDeploy(
  request: Request,
  env: Env,
  project: { id: string; userId: string; name: string; subdomain: string }
): Promise<Response> {
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return jsonResponse({ error: "Expected multipart/form-data" }, 400);
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonResponse({ error: "Missing zip file" }, 400);
  }

  const bytes = await file.arrayBuffer();
  if (bytes.byteLength > MAX_ZIP_BYTES) {
    return jsonResponse({ error: "ZIP 文件超过 100MB 限制" }, 413);
  }

  const versions = await getVersionsByProject(env.DB, project.id);
  const nextVersionNum = versions.length > 0 ? Math.max(...versions.map((v) => v.versionNum)) + 1 : 1;
  const versionId = generateId("v");
  const storagePrefix = `projects/${project.id}/versions/${versionId}`;

  const version = await createVersion(env.DB, {
    id: versionId,
    projectId: project.id,
    versionNum: nextVersionNum,
    storagePrefix,
  });

  try {
    const entries = await unzipPromise(new Uint8Array(bytes));

    let totalBytes = 0;
    let fileCount = 0;
    const uploads: Promise<unknown>[] = [];

    for (const [name, data] of Object.entries(entries)) {
      if (name.endsWith("/")) continue;
      if (fileCount >= MAX_FILES) throw new Error("Too many files");
      totalBytes += data.length;
      if (totalBytes > MAX_UNCOMPRESSED_BYTES) throw new Error("Uncompressed size too large");

      const path = `${storagePrefix}/${sanitizePath(name)}`;
      const contentType = guessContentType(name);
      uploads.push(
        env.LEMONHUB_BUCKET.put(path, data, {
          httpMetadata: { contentType },
        })
      );
      fileCount++;
    }

    await Promise.all(uploads);
    await updateVersionStatus(env.DB, versionId, "ready", fileCount, totalBytes);
    await setActiveVersion(env.DB, project.id, versionId);

    return jsonResponse({
      version: { ...version, status: "ready", fileCount, totalBytes },
      url: `https://${project.subdomain}.lemonhub.net`,
    });
  } catch (err) {
    await updateVersionStatus(env.DB, versionId, "failed", 0, 0);
    console.error("Deploy failed:", err);
    return jsonResponse({ error: err instanceof Error ? err.message : "Deploy failed" }, 500);
  }
}

function unzipPromise(data: Uint8Array): Promise<Record<string, Uint8Array>> {
  return new Promise((resolve, reject) => {
    unzip(data, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

function sanitizePath(path: string): string {
  return path
    .replace(/\\/g, "/")
    .split("/")
    .filter((part) => part !== ".." && part !== ".")
    .join("/");
}

function guessContentType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  const map: Record<string, string> = {
    html: "text/html",
    htm: "text/html",
    css: "text/css",
    js: "application/javascript",
    mjs: "application/javascript",
    json: "application/json",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    svg: "image/svg+xml",
    ico: "image/x-icon",
    webp: "image/webp",
    woff: "font/woff",
    woff2: "font/woff2",
    ttf: "font/ttf",
    otf: "font/otf",
    eot: "application/vnd.ms-fontobject",
    pdf: "application/pdf",
    txt: "text/plain",
    md: "text/markdown",
    map: "application/json",
  };
  return map[ext] || "application/octet-stream";
}
