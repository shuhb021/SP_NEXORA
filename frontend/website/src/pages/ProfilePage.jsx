import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserCircle, KeyRound, Trash2, Cpu, ShieldAlert, CheckCircle2 } from "lucide-react";
import { Button } from "../components/Button";
import { useAuth } from "../auth/AuthContext";
import { getMe, updateMe, changePassword, deleteMe, requestLimit } from "../api/client";

export function ProfilePage() {
  const { updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [nameStatus, setNameStatus] = useState(null); // { type: 'success' | 'error', message }
  const [isSavingName, setIsSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const [tokenMetrics, setTokenMetrics] = useState({
    totalTokensUsed: 0,
    totalTokenLimit: 550000,
    role: "user",
    limitRequestStatus: "none",
  });
  const [isRequestingLimit, setIsRequestingLimit] = useState(false);
  const [limitReqMsg, setLimitReqMsg] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getMe()
      .then((data) => {
        if (cancelled) return;
        setEmail(data.email);
        setName(data.name || "");
        setTokenMetrics({
          totalTokensUsed: data.totalTokensUsed || 0,
          totalTokenLimit: data.totalTokenLimit ?? 550000,
          role: data.role || "user",
          limitRequestStatus: data.limitRequestStatus || "none",
        });
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || "Failed to load your profile.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRequestLimit = async () => {
    if (isRequestingLimit) return;
    setIsRequestingLimit(true);
    try {
      await requestLimit("User requested limit increase from profile.");
      setTokenMetrics((prev) => ({ ...prev, limitRequestStatus: "pending" }));
      setLimitReqMsg({ type: "success", text: "Limit increase request sent to Administrator!" });
    } catch (e) {
      setLimitReqMsg({ type: "error", text: "Failed to submit request." });
    } finally {
      setIsRequestingLimit(false);
    }
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    setNameStatus(null);
    setIsSavingName(true);
    try {
      const updated = await updateMe({ name });
      updateUser(updated);
      setNameStatus({ type: "success", message: "Name updated." });
    } catch (err) {
      setNameStatus({ type: "error", message: err.message || "Failed to update name." });
    } finally {
      setIsSavingName(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordStatus(null);
    setIsSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setPasswordStatus({ type: "success", message: "Password changed." });
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPasswordStatus({ type: "error", message: err.message || "Failed to change password." });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteMe();
      logout();
      navigate("/", { replace: true });
    } catch (err) {
      setDeleteError(err.message || "Failed to delete your account. Please try again.");
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <div className="text-center text-ink-600">Loading…</div>;
  }

  if (loadError) {
    return <div className="text-center text-red-700">{loadError}</div>;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-ink-900">Profile</h1>
        <p className="mt-1 text-ink-600">Manage your account details.</p>
      </div>

      {/* Account info */}
      <form onSubmit={handleSaveName} className="mb-6 rounded-card border border-ink-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <UserCircle size={18} className="text-teal-600" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">Account</h2>
        </div>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Email</span>
          <input
            type="email"
            value={email}
            disabled
            className="w-full rounded-card border border-ink-200 bg-ink-50 px-3 py-2.5 text-sm text-ink-500"
          />
        </label>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            className="w-full rounded-card border border-ink-300 px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none"
          />
        </label>

        {nameStatus && (
          <p className={`mb-4 text-sm ${nameStatus.type === "success" ? "text-teal-700" : "text-red-700"}`}>
            {nameStatus.message}
          </p>
        )}

        <Button type="submit" disabled={isSavingName}>
          {isSavingName ? "Saving…" : "Save name"}
        </Button>
      </form>

      {/* Token Usage & Quotas Card */}
      <div className="mb-6 rounded-card border border-ink-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu size={18} className="text-teal-600" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">
              AI Token Limits & Context Window
            </h2>
          </div>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700">
            Account ID Quota
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-4">
            <p className="text-xs font-medium text-ink-500 mb-1">Single Window Context Limit</p>
            <p className="text-xl font-bold text-ink-900">100,000 <span className="text-xs font-normal text-ink-500">tokens / window</span></p>
            <p className="text-[11px] text-ink-400 mt-1">Maximum active context capacity for 1 conversation session.</p>
          </div>

          <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-4">
            <p className="text-xs font-medium text-ink-500 mb-1">All Windows Total Limit (Per ID)</p>
            <p className="text-xl font-bold text-ink-900">
              {(tokenMetrics.totalTokenLimit ?? 550000).toLocaleString()}{" "}
              <span className="text-xs font-normal text-ink-500">tokens total</span>
            </p>
            <p className="text-[11px] text-ink-400 mt-1">Cumulative quota across all conversation windows.</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs font-medium text-ink-700 mb-1.5">
            <span>Consumed Tokens: {(tokenMetrics.totalTokensUsed || 0).toLocaleString()}</span>
            <span>
              {Math.min(
                100,
                Math.round(((tokenMetrics.totalTokensUsed || 0) / (tokenMetrics.totalTokenLimit || 550000)) * 100)
              )}
              % of limit
            </span>
          </div>
          <div className="w-full bg-ink-200 rounded-full h-2.5 overflow-hidden">
            <div
              className={`h-2.5 rounded-full transition-all ${
                (tokenMetrics.totalTokensUsed || 0) >= (tokenMetrics.totalTokenLimit || 550000)
                  ? "bg-red-600"
                  : (tokenMetrics.totalTokensUsed || 0) >= (tokenMetrics.totalTokenLimit || 550000) * 0.8
                  ? "bg-amber-500"
                  : "bg-teal-600"
              }`}
              style={{
                width: `${Math.min(
                  100,
                  Math.round(((tokenMetrics.totalTokensUsed || 0) / (tokenMetrics.totalTokenLimit || 550000)) * 100)
                )}%`,
              }}
            />
          </div>
        </div>

        {/* Status / Admin Request Action */}
        {(tokenMetrics.totalTokensUsed || 0) >= (tokenMetrics.totalTokenLimit || 550000) ? (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-xs text-rose-900">
                <ShieldAlert size={15} className="text-rose-600 shrink-0" />
                <span>550K Total Token Limit Reached</span>
              </div>
              <p className="text-xs text-rose-700 mt-0.5">
                Your account has reached its 550K token quota. You must request an administrator to assign a new limit.
              </p>
            </div>
            {tokenMetrics.limitRequestStatus === "pending" ? (
              <span className="shrink-0 px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-medium text-xs text-center">
                Request Pending Admin Assignment
              </span>
            ) : (
              <Button
                variant="primary"
                onClick={handleRequestLimit}
                disabled={isRequestingLimit}
                className="shrink-0 bg-rose-600 hover:bg-rose-700 text-xs py-1.5"
              >
                {isRequestingLimit ? "Submitting..." : "Request Admin for New Limit"}
              </Button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Status: <strong className="text-teal-700 font-medium">Quota Active</strong></span>
            {tokenMetrics.limitRequestStatus === "pending" ? (
              <span className="text-amber-700 font-medium">New Limit Request Pending Admin Review</span>
            ) : (
              <button
                type="button"
                onClick={handleRequestLimit}
                disabled={isRequestingLimit}
                className="text-teal-700 hover:underline font-medium"
              >
                {isRequestingLimit ? "Sending..." : "Request Limit Increase from Admin"}
              </button>
            )}
          </div>
        )}

        {limitReqMsg && (
          <p className={`mt-3 text-xs ${limitReqMsg.type === "success" ? "text-teal-700" : "text-red-700"}`}>
            {limitReqMsg.text}
          </p>
        )}
      </div>

      {/* Change password */}
      <form onSubmit={handleChangePassword} className="mb-6 rounded-card border border-ink-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <KeyRound size={18} className="text-teal-600" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">Change password</h2>
        </div>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Current password</span>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-card border border-ink-300 px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none"
            placeholder="••••••••"
          />
        </label>

        <label className="mb-4 block">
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

        {passwordStatus && (
          <p className={`mb-4 text-sm ${passwordStatus.type === "success" ? "text-teal-700" : "text-red-700"}`}>
            {passwordStatus.message}
          </p>
        )}

        <Button type="submit" disabled={isSavingPassword}>
          {isSavingPassword ? "Changing…" : "Change password"}
        </Button>
      </form>

      {/* Danger zone */}
      <div className="rounded-card border border-red-200 bg-red-50 p-6">
        <div className="mb-4 flex items-center gap-2">
          <Trash2 size={18} className="text-red-600" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-red-700">Delete account</h2>
        </div>
        <p className="mb-4 text-sm text-red-800">
          This permanently deletes your account and every document you've uploaded. This cannot
          be undone.
        </p>

        {!isDeleteConfirming ? (
          <Button variant="outline" className="border-red-300 text-red-700 hover:bg-red-100" onClick={() => setIsDeleteConfirming(true)}>
            Delete my account
          </Button>
        ) : (
          <div className="rounded-card border border-red-300 bg-white p-4">
            <p className="mb-3 text-sm text-red-800">
              Type <span className="font-mono font-semibold">DELETE</span> to confirm. This is
              irreversible.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className="mb-3 w-full rounded-card border border-ink-300 px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-red-500 focus:outline-none"
            />
            {deleteError && <p className="mb-3 text-sm text-red-700">{deleteError}</p>}
            <div className="flex items-center gap-3">
              <Button
                variant="primary"
                className="bg-red-600 hover:bg-red-700"
                disabled={deleteConfirmText !== "DELETE" || isDeleting}
                onClick={handleDeleteAccount}
              >
                {isDeleting ? "Deleting…" : "Permanently delete account"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setIsDeleteConfirming(false);
                  setDeleteConfirmText("");
                  setDeleteError(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
