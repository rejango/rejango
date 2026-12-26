import { useEffect, useState } from "react";
import client from "../api/client";
import { useAuth } from "../hooks/useAuth";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [apiStatus, setApiStatus] = useState<"checking" | "ok" | "error">("checking");

  useEffect(() => {
    client
      .get<{ status: string }>("/health/")
      .then(({ data }) => setApiStatus(data.status === "ok" ? "ok" : "error"))
      .catch(() => setApiStatus("error"));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">
            Re<span className="text-blue-600">jango</span>
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600">{user?.email}</span>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-5xl p-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
          <p className="mt-2 text-slate-600">
            Welcome back, {user?.first_name || user?.email}!
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-slate-200 p-4">
              <h3 className="font-medium text-slate-900">Profile</h3>
              <p className="mt-1 text-sm text-slate-600">
                {[user?.first_name, user?.last_name].filter(Boolean).join(" ") || "No name set"}
              </p>
              <p className="text-sm text-slate-600">{user?.email}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4">
              <h3 className="font-medium text-slate-900">API Health</h3>
              <p
                className={`mt-1 text-sm font-medium ${
                  apiStatus === "ok"
                    ? "text-emerald-600"
                    : apiStatus === "error"
                      ? "text-red-600"
                      : "text-slate-500"
                }`}
              >
                {apiStatus === "ok"
                  ? "Healthy (/api/health/)"
                  : apiStatus === "error"
                    ? "Unreachable"
                    : "Checking..."}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4">
              <h3 className="font-medium text-slate-900">Authentication</h3>
              <p className="mt-1 text-sm font-medium text-emerald-600">
                __AUTH_BADGE_LABEL__
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
