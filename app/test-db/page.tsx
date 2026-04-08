"use client";

import { useEffect, useState } from "react";
import { Database, CheckCircle, XCircle, BarChart3 } from "lucide-react";

interface ConnectionStatus {
  connected: boolean;
  message: string;
  tables: string[];
  error?: string;
}

export default function TestDBPage() {
  const [status, setStatus] = useState<ConnectionStatus>({
    connected: false,
    message: "Verificando conexión...",
    tables: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const testConnection = async () => {
      try {
        const response = await fetch("/api/db-test");
        const data = await response.json();
        setStatus(data);
      } catch (error) {
        setStatus({
          connected: false,
          message: "Error al conectar",
          tables: [],
          error: String(error),
        });
      } finally {
        setLoading(false);
      }
    };

    testConnection();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold font-sora mb-2 flex items-center gap-2">
            <Database size={32} className="text-brand-600" />
            Test de Conexión BD
          </h1>
          <p className="text-slate-500 mb-8">Verificando conexión a Neon PostgreSQL</p>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
              <span className="ml-3 text-slate-600">Conectando...</span>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Status Card */}
              <div
                className={`rounded-lg border-2 p-6 ${
                  status.connected
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-red-200 bg-red-50"
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  {status.connected ? (
                    <CheckCircle size={28} className="text-emerald-600" />
                  ) : (
                    <XCircle size={28} className="text-red-600" />
                  )}
                  <h2
                    className={`text-lg font-semibold ${
                      status.connected ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {status.connected ? "Conexión Exitosa" : "Conexión Fallida"}
                  </h2>
                </div>
                <p
                  className={`text-sm ${
                    status.connected ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {status.message}
                </p>
              </div>

              {/* Error Details */}
              {status.error && (
                <div className="rounded-lg bg-yellow-50 border-2 border-yellow-200 p-4">
                  <h3 className="font-semibold text-yellow-800 mb-2">Error Details</h3>
                  <pre className="text-xs text-yellow-700 overflow-auto max-h-40 bg-white p-3 rounded border border-yellow-100">
                    {status.error}
                  </pre>
                </div>
              )}

              {/* Tables */}
              {status.tables.length > 0 && (
                <div className="rounded-lg border border-slate-200 p-6">
                  <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                    <BarChart3 size={20} className="text-brand-600" />
                    Tablas Detectadas
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {status.tables.map((table) => (
                      <div
                        key={table}
                        className="bg-slate-100 rounded px-3 py-2 text-sm font-mono text-slate-700 border border-slate-200"
                      >
                        {table}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Database Info */}
              <div className="rounded-lg border border-slate-200 p-6 bg-slate-50">
                <h3 className="font-semibold text-slate-900 mb-4">📋 Información de la BD</h3>
                <div className="space-y-2 text-sm">
                  <p>
                    <span className="font-mono text-slate-600">Provider:</span>
                    <span className="text-slate-900 ml-2">PostgreSQL (Neon)</span>
                  </p>
                  <p>
                    <span className="font-mono text-slate-600">State:</span>
                    <span className={`ml-2 font-semibold ${status.connected ? "text-emerald-600" : "text-red-600"}`}>
                      {status.connected ? "Ready" : "Failed"}
                    </span>
                  </p>
                  <p>
                    <span className="font-mono text-slate-600">Tables:</span>
                    <span className="text-slate-900 ml-2">{status.tables.length}</span>
                  </p>
                </div>
              </div>

              {/* Next Steps */}
              {status.connected && (
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-4">
                  <h3 className="font-semibold text-blue-900 mb-2">✨ Próximos Pasos</h3>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>✓ Ejecuta <code className="bg-white px-1 rounded text-blue-700">npm run dev</code></li>
                    <li>✓ Implementa rutas API en <code className="bg-white px-1 rounded text-blue-700">app/api/</code></li>
                    <li>✓ Crea hooks con Prisma en <code className="bg-white px-1 rounded text-blue-700">hooks/</code></li>
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
