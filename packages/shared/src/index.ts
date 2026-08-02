export interface User {
  id: string;
  email: string;
  displayName: string | null;
  avatarColor: string;
  createdAt: string;
}

export interface Session {
  token: string;
  user: User;
  expiresAt: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  subdomain: string;
  activeVersionId: string | null;
  createdAt: string;
}

export interface Version {
  id: string;
  projectId: string;
  versionNum: number;
  fileCount: number;
  totalBytes: number;
  status: "ready" | "processing" | "failed";
  storagePrefix: string;
  createdAt: string;
}

export interface Deployment {
  id: string;
  versionId: string;
  durationMs: number;
  createdAt: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface Env {
  LEMONHUB_BUCKET: R2Bucket;
  DB: D1Database;
  JWT_SECRET: string;
  APP_NAME: string;
}
