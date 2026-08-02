"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Zap, Globe, Shield, Layers, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";

function NeuOrb() {
  return (
    <div className="relative mx-auto h-48 w-48 sm:h-64 sm:w-64">
      <div className="absolute inset-0 rounded-full neu-convex" />
      <div className="absolute inset-4 rounded-full neu-pressed flex items-center justify-center">
        <div className="relative h-24 w-24 sm:h-32 sm:w-32 rounded-full neu-convex flex items-center justify-center">
          <Rocket className="h-12 w-12 sm:h-16 sm:w-16 text-primary" />
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <main className="relative mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center px-6 pt-24 pb-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 inline-flex items-center gap-2 rounded-full neu-pressed-sm px-5 py-2 text-sm text-muted-foreground"
        >
          <Zap className="h-4 w-4 text-primary" />
          <span>基于 Cloudflare R2 + Worker</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl text-5xl font-bold tracking-tight sm:text-7xl md:text-8xl"
        >
          <span className="text-balance text-foreground">Ship. Sip.</span>
          <br />
          <span className="text-balance text-primary">Show.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl"
        >
          上传前端构建产物，3 秒获得独立子域名。
          <br className="hidden sm:block" />
          零流量费、零服务器运维、全球边缘加速。
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 flex flex-col items-center gap-4 sm:flex-row"
        >
          <Button asChild size="lg" variant="lemon" className="group px-8 text-lg">
            <Link href="/register">
              免费部署第一个站点
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg" className="px-8 text-lg">
            <Link href="/login">已有账号？登录</Link>
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mt-16"
        >
          <NeuOrb />
        </motion.div>

        <section className="mt-24 grid w-full max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Zap, title: "3 秒上线", desc: "上传即部署，无需等待构建队列" },
            { icon: Globe, title: "全球边缘", desc: "Cloudflare 全球 300+ 节点加速" },
            { icon: Shield, title: "零流量费", desc: "R2 出站流量完全免费" },
            { icon: Layers, title: "无限子域", desc: "每个项目独立 lemonhub.net 子域名" },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.7 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="neu-card p-6 text-left"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl neu-convex text-primary">
                <item.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{item.desc}</p>
            </motion.div>
          ))}
        </section>

        <footer className="mt-32 pb-12 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} LemonHub.net · 为前端而生的静态站点托管
        </footer>
      </main>
    </div>
  );
}
