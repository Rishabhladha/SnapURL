import React from "react";
import { Link } from "@tanstack/react-router";

const NotFoundPage = () => (
  <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col items-center justify-center px-4 text-center">
    <p className="mono text-[12px] font-medium text-[var(--text-muted)]">404</p>
    <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text)]">
      Page not found
    </h1>
    <p className="mt-2 text-[14px] text-[var(--text-dim)]">
      That route does not exist. Head back to the shortener or your dashboard.
    </p>
    <div className="mt-6 flex gap-2.5">
      <Link to="/" className="btn-primary text-[13px]">
        Go home
      </Link>
      <Link to="/dashboard" className="btn-secondary text-[13px]">
        Dashboard
      </Link>
    </div>
  </div>
);

export default NotFoundPage;
