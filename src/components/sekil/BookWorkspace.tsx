"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BookOpen,
  Plus,
  ChevronRight,
  Loader2,
  Trash2,
  FileText,
  Check,
  Clock,
  AlertCircle,
  Image as ImageIcon,
} from "lucide-react";
import type { SekilBookData, SekilChapterData, SekilPageData, PageStatus } from "@/lib/sekil/types";

interface BookWorkspaceProps {
  projectId: string;
  onPageSelect?: (page: SekilPageData, bookId: string) => void;
}

const STATUS_CONFIG: Record<PageStatus, { label: string; color: string; icon: React.ReactNode }> = {
  draft: { label: "Taslak", color: "bg-gray-100 text-gray-600", icon: <FileText className="h-3 w-3" /> },
  generated: { label: "Üretildi", color: "bg-blue-100 text-blue-600", icon: <ImageIcon className="h-3 w-3" /> },
  revision: { label: "Revizyon", color: "bg-yellow-100 text-yellow-700", icon: <AlertCircle className="h-3 w-3" /> },
  approved: { label: "Onaylandı", color: "bg-green-100 text-green-700", icon: <Check className="h-3 w-3" /> },
  exported: { label: "Dışa Aktarıldı", color: "bg-purple-100 text-purple-700", icon: <Check className="h-3 w-3" /> },
};

export default function BookWorkspace({ projectId, onPageSelect }: BookWorkspaceProps) {
  const [books, setBooks] = useState<SekilBookData[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);
  const [showNewBook, setShowNewBook] = useState(false);
  const [showNewChapter, setShowNewChapter] = useState<string | null>(null);
  const [showNewPage, setShowNewPage] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newPrompt, setNewPrompt] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchBooks = useCallback(async () => {
    try {
      const res = await fetch(`/api/sekil/books?projectId=${projectId}`);
      if (res.ok) setBooks(await res.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  async function handleCreateBook() {
    if (!newTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/sekil/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, title: newTitle.trim() }),
      });
      if (res.ok) {
        await fetchBooks();
        setShowNewBook(false);
        setNewTitle("");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateChapter(bookId: string) {
    if (!newTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/sekil/books/${bookId}/chapters`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim() }),
      });
      if (res.ok) {
        await fetchBooks();
        setShowNewChapter(null);
        setNewTitle("");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCreatePage(chapterId: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/sekil/chapters/${chapterId}/pages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: newPrompt.trim() || undefined }),
      });
      if (res.ok) {
        await fetchBooks();
        setShowNewPage(null);
        setNewPrompt("");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteBook(id: string) {
    try {
      await fetch(`/api/sekil/books/${id}`, { method: "DELETE" });
      setBooks((prev) => prev.filter((b) => b.id !== id));
    } catch {
      // ignore
    }
  }

  function getPageCount(book: SekilBookData): number {
    return book.chapters?.reduce((sum, ch) => sum + (ch.pages?.length || 0), 0) || 0;
  }

  function getApprovedCount(book: SekilBookData): number {
    return book.chapters?.reduce(
      (sum, ch) =>
        sum + (ch.pages?.filter((p) => p.status === "approved" || p.status === "exported").length || 0),
      0
    ) || 0;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Kitaplar</h3>
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          onClick={() => {
            setNewTitle("");
            setShowNewBook(true);
          }}
        >
          <Plus className="mr-1 h-3 w-3" />
          Yeni Kitap
        </Button>
      </div>

      {books.length === 0 ? (
        <div className="text-center py-6">
          <BookOpen className="h-8 w-8 text-gray-300 mx-auto mb-2" />
          <p className="text-xs text-gray-500">Henüz kitap yok.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {books.map((book) => (
            <div key={book.id} className="border rounded-lg overflow-hidden">
              {/* Book header */}
              <div
                className="flex items-center gap-2 p-2 cursor-pointer hover:bg-gray-50"
                onClick={() =>
                  setExpandedBookId(expandedBookId === book.id ? null : book.id)
                }
              >
                <ChevronRight
                  className={`h-3.5 w-3.5 text-gray-400 transition-transform ${
                    expandedBookId === book.id ? "rotate-90" : ""
                  }`}
                />
                <BookOpen className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium flex-1 truncate">{book.title}</span>
                <Badge variant="secondary" className="text-[10px]">
                  {getApprovedCount(book)}/{getPageCount(book)}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-gray-400 hover:text-red-600"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteBook(book.id);
                  }}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>

              {/* Expanded: Chapters + Pages */}
              {expandedBookId === book.id && (
                <div className="border-t bg-gray-50/50 p-2 space-y-2">
                  {book.chapters?.map((chapter) => (
                    <div key={chapter.id} className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-gray-700">
                        <span>{chapter.title}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5"
                          onClick={() => {
                            setNewPrompt("");
                            setShowNewPage(chapter.id);
                          }}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>

                      {chapter.pages?.map((page) => {
                        const statusCfg = STATUS_CONFIG[page.status];
                        return (
                          <div
                            key={page.id}
                            className="flex items-center gap-2 pl-4 py-1 rounded hover:bg-white cursor-pointer"
                            onClick={() => onPageSelect?.(page, book.id)}
                          >
                            <span className="text-xs text-gray-500 w-6">
                              s.{page.pageNumber}
                            </span>
                            <span className="text-xs text-gray-700 flex-1 truncate">
                              {page.prompt?.slice(0, 40) || "(boş)"}
                            </span>
                            <Badge className={`text-[9px] px-1.5 py-0 ${statusCfg.color}`}>
                              {statusCfg.icon}
                              <span className="ml-0.5">{statusCfg.label}</span>
                            </Badge>
                          </div>
                        );
                      })}
                    </div>
                  ))}

                  {/* Add chapter */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs w-full"
                    onClick={() => {
                      setNewTitle("");
                      setShowNewChapter(book.id);
                    }}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Bölüm Ekle
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* New Book Dialog */}
      <Dialog open={showNewBook} onOpenChange={setShowNewBook}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Yeni Kitap</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Kitap başlığı"
              className="h-8 text-sm"
              onKeyDown={(e) => e.key === "Enter" && handleCreateBook()}
            />
            <Button onClick={handleCreateBook} disabled={saving || !newTitle.trim()} size="sm" className="w-full">
              {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Oluştur
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* New Chapter Dialog */}
      <Dialog open={!!showNewChapter} onOpenChange={() => setShowNewChapter(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Yeni Bölüm</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Bölüm başlığı"
              className="h-8 text-sm"
              onKeyDown={(e) => e.key === "Enter" && showNewChapter && handleCreateChapter(showNewChapter)}
            />
            <Button
              onClick={() => showNewChapter && handleCreateChapter(showNewChapter)}
              disabled={saving || !newTitle.trim()}
              size="sm"
              className="w-full"
            >
              {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Ekle
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* New Page Dialog */}
      <Dialog open={!!showNewPage} onOpenChange={() => setShowNewPage(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Yeni Sayfa</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              value={newPrompt}
              onChange={(e) => setNewPrompt(e.target.value)}
              placeholder="Sayfa açıklaması (opsiyonel)"
              className="h-8 text-sm"
            />
            <Button
              onClick={() => showNewPage && handleCreatePage(showNewPage)}
              disabled={saving}
              size="sm"
              className="w-full"
            >
              {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Ekle
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
