"use client";

import Link from "next/link";
import { motion, useInView, useScroll } from "framer-motion";
import { useRef, useEffect, useState } from "react";
import {
  FileText,
  ScanSearch,
  Shapes,
  Zap,
  Layers,
  Palette,
  Upload,
  Sparkles,
  Download,
  Check,
  Star,
  Shield,
  FileCode,
  GraduationCap,
  ArrowRight,
  Mail,
  MapPin,
  ChevronRight,
  Eye,
  ClipboardCheck,
  Brain,
  Settings,
  BarChart3,
  Puzzle,
  BookOpenCheck,
  ShieldCheck,
} from "lucide-react";
import {
  AnimatedSection,
  StaggerContainer,
  StaggerItem,
} from "@/components/landing/AnimatedSection";
import { CountUp } from "@/components/landing/CountUp";
import { FloatingShapes } from "@/components/landing/FloatingShapes";

/* ───────────────── Data ───────────────── */

const modules = [
  {
    icon: FileText,
    title: "Yazı Aracı",
    subtitle: "Dizgi Motoru",
    description:
      "Kaynak materyallerden yapılandırılmış veri bloklarına otomatik dönüşüm. InDesign JSX uyumlu çıktı ile dizgi sürecinizi uçtan uca otomatikleştirin.",
    features: [
      "Otomatik içerik tip analizi",
      "MAGENTA kod üretimi",
      "MEB müfredat eşleştirme",
      "Çok sütunlu kaynak desteği",
    ],
    gradient: "from-gray-50 to-gray-100",
    iconBg: "bg-gray-100",
    iconColor: "text-gray-700",
  },
  {
    icon: ScanSearch,
    title: "Editör Motoru",
    subtitle: "Denetim Motoru",
    description:
      "5 katmanlı editoryal denetim protokolü ile içeriklerinizi yayın öncesi kapsamlı analize tabi tutun. Context proofing dahil.",
    features: [
      "K1-K5 katmanlı analiz",
      "Gerçek zamanlı denetim raporları",
      "GROA güvenilirlik doğrulama",
      "Otomatik DUMP raporu",
    ],
    gradient: "from-gray-50 to-gray-100",
    iconBg: "bg-gray-100",
    iconColor: "text-gray-700",
  },
  {
    icon: Shapes,
    title: "Şekil Motoru",
    subtitle: "Görsel Motoru",
    description:
      "Pedagojik görselleri AI ile üretin. Soru analizi, kompozisyon planlama ve kademe bazlı görsel render pipeline.",
    features: [
      "22 pedagojik stil",
      "FAZ-READ soru analizi",
      "Kademeye uygun üretim",
      "Kapalı sistem kontrolü",
    ],
    gradient: "from-gray-50 to-gray-100",
    iconBg: "bg-gray-100",
    iconColor: "text-gray-700",
  },
];

const features = [
  {
    icon: BookOpenCheck,
    title: "Context Proofing",
    description:
      "İçerik bağlamını doğrulayan yapay zeka — kelime düzeyinde değil, anlam düzeyinde denetim. Pedagojik tutarlılık ve konu bütünlüğü kontrolü.",
  },
  {
    icon: ShieldCheck,
    title: "Editoryal Uyumluluk Denetimi",
    description:
      "TDK/imla, pedagojik doğruluk, mizanpaj tutarlılığı, cevap doğrulama ve müfredat uyumu — 5 katmanlı editoryal denetim protokolü.",
  },
  {
    icon: Layers,
    title: "Modüler AI Pipeline",
    description:
      "%93 token optimizasyonu ile maliyet-verimli yapay zeka çağrıları. Her operasyon için ayrı ayrı optimize edilmiş modüler prompt mimarisi.",
  },
  {
    icon: FileCode,
    title: "InDesign Entegrasyonu",
    description:
      "Yapılandırılmış veri blokları doğrudan InDesign JSX scriptlerine aktarılır. Sıfır manuel müdahale ile baskıya hazır çıktı.",
  },
  {
    icon: Palette,
    title: "Pedagojik Görsel Üretimi",
    description:
      "22 farklı akademik stil ile ilkokul, ortaokul ve lise kademelerine uygun görsel üretim. Her kademe için özel detay seviyesi.",
  },
  {
    icon: GraduationCap,
    title: "MEB Müfredat Eşleştirme",
    description:
      "Kazanım kodları ile otomatik içerik-müfredat uyum kontrolü. İçeriklerinizin MEB standartlarına tam uyumunu garanti edin.",
  },
];

const pipelineSteps = [
  {
    icon: Upload,
    title: "İçerik Alımı",
    description: "PDF ve görsel kaynaklar analiz edilir",
  },
  {
    icon: Brain,
    title: "Yapısal Dönüşüm",
    description: "Veri blokları oluşturulur",
  },
  {
    icon: ClipboardCheck,
    title: "Editoryal Denetim",
    description: "Context proofing + K1-K5",
  },
  {
    icon: Check,
    title: "Yayın Onayı",
    description: "InDesign'a hazır çıktı",
  },
];

const qualityFeatures = [
  {
    icon: Brain,
    title: "Context-Aware AI Analizi",
    description:
      "Bağlam farkındalığına sahip yapay zeka, içerik tutarlılığını cümle düzeyinde değil konu bütünlüğü düzeyinde denetler.",
  },
  {
    icon: Eye,
    title: "Güvenilirlik Skoru Sistemi",
    description:
      "Her çıktıya atanan bağımsız skor ile kalite şeffaflığı. Eşik altı sonuçlar otomatik olarak insan onayına yönlendirilir.",
  },
  {
    icon: BarChart3,
    title: "Operasyonel Şeffaflık",
    description:
      "Süreç boyunca anlık raporlama. Hangi katmanda hangi bulgular tespit edildi, gerçek zamanlı izleyin.",
  },
  {
    icon: Puzzle,
    title: "Bağımsız Modül Mimarisi",
    description:
      "Dizgi, denetim ve görsel motorlarını ihtiyaca göre ayrı ayrı veya entegre olarak devreye alın.",
  },
];

const stats = [
  { value: "%93", label: "Maliyet Optimizasyonu", icon: Zap },
  { value: "5", label: "Editoryal Denetim Katmanı", icon: Layers },
  { value: "22", label: "Akademik Görsel Stili", icon: Palette },
  { value: "3", label: "Entegre Üretim Modülü", icon: Settings },
];

const testimonials = [
  {
    text: "Eskiden bir soru bankasını InDesign'a aktarmak günlerimizi alıyordu. VersaLatex ile aynı işi 15 dakikada yapıyoruz. Üstelik denetim motoru sayesinde hataları da anında yakalıyoruz.",
    name: "Mehmet K.",
    title: "İçerik Müdürü, Omega Yayınları",
  },
  {
    text: "Şekil motoru muhteşem. 22 farklı pedagojik stilde görsel üretebiliyoruz. Artık illüstratör aramamıza gerek kalmadı, AI her kademeye uygun görseller üretiyor.",
    name: "Ayşe T.",
    title: "Editör, Beta Eğitim Yayıncılık",
  },
  {
    text: "5 katmanlı denetim sistemi işimizi çok kolaylaştırdı. TDK kontrolünden kazanım uyumuna kadar her şeyi tek platformda yapıyoruz. Context proofing özelliği çığır açtı.",
    name: "Can S.",
    title: "Yayın Koordinatörü, Delta Yayınları",
  },
];

/* ───────────────── Navbar ───────────────── */

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (latest) => {
      setScrolled(latest > 0.02);
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

  return (
    <nav
      className={`sticky top-0 z-50 border-b transition-all duration-300 ${
        scrolled
          ? "bg-white/80 backdrop-blur-xl border-gray-200 shadow-sm"
          : "bg-transparent border-transparent"
      }`}
    >
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <motion.span
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="text-2xl font-bold tracking-tight text-gray-900"
        >
          VersaLatex
        </motion.span>
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-500"
        >
          <a
            href="#nasil-calisir"
            className="hover:text-gray-900 transition-colors"
          >
            Nasıl Çalışır?
          </a>
          <a
            href="#ozellikler"
            className="hover:text-gray-900 transition-colors"
          >
            Platform Avantajları
          </a>
          <a href="#moduller" className="hover:text-gray-900 transition-colors">
            Modüller
          </a>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Link
            href="/giris"
            className="px-5 py-2.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium transition-all duration-200 hover:shadow-lg hover:shadow-gray-300/50"
          >
            Giriş Yap
          </Link>
        </motion.div>
      </div>
    </nav>
  );
}

/* ───────────────── Hero Word Animation ───────────────── */

function AnimatedWords({
  text,
  className,
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  return (
    <span className={className}>
      {text.split(" ").map((word, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, filter: "blur(8px)", y: 10 }}
          animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
          transition={{
            duration: 0.4,
            delay: delay + i * 0.08,
            ease: "easeOut",
          }}
          className="inline-block mr-[0.3em]"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

/* ───────────────── Component ───────────────── */

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900">
      {/* ── 1. Navbar ── */}
      <Navbar />

      {/* ── 2. Hero ── */}
      <section className="relative overflow-hidden">
        <FloatingShapes />
        <div className="relative z-10 container mx-auto px-6 pt-20 pb-20 max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gray-100 border border-gray-200 text-gray-700 text-sm font-medium mb-8"
          >
            <motion.div
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            >
              <Sparkles className="h-4 w-4" />
            </motion.div>
            AI Destekli Eğitim Yayıncılığı Platformu
          </motion.div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 leading-tight">
            <AnimatedWords
              text="Yayıncılık Operasyonlarınızı"
              delay={0.3}
            />
            <br />
            <AnimatedWords
              text="Dijitalleştirin"
              className="bg-clip-text text-transparent bg-gradient-to-r from-gray-900 via-gray-600 to-gray-400"
              delay={0.6}
            />
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1 }}
            className="text-lg md:text-xl text-gray-500 mb-10 max-w-2xl mx-auto leading-relaxed"
          >
            Kaynak materyallerden baskıya hazır InDesign çıktısına — yapay zeka
            destekli dizgi, editoryal denetim ve görsel üretim süreçlerinizi tek
            platformda yönetin.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.2 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
          >
            <Link
              href="/giris"
              className="group inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-base font-semibold transition-all duration-200 shadow-lg shadow-gray-300/50 hover:shadow-xl hover:shadow-gray-300/50"
            >
              Hemen Başlayın
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href="#nasil-calisir"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg border border-gray-300 text-gray-700 text-base font-medium hover:border-gray-500 hover:text-gray-900 transition-all duration-200"
            >
              Nasıl Çalışır?
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.5 }}
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-gray-400"
          >
            {[
              "Uçtan Uca Otomasyon",
              "Editoryal Denetim Protokolü",
              "Context Proofing",
              "InDesign Entegrasyonu",
              "Müfredat Uyum Kontrolü",
            ].map((item, i) => (
              <span key={i} className="flex items-center gap-2">
                {i > 0 && (
                  <span className="hidden sm:inline text-gray-300">
                    &middot;
                  </span>
                )}
                {item}
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── 3. Nasıl Çalışır? ── */}
      <section id="nasil-calisir" className="bg-gray-50 py-20">
        <div className="container mx-auto px-6 max-w-5xl">
          <AnimatedSection className="text-center mb-16">
            <p className="text-sm font-semibold text-gray-400 tracking-wide uppercase mb-3">
              Süreç
            </p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Üç Adımda Baskıya Hazır İçerik
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Kaynaklarınızı yükleyin, AI yapılandırsın, baskıya hazır çıktıyı
              indirin.
            </p>
          </AnimatedSection>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-8">

            {[
              {
                step: 1,
                icon: Upload,
                title: "Kaynak Entegrasyonu",
                desc: "PDF veya görsel kaynaklarınızı platforma yükleyin. Soru bankası, deneme, konu anlatımı — her format desteklenir.",
              },
              {
                step: 2,
                icon: Sparkles,
                title: "AI Yapılandırma",
                desc: "Çok katmanlı AI motorumuz içeriğinizi analiz eder, yapılandırır ve InDesign uyumlu veri bloklarına dönüştürür.",
              },
              {
                step: 3,
                icon: Download,
                title: "Baskıya Hazır Çıktı",
                desc: "Oluşturulan JSX scriptlerini InDesign'a aktarın. Editoryal denetimden geçmiş, anında dizgiye hazır çıktı.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.step} className="text-center">
                  <div className="relative inline-block mb-6">
                    <motion.div
                      whileHover={{ scale: 1.05, rotate: 2 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      className="w-20 h-20 rounded-2xl bg-white border-2 border-gray-200 shadow-sm flex items-center justify-center mx-auto"
                    >
                      <Icon className="h-8 w-8 text-gray-700" />
                    </motion.div>
                    <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-gray-900 text-white text-xs font-bold flex items-center justify-center shadow">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">
                    {item.desc}
                  </p>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* ── 4. Modül Vitrin ── */}
      <section id="moduller" className="py-20">
        <div className="container mx-auto px-6 max-w-6xl">
          <AnimatedSection className="text-center mb-16">
            <p className="text-sm font-semibold text-gray-400 tracking-wide uppercase mb-3">
              Üç Modül, Tek Platform
            </p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Her Operasyona Özel AI Motoru
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Dizgiden editoryal denetime, görsel üretimden müfredat analizine —
              tüm üretim hattınız tek platformda.
            </p>
          </AnimatedSection>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {modules.map((mod) => {
              const Icon = mod.icon;
              return (
                <StaggerItem key={mod.title}>
                  <motion.div
                    whileHover={{
                      scale: 1.02,
                      y: -4,
                      transition: { duration: 0.2 },
                    }}
                    className={`rounded-2xl border border-gray-200 bg-gradient-to-br ${mod.gradient} shadow-sm hover:shadow-xl transition-shadow duration-300 p-8 flex flex-col gap-5 h-full`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-xl ${mod.iconBg}`}>
                        <Icon className={`h-6 w-6 ${mod.iconColor}`} />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">{mod.title}</h3>
                        <p className="text-xs text-gray-400">{mod.subtitle}</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 leading-relaxed">
                      {mod.description}
                    </p>
                    <ul className="space-y-2 mt-auto">
                      {mod.features.map((f) => (
                        <li
                          key={f}
                          className="flex items-center gap-2 text-sm text-gray-700"
                        >
                          <Check className="h-4 w-4 text-gray-500 shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* ── 5. Platform Avantajları ── */}
      <section id="ozellikler" className="bg-gray-50 py-20">
        <div className="container mx-auto px-6 max-w-6xl">
          <AnimatedSection className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Platform Avantajları
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Eğitim yayıncılığı operasyonlarınız için tasarlanmış kurumsal
              düzeyde özellikler.
            </p>
          </AnimatedSection>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <StaggerItem key={feat.title}>
                  <motion.div
                    whileHover={{
                      y: -4,
                      transition: { duration: 0.2 },
                    }}
                    className="rounded-2xl border border-gray-200 bg-white p-6 hover:shadow-lg transition-all duration-300 h-full"
                  >
                    <div className="p-2.5 rounded-xl bg-gray-100 w-fit mb-4">
                      <Icon className="h-5 w-5 text-gray-700" />
                    </div>
                    <h3 className="font-semibold mb-2">{feat.title}</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">
                      {feat.description}
                    </p>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* ── 6. Kurumsal Kalite Güvencesi ── */}
      <section className="py-20">
        <div className="container mx-auto px-6 max-w-5xl">
          <AnimatedSection className="text-center mb-16">
            <p className="text-sm font-semibold text-gray-400 tracking-wide uppercase mb-3">
              Kurumsal Kalite Güvencesi
            </p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Uçtan Uca Kalite Kontrol
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              VersaLatex her çıktıyı bağımsız güvenilirlik skoru ile sunar.
              İnsan onayı olmadan hiçbir çıktı yayın hattına girmez.
            </p>
          </AnimatedSection>

          {/* Pipeline */}
          <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
            {pipelineSteps.map((step, i) => {
              const Icon = step.icon;
              const isLast = i === pipelineSteps.length - 1;
              return (
                <StaggerItem key={step.title} className="relative text-center">
                  <motion.div
                    whileHover={{ scale: 1.03 }}
                    className="rounded-2xl border-2 p-6 transition-all duration-200 border-gray-200 bg-white"
                  >
                    <Icon
                      className="h-8 w-8 mx-auto mb-3 text-gray-400"
                    />
                    <h4 className="font-semibold text-sm mb-1">{step.title}</h4>
                    <p className="text-xs text-gray-400">{step.description}</p>
                  </motion.div>
                  {!isLast && (
                    <ChevronRight className="hidden md:block absolute top-1/2 -right-3 -translate-y-1/2 h-5 w-5 text-gray-300" />
                  )}
                </StaggerItem>
              );
            })}
          </StaggerContainer>

          {/* Quality features */}
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {qualityFeatures.map((qf) => {
              const Icon = qf.icon;
              return (
                <StaggerItem key={qf.title}>
                  <motion.div
                    whileHover={{ x: 4 }}
                    className="flex gap-4 p-5 rounded-xl border border-gray-100 bg-gray-50 hover:bg-white hover:shadow-md transition-all duration-200"
                  >
                    <div className="p-2.5 rounded-xl bg-white border border-gray-200 h-fit">
                      <Icon className="h-5 w-5 text-gray-700" />
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1">{qf.title}</h4>
                      <p className="text-sm text-gray-500 leading-relaxed">
                        {qf.description}
                      </p>
                    </div>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* ── 7. İstatistikler Bandı ── */}
      <section className="bg-gray-900 py-16 overflow-hidden">
        <div className="container mx-auto px-6 max-w-5xl">
          <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <StaggerItem key={stat.label} className="text-center">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    <Icon className="h-6 w-6 text-gray-400 mx-auto mb-3" />
                    <div className="text-4xl font-bold text-white mb-1">
                      <CountUp target={stat.value} />
                    </div>
                    <div className="text-sm text-gray-400">{stat.label}</div>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* ── 8. Sektörden Geri Bildirimler ── */}
      <section className="py-20">
        <div className="container mx-auto px-6 max-w-6xl">
          <AnimatedSection className="text-center mb-16">
            <p className="text-sm font-semibold text-gray-400 tracking-wide uppercase mb-3">
              Sektörden Geri Bildirimler
            </p>
            <h2 className="text-3xl md:text-4xl font-bold">
              Yayıncılar Ne Diyor?
            </h2>
          </AnimatedSection>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t) => (
              <StaggerItem key={t.name}>
                <motion.div
                  whileHover={{
                    y: -6,
                    transition: { duration: 0.2 },
                  }}
                  className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm hover:shadow-lg transition-all duration-300 h-full flex flex-col"
                >
                  <div className="flex gap-0.5 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.1 }}
                      >
                        <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                      </motion.div>
                    ))}
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed mb-6 flex-1">
                    &ldquo;{t.text}&rdquo;
                  </p>
                  <div className="border-t border-gray-100 pt-4">
                    <p className="font-semibold text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.title}</p>
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ── 9. CTA Banner ── */}
      <section className="mx-6 mb-20">
        <AnimatedSection>
          <motion.div
            whileHover={{ scale: 1.01 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="relative max-w-5xl mx-auto rounded-3xl bg-gray-900 p-12 md:p-16 text-center overflow-hidden"
          >
            {/* Gradient shimmer */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent animate-[shimmer_3s_infinite]" />
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Üretim Hattınızı Güçlendirin
              </h2>
              <p className="text-gray-400 text-lg mb-8 max-w-xl mx-auto">
                Yapay zeka destekli yayıncılık platformuyla operasyonel
                verimliliğinizi artırın.
              </p>
              <Link
                href="/giris"
                className="group inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-white text-gray-900 font-semibold hover:bg-gray-100 transition-all duration-200 shadow-lg"
              >
                Giriş Yap
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </motion.div>
        </AnimatedSection>
      </section>

      {/* ── 10. Footer ── */}
      <footer className="border-t border-gray-200 bg-gray-50">
        <div className="container mx-auto px-6 py-12 max-w-6xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            <div>
              <span className="text-xl font-bold text-gray-900">
                VersaLatex
              </span>
              <p className="text-sm text-gray-500 mt-3 leading-relaxed">
                Eğitim yayıncılarının operasyonel verimliliğini artıran AI
                destekli üretim platformu.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-sm text-gray-900 mb-4">
                Platform
              </h4>
              <ul className="space-y-2 text-sm text-gray-500">
                <li>
                  <a
                    href="#ozellikler"
                    className="hover:text-gray-900 transition-colors"
                  >
                    Platform Avantajları
                  </a>
                </li>
                <li>
                  <a
                    href="#nasil-calisir"
                    className="hover:text-gray-900 transition-colors"
                  >
                    Nasıl Çalışır?
                  </a>
                </li>
                <li>
                  <a
                    href="#moduller"
                    className="hover:text-gray-900 transition-colors"
                  >
                    Modüller
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm text-gray-900 mb-4">
                Hukuki
              </h4>
              <ul className="space-y-2 text-sm text-gray-500">
                <li>
                  <a
                    href="#"
                    className="hover:text-gray-900 transition-colors"
                  >
                    Gizlilik Politikası
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-gray-900 transition-colors"
                  >
                    Kullanım Koşulları
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-gray-900 transition-colors"
                  >
                    KVKK Aydınlatma Metni
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm text-gray-900 mb-4">
                İletişim
              </h4>
              <ul className="space-y-3 text-sm text-gray-500">
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-gray-700 shrink-0" />
                  <span>info@versalatex.com</span>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-gray-700 shrink-0 mt-0.5" />
                  <span>İstanbul, Türkiye</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-200 mt-10 pt-6 text-center text-xs text-gray-400">
            &copy; 2026 VersaLatex. Tüm hakları saklıdır.
          </div>
        </div>
      </footer>
    </main>
  );
}
