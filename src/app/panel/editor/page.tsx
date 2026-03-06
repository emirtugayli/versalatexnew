import AppHeader from "@/components/layout/AppHeader";
import G0SetupForm from "@/components/editor/setup/G0SetupForm";

export default function EditorSetupPage() {
  return (
    <main className="min-h-screen bg-background">
      <AppHeader />
      <div className="container mx-auto px-6 py-8 max-w-2xl">
        <h1 className="text-xl font-bold mb-6">Yeni Denetim Oturumu</h1>
        <G0SetupForm />
      </div>
    </main>
  );
}
