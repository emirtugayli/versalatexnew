"use client";

import Link from "next/link";
import { Suspense } from "react";
import { motion } from "framer-motion";
import LoginForm from "@/components/auth/LoginForm";
import { FloatingShapes } from "@/components/landing/FloatingShapes";
import { ArrowLeft, Sparkles } from "lucide-react";

export default function GirisPage() {
  return (
    <main className="min-h-screen bg-white relative overflow-hidden flex items-center justify-center">
      <FloatingShapes />

      <div className="relative z-10 w-full max-w-sm px-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="text-center mb-8"
        >
          <Link href="/" className="inline-block">
            <span className="text-3xl font-bold text-gray-900 tracking-tight">
              VersaLatex
            </span>
          </Link>
          <p className="text-gray-500 mt-2 text-sm">
            Kurumsal üretim platformuna giriş yapın
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
          className="rounded-2xl border border-gray-200 bg-white shadow-xl shadow-gray-200/50 p-8"
        >
          <Suspense>
            <LoginForm />
          </Suspense>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-6 text-center"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Ana Sayfaya Dön
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
