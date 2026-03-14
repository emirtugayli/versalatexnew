"use client";

import { useState } from "react";
import StilGallery from "@/components/sekil/StilGallery";

export default function TestStylesPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-white p-8 max-w-4xl mx-auto">
      <h1 className="text-lg font-semibold mb-4">Stil Galerisi Test</h1>
      <p className="text-sm text-gray-500 mb-6">
        Seçili: {selectedId ?? "—"}
      </p>
      <StilGallery selectedStyleId={selectedId} onSelect={setSelectedId} />
    </div>
  );
}
