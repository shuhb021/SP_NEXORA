import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { Button } from "../components/Button";
import { useAuth } from "../auth/AuthContext";

export function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please verify both fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      await signup(email.trim(), password, name.trim());
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Failed to create account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEmailExisting = error && error.toLowerCase().includes("already exists");

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold text-ink-900">Create your account</h1>
        <p className="mt-3 text-ink-600">
          Sign up to store documents and receive instant AI analysis and action plans.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-card border border-ink-200 bg-white p-6 shadow-xs">
        {error && (
          <div className="mb-4 rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            {isEmailExisting && (
              <p className="mt-2 font-medium">
                <Link to="/login" className="text-teal-700 underline underline-offset-2 hover:text-teal-800">
                  Click here to Log in instead →
                </Link>
              </p>
            )}
          </div>
        )}

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Full Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-card border border-ink-300 px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none transition-colors"
            placeholder="Jane Doe"
          />
        </label>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Email Address</span>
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

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Password</span>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-card border border-ink-300 px-3 py-2.5 pr-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none transition-colors"
              placeholder="At least 8 characters"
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
          <span className="mt-1 block text-xs text-ink-500">Must be at least 8 characters</span>
        </label>

        <label className="mb-6 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Confirm Password</span>
          <div className="relative">
            <input
              type={showConfirmPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-card border border-ink-300 px-3 py-2.5 pr-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none transition-colors"
              placeholder="Re-enter your password"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              tabIndex={-1}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 p-1"
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {confirmPassword && password === confirmPassword && (
            <span className="mt-1 flex items-center gap-1 text-xs text-teal-700">
              <CheckCircle2 size={13} /> Passwords match
            </span>
          )}
        </label>

        <Button type="submit" disabled={isSubmitting} className="w-full justify-center">
          <UserPlus size={16} />
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-ink-600">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-teal-700 underline underline-offset-2 hover:text-teal-800">
          Log in
        </Link>
      </p>
    </div>
  );
}

