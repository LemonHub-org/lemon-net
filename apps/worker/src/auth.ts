import {
  hashPassword,
  verifyPassword,
  generateId,
  generateToken,
  hashToken,
  hashIp,
  parseBasicAuth,
  RESERVED_AVATAR_COLORS,
} from "./utils";
import {
  createUser,
  getUserByEmail,
  createSession,
  getSessionByToken,
  deleteSession,
  updateLastLogin,
  getIpAccountCount,
  incrementIpAccountCount,
  checkRateLimit,
} from "./db";
import type { Env } from "@lemonhub/shared";

const SESSION_DAYS = 7;
const MAX_ACCOUNTS_PER_IP = 3;

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    displayName: string | null;
    avatarColor: string;
    createdAt: string;
  };
}

export async function handleRegister(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const ipHash = ip === "unknown" ? "" : await hashIp(ip);

  if (ipHash) {
    const rate = await checkRateLimit(env.DB, `register:${ipHash}`, 60 * 60 * 1000, 10);
    if (!rate.allowed) {
      return jsonError("请求过于频繁，请稍后再试", 429, { "Retry-After": String(rate.retryAfter) });
    }
  }

  const body = await request.json<{ email: string; password: string; displayName?: string }>();
  const email = body.email?.trim().toLowerCase();
  const password = body.password;
  const displayName = body.displayName?.trim();

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return jsonError("请输入有效的邮箱地址");
  }
  if (!password || password.length < 8) {
    return jsonError("密码长度至少 8 位");
  }

  const existing = await getUserByEmail(env.DB, email);
  if (existing) {
    return jsonError("该邮箱已被注册");
  }

  if (ipHash) {
    const ipCount = await getIpAccountCount(env.DB, ipHash);
    if (ipCount >= MAX_ACCOUNTS_PER_IP) {
      return jsonError("该网络环境下注册账号数量已达上限");
    }
  }

  const userId = generateId("u");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await hashPassword(password, salt);
  const avatarColor = RESERVED_AVATAR_COLORS[Math.floor(Math.random() * RESERVED_AVATAR_COLORS.length)];

  const user = await createUser(env.DB, {
    id: userId,
    email,
    passwordHash,
    displayName,
    avatarColor,
  });

  if (ipHash) {
    await incrementIpAccountCount(env.DB, ipHash);
  }
  const session = await issueSession(request, env, userId);

  return jsonOk({ user, sessionToken: session.rawToken });
}

export async function handleLogin(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const ipHash = ip === "unknown" ? "" : await hashIp(ip);

  if (ipHash) {
    const rate = await checkRateLimit(env.DB, `login:${ipHash}`, 60 * 60 * 1000, 10);
    if (!rate.allowed) {
      return jsonError("登录尝试过多，请稍后再试", 429, { "Retry-After": String(rate.retryAfter) });
    }
  }

  const body = await request.json<{ email: string; password: string }>();
  const email = body.email?.trim().toLowerCase();
  const password = body.password;

  if (!email || !password) {
    return jsonError("请输入邮箱和密码");
  }

  const user = await getUserByEmail(env.DB, email);
  if (!user) {
    return jsonError("邮箱或密码错误");
  }

  const dbUser = await env.DB.prepare(`SELECT password_hash FROM users WHERE id = ?`).bind(user.id).first();
  const storedHash = String(dbUser?.password_hash ?? "");
  const valid = await verifyPassword(password, storedHash);
  if (!valid) {
    return jsonError("邮箱或密码错误");
  }

  await updateLastLogin(env.DB, user.id);
  const session = await issueSession(request, env, user.id);

  return jsonOk({ user, sessionToken: session.rawToken });
}

export async function handleLogout(request: Request, env: Env): Promise<Response> {
  const auth = parseBasicAuth(request);
  if (auth) {
    const tokenHash = await hashToken(auth.token);
    await deleteSession(env.DB, tokenHash);
  }
  return jsonOk({ ok: true });
}

export async function handleMe(request: Request, env: Env): Promise<Response> {
  const user = await requireAuth(request, env);
  if (!user) return jsonError("未登录", 401);
  return jsonOk({ user });
}

export async function requireAuth(request: Request, env: Env): Promise<NonNullable<AuthenticatedRequest["user"]> | null> {
  const auth = parseBasicAuth(request);
  if (!auth) return null;
  const tokenHash = await hashToken(auth.token);
  const session = await getSessionByToken(env.DB, tokenHash);
  if (!session) return null;
  return session.user;
}

async function issueSession(
  request: Request,
  env: Env,
  userId: string
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateToken();
  const tokenHash = await hashToken(rawToken);
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const ipHash = await hashIp(ip);
  const userAgent = request.headers.get("User-Agent") ?? undefined;
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await createSession(env.DB, {
    id: generateId("s"),
    userId,
    tokenHash,
    ipHash,
    userAgent,
    expiresAt,
  });

  return { rawToken, expiresAt };
}

function jsonError(message: string, status = 400, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify({ success: false, error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function jsonOk<T>(data: T): Response {
  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
