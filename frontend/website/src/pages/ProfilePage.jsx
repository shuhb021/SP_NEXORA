import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserCircle, KeyRound, Trash2 } from "lucide-react";
import { Button } from "../components/Button";
import { useAuth } from "../auth/AuthContext";
import { getMe, updateMe, changePassword, deleteMe } from "../api/client";

export function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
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

  useEffect(() => {
    let cancelled = false;
    getMe()
      .then((data) => {
        if (cancelled) return;
        setEmail(data.email);
        setName(data.name || "");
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
