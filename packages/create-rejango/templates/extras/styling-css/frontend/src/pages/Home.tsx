import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="page-center">
      <div className="hero">
        <span className="hero-badge">React 19 + Django REST Starter</span>
        <h1 className="hero-title">
          Re<span className="brand-accent">jango</span>
        </h1>
        <p className="hero-subtitle">
          Full-stack TypeScript and Django scaffolding with cookie-secured auth,
          OpenAPI docs, and fast uv workflows.
        </p>
        <div className="button-row">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn-primary">
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-primary">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-outline">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
