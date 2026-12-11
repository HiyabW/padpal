import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import PpButton from "../ui/PpButton";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import PrivacyTipOutlinedIcon from "@mui/icons-material/PrivacyTipOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import LinkOutlinedIcon from "@mui/icons-material/LinkOutlined";
import QuizOutlinedIcon from "@mui/icons-material/QuizOutlined";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import CollectionsOutlinedIcon from "@mui/icons-material/CollectionsOutlined";
import Cookies from "js-cookie";
import { apiFetch } from "../../utils/apiFetch";
import "./styles.css";

/** Keep in sync with `--pp-settings-motion-duration` (0.34s). */
const SHEET_MOTION_MS = 340;

function isIdentityIncomplete(user) {
  if (!user) return true;
  return !(
    user.identityVerified ||
    user.isVerified ||
    user.facialVerification === true ||
    user.facialVerification === "complete"
  );
}

function apiErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data.message === "string") return data.message;
  if (typeof data.error === "string") return data.error;
  if (data.error && typeof data.error.message === "string") {
    return data.error.message;
  }
  return fallback;
}

function normalizeSocialInput(value, network) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  const handle = raw.replace(/^@/, "");
  if (network === "instagram") return `https://instagram.com/${handle}`;
  if (network === "twitter") return `https://x.com/${handle}`;
  if (network === "tiktok") return `https://tiktok.com/@${handle}`;
  return raw;
}

function socialSublabel(user) {
  const linked = ["instagram", "twitter", "tiktok"].filter((key) =>
    Boolean(user?.[key])
  );
  if (!linked.length) return "Instagram, X, and TikTok";
  return `${linked.length} linked`;
}


function promptsById(prompts) {
  const map = {};
  (prompts || []).forEach((entry) => {
    const key = entry?.id || entry?.prompt;
    if (key) map[key] = entry;
  });
  return map;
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
  socials: "Social links",
  prompts: "Fun questions",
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
  const [rendered, setRendered] = useState(false);
  const [entered, setEntered] = useState(false);
  const [pushed, setPushed] = useState(false);
  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [bio, setBio] = useState(user?.bio || "");
  const [instagram, setInstagram] = useState(user?.instagram || "");
  const [twitter, setTwitter] = useState(user?.twitter || "");
  const [tiktok, setTiktok] = useState(user?.tiktok || "");
  const [promptCatalog, setPromptCatalog] = useState([]);
  const [promptDrafts, setPromptDrafts] = useState({});
  const [photos, setPhotos] = useState([]);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const enterFrameRef = useRef(null);
  const pushBackTimerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const wasOpenRef = useRef(false);
  const panelRef = useRef(panel);
  panelRef.current = panel;

  const identityIncomplete = useMemo(
    () => isIdentityIncomplete(user),
    [user]
  );

  const scheduleEntered = (apply) => {
    if (enterFrameRef.current != null) {
      window.cancelAnimationFrame(enterFrameRef.current);
    }
    enterFrameRef.current = window.requestAnimationFrame(() => {
      enterFrameRef.current = window.requestAnimationFrame(() => {
        enterFrameRef.current = null;
        apply();
      });
    });
  };

  const resetTransient = () => {
    setStatus(null);
    setBusy(false);
    setPassword("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      if (pushBackTimerRef.current != null) {
        window.clearTimeout(pushBackTimerRef.current);
        pushBackTimerRef.current = null;
      }
      if (closeTimerRef.current != null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setRendered(true);
      setPanel("menu");
      setPushed(false);
      setEntered(false);
      resetTransient();
      setDeleteOpen(false);

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const onKeyDown = (event) => {
        if (event.key !== "Escape") return;
        // Option pages are full-screen — only the back control leaves them.
        if (panelRef.current !== "menu") return;
        onClose();
      };
      window.addEventListener("keydown", onKeyDown);
      scheduleEntered(() => setEntered(true));
      return () => {
        if (enterFrameRef.current != null) {
          window.cancelAnimationFrame(enterFrameRef.current);
          enterFrameRef.current = null;
        }
        window.removeEventListener("keydown", onKeyDown);
        document.body.style.overflow = previousOverflow;
      };
    }

    if (!wasOpenRef.current) return undefined;
    wasOpenRef.current = false;
    setEntered(false);
    setPushed(false);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setRendered(false);
      setPanel("menu");
      resetTransient();
      setDeleteOpen(false);
    }, SHEET_MOTION_MS);
    return () => {
      if (closeTimerRef.current != null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [open, onClose]);

  useEffect(
    () => () => {
      if (pushBackTimerRef.current != null) {
        window.clearTimeout(pushBackTimerRef.current);
      }
      if (closeTimerRef.current != null) {
        window.clearTimeout(closeTimerRef.current);
      }
      if (enterFrameRef.current != null) {
        window.cancelAnimationFrame(enterFrameRef.current);
      }
    },
    []
  );

  const handleClose = () => {
    onClose();
  };

  const beginPush = (next) => {
    if (pushBackTimerRef.current != null) {
      window.clearTimeout(pushBackTimerRef.current);
      pushBackTimerRef.current = null;
    }
    setPanel(next);
    setPushed(false);
    scheduleEntered(() => setPushed(true));
  };

  const handleHeaderBack = () => {
    if (panel === "menu") {
      handleClose();
      return;
    }
    resetTransient();
    setPushed(false);
    if (pushBackTimerRef.current != null) {
      window.clearTimeout(pushBackTimerRef.current);
    }
    pushBackTimerRef.current = window.setTimeout(() => {
      pushBackTimerRef.current = null;
      setPanel("menu");
    }, SHEET_MOTION_MS);
  };

  const openPanel = async (next) => {
    resetTransient();
    if (next === "email") setEmail(user?.email || "");
    if (next === "profile") setBio(user?.bio || "");
    if (next === "photos") {
      beginPush(next);
      setBusy(true);
      try {
        const response = await apiFetch("/feed/getUser", {
          method: "POST",
          body: JSON.stringify({}),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            apiErrorMessage(data, "Could not load photos.")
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
    if (next === "socials") {
      setInstagram(user?.instagram || "");
      setTwitter(user?.twitter || "");
      setTiktok(user?.tiktok || "");
      beginPush(next);
      return;
    }
    if (next === "prompts") {
      const existing = promptsById(user?.prompts);
      const drafts = {};
      Object.keys(existing).forEach((key) => {
        drafts[key] = existing[key]?.answer || "";
      });
      setPromptDrafts(drafts);
      beginPush(next);
      try {
        const response = await apiFetch("/auth/prompt-catalog");
        const data = await response.json().catch(() => ({}));
        if (response.ok && Array.isArray(data.prompts)) {
          setPromptCatalog(data.prompts);
          const nextDrafts = { ...drafts };
          data.prompts.forEach((item) => {
            const key = item.id || item.prompt;
            if (nextDrafts[key] === undefined) {
              nextDrafts[key] = existing[key]?.answer || "";
            }
          });
          setPromptDrafts(nextDrafts);
        }
      } catch (_) {
        if (!Object.keys(existing).length) {
          setStatus({
            type: "error",
            message:
              "Prompt catalog isn’t available yet. Backend ticket: KAN-66.",
          });
        }
      }
      return;
    }
    beginPush(next);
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
        throw new Error(
          apiErrorMessage(data, "Could not change email.")
        );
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
          apiErrorMessage(data, "Could not change password.")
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
        throw new Error(apiErrorMessage(data, "Could not save profile."));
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

  async function submitSocials(event) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    const next = {
      instagram: normalizeSocialInput(instagram, "instagram"),
      twitter: normalizeSocialInput(twitter, "twitter"),
      tiktok: normalizeSocialInput(tiktok, "tiktok"),
    };
    try {
      const response = await apiFetch("/auth/survey", {
        method: "POST",
        body: JSON.stringify(next),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(apiErrorMessage(data, "Could not save social links."));
      }
      setInstagram(next.instagram);
      setTwitter(next.twitter);
      setTiktok(next.tiktok);
      setStatus({ type: "success", message: "Social links updated." });
      onUserUpdated?.({ ...user, ...next });
    } catch (err) {
      setStatus({
        type: "error",
        message:
          err.message ||
          "Social links need the profile socials API (KAN-65). Try again after it merges.",
      });
    } finally {
      setBusy(false);
    }
  }


  async function submitPrompts(event) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    const catalog =
      promptCatalog.length > 0
        ? promptCatalog
        : (user?.prompts || []).map((entry) => ({
            id: entry.id,
            emoji: entry.emoji,
            prompt: entry.prompt,
            required: entry.id === "hear-me-out",
          }));

    const prompts = catalog
      .map((item) => {
        const key = item.id || item.prompt;
        const answer = String(promptDrafts[key] || "").trim();
        if (!answer) return null;
        return {
          id: item.id,
          emoji: item.emoji,
          prompt: item.prompt,
          answer,
        };
      })
      .filter(Boolean);

    const required = catalog.find((item) => item.required);
    if (
      required &&
      !prompts.some(
        (entry) =>
          entry.id === required.id || entry.prompt === required.prompt
      )
    ) {
      setBusy(false);
      setStatus({
        type: "error",
        message: `Answer the required prompt: ${required.prompt}`,
      });
      return;
    }

    try {
      const response = await apiFetch("/auth/survey", {
        method: "POST",
        body: JSON.stringify({ prompts }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          apiErrorMessage(data, "Could not save prompts.")
        );
      }
      setStatus({ type: "success", message: "Fun questions updated." });
      onUserUpdated?.({ ...user, prompts });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Could not save fun questions.",
      });
    } finally {
      setBusy(false);
    }
  }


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
          apiErrorMessage(data, "Could not reorder photos.")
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
        throw new Error(apiErrorMessage(data, "Could not delete account."));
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

  const settingsTree =
    rendered &&
    createPortal(
      <div
        className={`pp-settings${entered ? " is-entered" : ""}${
          pushed ? " is-pushed" : ""
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={PANEL_TITLES[panel] || "Settings"}
      >
        <div className="pp-settings__sheet">
          <header className="pp-settings__header">
            <IconButton
              className="pp-settings-back-btn"
              aria-label={panel === "menu" ? "Close settings" : "Back"}
              onClick={handleHeaderBack}
              size="small"
            >
              <ArrowBackIosNewIcon fontSize="inherit" />
            </IconButton>
            <h2>{PANEL_TITLES[panel] || "Settings"}</h2>
            <span className="pp-settings__header-spacer" aria-hidden="true" />
          </header>

          <div className="pp-settings__stage">
            <div className="pp-settings__pane pp-settings__pane--menu">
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
                      sublabel="Reorder your profile pictures"
                      icon={<CollectionsOutlinedIcon fontSize="small" />}
                      onClick={() => openPanel("photos")}
                    />
                    <SettingsRow
                      label="Social links"
                      sublabel={socialSublabel(user)}
                      icon={<LinkOutlinedIcon fontSize="small" />}
                      onClick={() => openPanel("socials")}
                    />
                    <SettingsRow
                      label="Fun questions"
                      sublabel={
                        Array.isArray(user?.prompts) && user.prompts.length
                          ? `${user.prompts.length} answered`
                          : "Prepicked prompts for your profile"
                      }
                      icon={<QuizOutlinedIcon fontSize="small" />}
                      onClick={() => openPanel("prompts")}
                    />
                  </div>
                </section>

                <section className="pp-settings-section">
                  <h3 className="pp-settings-section__title">
                    How you use PadPal
                  </h3>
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
            </div>

            {panel !== "menu" && (
              <div className="pp-settings__pane pp-settings__pane--option">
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
            <PpButton
              type="submit"
              variant="contained"
              disabled={busy}
              className="pp-settings-submit"
            >
              {busy ? "Saving…" : "Update email"}
            </PpButton>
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

        {panel === "socials" && (
          <form className="pp-settings-panel" onSubmit={submitSocials}>
            <p className="pp-settings-panel__hint">
              Link Instagram, X, or TikTok so icons show on your feed card and
              profile. Leave a field blank to clear it.
            </p>
            <TextField
              label="Instagram"
              placeholder="@handle or full URL"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              fullWidth
              margin="normal"
            />
            <TextField
              label="X / Twitter"
              placeholder="@handle or full URL"
              value={twitter}
              onChange={(e) => setTwitter(e.target.value)}
              fullWidth
              margin="normal"
            />
            <TextField
              label="TikTok"
              placeholder="@handle or full URL"
              value={tiktok}
              onChange={(e) => setTiktok(e.target.value)}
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
              {busy ? "Saving…" : "Save social links"}
            </Button>
          </form>
        )}


        {panel === "prompts" && (
          <form className="pp-settings-panel" onSubmit={submitPrompts}>
            <p className="pp-settings-panel__hint">
              Answer prepicked funny prompts. The signup question is required;
              the rest are optional and show on your feed card.
            </p>
            {(promptCatalog.length
              ? promptCatalog
              : user?.prompts || []
            ).map((item) => {
              const key = item.id || item.prompt;
              return (
                <TextField
                  key={key}
                  label={`${item.emoji ? `${item.emoji} ` : ""}${item.prompt}${
                    item.required ? " *" : ""
                  }`}
                  value={promptDrafts[key] || ""}
                  onChange={(e) =>
                    setPromptDrafts((prev) => ({
                      ...prev,
                      [key]: e.target.value,
                    }))
                  }
                  fullWidth
                  multiline
                  minRows={2}
                  margin="normal"
                  required={Boolean(item.required)}
                />
              );
            })}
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
              disabled={busy || (!promptCatalog.length && !(user?.prompts || []).length)}
              className="pp-settings-submit"
            >
              {busy ? "Saving…" : "Save answers"}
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
              </div>
            )}
          </div>
        </div>
      </div>,
      document.body
    );

  return (
    <>
      {settingsTree}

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
