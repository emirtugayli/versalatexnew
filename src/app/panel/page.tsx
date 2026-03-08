import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import PanelHeader from "@/components/panel/PanelHeader";
import PanelDashboard from "@/components/panel/PanelDashboard";

export default async function PanelPage() {
  const session = await getServerSession(authOptions);

  return (
    <main className="min-h-screen bg-white">
      <PanelHeader />
      <PanelDashboard userName={session?.user?.name ?? "Kullanıcı"} />
    </main>
  );
}
