"use client";

import { cn } from "@/lib/utils";
import type { SpreadsheetRow } from "@/lib/editor/types";

interface SpreadsheetTableProps {
  rows: SpreadsheetRow[];
}

const STATUS_STYLES: Record<string, string> = {
  OK: "bg-green-50 dark:bg-green-950/30",
  UYUŞMAZ: "bg-yellow-50 dark:bg-yellow-950/30",
  HATA: "bg-red-50 dark:bg-red-950/30",
};

export default function SpreadsheetTable({ rows }: SpreadsheetTableProps) {
  if (!rows || rows.length === 0) return null;

  return (
    <div className="overflow-x-auto border rounded-lg">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50">
            <th className="px-3 py-2 text-left font-medium">Soru</th>
            <th className="px-3 py-2 text-left font-medium">Magenta Cevap</th>
            <th className="px-3 py-2 text-left font-medium">Çözüm Cevap</th>
            <th className="px-3 py-2 text-left font-medium">Kazanım</th>
            <th className="px-3 py-2 text-center font-medium">Eşleşme</th>
            <th className="px-3 py-2 text-center font-medium">Zorluk (M)</th>
            <th className="px-3 py-2 text-center font-medium">Zorluk (H)</th>
            <th className="px-3 py-2 text-center font-medium">Durum</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.questionNo}
              className={cn("border-b", STATUS_STYLES[row.status] ?? "")}
            >
              <td className="px-3 py-2 font-mono">{row.questionNo}</td>
              <td className="px-3 py-2 font-mono">{row.magentaAnswer}</td>
              <td className="px-3 py-2 font-mono">{row.solvedAnswer}</td>
              <td className="px-3 py-2 text-xs">{row.magentaOutcome}</td>
              <td className="px-3 py-2 text-center">
                {row.outcomeMatch ? "✓" : "✗"}
              </td>
              <td className="px-3 py-2 text-center font-mono">
                {row.magentaDifficulty}
              </td>
              <td className="px-3 py-2 text-center font-mono">
                {row.calculatedDifficulty}
              </td>
              <td className="px-3 py-2 text-center">
                <span
                  className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded",
                    row.status === "OK" &&
                      "text-green-700 dark:text-green-400",
                    row.status === "UYUŞMAZ" &&
                      "text-yellow-700 dark:text-yellow-400",
                    row.status === "HATA" &&
                      "text-red-700 dark:text-red-400"
                  )}
                >
                  {row.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
