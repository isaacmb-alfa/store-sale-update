"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function RootPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") {
      return; // Esperar a que se cargue la sesión
    }

    if (status === "authenticated") {
      // Si está autenticado, redirigir al dashboard
      router.push("/dashboard");
    } else {
      // Si no está autenticado, redirigir al login
      router.push("/login");
    }
  }, [status, router]);

  // Mostrar un loader mientras se determina el estado de autenticación
  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-blue mx-auto mb-4"></div>
        <p className="text-slate-500">Cargando...</p>
      </div>
    </div>
  );
}
