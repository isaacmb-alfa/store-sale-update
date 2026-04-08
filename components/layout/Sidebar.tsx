"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, ShoppingCart,
  Tags, BarChart3, Store, LogOut, Folder, Layers, Users, FileText
} from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "next/image";

const NAV_ITEMS = [
  { href: "/dashboard",   label: "Dashboard",   icon: LayoutDashboard },
  { href: "/segmentos",   label: "Segmentos",   icon: Layers },
  { href: "/categorias",  label: "Categorías",  icon: Folder },
  { href: "/inventario",  label: "Inventario",  icon: Package, 
    children: [
      { href: "/inventario/bajo-stock", label: "Stock Bajo", icon: Package }
    ]
  },
  { href: "/ventas",      label: "Ventas",      icon: ShoppingCart },
  { href: "/precios",     label: "Precios",     icon: Tags },
  { href: "/reportes",    label: "Reportes",    icon: BarChart3, 
    children: [
      { href: "/reportes/detalles", label: "Detalles de Ventas", icon: FileText }
    ]
  },
];

interface SidebarProps {
  user: {
    name: string;
    email: string;
    role: string;
    initials: string;
  };
  onLogout: () => void;
  className?: string;
}

export function SidebarContent({ user, onLogout }: SidebarProps) {
  const pathname = usePathname();
  const filteredNavItems = NAV_ITEMS.filter(item => {
    if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN" && item.href === "/precios") return false;
    return true;
  });

  // Ítem exclusivo de SUPER_ADMIN
  const adminNavItems = user.role === "SUPER_ADMIN"
    ? [{ href: "/admin/usuarios", label: "Usuarios", icon: Users }]
    : [];

  return (
    <>
      {/* Logo */}
      <div className="h-16 flex items-center gap-3 px-4 border-b border-white/10">
        <Image src="/logo.webp" alt="Logo" width={200} height={200} />
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {filteredNavItems.map(({ href, label, icon: Icon, children }) => {
          const active = pathname.startsWith(href);
          return (
            <div key={href} className="space-y-1">
              <Link
                href={href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                  active
                    ? "bg-store-orange text-white font-semibold"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                )}
              >
                <Icon size={17} />
                {label}
              </Link>
              {children && active && (
                <div className="ml-4 pl-4 border-l border-white/10 space-y-1">
                  {children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors",
                        pathname === child.href
                          ? "text-white font-bold bg-white/10"
                          : "text-white/50 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <child.icon size={14} />
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Sección Admin — solo SUPER_ADMIN */}
        {adminNavItems.length > 0 && (
          <>
            <div className="mt-3 mb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-white/30">
              Administración
            </div>
            {adminNavItems.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                    active
                      ? "bg-red-500/80 text-white font-semibold"
                      : "text-white/70 hover:text-white hover:bg-white/10"
                  )}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* User */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-xs font-semibold shrink-0 text-white">
            {user.initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate">{user.name}</p>
            <p className="text-xs text-white/40 truncate">{user.email}</p>
          </div>
          <button onClick={() => onLogout()} className="text-white/50 hover:text-white/90 shrink-0">
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </>
  );
}

export function Sidebar({ user, onLogout, className }: SidebarProps) {
  return (
    <aside className={cn("w-60 bg-brand-blue text-white flex flex-col shrink-0 border-r border-black/20", className)}>
      <SidebarContent user={user} onLogout={onLogout} />
    </aside>
  );
}
