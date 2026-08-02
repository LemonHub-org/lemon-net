"use server";

import { cookies } from "next/headers";

const API_BASE = process.env.NEXT_PUBLIC_LEMONHUB_API_URL || "http://127.0.0.1:8787";

async function fetchApi(path: string, options: RequestInit = {}) {
  const cookieStore = cookies();
  const session = cookieStore.get("lemonhub_session")?.value;

  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (session) {
    headers.set("Authorization", `Bearer ${session}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    data?: unknown;
    error?: string;
  };

  if (!res.ok) {
    throw new Error(data.error || `请求失败: ${res.status}`);
  }

  return data.success && data.data !== undefined ? data.data : data;
}

export async function registerUser(input: {
  email: string;
  password: string;
  displayName?: string;
}) {
  const data = (await fetchApi("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  })) as { user: unknown; sessionToken: string };

  cookies().set("lemonhub_session", data.sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });

  return data.user;
}

export async function loginUser(input: { email: string; password: string }) {
  const data = (await fetchApi("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  })) as { user: unknown; sessionToken: string };

  cookies().set("lemonhub_session", data.sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });

  return data.user;
}

export async function logoutUser() {
  try {
    await fetchApi("/api/auth/logout", { method: "POST" });
  } catch {
    // ignore
  }
  cookies().delete("lemonhub_session");
}

export async function getMe() {
  try {
    return (await fetchApi("/api/me")) as { user: unknown } | undefined;
  } catch {
    return undefined;
  }
}

export async function getProjects() {
  return (await fetchApi("/api/projects")) as { projects: unknown[] };
}

export async function createProject(input: { name: string; subdomain?: string }) {
  return (await fetchApi("/api/projects", {
    method: "POST",
    body: JSON.stringify(input),
  })) as { project: unknown };
}

export async function getProject(id: string) {
  return (await fetchApi(`/api/projects/${id}`)) as {
    project: unknown & { versions?: unknown[] };
  };
}

export async function deleteProject(id: string) {
  return fetchApi(`/api/projects/${id}`, { method: "DELETE" });
}

export async function deployProject(id: string, formData: FormData) {
  const cookieStore = cookies();
  const session = cookieStore.get("lemonhub_session")?.value;

  const res = await fetch(`${API_BASE}/api/projects/${id}/deploy`, {
    method: "POST",
    body: formData,
    headers: session ? { Authorization: `Bearer ${session}` } : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    data?: unknown;
    error?: string;
  };
  if (!res.ok) throw new Error(data.error || `部署失败: ${res.status}`);
  return data.data as { version: unknown; url: string };
}

export async function activateVersion(projectId: string, versionId: string) {
  return fetchApi(`/api/projects/${projectId}/versions/${versionId}/activate`, {
    method: "POST",
  });
}
