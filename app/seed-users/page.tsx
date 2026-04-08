"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function SeedUsersPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [users, setUsers] = useState<any[]>([]);

  const handleSeedUsers = async () => {
    setLoading(true);
    setMessage("");
    setError("");
    setUsers([]);

    try {
      const response = await fetch("/api/auth/seed", {
        method: "POST",
      });

      const data = await response.json();

      if (data.success) {
        setMessage(data.message);
        setUsers(data.users || []);
      } else {
        setError(data.error || "Error al crear usuarios");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-md mx-auto">
        <Card>
          <CardHeader className="text-center">
            <CardTitle>🌱 Seed de Usuarios</CardTitle>
            <CardDescription>
              Carga usuarios de prueba en la base de datos
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleSeedUsers}
              disabled={loading}
              className="w-full"
              size="lg"
            >
              {loading ? "Creando usuarios..." : "Crear Usuarios de Prueba"}
            </Button>

            {message && (
              <Alert className="bg-green-50 border-green-200">
                <AlertDescription className="text-green-800">
                  {message}
                </AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert className="bg-red-50 border-red-200">
                <AlertDescription className="text-red-800">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            {users.length > 0 && (
              <div className="space-y-3 pt-2 border-t">
                <p className="text-sm font-semibold text-gray-700">
                  Usuarios creados:
                </p>
                {users.map((user) => (
                  <div key={user.id} className="text-sm bg-slate-50 p-2 rounded">
                    <p className="font-mono text-xs text-gray-600">
                      Email: {user.email}
                    </p>
                    <p className="font-mono text-xs text-gray-600">
                      Rol: {user.role}
                    </p>
                  </div>
                ))}
                <div className="mt-3 p-2 bg-blue-50 rounded border border-blue-200">
                  <p className="text-xs font-semibold text-blue-900 mb-1">
                    Contraseña:
                  </p>
                  <p className="font-mono text-xs text-blue-700">Tienda123!</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
