import { getProjectBySubdomain, getVersionById, type DbEnv } from "./db";

const MIME_TYPES: Record<string, string> = {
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
  xml: "application/xml",
  txt: "text/plain",
  md: "text/markdown",
  map: "application/json",
};

export async function handleHosting(request: Request, env: DbEnv & { LEMONHUB_BUCKET: R2Bucket }): Promise<Response> {
  const url = new URL(request.url);
  const hostname = url.hostname;
  const subdomain = hostname.split(".")[0];

  if (!subdomain || subdomain === "www" || hostname === "localhost" || hostname === "lemonhub.net") {
    return new Response("LemonHub Hosting Gateway", { status: 200 });
  }

  const project = await getProjectBySubdomain(env.DB, subdomain);
  if (!project || !project.activeVersionId) {
    return notFound(subdomain);
  }

  const version = await getVersionById(env.DB, project.activeVersionId);
  if (!version || version.status !== "ready") {
    return notFound(subdomain);
  }

  let path = decodeURIComponent(url.pathname);
  if (path.endsWith("/")) path += "index.html";
  if (path === "/") path = "/index.html";

  const r2Path = `${version.storagePrefix}${path}`;
  const object = await env.LEMONHUB_BUCKET.get(r2Path);

  if (!object) {
    const fallback = await env.LEMONHUB_BUCKET.get(`${version.storagePrefix}/index.html`);
    if (!fallback) {
      return notFound(subdomain);
    }
    return serveObject(fallback, "/index.html");
  }

  return serveObject(object, path);
}

function serveObject(object: R2ObjectBody, path: string): Response {
  const ext = path.split(".").pop()?.toLowerCase() || "";
  const contentType = object.httpMetadata?.contentType || MIME_TYPES[ext] || "application/octet-stream";
  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("Cache-Control", ext === "html" ? "public, max-age=0, must-revalidate" : "public, max-age=86400");
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(object.body, { headers, status: 200 });
}

function notFound(subdomain: string): Response {
  return new Response(
    `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Not Found · ${subdomain}.lemonhub.net</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0a0a0b; color: #fafafa; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
    .box { text-align: center; max-width: 420px; padding: 2rem; }
    .lemon { font-size: 4rem; }
    h1 { font-size: 1.5rem; font-weight: 600; margin: 1rem 0 0.5rem; }
    p { color: #a1a1aa; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="box">
    <div class="lemon">🍋</div>
    <h1>${subdomain}.lemonhub.net</h1>
    <p>这个站点尚未部署，或者项目没有活跃的版本。<br>请在控制台上传构建产物。</p>
  </div>
</body>
</html>`,
    {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );
}
