"use client";
import { LogOut, User, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { useActionButton } from "@/components/layout/ActionButtonContext";
import { cn } from "@/lib/utils";
import { SidebarContent } from "@/components/layout/Sidebar";

interface TopBarProps {
  user: {
    name: string;
    email: string;
    role: string;
    initials: string;
  };
  onLogout: () => void;
  onOpenMobileMenu: () => void;
}

export function TopBar({
  user,
  onLogout,
  onOpenMobileMenu,
}: TopBarProps) {
  const { actionButton } = useActionButton();

  return (
    <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      {/* Breadcrumbs */}
      <div className="px-6 py-2 border-b border-slate-100 dark:border-slate-800/50">
        <Breadcrumbs />
      </div>

      {/* Top Bar Content */}
      <div className="flex items-center justify-between px-6 py-4">
        {/* Left: Menu (Mobile) + User Info */}
        <div className="flex items-center gap-3">
          {/* Mobile Menu Trigger */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden h-10 w-10 shrink-0"
            onClick={onOpenMobileMenu}
          >
            <Menu size={24} />
          </Button>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue">
            <User size={20} aria-hidden="true" />
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-50">
              {user.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[150px]">
              {user.email}
            </p>
          </div>
        </div>

        {/* Right: Action Button + Logout */}
        <div className="flex items-center gap-2">
          {actionButton && (
            <Button
              size="sm"
              onClick={actionButton.onClick}
              className="gap-2 bg-brand-blue hover:bg-brand-blue/90 text-white"
            >
              {actionButton.icon}
              <span className="hidden sm:inline">{actionButton.label}</span>
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            className={cn(
              "gap-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900",
              "dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50",
              "focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2",
              "dark:focus-visible:ring-offset-slate-950"
            )}
            aria-label="Cerrar sesión"
          >
            <LogOut size={18} aria-hidden="true" />
            <span className="hidden sm:inline">Salir</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
