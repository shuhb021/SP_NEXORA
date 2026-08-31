import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { Button } from "../components/Button";
import { resetPassword } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const missingLink = !email || !token;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const data = await resetPassword({ email, token, newPassword });
      setSession(data.token, data.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (missingLink) {
    return (
      <div className="mx-auto max-w-md text-center">
        <h1 className="text-2xl font-semibold text-ink-900">This link looks incomplete</h1>
        <p className="mt-3 text-ink-600">
          Open the reset-password link directly from the email we sent you, or request a new one.
        </p>
        <Link to="/forgot-password" className="mt-4 inline-block font-medium text-teal-700 underline underline-offset-2">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold text-ink-900">Choose a new password</h1>
        <p className="mt-3 text-ink-600">Resetting the password for {email}.</p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-card border border-ink-200 bg-white p-6">
        {error && (
          <div className="mb-4 rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <label className="mb-6 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">New password</span>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-card border border-ink-300 px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none"
            placeholder="At least 8 characters"
          />
        </label>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          <KeyRound size={16} />
          {isSubmitting ? "Resetting…" : "Reset password"}
        </Button>
      </form>
    </div>
  );
}
