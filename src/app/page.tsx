import Link from "next/link";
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
} from "lucide-react";

/* ───────────────── Data ───────────────── */

const modules = [
  {
    icon: FileText,
    title: "Yazı Aracı",
    subtitle: "Dizgi Motoru",
    description:
      "PDF ve görsel kaynaklardan eğitim içeriklerini otomatik olarak InDesign JSX scriptine uyumlu yapılandırılmış veri bloklarına dönüştürün.",
    features: [
      "Otomatik tip analizi",
      "MAGENTA kod üretimi",
      "MEB kazanım eşleştirme",
      "Sütun okuma desteği",
    ],
  },
  {
    icon: ScanSearch,
    title: "Editör Motoru",
    subtitle: "Denetim Motoru",
    description:
      "Eğitim materyallerinizi 5 katmanlı AI analiz protokolüyle denetleyin. TDK/imla, pedagoji, mizanpaj, cevap doğrulama ve kazanım uyumu.",
    features: [
      "K1-K5 katmanlı analiz",
      "Gerçek zamanlı raporlar",
      "GROA doğrulama",
      "Otomatik DUMP raporu",
    ],
  },
  {
    icon: Shapes,
    title: "Şekil Motoru",
    subtitle: "Görsel Motoru",
    description:
      "Eğitim materyalleri için pedagojik görseller üretin. Soru analizi, kompozisyon planlama ve AI destekli görsel render pipeline.",
    features: [
      "22 pedagojik stil",
      "FAZ-READ soru analizi",
      "Kademeye uygun üretim",
      "Kapalı sistem kontrolü",
    ],
  },
];

const features = [
  {
    icon: ScanSearch,
    title: "Yüksek Doğruluk OCR",
    description:
      "Herhangi bir PDF veya görsel kaynağı yükleyin — gelişmiş AI ile içerik yapısını analiz eder, metin ve görselleri ayırır.",
  },
  {
    icon: Layers,
    title: "Modüler Prompt Mimarisi",
    description:
      "Akıllı prompt yapılandırması ile %93 token tasarrufu. Her işlem için optimize edilmiş, modüler AI çağrıları.",
  },
  {
    icon: Shield,
    title: "5 Katmanlı Denetim",
    description:
      "K1'den K5'e kapsamlı analiz protokolü: TDK/imla, pedagoji, mizanpaj, cevap doğrulama ve kazanım uyumu.",
  },
  {
    icon: FileCode,
    title: "InDesign Uyumlu Çıktı",
    description:
      "Oluşturulan yapılandırılmış veri blokları doğrudan InDesign JSX scriptlerine aktarılır. Anında dizgiye hazır.",
  },
  {
    icon: Palette,
    title: "22 Pedagojik Stil",
    description:
      "İlkokul, ortaokul ve lise kademelerine uygun görsel üretim. Her kademe için özel stil ve detay seviyesi.",
  },
  {
    icon: GraduationCap,
    title: "MEB Kazanım Eşleştirme",
    description:
      "İçeriklerinizi MEB müfredatına otomatik eşleştirin. Kazanım kodları ve açıklamaları ile uyum kontrolü.",
  },
];

const pipelineSteps = [
  {
    icon: Upload,
    title: "Kaynak Analizi",
    description: "PDF/görsel yüklenir",
  },
  {
    icon: Brain,
    title: "AI İşleme",
    description: "İçerik yapılandırılır",
  },
  {
    icon: ClipboardCheck,
    title: "Denetim Raporu",
    description: "5 katman kontrol",
  },
  {
    icon: Check,
    title: "Onaylı Çıktı",
    description: "InDesign'a hazır",
  },
];

const qualityFeatures = [
  {
    icon: Brain,
    title: "Çok Katmanlı AI Motoru",
    description:
      "Gemini 2.5 Flash ve 3 Flash Preview modelleri ile her içerik tipi için optimize edilmiş işleme.",
  },
  {
    icon: Eye,
    title: "GROA Doğrulama",
    description:
      "Her çıktıda güvenilirlik kontrolü. Düşük güvenli sonuçlar otomatik olarak işaretlenir.",
  },
  {
    icon: BarChart3,
    title: "Gerçek Zamanlı Raporlar",
    description:
      "İşlem sırasında anlık bulgu ve hata raporları. Her adımda neler olduğunu görün.",
  },
  {
    icon: Puzzle,
    title: "Modüler Mimari",
    description:
      "İhtiyacınıza göre modül seçin. Yazı, denetim ve görsel motorlarını bağımsız veya birlikte kullanın.",
  },
];

const stats = [
  { value: "%93", label: "Token Tasarrufu", icon: Zap },
  { value: "5", label: "Katmanlı Denetim", icon: Layers },
  { value: "22", label: "Pedagojik Stil", icon: Palette },
  { value: "3", label: "Modül, Tek Platform", icon: Settings },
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
    text: "5 katmanlı denetim sistemi işimizi çok kolaylaştırdı. TDK kontrolünden kazanım uyumuna kadar her şeyi tek platformda yapıyoruz. DUMP raporları çok detaylı.",
    name: "Can S.",
    title: "Yayın Koordinatörü, Delta Yayınları",
  },
];

/* ───────────────── Component ───────────────── */

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900">
      {/* ── 1. Navbar ── */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-gray-200">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <span className="text-2xl font-bold tracking-tight text-gray-900">
            VersaLatex
          </span>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-500">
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
              Özellikler
            </a>
            <a
              href="#moduller"
              className="hover:text-gray-900 transition-colors"
            >
              Modüller
            </a>
          </div>
          <Link
            href="/giris"
            className="px-5 py-2.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium transition-colors"
          >
            Giriş Yap
          </Link>
        </div>
      </nav>

      {/* ── 2. Hero ── */}
      <section className="container mx-auto px-6 pt-20 pb-16 max-w-4xl text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gray-100 border border-gray-200 text-gray-700 text-sm font-medium mb-8">
          <Sparkles className="h-4 w-4" />
          AI Destekli Eğitim Yayıncılığı Platformu
        </div>

        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 leading-tight">
          Eğitim İçeriklerinizi Dönüştürün,
          <br />
          <span className="text-gray-500">
            Dakikalar İçinde Dizin
          </span>
        </h1>

        <p className="text-lg md:text-xl text-gray-500 mb-10 max-w-2xl mx-auto leading-relaxed">
          PDF ve görsel kaynaklarınızdan InDesign-uyumlu veri blokları
          oluşturun. AI ile denetleyin, pedagojik görseller üretin.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
          <Link
            href="/giris"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-base font-semibold transition-colors shadow-lg shadow-gray-300"
          >
            Hemen Başlayın
            <ArrowRight className="h-5 w-5" />
          </Link>
          <a
            href="#nasil-calisir"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg border border-gray-300 text-gray-700 text-base font-medium hover:border-gray-500 hover:text-gray-900 transition-colors"
          >
            Nasıl Çalışır?
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-gray-400">
          <span>3 Modül</span>
          <span className="hidden sm:inline text-gray-300">&middot;</span>
          <span>22 Pedagojik Stil</span>
          <span className="hidden sm:inline text-gray-300">&middot;</span>
          <span>%93 Token Tasarrufu</span>
          <span className="hidden sm:inline text-gray-300">&middot;</span>
          <span>5 Katmanlı Denetim</span>
          <span className="hidden sm:inline text-gray-300">&middot;</span>
          <span>InDesign Uyumlu</span>
        </div>
      </section>

      {/* ── 3. Nasıl Çalışır? ── */}
      <section id="nasil-calisir" className="bg-gray-50 py-20">
        <div className="container mx-auto px-6 max-w-5xl">
          <p className="text-sm font-semibold text-gray-400 tracking-wide uppercase text-center mb-3">
            Nasıl Çalışır?
          </p>
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
            Üç Adımda Yayına Hazır İçerik
          </h2>
          <p className="text-gray-500 text-center max-w-2xl mx-auto mb-16">
            Kaynaklarınızı yükleyin, AI işlemeye bırakın, InDesign&apos;a hazır
            çıktıyı indirin.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Connector lines (desktop only) */}
            <div className="hidden md:block absolute top-16 left-[calc(33.33%+0.5rem)] w-[calc(33.33%-1rem)] h-0.5 bg-gray-300" />
            <div className="hidden md:block absolute top-16 left-[calc(66.66%+0.5rem)] w-[calc(33.33%-1rem)] h-0.5 bg-gray-300" />

            {[
              {
                step: 1,
                icon: Upload,
                title: "Yükle",
                desc: "PDF veya görsel kaynaklarınızı platforma yükleyin. Soru bankası, deneme, konu anlatımı — her format desteklenir.",
              },
              {
                step: 2,
                icon: Sparkles,
                title: "AI İşlesin",
                desc: "Gemini AI motorumuz içeriğinizi analiz eder, yapılandırır ve InDesign uyumlu veri bloklarına dönüştürür.",
              },
              {
                step: 3,
                icon: Download,
                title: "İndirin & Kullanın",
                desc: "Oluşturulan JSX scriptlerini InDesign'a aktarın. Anında dizgiye hazır çıktı alın.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="text-center">
                  <div className="relative inline-block mb-6">
                    <div className="w-20 h-20 rounded-2xl bg-white border-2 border-gray-200 shadow-sm flex items-center justify-center mx-auto">
                      <Icon className="h-8 w-8 text-gray-700" />
                    </div>
                    <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-gray-900 text-white text-xs font-bold flex items-center justify-center shadow">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 4. Modül Vitrin ── */}
      <section id="moduller" className="py-20">
        <div className="container mx-auto px-6 max-w-6xl">
          <p className="text-sm font-semibold text-gray-400 tracking-wide uppercase text-center mb-3">
            Üç Modül, Tek Platform
          </p>
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
            Her İhtiyaca Özel AI Motoru
          </h2>
          <p className="text-gray-500 text-center max-w-2xl mx-auto mb-16">
            Dizgiden denetime, görselden analize — tüm üretim hattınız tek
            platformda.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {modules.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-lg transition-all duration-300 p-8 flex flex-col gap-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-gray-100">
                      <Icon className="h-6 w-6 text-gray-700" />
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
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 5. Neden VersaLatex? ── */}
      <section id="ozellikler" className="bg-gray-50 py-20">
        <div className="container mx-auto px-6 max-w-6xl">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
            Neden VersaLatex?
          </h2>
          <p className="text-gray-500 text-center max-w-2xl mx-auto mb-16">
            Eğitim yayıncılarının ihtiyaçlarına özel tasarlanmış kapsamlı
            özellikler.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.slice(0, 4).map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-gray-200 bg-white p-6 hover:shadow-md transition-shadow"
                >
                  <div className="p-2.5 rounded-xl bg-gray-100 w-fit mb-4">
                    <Icon className="h-5 w-5 text-gray-700" />
                  </div>
                  <h3 className="font-semibold mb-2">{feat.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6 max-w-2xl mx-auto">
            {features.slice(4).map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-gray-200 bg-white p-6 hover:shadow-md transition-shadow"
                >
                  <div className="p-2.5 rounded-xl bg-gray-100 w-fit mb-4">
                    <Icon className="h-5 w-5 text-gray-700" />
                  </div>
                  <h3 className="font-semibold mb-2">{feat.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 6. Kalite Garantisi ── */}
      <section className="py-20">
        <div className="container mx-auto px-6 max-w-5xl">
          <p className="text-sm font-semibold text-gray-400 tracking-wide uppercase text-center mb-3">
            Kalite Garantisi
          </p>
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
            Her Adımda Kontrol Sizde
          </h2>
          <p className="text-gray-500 text-center max-w-2xl mx-auto mb-16">
            VersaLatex sadece üretmez — her çıktıyı ne kadar güvenilir
            olduğuyla birlikte sunar. Siz onaylamadan hiçbir çıktı
            kesinleşmez.
          </p>

          {/* Pipeline */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
            {pipelineSteps.map((step, i) => {
              const Icon = step.icon;
              const isLast = i === pipelineSteps.length - 1;
              return (
                <div key={step.title} className="relative text-center">
                  <div
                    className={`rounded-2xl border-2 p-6 ${
                      i === 1
                        ? "border-gray-400 bg-gray-50"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <Icon
                      className={`h-8 w-8 mx-auto mb-3 ${
                        i === 1 ? "text-gray-900" : "text-gray-400"
                      }`}
                    />
                    <h4 className="font-semibold text-sm mb-1">
                      {step.title}
                    </h4>
                    <p className="text-xs text-gray-400">{step.description}</p>
                  </div>
                  {!isLast && (
                    <ChevronRight className="hidden md:block absolute top-1/2 -right-3 -translate-y-1/2 h-5 w-5 text-gray-300" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Quality features */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {qualityFeatures.map((qf) => {
              const Icon = qf.icon;
              return (
                <div
                  key={qf.title}
                  className="flex gap-4 p-5 rounded-xl border border-gray-100 bg-gray-50"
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
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 7. İstatistikler Bandı ── */}
      <section className="bg-gray-900 py-16">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="text-center">
                  <Icon className="h-6 w-6 text-gray-400 mx-auto mb-3" />
                  <div className="text-4xl font-bold text-white mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-400">{stat.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 8. Kullanıcı Yorumları ── */}
      <section className="py-20">
        <div className="container mx-auto px-6 max-w-6xl">
          <p className="text-sm font-semibold text-gray-400 tracking-wide uppercase text-center mb-3">
            Kullanıcı Yorumları
          </p>
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">
            Yayıncılar Ne Diyor?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex gap-0.5 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="h-5 w-5 fill-gray-800 text-gray-800"
                    />
                  ))}
                </div>
                <p className="text-sm text-gray-600 leading-relaxed mb-6">
                  &ldquo;{t.text}&rdquo;
                </p>
                <div className="border-t border-gray-100 pt-4">
                  <p className="font-semibold text-sm">{t.name}</p>
                  <p className="text-xs text-gray-400">{t.title}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 9. CTA Banner ── */}
      <section className="mx-6 mb-20">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gray-900 p-12 md:p-16 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Yayıncılık Sürecinizi Hızlandırın
          </h2>
          <p className="text-gray-400 text-lg mb-8 max-w-xl mx-auto">
            AI destekli üretim platformuyla tanışın. Hemen kullanmaya başlayın.
          </p>
          <Link
            href="/giris"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-white text-gray-900 font-semibold hover:bg-gray-100 transition-colors shadow-lg"
          >
            Giriş Yap
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      {/* ── 10. Footer ── */}
      <footer className="border-t border-gray-200 bg-gray-50">
        <div className="container mx-auto px-6 py-12 max-w-6xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Brand */}
            <div>
              <span className="text-xl font-bold text-gray-900">
                VersaLatex
              </span>
              <p className="text-sm text-gray-500 mt-3 leading-relaxed">
                Eğitim yayıncılarının zamanını geri kazandıran AI destekli
                üretim platformu.
              </p>
            </div>

            {/* Ürün */}
            <div>
              <h4 className="font-semibold text-sm text-gray-900 mb-4">
                Ürün
              </h4>
              <ul className="space-y-2 text-sm text-gray-500">
                <li>
                  <a
                    href="#ozellikler"
                    className="hover:text-gray-900 transition-colors"
                  >
                    Özellikler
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

            {/* Hukuki */}
            <div>
              <h4 className="font-semibold text-sm text-gray-900 mb-4">
                Hukuki
              </h4>
              <ul className="space-y-2 text-sm text-gray-500">
                <li>
                  <a href="#" className="hover:text-gray-900 transition-colors">
                    Gizlilik Politikası
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-gray-900 transition-colors">
                    Kullanım Koşulları
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-gray-900 transition-colors">
                    KVKK Aydınlatma Metni
                  </a>
                </li>
              </ul>
            </div>

            {/* İletişim */}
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
