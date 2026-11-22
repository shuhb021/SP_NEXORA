import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { DashboardLayout } from "./layout/DashboardLayout";
import { createOjasAssistantAdapter } from "../services/ojasAssistantAdapter";
import { useMemo } from "react";

export function AppShell({ children }) {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const adapter = useMemo(() => createOjasAssistantAdapter(), []);

  // When logged in, use the new AI-OJAS DashboardLayout shell across all authenticated views
  if (token) {
    const userName =
      user?.name || (user?.email ? user.email.split("@")[0] : "User");

    return (
      <DashboardLayout
        userName={userName}
        activePath={location.pathname}
        onNavigate={(path) => navigate(path)}
        assistantAdapter={adapter}
        orbImageSrc="/orb_clean.png"
        onLogout={handleLogout}
      >
        {children}
      </DashboardLayout>
    );
  }

  // When not logged in, render the clean landing / authentication shell
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full shrink-0">
              <img
                src="/orb_clean.png"
                alt="SARAS AI Orb"
                className="w-9 h-9 object-contain filter drop-shadow-[0_0_8px_rgba(56,189,248,0.7)]"
              />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold text-slate-900 tracking-tight">SARAS AI</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                  ORC
                </span>
              </div>
              <p className="text-[10.5px] text-slate-500 font-medium tracking-tight">Beyond Information. Into Intelligence.</p>
            </div>
          </NavLink>
          <nav className="flex items-center gap-3">
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              Log in
            </NavLink>
            <NavLink
              to="/signup"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 shadow-sm"
            >
              Sign up
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </div>
  );
}
