"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Heart,
  MessageCircle,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";

const DIALOGUES = [
  {
    eyebrow: "欢迎来到 LemonHub",
    text: "你好呀！我是 LemonHub 的小柠檬女仆。把构建产物交给我，马上就能上线～",
  },
  {
    eyebrow: "部署小贴士",
    text: "准备好 ZIP 或静态文件了吗？我会陪你把第一个站点发布到云端。",
  },
  {
    eyebrow: "今日能量满格",
    text: "零流量费、全球边缘节点，还有你的专属子域名。今天也要元气部署！",
  },
  {
    eyebrow: "随时待命",
    text: "遇到问题就点我。我会在这里给你打气，也会带你去控制台。",
  },
];

export function Mascot() {
  const [open, setOpen] = useState(false);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const dialogue = DIALOGUES[dialogueIndex];

  function nextDialogue() {
    setDialogueIndex((index) => (index + 1) % DIALOGUES.length);
  }

  return (
    <aside
      aria-label="LemonHub 柠檬女仆宠物"
      className="fixed inset-x-4 bottom-4 z-40 flex justify-end sm:inset-x-auto sm:bottom-6 sm:right-6"
    >
      <div className="flex flex-col items-end">
        <AnimatePresence mode="wait">
          {open && (
            <motion.section
              key="mascot-dialogue"
              id="mascot-dialogue"
              initial={{ opacity: 0, y: 18, scale: 0.94, transformOrigin: "bottom right" }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="mb-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[1.75rem] border border-border/70 bg-background p-4 text-left neu-flat"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl neu-convex text-primary">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                      LemonHub pet
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-foreground">柠檬女仆 · 在线</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full p-1.5 text-muted-foreground transition-all hover:neu-flat-sm hover:text-foreground"
                  aria-label="关闭宠物提示"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 rounded-2xl neu-pressed p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Heart className="h-3.5 w-3.5 fill-current" />
                  {dialogue.eyebrow}
                </div>
                <p className="mt-2 text-sm leading-6 text-foreground">{dialogue.text}</p>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={nextDialogue}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl neu-flat-sm px-3 py-2.5 text-xs font-semibold text-secondary-foreground transition-transform hover:-translate-y-0.5"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  换一句
                </button>
                <Link
                  href="/register"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl neu-lemon px-3 py-2.5 text-xs font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
                >
                  开始部署
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={() => setOpen((value) => !value)}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
          whileHover={{ y: -5, scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          aria-expanded={open}
          aria-controls="mascot-dialogue"
          aria-label={open ? "收起柠檬女仆提示" : "打开柠檬女仆提示"}
          className="group relative h-64 w-40 overflow-hidden rounded-[2rem] border border-border/70 bg-background p-1 neu-flat outline-none transition-transform focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:h-72 sm:w-44"
        >
          <div className="absolute inset-1 overflow-hidden rounded-[1.75rem] neu-pressed">
            <Image
              src="/lemon-maid.png"
              alt="举着柠檬汽水的 LemonHub 柠檬女仆"
              fill
              className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 640px) 152px, 168px"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/65" />
          </div>

          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full neu-flat-sm px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            在线陪伴
          </div>

          <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full neu-convex text-primary transition-transform group-hover:rotate-6">
            {open ? <ChevronRight className="h-4 w-4 rotate-90" /> : <MessageCircle className="h-4 w-4" />}
          </span>

          <div className="absolute inset-x-0 bottom-0 p-4 text-left text-white">
            <div className="flex items-center gap-1.5">
              <p className="text-base font-bold tracking-tight">柠檬女仆</p>
              <Check className="h-4 w-4 rounded-full bg-primary p-0.5 text-primary-foreground" />
            </div>
            <p className="mt-0.5 text-[11px] text-white/80">
              {open ? "点击收起小提示" : "点我聊聊 · 陪你部署"}
            </p>
          </div>
        </motion.button>
      </div>
    </aside>
  );
}
