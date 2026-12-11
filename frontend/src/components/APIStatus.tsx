
"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

interface HealthResponse {
  success: boolean;
  message: string;
}

export default function ApiStatus() {
  const [status, setStatus] = useState("Checking...");

  useEffect(() => {
    apiRequest<HealthResponse>("/health")
      .then((data) => {
        setStatus(data.message);
      })
      .catch(() => {
        setStatus("Backend connection failed");
      });
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white">
      <h1 className="text-4xl font-bold tracking-tight">
        ViralLens
      </h1>

      <p className="mt-3 text-slate-400">
        Chat with your documents.
      </p>

      <div className="mt-8 rounded-xl border border-slate-700 bg-slate-900 px-6 py-4">
        <p className="text-sm text-slate-400">
          Backend Status
        </p>
        <p className="mt-2 font-medium text-emerald-400">
          {status}
        </p>
      </div>
    </main>
  );
}
