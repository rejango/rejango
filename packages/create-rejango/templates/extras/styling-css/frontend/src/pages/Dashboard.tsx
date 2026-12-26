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
    <div>
      <nav className="topbar">
        <div className="topbar-inner">
          <h1>
            Re<span className="brand-accent">jango</span>
          </h1>
          <div className="topbar-user">
            <span>{user?.email}</span>
            <button
              type="button"
              onClick={() => void logout()}
              className="btn btn-outline"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>
      <main className="container">
        <div className="panel">
          <h2>Dashboard</h2>
          <p className="stat-value">
            Welcome back, {user?.first_name || user?.email}!
          </p>
          <div className="grid-3">
            <div className="stat-box">
              <h3 className="stat-title">Profile</h3>
              <p className="stat-value">
                {[user?.first_name, user?.last_name].filter(Boolean).join(" ") || "No name set"}
              </p>
              <p className="stat-value">{user?.email}</p>
            </div>
            <div className="stat-box">
              <h3 className="stat-title">API Health</h3>
              <p
                className={`stat-value ${
                  apiStatus === "ok"
                    ? "status-ok"
                    : apiStatus === "error"
                      ? "status-error"
                      : ""
                }`}
              >
                {apiStatus === "ok"
                  ? "Healthy (/api/health/)"
                  : apiStatus === "error"
                    ? "Unreachable"
                    : "Checking..."}
              </p>
            </div>
            <div className="stat-box">
              <h3 className="stat-title">Authentication</h3>
              <p className="stat-value status-ok">__AUTH_BADGE_LABEL__</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
