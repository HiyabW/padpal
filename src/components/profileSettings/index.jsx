import React, { useMemo, useState } from "react";
import Drawer from "@mui/material/Drawer";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import CloseIcon from "@mui/icons-material/Close";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import PrivacyTipOutlinedIcon from "@mui/icons-material/PrivacyTipOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import Cookies from "js-cookie";
import { apiFetch } from "../../utils/apiFetch";
import "./styles.css";

function isIdentityIncomplete(user) {
  if (!user) return true;
  return !(
    user.identityVerified ||
    user.isVerified ||
    user.facialVerification === true ||
    user.facialVerification === "complete"
  );
}

function logout() {
  Cookies.remove("id");
  Cookies.remove("isLoggedIn");
  window.location = "/";
}

const ProfileSettings = ({ open, onClose, user, onUserUpdated }) => {
  const [panel, setPanel] = useState("menu");
  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [bio, setBio] = useState(user?.bio || "");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const identityIncomplete = useMemo(
    () => isIdentityIncomplete(user),
    [user]
  );

  const resetTransient = () => {
    setStatus(null);
    setBusy(false);
    setPassword("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleClose = () => {
    setPanel("menu");
    resetTransient();
    onClose();
  };

  const openPanel = (next) => {
    resetTransient();
    if (next === "email") setEmail(user?.email || "");
    if (next === "profile") setBio(user?.bio || "");
    setPanel(next);
  };

  async function submitChangeEmail(event) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/auth/changeEmail", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || "Could not change email.");
      }
      setStatus({ type: "success", message: data.message || "Check your inbox to confirm the new email." });
      onUserUpdated?.({ ...user, email: email.trim() });
    } catch (err) {
      setStatus({
        type: "error",
        message:
          err.message ||
          "Email change isn’t available yet on the server. Backend ticket: KAN-63.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitChangePassword(event) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setStatus({ type: "error", message: "New passwords do not match." });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/auth/changePassword", {
        method: "POST",
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || "Could not change password.");
      }
      setStatus({ type: "success", message: data.message || "Password updated." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setStatus({
        type: "error",
        message:
          err.message ||
          "Password change isn’t available yet on the server. Backend ticket: KAN-61.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitBio(event) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/auth/survey", {
        method: "POST",
        body: JSON.stringify({ bio: bio.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || "Could not save profile.");
      }
      setStatus({ type: "success", message: "Profile updated." });
      onUserUpdated?.({ ...user, bio: bio.trim() });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Could not save profile details.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitDeleteAccount() {
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/auth/deleteAccount", {
        method: "POST",
        body: JSON.stringify({}),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || "Could not delete account.");
      }
      logout();
    } catch (err) {
      setBusy(false);
      setDeleteOpen(false);
      setStatus({
        type: "error",
        message:
          err.message ||
          "Delete account isn’t available yet on the server. Backend ticket: KAN-61.",
      });
    }
  }

  const menuRows = [
    {
      id: "email",
      label: "Change email",
      icon: <EmailOutlinedIcon fontSize="small" />,
      onClick: () => openPanel("email"),
    },
    {
      id: "verify",
      label: "Complete your profile",
      sublabel: "Verify your identity with Face ID",
      icon: <VerifiedUserOutlinedIcon fontSize="small" />,
      alert: identityIncomplete,
      onClick: () => openPanel("verify"),
    },
    {
      id: "profile",
      label: "Edit bio & details",
      icon: <PhotoCameraOutlinedIcon fontSize="small" />,
      onClick: () => openPanel("profile"),
    },
    {
      id: "password",
      label: "Change password",
      icon: <LockOutlinedIcon fontSize="small" />,
      onClick: () => openPanel("password"),
    },
    {
      id: "notifications",
      label: "Notifications",
      icon: <NotificationsNoneOutlinedIcon fontSize="small" />,
      onClick: () => openPanel("notifications"),
    },
    {
      id: "privacy",
      label: "Privacy & safety",
      icon: <PrivacyTipOutlinedIcon fontSize="small" />,
      onClick: () => openPanel("privacy"),
    },
    {
      id: "logout",
      label: "Log out",
      icon: <LogoutOutlinedIcon fontSize="small" />,
      onClick: logout,
    },
    {
      id: "delete",
      label: "Delete account",
      icon: <DeleteOutlineIcon fontSize="small" />,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ];

  return (
    <>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={handleClose}
        PaperProps={{ className: "pp-settings-sheet" }}
      >
        <div className="pp-settings-sheet__grab" aria-hidden="true" />
        <div className="pp-settings-sheet__header">
          <h2>
            {panel === "menu" && "Settings"}
            {panel === "email" && "Change email"}
            {panel === "verify" && "Verify identity"}
            {panel === "profile" && "Edit bio & details"}
            {panel === "password" && "Change password"}
            {panel === "notifications" && "Notifications"}
            {panel === "privacy" && "Privacy & safety"}
          </h2>
          <div className="pp-settings-sheet__header-actions">
            {panel !== "menu" && (
              <Button
                className="pp-settings-back"
                onClick={() => {
                  resetTransient();
                  setPanel("menu");
                }}
              >
                Back
              </Button>
            )}
            <IconButton aria-label="Close settings" onClick={handleClose}>
              <CloseIcon />
            </IconButton>
          </div>
        </div>

        {panel === "menu" && (
          <ul className="pp-settings-list">
            {menuRows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  className={`pp-settings-row${row.danger ? " pp-settings-row--danger" : ""}`}
                  onClick={row.onClick}
                >
                  <span className="pp-settings-row__leading">
                    {row.alert && (
                      <ErrorOutlineIcon
                        className="pp-settings-row__alert"
                        fontSize="small"
                        aria-label="Action needed"
                      />
                    )}
                    <span className="pp-settings-row__icon">{row.icon}</span>
                    <span className="pp-settings-row__copy">
                      <span className="pp-settings-row__label">{row.label}</span>
                      {row.sublabel && (
                        <span className="pp-settings-row__sublabel">
                          {row.sublabel}
                        </span>
                      )}
                    </span>
                  </span>
                  {!row.danger && row.id !== "logout" && (
                    <ChevronRightIcon fontSize="small" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}

        {panel === "email" && (
          <form className="pp-settings-panel" onSubmit={submitChangeEmail}>
            <p className="pp-settings-panel__hint">
              We’ll send a confirmation link to your new address before it goes live.
            </p>
            <TextField
              label="New email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
              margin="normal"
            />
            <TextField
              label="Current password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              margin="normal"
            />
            {status && (
              <p className={`pp-settings-status pp-settings-status--${status.type}`}>
                {status.message}
              </p>
            )}
            <Button
              type="submit"
              variant="contained"
              disableElevation
              disabled={busy}
              className="pp-settings-submit"
            >
              {busy ? "Saving…" : "Update email"}
            </Button>
          </form>
        )}

        {panel === "verify" && (
          <div className="pp-settings-panel">
            <p className="pp-settings-panel__hint">
              Face ID verification keeps PadPal safer for everyone. Take a live selfie
              and upload a photo ID when prompted. Backend status wiring: KAN-62.
            </p>
            {identityIncomplete ? (
              <div className="pp-settings-verify-banner">
                <ErrorOutlineIcon className="pp-settings-row__alert" />
                <span>Your identity still needs verification.</span>
              </div>
            ) : (
              <div className="pp-settings-verify-banner pp-settings-verify-banner--ok">
                Identity verified.
              </div>
            )}
            <Button
              variant="contained"
              disableElevation
              className="pp-settings-submit"
              onClick={() => {
                window.location = "/survey";
              }}
            >
              Start Face ID verification
            </Button>
            {status && (
              <p className={`pp-settings-status pp-settings-status--${status.type}`}>
                {status.message}
              </p>
            )}
          </div>
        )}

        {panel === "profile" && (
          <form className="pp-settings-panel" onSubmit={submitBio}>
            <p className="pp-settings-panel__hint">
              Update the bio others see on your card. Roommate preferences and photos
              will expand here as account APIs land (KAN-61).
            </p>
            <TextField
              label="Bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              fullWidth
              multiline
              minRows={4}
              margin="normal"
            />
            {status && (
              <p className={`pp-settings-status pp-settings-status--${status.type}`}>
                {status.message}
              </p>
            )}
            <Button
              type="submit"
              variant="contained"
              disableElevation
              disabled={busy}
              className="pp-settings-submit"
            >
              {busy ? "Saving…" : "Save bio"}
            </Button>
          </form>
        )}

        {panel === "password" && (
          <form className="pp-settings-panel" onSubmit={submitChangePassword}>
            <TextField
              label="Current password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              fullWidth
              margin="normal"
            />
            <TextField
              label="New password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              fullWidth
              margin="normal"
            />
            <TextField
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              fullWidth
              margin="normal"
            />
            {status && (
              <p className={`pp-settings-status pp-settings-status--${status.type}`}>
                {status.message}
              </p>
            )}
            <Button
              type="submit"
              variant="contained"
              disableElevation
              disabled={busy}
              className="pp-settings-submit"
            >
              {busy ? "Saving…" : "Update password"}
            </Button>
          </form>
        )}

        {panel === "notifications" && (
          <div className="pp-settings-panel">
            <p className="pp-settings-panel__hint">
              Choose when PadPal pings you about matches and messages. Notification
              preferences will connect once push (KAN-47) and account settings APIs are live.
            </p>
          </div>
        )}

        {panel === "privacy" && (
          <div className="pp-settings-panel">
            <p className="pp-settings-panel__hint">
              Control who can find you and how your photos are used. Privacy toggles
              will land with the account settings API (KAN-61).
            </p>
          </div>
        )}
      </Drawer>

      <Dialog open={deleteOpen} onClose={() => !busy && setDeleteOpen(false)}>
        <DialogTitle>Delete account?</DialogTitle>
        <DialogContent>
          This permanently removes your PadPal profile, matches, and chats. This can’t
          be undone.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <Button color="error" onClick={submitDeleteAccount} disabled={busy}>
            {busy ? "Deleting…" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export { isIdentityIncomplete };
export default ProfileSettings;
