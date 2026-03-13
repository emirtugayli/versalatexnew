"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, FolderOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface EditorProject {
  id: string;
  name: string;
  createdAt: Date | string;
  _count: { sessions: number };
  user?: { id: string; name: string; email: string } | null;
}

interface EditorProjectListProps {
  projects: EditorProject[];
  isAdmin?: boolean;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.15 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.25, 0.4, 0.25, 1] as const },
  },
};

export default function EditorProjectList({ projects, isAdmin }: EditorProjectListProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    if (!projectName.trim()) return;
    setCreating(true);
    setError("");
    try {
      const res = await fetch("/api/editor/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: projectName.trim() }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Proje oluşturulamadı.");
        return;
      }
      const data = (await res.json()) as { id: string };
      setDialogOpen(false);
      setProjectName("");
      router.push(`/panel/editor/project/${data.id}`);
    } catch {
      setError("Ağ hatası oluştu.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex items-end justify-between mb-8"
      >
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">Projeler</h2>
          <p className="text-sm text-gray-500 mt-1">Denetim projelerinizi yönetin</p>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl shadow-sm"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Yeni Proje
        </Button>
      </motion.div>

      {projects.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-center py-20"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-100 mb-4">
            <FolderOpen className="h-8 w-8 text-gray-400" />
          </div>
          <p className="text-lg font-medium text-gray-900 mb-1">Henüz proje yok</p>
          <p className="text-sm text-gray-500">Başlamak için yeni bir proje oluşturun.</p>
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {projects.map((project) => (
            <motion.div key={project.id} variants={itemVariants}>
              <Link href={`/panel/editor/project/${project.id}`} className="block h-full group">
                <motion.div
                  whileHover={{
                    y: -4,
                    transition: { duration: 0.2, ease: "easeOut" },
                  }}
                  className="relative h-full rounded-2xl border border-gray-200 bg-white p-6 flex flex-col gap-3 shadow-sm hover:shadow-xl hover:border-gray-300 transition-all duration-300 cursor-pointer"
                >
                  <h3 className="text-lg font-semibold text-gray-900 group-hover:text-gray-700 transition-colors">
                    {project.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-auto">
                    <Badge variant="secondary" className="text-xs font-medium">
                      {project._count.sessions} oturum
                    </Badge>
                    <span className="text-xs text-gray-400">
                      {new Date(project.createdAt).toLocaleDateString("tr-TR")}
                    </span>
                    {isAdmin && project.user && (
                      <span className="text-xs text-muted-foreground">
                        ({project.user.name || project.user.email})
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-5 right-5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <ArrowRight className="h-4 w-4 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yeni Proje Oluştur</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label htmlFor="editor-project-name">Proje Adı</Label>
              <Input
                id="editor-project-name"
                placeholder="Örn: Matematik 11 — Deneme Denetim"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreate();
                }}
                autoFocus
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDialogOpen(false);
                setProjectName("");
                setError("");
              }}
            >
              İptal
            </Button>
            <Button
              onClick={handleCreate}
              disabled={creating || !projectName.trim()}
              className="bg-gray-900 text-white hover:bg-gray-800"
            >
              {creating ? "Oluşturuluyor..." : "Oluştur"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
