import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { logoutUser } from "@/actions/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const user = {
    name: session.user.name || "Usuario",
    email: session.user.email || "",
    role: session.user.role as string || "ENCARGADO",
    initials: session.user.name?.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase() || "U",
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar user={user} onLogout={logoutUser} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar user={user} onLogout={logoutUser} />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
