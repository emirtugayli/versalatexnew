"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  FileText,
  ScanSearch,
  Shapes,
  ArrowRight,
  Check,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface ModuleData {
  number: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  icon: LucideIcon;
  href: string;
  features: string[];
}

const modules: ModuleData[] = [
  {
    number: "01",
    slug: "yazi",
    title: "Yazı Aracı",
    subtitle: "Dizgi Motoru",
    description:
      "Kaynak materyallerden InDesign JSX uyumlu yapılandırılmış veri bloklarına otomatik dönüşüm.",
    icon: FileText,
    href: "/panel/yazi",
    features: [
      "Otomatik tip analizi",
      "MAGENTA kod üretimi",
      "MEB müfredat eşleştirme",
    ],
  },
  {
    number: "02",
    slug: "editor",
    title: "Editör Motoru",
    subtitle: "Denetim Motoru",
    description:
      "5 katmanlı editoryal denetim protokolü ile context proofing dahil kapsamlı içerik analizi.",
    icon: ScanSearch,
    href: "/panel/editor",
    features: [
      "K1-K5 katmanlı analiz",
      "Context proofing",
      "Otomatik DUMP raporu",
    ],
  },
  {
    number: "03",
    slug: "sekil",
    title: "Şekil Motoru",
    subtitle: "Görsel Motoru",
    description:
      "22 pedagojik stilde kademe bazlı görsel üretim. AI destekli render pipeline.",
    icon: Shapes,
    href: "/panel/sekil",
    features: [
      "22 pedagojik stil",
      "FAZ-READ soru analizi",
      "Kapalı sistem kontrolü",
    ],
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.3 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: [0.25, 0.4, 0.25, 1] as const },
  },
};

export default function PanelDashboard({ userName }: { userName: string }) {
  return (
    <div className="container mx-auto px-6 py-16 max-w-5xl">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="text-center mb-6"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100 border border-gray-200 text-gray-500 text-xs font-medium mb-5">
          <Sparkles className="h-3 w-3" />
          Üretim Platformu
        </div>
        <h2 className="text-3xl font-bold tracking-tight mb-3 text-gray-900">
          Hoş geldin, {userName}!
        </h2>
        <p className="text-gray-500 text-lg">
          Çalışmak istediğin modülü seç.
        </p>
      </motion.div>

      {/* Divider */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
        className="h-px bg-gray-200 max-w-xs mx-auto mb-14 origin-center"
      />

      {/* Module Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <motion.div key={mod.slug} variants={itemVariants}>
              <Link href={mod.href} className="block h-full group">
                <motion.div
                  whileHover={{
                    scale: 1.03,
                    y: -6,
                    transition: { duration: 0.2, ease: "easeOut" },
                  }}
                  className="relative h-full rounded-2xl border border-gray-200 bg-white p-7 flex flex-col gap-4 shadow-sm hover:shadow-xl hover:border-gray-300 transition-all duration-300 cursor-pointer"
                >
                  {/* Module number */}
                  <span className="absolute top-4 left-5 text-xs font-mono text-gray-300 font-medium">
                    {mod.number}
                  </span>

                  {/* Icon */}
                  <div className="flex justify-center mt-2">
                    <div className="p-4 rounded-2xl bg-gray-100 border border-gray-200/50 group-hover:bg-gray-900 group-hover:border-gray-900 transition-colors duration-300">
                      <Icon className="h-8 w-8 text-gray-700 group-hover:text-white transition-colors duration-300" />
                    </div>
                  </div>

                  {/* Title */}
                  <div className="text-center">
                    <h3 className="text-xl font-semibold text-gray-900">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {mod.subtitle}
                    </p>
                  </div>

                  {/* Description */}
                  <p className="text-sm text-gray-500 leading-relaxed text-center">
                    {mod.description}
                  </p>

                  {/* Features */}
                  <ul className="space-y-1.5 mt-auto">
                    {mod.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-center gap-2 text-xs text-gray-500"
                      >
                        <Check className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  {/* CTA Button */}
                  <div className="flex justify-center pt-2">
                    <span className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium group-hover:bg-gray-800 transition-colors shadow-sm">
                      Başlat
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Bottom info */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.8 }}
        className="mt-16 text-center"
      >
        <p className="text-xs text-gray-300">
          Her modül bağımsız çalışır veya birlikte kullanılabilir.
        </p>
      </motion.div>
    </div>
  );
}
