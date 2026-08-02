import type { User, Project, Version, Session } from "@lemonhub/shared";

export interface DbEnv {
  DB: D1Database;
}

export async function createUser(
  db: D1Database,
  data: {
    id: string;
    email: string;
    passwordHash: string;
    displayName?: string;
    avatarColor: string;
  }
): Promise<User> {
  await db
    .prepare(
      `INSERT INTO users (id, email, password_hash, display_name, avatar_color) VALUES (?, ?, ?, ?, ?)`
    )
    .bind(data.id, data.email, data.passwordHash, data.displayName ?? null, data.avatarColor)
    .run();
  return {
    id: data.id,
    email: data.email,
    displayName: data.displayName ?? null,
    avatarColor: data.avatarColor,
    createdAt: new Date().toISOString(),
  };
}

export async function getUserByEmail(db: D1Database, email: string): Promise<User | null> {
  const row = await db.prepare(`SELECT * FROM users WHERE email = ?`).bind(email).first();
  if (!row) return null;
  return mapUser(row);
}

export async function getUserById(db: D1Database, id: string): Promise<User | null> {
  const row = await db.prepare(`SELECT * FROM users WHERE id = ?`).bind(id).first();
  if (!row) return null;
  return mapUser(row);
}

function mapUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    email: String(row.email),
    displayName: row.display_name ? String(row.display_name) : null,
    avatarColor: String(row.avatar_color),
    createdAt: String(row.created_at),
  };
}

export async function createSession(
  db: D1Database,
  data: { id: string; userId: string; tokenHash: string; ipHash: string; userAgent?: string; expiresAt: Date }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO sessions (id, user_id, token_hash, ip_hash, user_agent, expires_at) VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(data.id, data.userId, data.tokenHash, data.ipHash, data.userAgent ?? null, data.expiresAt.toISOString())
    .run();
}

export async function getSessionByToken(db: D1Database, tokenHash: string): Promise<Session | null> {
  const row = await db
    .prepare(
      `SELECT s.*, u.email, u.display_name, u.avatar_color, u.created_at as user_created_at
       FROM sessions s
       JOIN users u ON s.user_id = u.id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`
    )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  return {
    token: "", // not stored raw
    user: {
      id: String(row.user_id),
      email: String(row.email),
      displayName: row.display_name ? String(row.display_name) : null,
      avatarColor: String(row.avatar_color),
      createdAt: String(row.user_created_at),
    },
    expiresAt: String(row.expires_at),
  };
}

export async function deleteSession(db: D1Database, tokenHash: string): Promise<void> {
  await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
}

export async function updateLastLogin(db: D1Database, userId: string): Promise<void> {
  await db
    .prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`)
    .bind(userId)
    .run();
}

export async function getIpAccountCount(db: D1Database, ipHash: string): Promise<number> {
  const row = await db.prepare(`SELECT account_count FROM ip_registry WHERE ip_hash = ?`).bind(ipHash).first();
  return row ? Number(row.account_count) : 0;
}

export async function incrementIpAccountCount(db: D1Database, ipHash: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO ip_registry (ip_hash, account_count, last_seen_at) VALUES (?, 1, datetime('now'))
       ON CONFLICT(ip_hash) DO UPDATE SET account_count = account_count + 1, last_seen_at = datetime('now')`
    )
    .bind(ipHash)
    .run();
}

export async function checkRateLimit(
  db: D1Database,
  key: string,
  windowMs: number,
  maxRequests: number
): Promise<{ allowed: boolean; retryAfter?: number }> {
  const now = Date.now();
  const keyHash = await crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(key))
    .then((buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join(""));

  const row = await db.prepare(`SELECT count, window_start FROM rate_limits WHERE key_hash = ?`).bind(keyHash).first();

  if (!row) {
    await db
      .prepare(`INSERT INTO rate_limits (key_hash, count, window_start) VALUES (?, 1, ?)`)
      .bind(keyHash, now)
      .run();
    return { allowed: true };
  }

  const count = Number(row.count);
  const windowStart = Number(row.window_start);

  if (now - windowStart > windowMs) {
    await db
      .prepare(`UPDATE rate_limits SET count = 1, window_start = ? WHERE key_hash = ?`)
      .bind(now, keyHash)
      .run();
    return { allowed: true };
  }

  if (count >= maxRequests) {
    return { allowed: false, retryAfter: Math.ceil((windowStart + windowMs - now) / 1000) };
  }

  await db
    .prepare(`UPDATE rate_limits SET count = count + 1 WHERE key_hash = ?`)
    .bind(keyHash)
    .run();
  return { allowed: true };
}

export async function createProject(
  db: D1Database,
  data: { id: string; userId: string; name: string; subdomain: string }
): Promise<Project> {
  await db
    .prepare(`INSERT INTO projects (id, user_id, name, subdomain) VALUES (?, ?, ?, ?)`)
    .bind(data.id, data.userId, data.name, data.subdomain)
    .run();
  return {
    id: data.id,
    userId: data.userId,
    name: data.name,
    subdomain: data.subdomain,
    activeVersionId: null,
    createdAt: new Date().toISOString(),
  };
}

export async function getProjectBySubdomain(db: D1Database, subdomain: string): Promise<Project | null> {
  const row = await db.prepare(`SELECT * FROM projects WHERE subdomain = ?`).bind(subdomain).first();
  return row ? mapProject(row) : null;
}

export async function getProjectsByUser(db: D1Database, userId: string): Promise<Project[]> {
  const { results } = await db.prepare(`SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC`).bind(userId).all();
  return (results ?? []).map(mapProject);
}

export async function getProjectById(db: D1Database, id: string): Promise<Project | null> {
  const row = await db.prepare(`SELECT * FROM projects WHERE id = ?`).bind(id).first();
  return row ? mapProject(row) : null;
}

export async function deleteProject(db: D1Database, id: string): Promise<void> {
  await db.prepare(`DELETE FROM projects WHERE id = ?`).bind(id).run();
}

export async function setActiveVersion(db: D1Database, projectId: string, versionId: string | null): Promise<void> {
  await db
    .prepare(`UPDATE projects SET active_version_id = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(versionId, projectId)
    .run();
}

function mapProject(row: Record<string, unknown>): Project {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    subdomain: String(row.subdomain),
    activeVersionId: row.active_version_id ? String(row.active_version_id) : null,
    createdAt: String(row.created_at),
  };
}

export async function createVersion(
  db: D1Database,
  data: { id: string; projectId: string; versionNum: number; storagePrefix: string }
): Promise<Version> {
  await db
    .prepare(
      `INSERT INTO versions (id, project_id, version_num, storage_prefix, status) VALUES (?, ?, ?, ?, 'processing')`
    )
    .bind(data.id, data.projectId, data.versionNum, data.storagePrefix)
    .run();
  return {
    id: data.id,
    projectId: data.projectId,
    versionNum: data.versionNum,
    fileCount: 0,
    totalBytes: 0,
    status: "processing",
    storagePrefix: data.storagePrefix,
    createdAt: new Date().toISOString(),
  };
}

export async function updateVersionStatus(
  db: D1Database,
  id: string,
  status: Version["status"],
  fileCount: number,
  totalBytes: number
): Promise<void> {
  await db
    .prepare(`UPDATE versions SET status = ?, file_count = ?, total_bytes = ? WHERE id = ?`)
    .bind(status, fileCount, totalBytes, id)
    .run();
}

export async function getVersionsByProject(db: D1Database, projectId: string): Promise<Version[]> {
  const { results } = await db
    .prepare(`SELECT * FROM versions WHERE project_id = ? ORDER BY version_num DESC`)
    .bind(projectId)
    .all();
  return (results ?? []).map(mapVersion);
}

export async function getVersionById(db: D1Database, id: string): Promise<Version | null> {
  const row = await db.prepare(`SELECT * FROM versions WHERE id = ?`).bind(id).first();
  return row ? mapVersion(row) : null;
}

function mapVersion(row: Record<string, unknown>): Version {
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    versionNum: Number(row.version_num),
    fileCount: Number(row.file_count),
    totalBytes: Number(row.total_bytes),
    status: String(row.status) as Version["status"],
    storagePrefix: String(row.storage_prefix),
    createdAt: String(row.created_at),
  };
}
