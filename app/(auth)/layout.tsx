"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Sidebar, SidebarContent } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { ActionButtonProvider } from "@/components/layout/ActionButtonContext";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { ChevronsRight } from "lucide-react";
import { cn } from "@/lib/utils";

function AuthLayoutContent({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-blue mx-auto mb-4"></div>
          <p className="text-slate-500">Cargando...</p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  const user = session?.user;
  if (!user) return null;

  const userInitials = user.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "U";

  const handleLogout = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  return (
    <ActionButtonProvider>
      <div className="flex h-screen bg-background relative group/layout">
        {/* Sidebar (Desktop) */}
        <Sidebar
          className="hidden lg:flex"
          user={{
            name: user.name || "Usuario",
            email: user.email || "",
            role: (user.role as string) || "ENCARGADO",
            initials: userInitials,
          }}
          onLogout={handleLogout}
        />

        {/* Mobile Menu Indicator Hint */}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className={cn(
            "lg:hidden fixed left-0 top-1/2 -translate-y-1/2 z-40 transition-all duration-300",
            "h-32 w-2 flex items-center justify-center rounded-r-xl",
            "bg-slate-900/5 hover:bg-slate-900/10 hover:w-6 group",
            "after:content-[''] after:absolute after:inset-y-0 after:left-0 after:w-full after:bg-brand-blue/10 after:rounded-r-xl after:opacity-0 hover:after:opacity-100"
          )}
          aria-label="Abrir menú"
        >
          <div className="flex flex-col items-center gap-1 opacity-20 group-hover:opacity-100 transition-opacity">
            <ChevronsRight size={14} className="text-slate-900" />
            <div className="w-0.5 h-12 bg-slate-400/30 rounded-full" />
          </div>
        </button>

        {/* Mobile Sidebar (Sheet) */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="p-0 bg-brand-blue border-black/20 w-64">
            <SheetHeader className="sr-only">
              <SheetTitle>Menú móvil</SheetTitle>
              <SheetDescription>Acceso lateral para navegación</SheetDescription>
            </SheetHeader>
            <SidebarContent 
              user={{
                name: user.name || "Usuario",
                email: user.email || "",
                role: (user.role as string) || "ENCARGADO",
                initials: userInitials,
              }} 
              onLogout={handleLogout} 
            />
          </SheetContent>
        </Sheet>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* TopBar */}
          <TopBar
            user={{
              name: user.name || "Usuario",
              email: user.email || "",
              role: (user.role as string) || "ENCARGADO",
              initials: userInitials,
            }}
            onLogout={handleLogout}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {children}
          </div>
        </div>
      </div>
    </ActionButtonProvider>
  );
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthLayoutContent>{children}</AuthLayoutContent>;
}
