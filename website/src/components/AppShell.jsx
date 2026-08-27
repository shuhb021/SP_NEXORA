import { NavLink, useNavigate } from "react-router-dom";
import { FileText, Upload, History, LayoutDashboard, User, LogOut } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/upload", label: "Upload", icon: Upload },
  { to: "/documents", label: "History", icon: History },
  { to: "/profile", label: "Profile", icon: User },
];

export function AppShell({ children }) {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-ink-200 bg-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-card bg-teal-600 text-white">
              <FileText size={18} strokeWidth={2} />
            </div>
            <span className="text-base font-semibold text-ink-900">Life admin navigator</span>
          </NavLink>
          <nav className="flex items-center gap-1">
            {token &&
              navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-card px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-teal-50 text-teal-700"
                        : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"
                    }`
                  }
                >
                  <Icon size={16} />
                  {label}
                </NavLink>
              ))}
            {token && (
              <button
                type="button"
                onClick={handleLogout}
                className="ml-2 flex items-center gap-2 rounded-card border border-ink-200 px-3 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900"
                title={user?.email ? `Log out (${user.email})` : "Log out"}
              >
                <LogOut size={16} />
                Log out
              </button>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </div>
  );
}
