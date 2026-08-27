import { NavLink } from "react-router-dom";
import { FileText, Upload, History, Info } from "lucide-react";

const navItems = [
  { to: "/", label: "Upload", icon: Upload, end: true },
  { to: "/documents", label: "History", icon: History },
  { to: "/scope", label: "Scope", icon: Info },
];

export function AppShell({ children }) {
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
            {navItems.map(({ to, label, icon: Icon, end }) => (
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
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </div>
  );
}
