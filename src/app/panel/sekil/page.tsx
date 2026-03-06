import AppHeader from "@/components/layout/AppHeader";
import SekilSetupForm from "@/components/sekil/SekilSetupForm";

export default function SekilHomePage() {
  return (
    <main className="min-h-screen bg-background">
      <AppHeader />
      <div className="container mx-auto px-6 py-8 max-w-2xl">
        <h1 className="text-xl font-bold mb-6">Yeni Şekil Oturumu</h1>
        <SekilSetupForm />
      </div>
    </main>
  );
}
