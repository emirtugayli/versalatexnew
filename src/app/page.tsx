import Link from "next/link";
import {
  FileText,
  ScanSearch,
  Shapes,
  Zap,
  Layers,
  Palette,
  LayoutGrid,
} from "lucide-react";

const modules = [
  {
    icon: FileText,
    title: "Yazı Aracı",
    subtitle: "Dizgi Motoru",
    description:
      "PDF ve görsel kaynaklardan eğitim içeriklerini otomatik olarak InDesign JSX scriptine uyumlu yapılandırılmış veri bloklarına dönüştürün. Soru bankası, deneme sınavı ve konu anlatım desteği.",
    features: [
      "Otomatik tip analizi",
      "MAGENTA kod üretimi",
      "MEB kazanım eşleştirme",
      "Sütun okuma",
    ],
  },
  {
    icon: ScanSearch,
    title: "Editör Motoru",
    subtitle: "Denetim Motoru",
    description:
      "Eğitim materyallerinizi 5 katmanlı AI analiz protokolüyle denetleyin. TDK/imla, pedagoji, mizanpaj, cevap doğrulama ve kazanım uyumu kontrolü tek platformda.",
    features: [
      "K1-K5 katmanlı analiz",
      "Gerçek zamanlı bulgu raporları",
      "GROA doğrulama",
      "Otomatik DUMP raporu",
    ],
  },
  {
    icon: Shapes,
    title: "Şekil Motoru",
    subtitle: "Görsel Motoru",
    description:
      "Eğitim materyalleri için pedagojik görseller üretin. Soru analizi, kompozisyon planlama ve AI destekli görsel render pipeline ile profesyonel illüstrasyonlar.",
    features: [
      "22 pedagojik stil",
      "FAZ-READ soru analizi",
      "Kademeye uygun üretim",
      "Kapalı sistem kontrolü",
    ],
  },
];

const stats = [
  {
    icon: Zap,
    value: "%93",
    label: "Token Tasarrufu",
    description: "Modüler prompt mimarisi ile",
  },
  {
    icon: Layers,
    value: "5",
    label: "Katmanlı Denetim",
    description: "K1'den K5'e kapsamlı analiz",
  },
  {
    icon: Palette,
    value: "22",
    label: "Pedagojik Stil",
    description: "Kademeye uygun görsel üretim",
  },
  {
    icon: LayoutGrid,
    value: "3",
    label: "Modül, Tek Platform",
    description: "Yazı, denetim ve görsel bir arada",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 shadow-sm">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <span className="text-2xl font-bold tracking-tight text-indigo-600">
            VersaLatex
          </span>
          <Link
            href="/giris"
            className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
          >
            Sisteme Giriş Yap
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="container mx-auto px-6 pt-24 pb-16 max-w-4xl text-center">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-6 leading-tight text-gray-900">
          Eğitim Yayıncılığında
          <br />
          <span className="text-indigo-600">AI Destekli Üretim Platformu</span>
        </h1>
        <p className="text-lg md:text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
          PDF kaynaklarınızı InDesign-uyumlu veri bloklarına dönüştürün.
          Pedagojik görseller üretin. İçeriklerinizi 5 katmanlı AI denetimiyle
          kontrol edin.
        </p>
        <Link
          href="/giris"
          className="inline-block px-8 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-base font-semibold transition-colors"
        >
          Sisteme Giriş Yap
        </Link>
      </section>

      {/* Module Showcase */}
      <section className="container mx-auto px-6 py-20 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow p-8 flex flex-col gap-5"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-indigo-50">
                    <Icon className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-gray-500">{mod.subtitle}</p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {mod.description}
                </p>
                <div className="flex flex-wrap gap-2 mt-auto">
                  {mod.features.map((f) => (
                    <span
                      key={f}
                      className="text-xs px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Stats */}
      <section className="bg-slate-50 py-16">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="text-center p-6 rounded-xl border border-gray-200 bg-white shadow-sm"
                >
                  <Icon className="h-5 w-5 text-indigo-600 mx-auto mb-3" />
                  <div className="text-3xl font-bold text-indigo-600 mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm font-medium text-gray-900 mb-1">
                    {stat.label}
                  </div>
                  <div className="text-xs text-gray-500">
                    {stat.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-gray-50 mt-12">
        <div className="container mx-auto px-6 py-8 text-center text-sm text-gray-500">
          <p>
            VersaLatex &copy; 2026 &mdash; Eğitim Yayıncılığında AI Destekli
            Üretim Platformu
          </p>
          <p className="mt-1">
            İletişim:{" "}
            <span className="text-indigo-600">info@versalatex.com</span>
          </p>
        </div>
      </footer>
    </main>
  );
}
