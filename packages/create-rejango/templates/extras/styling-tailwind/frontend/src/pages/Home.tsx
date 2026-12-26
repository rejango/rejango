import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="max-w-xl text-center">
        <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold tracking-wide text-blue-700">
          React 19 + Django REST Starter
        </span>
        <h1 className="mt-4 text-6xl font-bold tracking-tight text-slate-900">
          Re<span className="text-blue-600">jango</span>
        </h1>
        <p className="mt-4 text-lg text-slate-600">
          Full-stack TypeScript and Django scaffolding with cookie-secured auth,
          OpenAPI docs, and fast uv workflows.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white shadow-sm transition hover:bg-blue-700"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white shadow-sm transition hover:bg-blue-700"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
