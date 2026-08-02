"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { registerUser } from "@/lib/api";
import { toast } from "sonner";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await registerUser({ email, password, displayName: displayName || undefined });
      toast.success("注册成功");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "注册失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-3xl neu-card p-8"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full neu-convex text-primary">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8">
              <path d="M12 2C8.5 2 5.5 4 4 7c-1.5 3-1 6.5 1.5 9s6 3.5 9 2.5c3-1 6-4 6.5-7.5.5-3.5-1.5-7-5-9z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-foreground">创建账号</h1>
          <p className="mt-2 text-muted-foreground">无需验证，即刻部署</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground" htmlFor="email">
              邮箱
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl neu-pressed-sm px-4 py-3 text-sm outline-none focus:neu-pressed bg-transparent text-foreground placeholder:text-muted-foreground"
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground" htmlFor="displayName">
              昵称（可选）
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl neu-pressed-sm px-4 py-3 text-sm outline-none focus:neu-pressed bg-transparent text-foreground placeholder:text-muted-foreground"
              placeholder="Lemon Lover"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground" htmlFor="password">
              密码
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl neu-pressed-sm px-4 py-3 text-sm outline-none focus:neu-pressed bg-transparent text-foreground placeholder:text-muted-foreground"
              placeholder="至少 8 位"
            />
          </div>

          <Button type="submit" disabled={loading} variant="lemon" className="w-full">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            注册
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          已有账号？{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            登录
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
