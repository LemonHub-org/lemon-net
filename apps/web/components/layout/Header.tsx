"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/button";

export function Header({ user }: { user?: { displayName: string | null; email: string } | null }) {
  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-0 left-0 right-0 z-50 p-4"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between rounded-2xl neu-flat px-6">
        <Link href="/" className="text-xl font-bold tracking-tight text-foreground transition-transform hover:scale-105">
          LemonHub
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggle className="h-10 w-10" />
          {user ? (
            <Button asChild variant="secondary" className="hidden sm:inline-flex h-10">
              <Link href="/dashboard">控制台</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="secondary" className="hidden sm:inline-flex h-10">
                <Link href="/login">登录</Link>
              </Button>
              <Button asChild variant="lemon" className="h-10">
                <Link href="/register">免费开始</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </motion.header>
  );
}
