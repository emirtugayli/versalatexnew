import Link from "next/link";
import { FileText, ScanSearch, Shapes } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import PanelHeader from "@/components/panel/PanelHeader";

const modules = [
  {
    number: "01",
    slug: "yazi",
    title: "Yazı Aracı",
    description:
      "PDF ve görsel kaynaklardan InDesign uyumlu yapılandırılmış veri bloğu üretir.",
    icon: FileText,
    href: "/panel/yazi",
  },
  {
    number: "02",
    slug: "editor",
    title: "Editör Motoru",
    description:
      "Eğitim materyallerini 5 katmanlı protokolle analiz eder ve denetler.",
    icon: ScanSearch,
    href: "/panel/editor",
  },
  {
    number: "03",
    slug: "sekil",
    title: "Şekil Motoru",
    description:
      "Eğitim içerikleri için otomatik şekil ve grafik üretimi.",
    icon: Shapes,
    href: "/panel/sekil",
  },
];

export default async function PanelPage() {
  const session = await getServerSession(authOptions);

  return (
    <main className="min-h-screen bg-background">
      <PanelHeader />

      <div className="container mx-auto px-6 py-16 max-w-5xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight mb-3">
            Hoş geldin, {session?.user?.name}!
          </h2>
          <p className="text-muted-foreground text-lg">
            Çalışmak istediğin modülü seç.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link key={mod.slug} href={mod.href}>
                <Card className="relative h-full transition-all duration-200 hover:border-primary/50 hover:shadow-lg hover:scale-[1.02] cursor-pointer">
                  <CardContent className="pt-6 pb-6 px-6 flex flex-col items-center text-center gap-4">
                    <span className="absolute top-3 left-3 text-xs font-mono text-muted-foreground">
                      {mod.number}
                    </span>
                    <Icon className="h-12 w-12 text-foreground" />
                    <h3 className="text-xl font-semibold">{mod.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {mod.description}
                    </p>
                    <Badge className="bg-green-600 hover:bg-green-600 text-white">
                      Başlat &rarr;
                    </Badge>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
