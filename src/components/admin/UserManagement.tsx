"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserPlus, Pencil, KeyRound, Ban, CheckCircle } from "lucide-react";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  company: string | null;
  isActive: boolean;
  lastLoginAt: Date | string | null;
  createdAt: Date | string;
}

interface UserManagementProps {
  initialUsers: User[];
}

export default function UserManagement({ initialUsers }: UserManagementProps) {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);

  // Create user dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "USER",
    company: "",
  });
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  // Edit user dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    role: "",
    company: "",
  });
  const [editError, setEditError] = useState("");
  const [editing, setEditing] = useState(false);

  // Reset password dialog
  const [resetOpen, setResetOpen] = useState(false);
  const [resetUserId, setResetUserId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetting, setResetting] = useState(false);

  async function handleCreate() {
    if (!createForm.name || !createForm.email || !createForm.password) return;
    if (createForm.password.length < 8) {
      setCreateError("Şifre en az 8 karakter olmalı.");
      return;
    }
    setCreating(true);
    setCreateError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...createForm,
          company: createForm.company || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setCreateError(data.error ?? "Kullanıcı oluşturulamadı.");
        return;
      }
      setCreateOpen(false);
      setCreateForm({
        name: "",
        email: "",
        password: "",
        role: "USER",
        company: "",
      });
      router.refresh();
      const updatedRes = await fetch("/api/admin/users");
      if (updatedRes.ok) {
        const data = await updatedRes.json();
        setUsers(data);
      }
    } catch {
      setCreateError("Ağ hatası oluştu.");
    } finally {
      setCreating(false);
    }
  }

  async function handleEdit() {
    if (!editUser) return;
    setEditing(true);
    setEditError("");
    try {
      const res = await fetch(`/api/admin/users/${editUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editForm,
          company: editForm.company || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setEditError(data.error ?? "Güncelleme başarısız.");
        return;
      }
      setEditOpen(false);
      router.refresh();
      const updatedRes = await fetch("/api/admin/users");
      if (updatedRes.ok) {
        const data = await updatedRes.json();
        setUsers(data);
      }
    } catch {
      setEditError("Ağ hatası oluştu.");
    } finally {
      setEditing(false);
    }
  }

  async function handleResetPassword() {
    if (!resetUserId || newPassword.length < 8) {
      setResetError("Yeni şifre en az 8 karakter olmalı.");
      return;
    }
    setResetting(true);
    setResetError("");
    try {
      const res = await fetch(
        `/api/admin/users/${resetUserId}/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newPassword }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        setResetError(data.error ?? "Şifre sıfırlanamadı.");
        return;
      }
      setResetOpen(false);
      setNewPassword("");
    } catch {
      setResetError("Ağ hatası oluştu.");
    } finally {
      setResetting(false);
    }
  }

  async function toggleActive(userId: string, currentActive: boolean) {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId ? { ...u, isActive: !currentActive } : u
          )
        );
      }
    } catch {
      // silent fail
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-muted-foreground">
          {users.length} kullanıcı
        </p>
        <Button onClick={() => setCreateOpen(true)}>
          <UserPlus className="h-4 w-4 mr-1" />
          Yeni Kullanıcı
        </Button>
      </div>

      {/* User Table */}
      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Ad</th>
              <th className="text-left px-4 py-3 font-medium">E-posta</th>
              <th className="text-left px-4 py-3 font-medium">Şirket</th>
              <th className="text-left px-4 py-3 font-medium">Rol</th>
              <th className="text-left px-4 py-3 font-medium">Durum</th>
              <th className="text-left px-4 py-3 font-medium">Son Giriş</th>
              <th className="text-right px-4 py-3 font-medium">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t">
                <td className="px-4 py-3 font-medium">{user.name}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {user.email}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {user.company ?? "-"}
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant={user.role === "ADMIN" ? "default" : "secondary"}
                  >
                    {user.role}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant={user.isActive ? "default" : "destructive"}
                    className={
                      user.isActive
                        ? "bg-green-600 hover:bg-green-600 text-white"
                        : ""
                    }
                  >
                    {user.isActive ? "Aktif" : "Deaktif"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {user.lastLoginAt
                    ? new Date(user.lastLoginAt).toLocaleString("tr-TR")
                    : "-"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Düzenle"
                      onClick={() => {
                        setEditUser(user);
                        setEditForm({
                          name: user.name,
                          email: user.email,
                          role: user.role,
                          company: user.company ?? "",
                        });
                        setEditError("");
                        setEditOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Şifre Sıfırla"
                      onClick={() => {
                        setResetUserId(user.id);
                        setNewPassword("");
                        setResetError("");
                        setResetOpen(true);
                      }}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      title={user.isActive ? "Deaktif Et" : "Aktif Et"}
                      onClick={() => toggleActive(user.id, user.isActive)}
                    >
                      {user.isActive ? (
                        <Ban className="h-3.5 w-3.5 text-destructive" />
                      ) : (
                        <CheckCircle className="h-3.5 w-3.5 text-green-600" />
                      )}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create User Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yeni Kullanıcı Ekle</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Ad</Label>
              <Input
                value={createForm.name}
                onChange={(e) =>
                  setCreateForm({ ...createForm, name: e.target.value })
                }
                placeholder="Kullanıcı adı"
              />
            </div>
            <div className="space-y-1">
              <Label>E-posta</Label>
              <Input
                type="email"
                value={createForm.email}
                onChange={(e) =>
                  setCreateForm({ ...createForm, email: e.target.value })
                }
                placeholder="ornek@sirket.com"
              />
            </div>
            <div className="space-y-1">
              <Label>Şifre (min 8 karakter)</Label>
              <Input
                type="password"
                value={createForm.password}
                onChange={(e) =>
                  setCreateForm({ ...createForm, password: e.target.value })
                }
                placeholder="En az 8 karakter"
              />
            </div>
            <div className="space-y-1">
              <Label>Şirket (opsiyonel)</Label>
              <Input
                value={createForm.company}
                onChange={(e) =>
                  setCreateForm({ ...createForm, company: e.target.value })
                }
                placeholder="Şirket adı"
              />
            </div>
            <div className="space-y-1">
              <Label>Rol</Label>
              <Select
                value={createForm.role}
                onValueChange={(v) =>
                  setCreateForm({ ...createForm, role: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USER">USER</SelectItem>
                  <SelectItem value="ADMIN">ADMIN</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {createError && (
              <p className="text-sm text-destructive">{createError}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              İptal
            </Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? "Oluşturuluyor..." : "Oluştur"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kullanıcı Düzenle</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Ad</Label>
              <Input
                value={editForm.name}
                onChange={(e) =>
                  setEditForm({ ...editForm, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>E-posta</Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) =>
                  setEditForm({ ...editForm, email: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Şirket</Label>
              <Input
                value={editForm.company}
                onChange={(e) =>
                  setEditForm({ ...editForm, company: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Rol</Label>
              <Select
                value={editForm.role}
                onValueChange={(v) => setEditForm({ ...editForm, role: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USER">USER</SelectItem>
                  <SelectItem value="ADMIN">ADMIN</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editError && (
              <p className="text-sm text-destructive">{editError}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              İptal
            </Button>
            <Button onClick={handleEdit} disabled={editing}>
              {editing ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Şifre Sıfırla</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Yeni Şifre (min 8 karakter)</Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="En az 8 karakter"
              />
            </div>
            {resetError && (
              <p className="text-sm text-destructive">{resetError}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              İptal
            </Button>
            <Button onClick={handleResetPassword} disabled={resetting}>
              {resetting ? "Sıfırlanıyor..." : "Şifreyi Sıfırla"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
