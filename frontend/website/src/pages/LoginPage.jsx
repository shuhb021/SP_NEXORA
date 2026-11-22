import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LogIn, Eye, EyeOff } from "lucide-react";
import { Button } from "../components/Button";
import { useAuth } from "../auth/AuthContext";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from ?? "/";

  useEffect(() => {
    try {
      const savedEmail = localStorage.getItem("aln_remembered_email");
      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (rememberMe) {
        localStorage.setItem("aln_remembered_email", email.trim());
      } else {
        localStorage.removeItem("aln_remembered_email");
      }
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Invalid credentials. Please check your email and password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold text-ink-900">Welcome back</h1>
        <p className="mt-3 text-ink-600">Log in to review your documents and action plans.</p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-card border border-ink-200 bg-white p-6 shadow-xs">
        {error && (
          <div className="mb-4 rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-card border border-ink-300 px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none transition-colors"
            placeholder="you@example.com"
          />
        </label>

        <label className="mb-3 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Password</span>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-card border border-ink-300 px-3 py-2.5 pr-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none transition-colors"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 p-1"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        <div className="mb-6 flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 cursor-pointer select-none text-ink-600">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded border-ink-300 text-teal-600 focus:ring-teal-500"
            />
            <span>Remember email</span>
          </label>
          <Link to="/forgot-password" className="font-medium text-teal-700 underline underline-offset-2 hover:text-teal-800">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full justify-center">
          <LogIn size={16} />
          {isSubmitting ? "Logging in…" : "Log in"}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-ink-600">
        Don't have an account?{" "}
        <Link to="/signup" className="font-medium text-teal-700 underline underline-offset-2 hover:text-teal-800">
          Sign up
        </Link>
      </p>
    </div>
  );
}

