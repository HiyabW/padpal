import React, { useMemo, useState } from "react";
import Drawer from "@mui/material/Drawer";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import CollectionsOutlinedIcon from "@mui/icons-material/CollectionsOutlined";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import PrivacyTipOutlinedIcon from "@mui/icons-material/PrivacyTipOutlined";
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

const PANEL_TITLES = {
  menu: "Settings and activity",
  email: "Change email",
  verify: "Verify identity",
  profile: "Edit bio & details",
  photos: "Edit photos",
  password: "Change password",
  notifications: "Notifications",
  privacy: "Privacy & safety",
};

function SettingsRow({
  label,
  sublabel,
  icon,
  alert,
  onClick,
  showChevron = true,
  danger = false,
  signOut = false,
}) {
  return (
    <button
      type="button"
      className={`pp-settings-row${danger ? " pp-settings-row--danger" : ""}${
        signOut ? " pp-settings-row--signout" : ""
      }`}
      onClick={onClick}
    >
      <span className="pp-settings-row__leading">
        {icon && <span className="pp-settings-row__icon">{icon}</span>}
        <span className="pp-settings-row__copy">
          <span className="pp-settings-row__label">
            {alert && (
              <ErrorOutlineIcon
                className="pp-settings-row__alert"
                fontSize="small"
                aria-label="Action needed"
              />
            )}
            {label}
          </span>
          {sublabel && (
            <span className="pp-settings-row__sublabel">{sublabel}</span>
          )}
        </span>
      </span>
      {showChevron && (
        <ChevronRightIcon className="pp-settings-row__chevron" fontSize="small" />
      )}
    </button>
  );
}

const ProfileSettings = ({ open, onClose, user, onUserUpdated }) => {
  const [panel, setPanel] = useState("menu");
  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [bio, setBio] = useState(user?.bio || "");
  const [photos, setPhotos] = useState([]);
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

  const handleHeaderBack = () => {
    if (panel === "menu") {
      handleClose();
      return;
    }
    resetTransient();
    setPanel("menu");
  };

  const openPanel = async (next) => {
    resetTransient();
    if (next === "email") setEmail(user?.email || "");
    if (next === "profile") setBio(user?.bio || "");
    if (next === "photos") {
      setPanel(next);
      setBusy(true);
      try {
        const response = await apiFetch("/feed/getUser", {
          method: "POST",
          body: JSON.stringify({}),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            data.message || data.error?.message || "Could not load photos."
          );
        }
        const list = Array.isArray(data.images) ? data.images : [];
        setPhotos(
          [...list].sort((a, b) => {
            const orderA = Number.isFinite(a?.order) ? a.order : 0;
            const orderB = Number.isFinite(b?.order) ? b.order : 0;
            return orderA - orderB;
          })
        );
      } catch (err) {
        setStatus({
          type: "error",
          message: err.message || "Could not load photos.",
        });
      } finally {
        setBusy(false);
      }
      return;
    }
    setPanel(next);
  };

  const movePhoto = (index, direction) => {
    setPhotos((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      return next;
    });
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
      setStatus({
        type: "success",
        message: data.message || "Check your inbox to confirm the new email.",
      });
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
        throw new Error(
          data.message || data.error || "Could not change password."
        );
      }
      setStatus({
        type: "success",
        message: data.message || "Password updated.",
      });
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
        throw new Error(
          data.message || data.error || "Could not save profile."
        );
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

  async function submitPhotoOrder(event) {
    event.preventDefault();
    if (!photos.length) {
      setStatus({ type: "error", message: "No photos to reorder." });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/images/reorder", {
        method: "POST",
        body: JSON.stringify({
          imageIds: photos.map((photo) => photo._id),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error?.message ||
            data.error ||
            "Could not reorder photos."
        );
      }
      if (Array.isArray(data.images)) {
        setPhotos(data.images);
      }
      setStatus({
        type: "success",
        message: "Photo order saved. The first photo is your chat photo.",
      });
    } catch (err) {
      setStatus({
        type: "error",
        message:
          err.message ||
          "Photo reorder isn’t available yet on the server. Backend ticket: KAN-69.",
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
        throw new Error(
          data.message || data.error || "Could not delete account."
        );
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

  return (
    <>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={handleClose}
        PaperProps={{ className: "pp-settings-sheet" }}
      >
        <header className="pp-settings-sheet__header">
          <IconButton
            className="pp-settings-back-btn"
            aria-label={panel === "menu" ? "Close settings" : "Back"}
            onClick={handleHeaderBack}
            size="small"
          >
            <ArrowBackIosNewIcon fontSize="inherit" />
          </IconButton>
          <h2>{PANEL_TITLES[panel] || "Settings"}</h2>
          <span className="pp-settings-sheet__header-spacer" aria-hidden="true" />
        </header>

        {panel === "menu" && (
          <div className="pp-settings-scroll">
            <section className="pp-settings-section">
              <h3 className="pp-settings-section__title">Your account</h3>
              <div className="pp-settings-section__list">
                <SettingsRow
                  label="Change email"
                  sublabel={
                    user?.email
                      ? `Password, email, and account info · ${user.email}`
                      : "Password, email, and account info"
                  }
                  icon={<EmailOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel("email")}
                />
                <SettingsRow
                  label="Complete your profile"
                  sublabel="Verify your identity with Face ID"
                  icon={<VerifiedUserOutlinedIcon fontSize="small" />}
                  alert={identityIncomplete}
                  onClick={() => openPanel("verify")}
                />
                <SettingsRow
                  label="Change password"
                  icon={<LockOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel("password")}
                />
                <SettingsRow
                  label="Edit bio & details"
                  icon={<PhotoCameraOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel("profile")}
                />
                <SettingsRow
                  label="Edit photos"
                  sublabel="Reorder profile pictures"
                  icon={<CollectionsOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel("photos")}
                />
              </div>
            </section>

            <section className="pp-settings-section">
              <h3 className="pp-settings-section__title">How you use PadPal</h3>
              <div className="pp-settings-section__list">
                <SettingsRow
                  label="Notifications"
                  icon={<NotificationsNoneOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel("notifications")}
                />
                <SettingsRow
                  label="Privacy & safety"
                  icon={<PrivacyTipOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel("privacy")}
                />
              </div>
            </section>

            <section className="pp-settings-section">
              <h3 className="pp-settings-section__title">Account actions</h3>
              <div className="pp-settings-section__list">
                <SettingsRow
                  label="Delete account"
                  icon={<DeleteOutlineIcon fontSize="small" />}
                  danger
                  showChevron={false}
                  onClick={() => setDeleteOpen(true)}
                />
              </div>
            </section>

            <div className="pp-settings-signout">
              <SettingsRow
                label="Sign out"
                signOut
                showChevron={false}
                onClick={logout}
              />
            </div>
          </div>
        )}

        {panel === "email" && (
          <form className="pp-settings-panel" onSubmit={submitChangeEmail}>
            <p className="pp-settings-panel__hint">
              We’ll send a confirmation link to your new address before it goes
              live.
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
              <p
                className={`pp-settings-status pp-settings-status--${status.type}`}
              >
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
              Face ID verification keeps PadPal safer for everyone. Take a live
              selfie and upload a photo ID when prompted.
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
          </div>
        )}

        {panel === "profile" && (
          <form className="pp-settings-panel" onSubmit={submitBio}>
            <p className="pp-settings-panel__hint">
              Update the bio others see on your card. Roommate preferences and
              photos will expand here as account APIs land (KAN-61).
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
              <p
                className={`pp-settings-status pp-settings-status--${status.type}`}
              >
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

        {panel === "photos" && (
          <form className="pp-settings-panel" onSubmit={submitPhotoOrder}>
            <p className="pp-settings-panel__hint">
              Move photos up or down. The first photo is used as your chat
              profile picture and leads the feed carousel.
            </p>
            {!photos.length && !busy && (
              <p className="pp-settings-panel__hint">No photos uploaded yet.</p>
            )}
            <ul className="pp-settings-photo-list">
              {photos.map((photo, index) => (
                <li key={photo._id || photo.image} className="pp-settings-photo-row">
                  <img
                    src={photo.image}
                    alt={`Profile photo ${index + 1}`}
                    className="pp-settings-photo-thumb"
                  />
                  <div className="pp-settings-photo-meta">
                    <span>{index === 0 ? "Primary photo" : `Photo ${index + 1}`}</span>
                    <div className="pp-settings-photo-actions">
                      <IconButton
                        aria-label="Move photo up"
                        size="small"
                        disabled={busy || index === 0}
                        onClick={() => movePhoto(index, -1)}
                      >
                        <ArrowUpwardIcon fontSize="inherit" />
                      </IconButton>
                      <IconButton
                        aria-label="Move photo down"
                        size="small"
                        disabled={busy || index === photos.length - 1}
                        onClick={() => movePhoto(index, 1)}
                      >
                        <ArrowDownwardIcon fontSize="inherit" />
                      </IconButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {status && (
              <p
                className={`pp-settings-status pp-settings-status--${status.type}`}
              >
                {status.message}
              </p>
            )}
            <Button
              type="submit"
              variant="contained"
              disableElevation
              disabled={busy || photos.length < 2}
              className="pp-settings-submit"
            >
              {busy ? "Saving…" : "Save order"}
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
              <p
                className={`pp-settings-status pp-settings-status--${status.type}`}
              >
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
              Choose when PadPal pings you about matches and messages.
              Notification preferences will connect once push (KAN-47) and
              account settings APIs are live.
            </p>
          </div>
        )}

        {panel === "privacy" && (
          <div className="pp-settings-panel">
            <p className="pp-settings-panel__hint">
              Control who can find you and how your photos are used. Privacy
              toggles will land with the account settings API (KAN-61).
            </p>
          </div>
        )}
      </Drawer>

      <Dialog open={deleteOpen} onClose={() => !busy && setDeleteOpen(false)}>
        <DialogTitle>Delete account?</DialogTitle>
        <DialogContent>
          This permanently removes your PadPal profile, matches, and chats. This
          can’t be undone.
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
