"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Users, Plus, Pencil, Trash2, ShieldCheck,
  ShieldAlert, Shield, User, Loader, Eye, EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Role = "SUPER_ADMIN" | "ADMIN" | "ENCARGADO" | "VENDEDOR";

const ROLE_HIERARCHY: Record<Role, number> = {
  SUPER_ADMIN: 4,
  ADMIN: 3,
  ENCARGADO: 2,
  VENDEDOR: 1,
};

interface AppUser {
  id: string;
  name: string | null;
  email: string | null;
  role: Role;
  image: string | null;
}

const ROLE_CONFIG: Record<Role, { label: string; icon: React.ElementType; color: string }> = {
  SUPER_ADMIN: { label: "Super Admin",  icon: ShieldAlert, color: "bg-red-100 text-red-700 border-red-200" },
  ADMIN:       { label: "Admin",        icon: ShieldCheck, color: "bg-brand-blue/10 text-brand-blue border-brand-blue/20" },
  ENCARGADO:   { label: "Encargado",    icon: Shield,      color: "bg-amber-100 text-amber-700 border-amber-200" },
  VENDEDOR:    { label: "Vendedor",     icon: User,        color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
};

function RoleBadge({ role }: { role: Role }) {
  const cfg = ROLE_CONFIG[role];
  const Icon = cfg.icon;
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border", cfg.color)}>
      <Icon size={12} />
      {cfg.label}
    </span>
  );
}

export default function UsuariosPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Dialog crear/editar
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [formData, setFormData] = useState({ name: "", email: "", password: "", role: "ENCARGADO" as Role });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Dialog eliminar
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Guard de acceso
  useEffect(() => {
    if (status === "loading") return;
    const userRole = session?.user?.role as Role | undefined;
    if (!session?.user || (userRole !== "SUPER_ADMIN" && userRole !== "ADMIN")) {
      router.replace("/dashboard");
    }
  }, [session, status, router]);

  useEffect(() => {
    const userRole = session?.user?.role as Role | undefined;
    if (userRole === "SUPER_ADMIN" || userRole === "ADMIN") {
      fetchUsers();
    }
  }, [session]);

  // Roles que puede gestionar el usuario actual (según jerarquía)
  const currentUserRole = session?.user?.role as Role | undefined;
  const assignableRoles = currentUserRole === "SUPER_ADMIN" 
    ? (["ADMIN", "ENCARGADO", "VENDEDOR"] as Role[])
    : currentUserRole === "ADMIN"
      ? (["ENCARGADO", "VENDEDOR"] as Role[])
      : [];

  // Puede eliminar usuarios de rol inferior
  const canDelete = (userRole: Role) => {
    if (!currentUserRole) return false;
    return ROLE_HIERARCHY[currentUserRole] > ROLE_HIERARCHY[userRole];
  };

  // Puede editar usuarios de rol inferior
  const canEdit = (userRole: Role) => {
    if (!currentUserRole) return false;
    return ROLE_HIERARCHY[currentUserRole] > ROLE_HIERARCHY[userRole];
  };

  async function fetchUsers() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      if (!res.ok) throw new Error("Error al cargar usuarios");
      const data = await res.json();
      setUsers(data);
    } catch {
      toast.error("No se pudieron cargar los usuarios");
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditingUser(null);
    setFormData({ 
      name: "", 
      email: "", 
      password: "", 
      role: assignableRoles[0] || "VENDEDOR" 
    });
    setFormError(null);
    setShowPassword(false);
    setDialogOpen(true);
  }

  function openEdit(user: AppUser) {
    setEditingUser(user);
    setFormData({ name: user.name || "", email: user.email || "", password: "", role: user.role });
    setFormError(null);
    setShowPassword(false);
    setDialogOpen(true);
  }

  async function handleSave() {
    setFormError(null);
    setSaving(true);
    try {
      if (editingUser) {
        // PATCH — editar
        const body: Record<string, string> = {};
        if (formData.name)     body.name = formData.name;
        if (formData.email)    body.email = formData.email;
        if (formData.role)     body.role = formData.role;
        if (formData.password) body.password = formData.password;

        const res = await fetch(`/api/admin/users/${editingUser.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Error al actualizar");
        setUsers(prev => prev.map(u => u.id === editingUser.id ? data : u));
        toast.success("Usuario actualizado correctamente");
      } else {
        // POST — crear
        if (!formData.name || !formData.email || !formData.password) {
          setFormError("Nombre, email y contraseña son obligatorios.");
          return;
        }
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Error al crear");
        setUsers(prev => [...prev, data]);
        toast.success("Usuario creado correctamente");
      }
      setDialogOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error desconocido";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteUserId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteUserId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al eliminar");
      setUsers(prev => prev.filter(u => u.id !== deleteUserId));
      toast.success("Usuario eliminado correctamente");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    } finally {
      setDeleting(false);
      setDeleteUserId(null);
    }
  }

  if (status === "loading" || (status === "authenticated" && session.user.role !== "SUPER_ADMIN" && session.user.role !== "ADMIN")) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader size={32} className="animate-spin text-brand-blue" />
      </div>
    );
  }

  const userRole = session?.user?.role as Role | undefined;
  const isSuperAdmin = userRole === "SUPER_ADMIN";
  const isAdmin = userRole === "ADMIN";

  return (
    <div className="p-6 pt-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <Users size={28} className="text-brand-blue" />
            Gestión de Usuarios
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            {isSuperAdmin 
              ? "El Super Admin puede gestionar todos los usuarios."
              : "El Admin puede gestionar vendedores y encargados."}
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="gap-2 bg-brand-blue hover:bg-brand-blue/90 text-white"
        >
          <Plus size={18} />
          Nuevo Usuario
        </Button>
      </div>

      {/* Tabla */}
      {loading ? (
        <div className="flex justify-center items-center h-48">
          <Loader size={28} className="animate-spin text-brand-blue" />
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-5 py-3.5 font-semibold text-slate-600">Usuario</th>
                <th className="text-left px-5 py-3.5 font-semibold text-slate-600">Email</th>
                <th className="text-left px-5 py-3.5 font-semibold text-slate-600">Rol</th>
                <th className="text-right px-5 py-3.5 font-semibold text-slate-600">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div className={cn(
                        "w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0",
                        user.role === "SUPER_ADMIN" ? "bg-red-100 text-red-700" : "bg-brand-blue/10 text-brand-blue"
                      )}>
                        {(user.name || user.email || "?")[0].toUpperCase()}
                      </div>
                      <span className="font-medium text-slate-800">{user.name || "—"}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{user.email}</td>
                  <td className="px-5 py-4">
                    <RoleBadge role={user.role} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    {canEdit(user.role) && (
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-brand-blue/10 hover:text-brand-blue"
                          onClick={() => openEdit(user)}
                          title="Editar usuario"
                        >
                          <Pencil size={15} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-red-50 hover:text-red-600"
                          onClick={() => setDeleteUserId(user.id)}
                          title="Eliminar usuario"
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    )}
                    {user.role === "SUPER_ADMIN" && (
                      <span className="text-xs text-slate-400 italic pr-2">Protegido</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <Users size={40} className="mx-auto mb-3 text-slate-300" />
              <p>No hay usuarios registrados.</p>
            </div>
          )}
        </div>
      )}

      {/* Dialog Crear / Editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingUser ? "Editar Usuario" : "Nuevo Usuario"}</DialogTitle>
            <DialogDescription>
              {editingUser
                ? "Modifica los datos del usuario. Deja la contraseña vacía para no cambiarla."
                : "Completa los datos para crear una nueva cuenta."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="user-name">Nombre completo</Label>
              <Input
                id="user-name"
                placeholder="Ej: María García"
                value={formData.name}
                onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                placeholder="correo@ejemplo.com"
                value={formData.email}
                onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-password">
                {editingUser ? "Nueva contraseña (opcional)" : "Contraseña"}
              </Label>
              <div className="relative">
                <Input
                  id="user-password"
                  type={showPassword ? "text" : "password"}
                  placeholder={editingUser ? "Dejar vacío para no cambiar" : "Mínimo 8 caracteres"}
                  value={formData.password}
                  onChange={e => setFormData(p => ({ ...p, password: e.target.value }))}
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  onClick={() => setShowPassword(v => !v)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-role">Rol</Label>
              <Select
                value={formData.role}
                onValueChange={v => setFormData(p => ({ ...p, role: v as Role }))}
              >
                <SelectTrigger id="user-role">
                  <SelectValue placeholder="Seleccionar rol" />
                </SelectTrigger>
                <SelectContent>
                  {assignableRoles.map((r: Role) => (
                    <SelectItem key={r} value={r}>
                      <div className="flex items-center gap-2">
                        {(() => {
                          const cfg = ROLE_CONFIG[r];
                          const Icon = cfg.icon;
                          return <Icon size={14} />;
                        })()}
                        {ROLE_CONFIG[r].label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {formError && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                {formError}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-brand-blue hover:bg-brand-blue/90 text-white"
            >
              {saving ? (
                <><Loader size={16} className="animate-spin mr-2" />Guardando...</>
              ) : (
                editingUser ? "Guardar Cambios" : "Crear Usuario"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmar Eliminar */}
      <AlertDialog open={!!deleteUserId} onOpenChange={v => { if (!v) setDeleteUserId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este usuario?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará permanentemente la cuenta. El usuario perderá acceso al sistema de inmediato.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={e => { e.preventDefault(); handleDelete(); }}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? "Eliminando..." : "Sí, eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
