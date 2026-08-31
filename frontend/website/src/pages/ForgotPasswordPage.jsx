import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ChevronLeft } from "lucide-react";
import { Button } from "../components/Button";
import { requestPasswordReset } from "../api/client";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await requestPasswordReset(email);
      // The backend intentionally responds the same way whether or not the
      // account exists — don't second-guess that here.
      setSent(true);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold text-ink-900">Reset your password</h1>
        <p className="mt-3 text-ink-600">
          Enter the email on your account and we'll send you a link to reset your password.
        </p>
      </div>

      {sent ? (
        <div className="rounded-card border border-teal-200 bg-teal-50 p-6 text-center">
          <Mail size={22} className="mx-auto mb-3 text-teal-600" />
          <p className="text-sm text-teal-800">
            If an account exists for <strong>{email}</strong>, we've sent a link to reset your
            password. Check your inbox — the link works for 1 hour.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-card border border-ink-200 bg-white p-6">
          {error && (
            <div className="mb-4 rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <label className="mb-6 block">
            <span className="mb-1.5 block text-sm font-medium text-ink-800">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-card border border-ink-300 px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none"
              placeholder="you@example.com"
            />
          </label>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}

      <p className="mt-4 text-center text-sm text-ink-600">
        <Link to="/login" className="inline-flex items-center gap-1 font-medium text-teal-700 underline underline-offset-2">
          <ChevronLeft size={14} /> Back to log in
        </Link>
      </p>
    </div>
  );
}
